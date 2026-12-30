import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import ByokModal from "../Components/ByokModal.jsx";
import { roles } from "../Data/Roles.js";
import { analyzeResumeMatch, askMentor, generateQuestions } from "../Services/Gemini.js";
import { fetchGitHubRepoContext } from "../Services/GitHubGriller.js";
import { extractTextFromResumeFile } from "../Services/ResumeParser.js";
import { getUserSettings } from "../Services/UserDataStorage.js";

const resumeQuickPrompts = [
  "Audit my resume for this role and tell me what can be improved.",
  "Rewrite my weakest project bullet points with stronger impact metrics.",
  "What tough interview questions will a hiring manager ask from my resume?",
];

const topicQuickPrompts = [
  "Explain React reconciliation & Fiber in simple terms with an interview-ready answer.",
  "How does database indexing work and when can it hurt write performance?",
  "Give me a strong STAR framework example for handling a production outage.",
];

function formatMentorText(raw) {
  return String(raw || "")
    .replace(/^[-_*]{3,}\s*$/gm, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function Mentor() {
  const navigate = useNavigate();
  const [defaults] = useState(() => getUserSettings());

  const [activeTab, setActiveTab] = useState("chat"); // "chat" | "ats"
  const [targetRole, setTargetRole] = useState(
    defaults.targetRole || "Software Engineer"
  );
  const [resumeText, setResumeText] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [parsingResume, setParsingResume] = useState(false);
  const [parseError, setParseError] = useState("");

  // Mentor Chat state
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      sender: "ai",
      text: "Welcome to PrepForge AI Mentor. Upload your resume on the left for a tailored review, switch to ATS & JD Match to score your resume against a job description, or ask me to break down any interview topic.",
    },
  ]);

  // ATS & JD Match state
  const [jobDescription, setJobDescription] = useState("");
  const [atsResult, setAtsResult] = useState(null);
  const [analyzingAts, setAnalyzingAts] = useState(false);
  const [atsError, setAtsError] = useState("");

  // GitHub Repo Griller state
  const [repoUrl, setRepoUrl] = useState("");
  const [repoContext, setRepoContext] = useState(null);
  const [grillQuestions, setGrillQuestions] = useState([]);
  const [grillingRepo, setGrillingRepo] = useState(false);
  const [repoError, setRepoError] = useState("");

  const [byokOpen, setByokOpen] = useState(false);
  const [byokReason, setByokReason] = useState("");

  const chatContainerRef = useRef(null);
  const nextIdRef = useRef(1);

  const scrollChatToBottom = () => {
    const el = chatContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeFileName(file.name);
    setParseError("");
    setParsingResume(true);

    try {
      const extracted = await extractTextFromResumeFile(file);
      if (!extracted) {
        setParseError(
          "Could not extract text from this file. Please paste your resume text below."
        );
      } else {
        setResumeText(extracted);
      }
    } catch {
      setParseError("Failed to read file. Please paste your resume text below.");
    } finally {
      setParsingResume(false);
    }
  };

  const handleSend = async (customText) => {
    const textToSend = (customText ?? input).trim();
    if (!textToSend || sending) return;

    if (activeTab !== "chat") setActiveTab("chat");

    const nextId = () => {
      nextIdRef.current += 1;
      return nextIdRef.current;
    };

    const userMsg = {
      id: `u-${nextId()}`,
      sender: "user",
      text: textToSend,
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    if (!customText) setInput("");
    setSending(true);
    setTimeout(scrollChatToBottom, 30);

    try {
      const reply = await askMentor(
        textToSend,
        targetRole,
        resumeText,
        updatedMessages
      );
      setMessages((prev) => [
        ...prev,
        { id: `a-${nextId()}`, sender: "ai", text: reply },
      ]);
    } catch (err) {
      if (
        err?.code === "DEMO_LIMIT_REACHED" ||
        err?.code === "USER_KEY_INVALID"
      ) {
        setByokReason(err.message);
        setByokOpen(true);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${nextId()}`,
          sender: "ai",
          text:
            err?.code === "DEMO_LIMIT_REACHED" || err?.code === "USER_KEY_INVALID"
              ? err.message
              : "Unable to reach the AI mentor right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleAnalyzeAts = async () => {
    if (!resumeText.trim()) {
      setAtsError("Please upload or paste your resume on the left first.");
      return;
    }
    setAtsError("");
    setAnalyzingAts(true);
    try {
      const res = await analyzeResumeMatch(targetRole, resumeText, jobDescription);
      setAtsResult(res);
    } catch (err) {
      if (
        err?.code === "DEMO_LIMIT_REACHED" ||
        err?.code === "USER_KEY_INVALID"
      ) {
        setByokReason(err.message);
        setByokOpen(true);
      }
      setAtsError(err.message || "Unable to run ATS analysis right now. Please try again.");
    } finally {
      setAnalyzingAts(false);
    }
  };

  const handleGrillRepo = async () => {
    setRepoError("");
    setGrillingRepo(true);
    try {
      const ctx = await fetchGitHubRepoContext(repoUrl);
      setRepoContext(ctx);
      const repoFocus = [
        `GitHub Repository: ${ctx.fullName}`,
        `Description: ${ctx.description}`,
        `Languages: ${ctx.languages.join(", ") || ctx.primaryLanguage}`,
        ctx.dependencies.length
          ? `Dependencies: ${ctx.dependencies.join(", ")}`
          : "",
        ctx.readmeExcerpt ? `README Summary: ${ctx.readmeExcerpt}` : "",
        `Ask deep architecture, trade-off, security, scaling, and debugging questions specifically about this project.`,
      ]
        .filter(Boolean)
        .join("\n");

      const qs = await generateQuestions(
        targetRole,
        "Medium",
        5,
        "Technical",
        repoFocus,
        "Standard",
        resumeText
      );
      setGrillQuestions(Array.isArray(qs) ? qs : []);
    } catch (err) {
      if (
        err?.code === "DEMO_LIMIT_REACHED" ||
        err?.code === "USER_KEY_INVALID"
      ) {
        setByokReason(err.message);
        setByokOpen(true);
      }
      setRepoError(
        err.message || "Could not analyze this repository right now."
      );
    } finally {
      setGrillingRepo(false);
    }
  };

  const matchScore =
    typeof atsResult?.matchScore === "number" ? atsResult.matchScore : 0;
  const gaugeRadius = 38;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc - (matchScore / 100) * gaugeCirc;

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                AI Mentor &amp; Resume Intelligence
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                Get resume feedback, run an ATS &amp; Job Description match score, or master any interview topic.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex w-full flex-wrap gap-1 rounded-lg border border-white/[0.1] bg-zinc-950 p-1 sm:inline-flex sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab("chat")}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                    activeTab === "chat"
                      ? "bg-white text-black"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Mentor Chat
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("ats")}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                    activeTab === "ats"
                      ? "bg-white text-black"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  ATS &amp; JD Match
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("github")}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                    activeTab === "github"
                      ? "bg-white text-black"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  GitHub Repo Griller
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate("/setup", {
                    state: { preselectedRole: targetRole },
                  })
                }
                className="shrink-0 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
              >
                Practice {targetRole} →
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Sidebar: Resume + Role Context + Quick Prompts */}
            <aside className="space-y-5 lg:col-span-4">
              <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Target Role
                </label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-black px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/30"
                >
                  <option value="Software Engineer">General / Software Engineer</option>
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                      Resume Context
                    </label>
                    <label className="cursor-pointer rounded-lg border border-white/[0.12] bg-black px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white">
                      {parsingResume
                        ? "Reading PDF..."
                        : resumeFileName
                        ? "Replace File"
                        : "Upload PDF / TXT"}
                      <input
                        type="file"
                        accept=".pdf,.txt,.md"
                        onChange={handleResumeUpload}
                        disabled={parsingResume}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {resumeFileName && (
                    <p className="mb-2 truncate font-mono text-[11px] text-emerald-400">
                      Loaded: {resumeFileName}
                    </p>
                  )}

                  {parseError && (
                    <p className="mb-2 text-xs text-red-400">{parseError}</p>
                  )}

                  <textarea
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Upload a PDF/TXT resume or paste your experience & projects here..."
                    rows={5}
                    className="w-full rounded-xl border border-white/[0.1] bg-black p-3 text-xs leading-relaxed text-white placeholder-zinc-500 outline-none focus:border-white/30"
                  />
                </div>
              </div>

              {/* Quick Prompts */}
              <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Resume Review Prompts
                </p>
                <div className="space-y-2">
                  {resumeQuickPrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleSend(p)}
                      disabled={sending}
                      className="w-full rounded-xl border border-white/[0.07] bg-black px-3.5 py-2.5 text-left text-xs text-zinc-300 transition hover:border-white/25 hover:text-white disabled:opacity-50"
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <p className="mt-5 mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Understand a Topic
                </p>
                <div className="space-y-2">
                  {topicQuickPrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleSend(p)}
                      disabled={sending}
                      className="w-full rounded-xl border border-white/[0.07] bg-black px-3.5 py-2.5 text-left text-xs text-zinc-300 transition hover:border-white/25 hover:text-white disabled:opacity-50"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Right Panel: Chat OR ATS & JD Match */}
            {activeTab === "chat" ? (
              <section className="flex h-[640px] flex-col rounded-2xl border border-white/[0.08] bg-zinc-950 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3.5 sm:px-6 sm:py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Mentor Session
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Context: {targetRole}
                      {resumeText.trim() ? " • Resume attached" : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMessages([
                        {
                          id: "reset",
                          sender: "ai",
                          text: "Conversation cleared. Ask me anything about your resume or any interview topic.",
                        },
                      ])
                    }
                    className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs text-zinc-400 transition hover:border-white/25 hover:text-white"
                  >
                    Clear Chat
                  </button>
                </div>

                <div
                  ref={chatContainerRef}
                  className="flex-1 space-y-4 overflow-y-auto p-6"
                >
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.sender === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          msg.sender === "user"
                            ? "bg-white font-medium text-black"
                            : "border border-white/[0.08] bg-black text-zinc-200"
                        }`}
                      >
                        {msg.sender === "ai" ? formatMentorText(msg.text) : msg.text}
                      </div>
                    </div>
                  ))}

                  {sending && (
                    <div className="flex justify-start">
                      <div className="rounded-2xl border border-white/[0.08] bg-black px-4 py-3 text-xs text-zinc-400">
                        Thinking...
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-white/[0.08] p-4">
                  <div className="flex items-end gap-3">
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      placeholder="Ask how to improve your resume, or ask to explain any topic simply..."
                      rows={2}
                      className="flex-1 resize-none rounded-xl border border-white/[0.1] bg-black px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                    />
                    <button
                      type="button"
                      onClick={() => handleSend()}
                      disabled={!input.trim() || sending}
                      className="shrink-0 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Send
                    </button>
                  </div>
                </div>
              </section>
            ) : activeTab === "ats" ? (
              <section className="space-y-5 rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] lg:col-span-8">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    ATS &amp; Job Description Match Analyzer
                  </h2>
                  <p className="mt-1 text-xs text-zinc-400">
                    Paste a target job description below to score your uploaded resume, uncover missing keywords, and get tailored bullet rewrites.
                  </p>
                </div>

                {atsError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
                    {atsError}
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                    Target Job Description (Optional)
                  </label>
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the job description here (or leave blank to benchmark against standard expectations for the selected role)..."
                    rows={4}
                    className="w-full rounded-xl border border-white/[0.1] bg-black p-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAnalyzeAts}
                    disabled={analyzingAts}
                    className="rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
                  >
                    {analyzingAts ? "Analyzing Resume..." : "Run ATS Match Check →"}
                  </button>
                </div>

                {atsResult && (
                  <div className="space-y-5 border-t border-white/[0.08] pt-5">
                    {/* Score + Verdict */}
                    <div className="flex flex-col items-center gap-5 rounded-2xl border border-white/[0.08] bg-black p-5 sm:flex-row">
                      <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                        <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                          <circle
                            cx="48"
                            cy="48"
                            r={gaugeRadius}
                            fill="none"
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth="7"
                          />
                          <circle
                            cx="48"
                            cy="48"
                            r={gaugeRadius}
                            fill="none"
                            stroke={matchScore >= 70 ? "#34d399" : "#fbbf24"}
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeDasharray={gaugeCirc}
                            strokeDashoffset={gaugeOffset}
                          />
                        </svg>
                        <span className="absolute font-mono text-lg font-bold text-white">
                          {matchScore}%
                        </span>
                      </div>

                      <div>
                        <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                          ATS Match Verdict
                        </p>
                        <h3 className="mt-1 text-xl font-semibold text-white">
                          {atsResult.verdict || "Evaluated"}
                        </h3>
                        <p className="mt-1 text-xs text-zinc-400">
                          Benchmarked for {targetRole}
                        </p>
                      </div>
                    </div>

                    {/* Keywords */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-emerald-500/20 bg-black p-4">
                        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                          Matched Skills
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(atsResult.matchedKeywords || []).map((kw) => (
                            <span
                              key={kw}
                              className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-200"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-amber-500/20 bg-black p-4">
                        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                          Missing Keywords
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(atsResult.missingKeywords || []).map((kw) => (
                            <span
                              key={kw}
                              className="rounded-md border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-200"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Improvements */}
                    {atsResult.improvements?.length > 0 && (
                      <div className="rounded-xl border border-white/[0.08] bg-black p-4">
                        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                          Recommended Fixes
                        </p>
                        <ul className="space-y-1.5">
                          {atsResult.improvements.map((imp, idx) => (
                            <li key={idx} className="text-xs text-zinc-300">
                              • {imp}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Bullet Rewrites */}
                    {atsResult.rewrittenBullets?.length > 0 && (
                      <div className="space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                          Stronger Bullet Rewrites
                        </p>
                        {atsResult.rewrittenBullets.map((b, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-white/[0.08] bg-black p-4 text-xs"
                          >
                            <p className="text-zinc-500 line-through">
                              {b.original}
                            </p>
                            <p className="mt-1.5 font-medium text-emerald-300">
                              {b.improved}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            ) : (
              /* GitHub Repo Griller Panel */
              <section className="space-y-6 rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] lg:col-span-8">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    GitHub Repo Griller
                  </h2>
                  <p className="mt-1 text-xs text-zinc-400">
                    Paste any public GitHub repository URL. PrepForge reads its stack, dependencies, and README to generate project-specific architecture &amp; debugging questions.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/owner/repo or owner/repo"
                    className="flex-1 rounded-xl border border-white/[0.1] bg-black px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                  />
                  <button
                    type="button"
                    onClick={handleGrillRepo}
                    disabled={grillingRepo || !repoUrl.trim()}
                    className="shrink-0 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {grillingRepo ? "Analyzing Repo..." : "Generate Grill Questions"}
                  </button>
                </div>

                {repoError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-300">
                    {repoError}
                  </div>
                )}

                {repoContext && (
                  <div className="rounded-xl border border-white/[0.08] bg-black p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={repoContext.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-sm font-semibold text-white hover:underline"
                      >
                        {repoContext.fullName} ↗
                      </a>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400">
                        <span>{repoContext.primaryLanguage}</span>
                        <span>•</span>
                        <span>★ {repoContext.stars}</span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-400">
                      {repoContext.description}
                    </p>
                    {repoContext.dependencies.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {repoContext.dependencies.slice(0, 10).map((dep) => (
                          <span
                            key={dep}
                            className="rounded-md border border-white/[0.08] bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-zinc-300"
                          >
                            {dep}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {grillQuestions.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Project-Specific Interview Questions ({grillQuestions.length})
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          navigate("/interview", {
                            state: {
                              role: targetRole,
                              difficulty: "Medium",
                              count: grillQuestions.length,
                              interviewType: "Technical",
                              customQuestions: grillQuestions,
                            },
                          })
                        }
                        className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
                      >
                        Start Live Grill Interview →
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {grillQuestions.map((q, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-white/[0.08] bg-black p-4 text-sm text-zinc-200"
                        >
                          <span className="mr-2 font-mono text-xs text-zinc-500">
                            Q{idx + 1}.
                          </span>
                          {q}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </main>

      <Footer />

      <ByokModal
        open={byokOpen}
        onClose={() => setByokOpen(false)}
        reason={byokReason}
      />
    </div>
  );
}
