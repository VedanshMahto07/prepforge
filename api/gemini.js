/* global process */
import crypto from "node:crypto";
import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  decryptApiKey,
  getAuthenticatedUser,
  getClientIp,
  getSupabaseAdmin,
} from "./_utils.js";

const cooldownMap = new Map();
const memoryCache = new Map();
const memoryRateLimits = new Map();

let currentKeyIndex = 0;
const KEY_COOLDOWN_MS = 1000 * 60 * 5;
const DEMO_FREE_LIMIT = 3; // Max 3 uncached AI calls per 24h without BYOK
const DEMO_WINDOW_MS = 1000 * 60 * 60 * 24;
const IP_BURST_LIMIT = 30; // Max 30 requests/hour per IP (DoS protection)
const IP_BURST_WINDOW_MS = 1000 * 60 * 60;
const SHARED_CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getServerApiKeys() {
  const keys = [];
  const multi = process.env.GEMINI_API_KEYS || process.env.VITE_GEMINI_API_KEYS;
  if (multi) {
    multi
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean)
      .forEach((k) => keys.push(k));
  }

  for (let i = 1; i <= 5; i++) {
    const k = process.env[`GEMINI_API_KEY_${i}`] || process.env[`VITE_GEMINI_API_KEY_${i}`];
    if (k && k.trim()) keys.push(k.trim());
  }

  const single = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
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

function isInvalidKeyError(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("api_key_invalid") ||
    msg.includes("api key not valid") ||
    msg.includes("invalid api key")
  );
}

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

async function runWithKeyRotation(keys, taskFn) {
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
      currentKeyIndex = (idx + 1) % keys.length;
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

function hashCacheKey(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

async function getSharedCache(admin, cacheKey) {
  const mem = memoryCache.get(cacheKey);
  if (mem && Date.now() - mem.ts < SHARED_CACHE_TTL_MS) {
    return mem.data;
  }

  if (!admin) return null;
  try {
    const { data, error } = await admin
      .from("ai_response_cache")
      .select("payload, created_at")
      .eq("cache_key", cacheKey)
      .maybeSingle();

    if (error || !data) return null;
    const age = Date.now() - new Date(data.created_at).getTime();
    if (age > SHARED_CACHE_TTL_MS) return null;

    memoryCache.set(cacheKey, { ts: Date.now(), data: data.payload });
    return data.payload;
  } catch {
    return null;
  }
}

async function setSharedCache(admin, cacheKey, action, payload) {
  memoryCache.set(cacheKey, { ts: Date.now(), data: payload });
  if (!admin) return;
  try {
    await admin.from("ai_response_cache").upsert(
      {
        cache_key: cacheKey,
        action,
        payload,
        created_at: new Date().toISOString(),
      },
      { onConflict: "cache_key" }
    );
  } catch {
    // Non-blocking cache write
  }
}

async function checkAndIncrementRateLimit(admin, rateKey, maxCount, windowMs) {
  const now = Date.now();

  if (!admin) {
    const entry = memoryRateLimits.get(rateKey);
    if (!entry || now - entry.windowStart > windowMs) {
      memoryRateLimits.set(rateKey, { count: 1, windowStart: now });
      return { allowed: true, remaining: maxCount - 1 };
    }
    if (entry.count >= maxCount) {
      return { allowed: false, remaining: 0 };
    }
    entry.count += 1;
    return { allowed: true, remaining: maxCount - entry.count };
  }

  try {
    const { data, error: selectErr } = await admin
      .from("api_rate_limits")
      .select("request_count, window_start")
      .eq("rate_key", rateKey)
      .maybeSingle();

    if (selectErr) {
      throw selectErr;
    }

    const windowExpired =
      !data || now - new Date(data.window_start).getTime() > windowMs;

    if (windowExpired) {
      const { error: upsertErr } = await admin.from("api_rate_limits").upsert(
        {
          rate_key: rateKey,
          request_count: 1,
          window_start: new Date(now).toISOString(),
          updated_at: new Date(now).toISOString(),
        },
        { onConflict: "rate_key" }
      );
      if (upsertErr) throw upsertErr;
      return { allowed: true, remaining: maxCount - 1 };
    }

    if (data.request_count >= maxCount) {
      return { allowed: false, remaining: 0 };
    }

    const nextCount = data.request_count + 1;
    const { error: updateErr } = await admin
      .from("api_rate_limits")
      .update({
        request_count: nextCount,
        updated_at: new Date(now).toISOString(),
      })
      .eq("rate_key", rateKey);

    if (updateErr) throw updateErr;
    return { allowed: true, remaining: maxCount - nextCount };
  } catch {
    // Fallback to in-memory rate limiting if DB is unreachable or unprivileged
    const entry = memoryRateLimits.get(rateKey);
    if (!entry || now - entry.windowStart > windowMs) {
      memoryRateLimits.set(rateKey, { count: 1, windowStart: now });
      return { allowed: true, remaining: maxCount - 1 };
    }
    if (entry.count >= maxCount) {
      return { allowed: false, remaining: 0 };
    }
    entry.count += 1;
    return { allowed: true, remaining: maxCount - entry.count };
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const admin = getSupabaseAdmin();
  const ip = getClientIp(req);

  // 1. Global per-IP DoS burst protection
  const burstCheck = await checkAndIncrementRateLimit(
    admin,
    `burst:${ip}`,
    IP_BURST_LIMIT,
    IP_BURST_WINDOW_MS
  );
  if (!burstCheck.allowed) {
    return res.status(429).json({
      error: "Too many requests from this IP. Please slow down and try again shortly.",
      code: "RATE_LIMIT_EXCEEDED",
    });
  }

  // 2. Check if caller is authenticated & has an active BYOK Gemini key
  const user = await getAuthenticatedUser(req);
  let userGeminiKey = null;

  if (user && admin) {
    try {
      const { data } = await admin
        .from("user_preferences")
        .select("encrypted_gemini_key, gemini_key_active")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data?.gemini_key_active && data?.encrypted_gemini_key) {
        userGeminiKey = decryptApiKey(data.encrypted_gemini_key);
      }
    } catch {
      userGeminiKey = null;
    }
  }

  const { action, payload } = req.body || {};

  // 3. Check shared cross-user cache BEFORE consuming any quota
  let sharedCacheKey = null;
  if (
    action === "generateQuestions" &&
    !payload?.focusArea?.trim() &&
    !payload?.resumeText?.trim()
  ) {
    sharedCacheKey = `gq:${hashCacheKey(
      `${payload?.role}|${payload?.difficulty}|${payload?.count}|${payload?.interviewType || "Technical"}|${payload?.companyTrack || "Standard"}`
    )}`;
    const cached = await getSharedCache(admin, sharedCacheKey);
    if (Array.isArray(cached) && cached.length > 0) {
      return res.status(200).json({ data: cached, cached: true });
    }
  } else if (action === "getHint" && payload?.question) {
    sharedCacheKey = `gh:${hashCacheKey(
      `${payload?.role}|${payload?.difficulty}|${payload?.question}`
    )}`;
    const cached = await getSharedCache(admin, sharedCacheKey);
    if (cached) {
      return res.status(200).json({ data: cached, cached: true });
    }
  }

  // 4. Enforce free demo quota if user does NOT have an active BYOK key
  let keysToUse = userGeminiKey ? [userGeminiKey] : null;
  if (!keysToUse) {
    const rawCid = String(req.headers["x-prepforge-client-id"] || "").trim();
    const validCid = /^[a-zA-Z0-9_-]{8,64}$/.test(rawCid) ? rawCid : null;
    const demoRateKey = user
      ? `demo:u:${user.id}`
      : validCid
      ? `demo:cid:${validCid}`
      : `demo:ip:${ip}`;
    const demoCheck = await checkAndIncrementRateLimit(
      admin,
      demoRateKey,
      DEMO_FREE_LIMIT,
      DEMO_WINDOW_MS
    );

    if (!demoCheck.allowed) {
      return res.status(429).json({
        error: "Free demo limit reached (3 AI actions). Sign in and add your free Gemini API key to continue with unlimited access.",
        code: "DEMO_LIMIT_REACHED",
      });
    }

    keysToUse = getServerApiKeys();
    if (!keysToUse.length) {
      return res.status(500).json({ error: "No Gemini API keys configured" });
    }
  }

  const runAiTask = async (taskFn) => {
    try {
      return await runWithKeyRotation(keysToUse, taskFn);
    } catch (err) {
      if (userGeminiKey && isInvalidKeyError(err) && admin && user) {
        await admin
          .from("user_preferences")
          .update({ gemini_key_active: false })
          .eq("user_id", user.id);
        const keyErr = new Error(
          "Your saved Gemini API key is invalid or revoked. Please update it in Settings."
        );
        keyErr.code = "USER_KEY_INVALID";
        throw keyErr;
      }
      throw err;
    }
  };

  try {
    if (action === "generateQuestions") {
      const {
        role,
        difficulty,
        count,
        interviewType = "Technical",
        focusArea = "",
        companyTrack = "Standard",
        resumeText = "",
      } = payload || {};

      // Cap free demo sessions to 5 questions
      const effectiveCount = userGeminiKey ? count : Math.min(Number(count) || 5, 5);

      const focusInstruction = focusArea?.trim()
        ? `\nFocus Topics / Job Description:\n${focusArea.trim()}`
        : "";
      const resumeInstruction = resumeText?.trim()
        ? `\nCandidate Resume Context:\n${resumeText.trim().slice(0, 2500)}\nTailor several questions to probe projects and skills mentioned in the resume.`
        : "";

      const data = await runAiTask(async (genAI) => {
        const model = genAI.getGenerativeModel({
          model: "gemini-2.5-flash-lite",
          generationConfig: { responseMimeType: "application/json" },
        });

        const prompt = `
You are a Senior Hiring Manager and Staff Engineer conducting a real-world job interview.
Generate exactly ${effectiveCount} realistic, practical interview questions that are actually asked in real interviews for this role.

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

Return ONLY a valid JSON array of ${effectiveCount} question strings.
`;
        const result = await model.generateContent(prompt);
        return extractJson(result.response.text(), "array");
      });

      if (sharedCacheKey && Array.isArray(data) && data.length > 0) {
        await setSharedCache(admin, sharedCacheKey, action, data);
      }

      return res.status(200).json({ data });
    }

    if (action === "getHint") {
      const { role, difficulty, question } = payload || {};
      const data = await runAiTask(async (genAI) => {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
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

      if (sharedCacheKey && data) {
        await setSharedCache(admin, sharedCacheKey, action, data);
      }

      return res.status(200).json({ data });
    }

    if (action === "generateFollowUp") {
      const { role, difficulty, question, answer } = payload || {};
      const data = await runAiTask(async (genAI) => {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
        const prompt = `
You are a senior interviewer conducting a live interview for a ${role} (${difficulty}) role.
Question asked: "${question}"
Candidate's answer: "${answer}"

Ask ONE sharp, realistic follow-up question that probes deeper into their answer, edge cases, or trade-offs. Return only the question text.
`;
        const result = await model.generateContent(prompt);
        return result.response.text().trim();
      });

      return res.status(200).json({ data });
    }

    if (action === "generateStudyPlan") {
      const { role, difficulty, weaknesses = [], lowScoreQuestions = [] } = payload || {};
      const data = await runAiTask(async (genAI) => {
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

      return res.status(200).json({ data });
    }

    if (action === "askMentor") {
      const { message, role = "Software Engineer", resumeText = "", history = [] } = payload || {};
      const data = await runAiTask(async (genAI) => {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

        const resumeBlock = resumeText?.trim()
          ? `\nCandidate Resume:\n${resumeText.trim().slice(0, 3500)}\n`
          : "";

        const historyBlock = history.length
          ? `\nRecent Conversation:\n${history
              .slice(-4)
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
- Do NOT use markdown symbols such as **, *, ---, or ### headings. Write clean plain text with short colon-ended section titles and simple "• " bullet points.
`;
        const result = await model.generateContent(prompt);
        return result.response.text().trim();
      });

      return res.status(200).json({ data });
    }

    if (action === "analyzeResumeMatch") {
      const { role = "Software Engineer", resumeText = "", jobDescription = "" } = payload || {};
      const data = await runAiTask(async (genAI) => {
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

      return res.status(200).json({ data });
    }

    if (action === "evaluateInterview") {
      const {
        role,
        difficulty,
        questions,
        answers,
        interviewType = "Technical",
      } = payload || {};

      const data = await runAiTask(async (genAI) => {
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
${(questions || []).map((q, i) => `${i + 1}. ${q}`).join("\n")}

Candidate Answers:
${(answers || []).map((a, i) => `${i + 1}. ${a?.trim() || "(Skipped / No answer provided)"}`).join("\n")}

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
- questionScores must contain exactly ${(questions || []).length} entries in order, always including a helpful suggestedAnswer.
`;
        const result = await model.generateContent(prompt);
        return extractJson(result.response.text(), "object");
      });

      return res.status(200).json({ data });
    }

    return res.status(400).json({ error: "Invalid action" });
  } catch (error) {
    console.error("Gemini API proxy error:", error);
    return res.status(error.code === "USER_KEY_INVALID" ? 401 : 500).json({
      error: error.message || "AI request failed",
      code: error.code || "AI_ERROR",
    });
  }
}
