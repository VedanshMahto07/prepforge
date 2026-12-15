import { GoogleGenerativeAI } from "@google/generative-ai";
import { supabase } from "./Supabase.js";

const CACHE_KEY = "prepforge_ai_cache_v2";
const QUESTION_CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes
const EVALUATION_CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const KEY_COOLDOWN_MS = 1000 * 60 * 5; // 5 minutes cooldown for rate-limited keys

const cooldownMap = new Map();
let currentKeyIndex = 0;

// ====================
// API Key Rotation
// ====================

function getClientApiKeys() {
  const keys = [];
  const multi = import.meta.env.VITE_GEMINI_API_KEYS;
  if (multi) {
    multi
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean)
      .forEach((k) => keys.push(k));
  }

  for (let i = 1; i <= 5; i++) {
    const k = import.meta.env[`VITE_GEMINI_API_KEY_${i}`];
    if (k && k.trim()) keys.push(k.trim());
  }

  const single = import.meta.env.VITE_GEMINI_API_KEY;
  if (single) {
    single
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean)
      .forEach((k) => keys.push(k));
  }

  return [...new Set(keys)];
}

function isQuotaOrRateError(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("rate") ||
    msg.includes("resource_exhausted") ||
    msg.includes("limit")
  );
}

async function runWithKeyRotation(taskFn) {
  const keys = getClientApiKeys();
  if (!keys.length) {
    throw new Error("No Gemini API keys configured.");
  }

  const now = Date.now();
  let lastError = null;

  for (let attempt = 0; attempt < keys.length; attempt++) {
    const idx = (currentKeyIndex + attempt) % keys.length;
    const key = keys[idx];
    const cooldownUntil = cooldownMap.get(key) || 0;

    if (cooldownUntil > now && attempt < keys.length - 1) {
      continue;
    }

    try {
      const genAI = new GoogleGenerativeAI(key);
      const result = await taskFn(genAI);
      currentKeyIndex = (idx + 1) % keys.length; // Round-robin across healthy keys
      return result;
    } catch (err) {
      lastError = err;
      if (isQuotaOrRateError(err)) {
        cooldownMap.set(key, Date.now() + KEY_COOLDOWN_MS);
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error("All Gemini API keys exceeded quota.");
}

// ====================
// Local Cache Helpers
// ====================

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeCache(cache) {
  try {
    const entries = Object.entries(cache);
    if (entries.length > 60) {
      entries.sort((a, b) => (b[1]?.ts || 0) - (a[1]?.ts || 0));
      localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries.slice(0, 50))));
    } else {
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function getCachedValue(key, ttlMs) {
  const cache = readCache();
  const entry = cache[key];
  if (!entry) return null;
  if (Date.now() - entry.ts > ttlMs) return null;
  return entry.data;
}

function setCachedValue(key, data) {
  const cache = readCache();
  cache[key] = { ts: Date.now(), data };
  writeCache(cache);
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return String(hash);
}

// ====================
// Robust JSON Parser
// ====================

function extractJson(text, type = "object") {
  const cleaned = text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const startChar = type === "array" ? "[" : "{";
    const endChar = type === "array" ? "]" : "}";
    const start = cleaned.indexOf(startChar);
    const end = cleaned.lastIndexOf(endChar);
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Invalid JSON returned by AI.");
  }
}

async function getAuthToken() {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch {
    return null;
  }
}

function getClientId() {
  if (typeof window === "undefined") return null;
  try {
    let id = localStorage.getItem("prepforge_client_id");
    if (!id) {
      id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem("prepforge_client_id", id);
    }
    return id;
  } catch {
    return null;
  }
}

async function callGeminiProxy(action, payload) {
  const token = await getAuthToken();
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const clientId = getClientId();
  if (clientId) {
    headers["X-PrepForge-Client-Id"] = clientId;
  }

  const response = await fetch("/api/gemini", {
    method: "POST",
    headers,
    body: JSON.stringify({ action, payload }),
  });

  if (!response.ok) {
    let body;
    try {
      body = await response.json();
    } catch {
      body = {};
    }
    const err = new Error(body.error || `Proxy error: ${response.status}`);
    err.status = response.status;
    err.code = body.code || (response.status === 429 ? "RATE_LIMIT_EXCEEDED" : "PROXY_ERROR");
    throw err;
  }

  const json = await response.json();
  return json.data;
}

function shouldFallbackToLocalClient(err) {
  // Never bypass server-enforced demo/rate/key limits
  if (
    err?.code === "DEMO_LIMIT_REACHED" ||
    err?.code === "RATE_LIMIT_EXCEEDED" ||
    err?.code === "USER_KEY_INVALID" ||
    err?.status === 429 ||
    err?.status === 401
  ) {
    return false;
  }
  return true;
}

// ====================
// BYOK Key Management API
// ====================

export async function fetchByokStatus() {
  const token = await getAuthToken();
  if (!token) return { hasKey: false, last4: null, isActive: false };

  const res = await fetch("/api/keys", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return { hasKey: false, last4: null, isActive: false };
  return await res.json();
}

export async function saveByokKey(apiKey) {
  const token = await getAuthToken();
  if (!token) throw new Error("Please sign in first.");

  const res = await fetch("/api/keys", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ apiKey }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to validate API key.");
  }
  return data;
}

export async function deleteByokKey() {
  const token = await getAuthToken();
  if (!token) return;

  await fetch("/api/keys", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

// ====================
// Generate Questions
// ====================

export async function generateQuestions(
  role,
  difficulty,
  count,
  interviewType = "Technical",
  focusArea = "",
  companyTrack = "Standard",
  resumeText = ""
) {
  const cacheKey = `q:${hashString(
    `${role}|${difficulty}|${count}|${interviewType}|${focusArea}|${companyTrack}|${resumeText.slice(0, 300)}`
  )}`;
  const cached = getCachedValue(cacheKey, QUESTION_CACHE_TTL_MS);
  if (Array.isArray(cached) && cached.length > 0) {
    return cached;
  }

  const payload = {
    role,
    difficulty,
    count,
    interviewType,
    focusArea,
    companyTrack,
    resumeText,
  };

  let questions;
  try {
    questions = await callGeminiProxy("generateQuestions", payload);
  } catch (err) {
    if (!shouldFallbackToLocalClient(err)) throw err;
    questions = await runWithKeyRotation(async (genAI) => {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash-lite",
        generationConfig: { responseMimeType: "application/json" },
      });

      const focusInstruction = focusArea?.trim()
        ? `\nFocus Topics / Job Description:\n${focusArea.trim()}`
        : "";
      const resumeInstruction = resumeText?.trim()
        ? `\nCandidate Resume Context:\n${resumeText.trim().slice(0, 2500)}\nTailor several questions to probe projects and skills mentioned in the resume.`
        : "";

      const prompt = `
You are a Senior Hiring Manager and Staff Engineer conducting a real-world job interview.
Generate exactly ${count} realistic, practical interview questions that are actually asked in real interviews for this role.

Role: ${role}
Difficulty: ${difficulty}
Interview Style: ${interviewType}
Company Track: ${companyTrack}${focusInstruction}${resumeInstruction}

Quality Guidelines:
- Avoid generic textbook definitions (e.g., do not ask "What is React?" or "Define OOP" for Medium/Hard).
- Make questions relatable, practical, and scenario-driven: real debugging scenarios, production trade-offs, architecture decisions, or STAR behavioral situations matching the Interview Style.
- Match the Company Track:
  * FAANG / Big Tech: deep scale, edge cases, complexity, and structured problem solving.
  * Early-Stage Startup: pragmatic shipping, debugging under ambiguity, ownership, and end-to-end trade-offs.
  * Campus / Fresher: strong fundamentals applied to real projects and internships.
  * Standard: balanced industry-standard practical interview questions.
- Keep each question concise, clear, and conversational — phrased the exact way a real interviewer asks it.

Return ONLY a valid JSON array of ${count} question strings.
`;

      const result = await model.generateContent(prompt);
      return extractJson(result.response.text(), "array");
    });
  }

  if (Array.isArray(questions) && questions.length > 0) {
    setCachedValue(cacheKey, questions);
  }

  return questions;
}

// ====================
// Generate Follow-Up Question
// ====================

export async function generateFollowUp(role, difficulty, question, answer) {
  const payload = { role, difficulty, question, answer };
  try {
    return await callGeminiProxy("generateFollowUp", payload);
  } catch (err) {
    if (!shouldFallbackToLocalClient(err)) throw err;
    return await runWithKeyRotation(async (genAI) => {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash-lite",
      });
      const prompt = `
You are a senior interviewer conducting a live interview for a ${role} (${difficulty}) role.
Question asked: "${question}"
Candidate's answer: "${answer}"

Ask ONE sharp, realistic follow-up question that probes deeper into their answer, edge cases, or trade-offs. Return only the question text.
`;
      const result = await model.generateContent(prompt);
      return result.response.text().trim();
    });
  }
}

// ====================
// Generate 7-Day Study Plan
// ====================

export async function generateStudyPlan(
  role,
  difficulty,
  weaknesses = [],
  lowScoreQuestions = []
) {
  const cacheKey = `sp:${hashString(
    `${role}|${difficulty}|${weaknesses.join("|")}|${lowScoreQuestions.join("|")}`
  )}`;
  const cached = getCachedValue(cacheKey, EVALUATION_CACHE_TTL_MS);
  if (Array.isArray(cached) && cached.length > 0) return cached;

  const payload = { role, difficulty, weaknesses, lowScoreQuestions };
  let plan;
  try {
    plan = await callGeminiProxy("generateStudyPlan", payload);
  } catch (err) {
    if (!shouldFallbackToLocalClient(err)) throw err;
    plan = await runWithKeyRotation(async (genAI) => {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash-lite",
        generationConfig: { responseMimeType: "application/json" },
      });

      const prompt = `
Create a focused 7-day interview preparation roadmap for a ${role} (${difficulty}) candidate.

Weaknesses identified: ${weaknesses.join("; ") || "General fundamentals"}
Topics missed: ${lowScoreQuestions.join("; ") || "Core concepts"}

Return ONLY a valid JSON array of 7 objects, one per day:
[
  {
    "day": "Day 1",
    "topic": "Topic title",
    "tasks": ["Concrete study task 1", "Practice task 2"]
  }
]
`;
      const result = await model.generateContent(prompt);
      return extractJson(result.response.text(), "array");
    });
  }

  if (Array.isArray(plan) && plan.length > 0) {
    setCachedValue(cacheKey, plan);
  }
  return plan;
}

// ====================
// Get AI Hint
// ====================

export async function getQuestionHint(role, difficulty, question) {
  const cacheKey = `h:${hashString(`${role}|${difficulty}|${question}`)}`;
  const cached = getCachedValue(cacheKey, EVALUATION_CACHE_TTL_MS);
  if (cached) return cached;

  let hint;
  try {
    hint = await callGeminiProxy("getHint", { role, difficulty, question });
  } catch (err) {
    if (!shouldFallbackToLocalClient(err)) throw err;
    hint = await runWithKeyRotation(async (genAI) => {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash-lite",
      });
      const prompt = `
You are a helpful technical interviewer.
Give a concise 2-3 sentence hint for the following interview question without giving away the full answer.

Role: ${role}
Difficulty: ${difficulty}
Question: ${question}

Return plain text only.
`;
      const result = await model.generateContent(prompt);
      return result.response.text().trim();
    });
  }

  if (hint) setCachedValue(cacheKey, hint);
  return hint;
}

// ====================
// ATS Resume vs JD Match Analyzer
// ====================

export async function analyzeResumeMatch(
  role = "Software Engineer",
  resumeText = "",
  jobDescription = ""
) {
  const cacheKey = `ats:${hashString(
    `${role}|${resumeText.slice(0, 800)}|${jobDescription.slice(0, 800)}`
  )}`;
  const cached = getCachedValue(cacheKey, EVALUATION_CACHE_TTL_MS);
  if (cached && typeof cached.matchScore === "number") return cached;

  const payload = { role, resumeText, jobDescription };
  let analysis;
  try {
    analysis = await callGeminiProxy("analyzeResumeMatch", payload);
  } catch (err) {
    if (!shouldFallbackToLocalClient(err)) throw err;
    analysis = await runWithKeyRotation(async (genAI) => {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash-lite",
        generationConfig: { responseMimeType: "application/json" },
      });

      const prompt = `
You are an expert Technical Recruiter and ATS Resume Specialist.
Compare the candidate's resume against the target role and job description.

Target Role: ${role}

Candidate Resume:
${resumeText.trim().slice(0, 3500)}

Job Description:
${jobDescription.trim().slice(0, 3000) || `Standard industry expectations for ${role}`}

Return ONLY valid JSON matching this exact schema:
{
  "matchScore": 78,
  "verdict": "Strong Fit",
  "matchedKeywords": ["React", "TypeScript", "REST APIs"],
  "missingKeywords": ["GraphQL", "CI/CD", "Unit Testing"],
  "improvements": [
    "Quantify latency or conversion improvements in your recent project."
  ],
  "rewrittenBullets": [
    {
      "original": "Built a web app with React",
      "improved": "Architected a React & TypeScript SPA serving 10k+ monthly users, reducing initial load time by 35%."
    }
  ]
}
`;
      const result = await model.generateContent(prompt);
      return extractJson(result.response.text(), "object");
    });
  }

  if (analysis && typeof analysis.matchScore === "number") {
    setCachedValue(cacheKey, analysis);
  }
  return analysis;
}

// ====================
// AI Prep Mentor (Resume + Concept Coach)
// ====================

export async function askMentor(
  message,
  role = "Software Engineer",
  resumeText = "",
  history = []
) {
  const payload = { message, role, resumeText, history };
  try {
    return await callGeminiProxy("askMentor", payload);
  } catch (err) {
    if (!shouldFallbackToLocalClient(err)) throw err;
    return await runWithKeyRotation(async (genAI) => {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash-lite",
      });

      const resumeBlock = resumeText?.trim()
        ? `\nCandidate Resume:\n${resumeText.trim().slice(0, 3500)}\n`
        : "";

      const historyBlock = history.length
        ? `\nRecent Conversation:\n${history
            .slice(-6)
            .map((m) => `${m.sender === "user" ? "Candidate" : "Mentor"}: ${m.text}`)
            .join("\n")}\n`
        : "";

      const prompt = `
You are an expert Career Coach, Senior Hiring Manager, and Technical Mentor at PrepForge.
Target Role: ${role}${resumeBlock}${historyBlock}
Candidate's Question: "${message}"

Instructions:
- If the candidate asks about their resume: give specific, actionable feedback (missing impact metrics, weak phrasing, skill gaps, or concrete rewritten bullet points).
- If the candidate asks to understand a technical or behavioral topic: explain it clearly from first principles using simple analogies, a concrete example, and how to explain it concisely in a real interview.
- Keep your response structured, practical, and easy to scan.
- Do NOT use markdown symbols such as **, *, ---, or ### headings. Write clean plain text with short capitalized or colon-ended section titles and simple "• " bullet points.
`;
      const result = await model.generateContent(prompt);
      return result.response.text().trim();
    });
  }
}

// ====================
// Strict HR Answer Quality Guard
// ====================

function isInvalidOrGibberishAnswer(text) {
  const trimmed = (text || "").trim();
  if (!trimmed) return true;

  const lower = trimmed.toLowerCase();
  const placeholders = new Set([
    "idk",
    "i don't know",
    "i dont know",
    "na",
    "n/a",
    "none",
    "nothing",
    "skip",
    "skipped",
    "pass",
    "test",
    "testing",
    "no idea",
    ".",
    "-",
  ]);
  if (placeholders.has(lower)) return true;

  // Too short to be a meaningful interview answer
  if (trimmed.length < 4) return true;

  // Repeated single character (e.g. "aaaaa", "11111")
  if (/^(.)\1{3,}$/i.test(trimmed.replace(/\s+/g, ""))) return true;

  // Keyboard mash / gibberish: short tokens with no real vowels or random consonant clusters
  const words = lower.replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;

  if (words.length <= 3) {
    const hasVowelWord = words.some((w) => /[aeiouy]/i.test(w) && w.length >= 2);
    const allRandomMash = words.every(
      (w) =>
        w.length <= 6 &&
        !/^(ok|yes|no|api|sql|css|dom|git|aws|jwt|url|http|rest|crud|react|node|java|html|oop|mvc|ci|cd)$/i.test(
          w
        ) &&
        !/[aeiou]{1}[bcdfghjklmnpqrstvwxyz]{1,2}[aeiou]/i.test(w)
    );
    if (!hasVowelWord || (trimmed.length < 15 && allRandomMash && words.length <= 2)) {
      return true;
    }
  }

  return false;
}

function enforceStrictEvaluation(evaluation, questions, answers) {
  if (!evaluation || typeof evaluation !== "object") return evaluation;

  const invalidFlags = questions.map((_, i) =>
    isInvalidOrGibberishAnswer(answers[i])
  );
  const allInvalid = invalidFlags.every(Boolean);

  const rawScores = Array.isArray(evaluation.questionScores)
    ? evaluation.questionScores
    : [];

  const questionScores = questions.map((_, idx) => {
    const entry = rawScores[idx] || { questionNumber: idx + 1, score: 0 };
    const rawScore = Number(entry.score);
    const cleanScore = invalidFlags[idx]
      ? 0
      : Number.isNaN(rawScore)
      ? 0
      : Math.min(10, Math.max(0, Math.round(rawScore)));

    return {
      ...entry,
      questionNumber: idx + 1,
      score: cleanScore,
    };
  });

  if (allInvalid) {
    return {
      ...evaluation,
      overallScore: 0,
      technicalKnowledge: 0,
      communication: 0,
      problemSolving: 0,
      strengths: [],
      weaknesses: [
        "Answers consisted of gibberish, placeholder text, or no meaningful response.",
        "Unable to assess role readiness without coherent explanations.",
      ],
      suggestions: [
        "Provide structured, relevant answers explaining core concepts and real examples.",
        "Use the Hint button or review the Question Bank before retrying.",
      ],
      questionScores,
    };
  }

  const tech = Number(evaluation.technicalKnowledge);
  const comm = Number(evaluation.communication);
  const prob = Number(evaluation.problemSolving);
  const avgQuestionPct = questionScores.length
    ? Math.round(
        (questionScores.reduce((acc, q) => acc + q.score, 0) /
          (questionScores.length * 10)) *
          100
      )
    : 0;

  let overall = Number(evaluation.overallScore);
  if (Number.isNaN(overall)) {
    overall = avgQuestionPct;
  } else {
    // Prevent AI from giving inflated overall scores when questions scored 0
    overall = Math.min(overall, avgQuestionPct + 10);
  }

  return {
    ...evaluation,
    overallScore: Math.min(100, Math.max(0, Math.round(overall))),
    technicalKnowledge: Number.isNaN(tech) ? 0 : Math.min(10, Math.max(0, Math.round(tech))),
    communication: Number.isNaN(comm) ? 0 : Math.min(10, Math.max(0, Math.round(comm))),
    problemSolving: Number.isNaN(prob) ? 0 : Math.min(10, Math.max(0, Math.round(prob))),
    questionScores,
  };
}

// ====================
// Evaluate Interview
// ====================

export async function evaluateInterview(
  role,
  difficulty,
  questions,
  answers,
  interviewType = "Technical"
) {
  const cacheKey = `e:${hashString(
    JSON.stringify({ role, difficulty, interviewType, questions, answers })
  )}`;
  const cached = getCachedValue(cacheKey, EVALUATION_CACHE_TTL_MS);
  if (cached && typeof cached.overallScore === "number") {
    return cached;
  }

  // Zero-cost pre-call guard: if all answers are empty/gibberish, score 0 immediately without using API quota
  const allInvalid = questions.every((_, i) =>
    isInvalidOrGibberishAnswer(answers[i])
  );
  if (allInvalid) {
    const zeroResult = enforceStrictEvaluation(
      {
        overallScore: 0,
        technicalKnowledge: 0,
        communication: 0,
        problemSolving: 0,
        questionScores: questions.map((_, idx) => ({
          questionNumber: idx + 1,
          score: 0,
          suggestedAnswer:
            "Provide a structured, concept-driven explanation with concrete examples from real projects.",
        })),
      },
      questions,
      answers
    );
    setCachedValue(cacheKey, zeroResult);
    return zeroResult;
  }

  const payload = { role, difficulty, questions, answers, interviewType };

  let evaluation;
  try {
    evaluation = await callGeminiProxy("evaluateInterview", payload);
  } catch (err) {
    if (!shouldFallbackToLocalClient(err)) throw err;
    evaluation = await runWithKeyRotation(async (genAI) => {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash-lite",
        generationConfig: { responseMimeType: "application/json" },
      });

      const prompt = `
You are a strict HR and Principal Technical Interviewer evaluating a real job candidate.
Grade rigorously and realistically — do NOT award sympathy or baseline points.

Role: ${role}
Difficulty: ${difficulty}
Interview Style: ${interviewType}

Questions:
${questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}

Candidate Answers:
${answers.map((a, i) => `${i + 1}. ${a?.trim() || "(Skipped / No answer provided)"}`).join("\n")}

Return ONLY valid JSON matching this exact schema:
{
  "overallScore": 75,
  "technicalKnowledge": 8,
  "communication": 7,
  "problemSolving": 8,
  "strengths": ["Clear explanation of core concepts"],
  "weaknesses": ["Missing edge-case discussion"],
  "suggestions": ["Include concrete production examples"],
  "questionScores": [
    {
      "questionNumber": 1,
      "score": 8,
      "suggestedAnswer": "Concise ideal answer for question 1"
    }
  ]
}

Strict Grading Rules:
- If an answer is gibberish (e.g. "absf kf", "asdf"), random characters, placeholder text ("idk", "test", "none"), off-topic, or empty, you MUST give that question a score of 0.
- If all or nearly all answers are gibberish/empty/irrelevant, overallScore, technicalKnowledge, communication, and problemSolving MUST be 0, and strengths must be [].
- overallScore must be an integer from 0 to 100 matching actual performance.
- technicalKnowledge, communication, problemSolving, and each question score must be integers from 0 to 10.
- questionScores must contain exactly ${questions.length} entries in order, always including a helpful suggestedAnswer.
`;

      const result = await model.generateContent(prompt);
      return extractJson(result.response.text(), "object");
    });
  }

  if (evaluation && typeof evaluation === "object") {
    const strict = enforceStrictEvaluation(evaluation, questions, answers);
    setCachedValue(cacheKey, strict);
    return strict;
  }

  return evaluation;
}
