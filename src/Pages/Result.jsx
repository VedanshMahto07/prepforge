import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import ByokModal from "../Components/ByokModal.jsx";
import { evaluateInterview, generateStudyPlan } from "../Services/Gemini.js";
import {
  publishSessionForShare,
  saveSessionWithSync,
} from "../Services/HistoryStorage.js";
import {
  enrichBookmarkAnswers,
  getBookmarks,
  recordWeakSpotsFromSession,
  toggleBookmarkItem,
} from "../Services/UserDataStorage.js";
import { useAuth } from "../Context/AuthContext.jsx";
import { fallbackAnswers } from "../Data/FallBackAnswers.js";

export default function Results() {
  const location = useLocation();
  const { user } = useAuth();
  const state = location.state;

  const [sessionId] = useState(() => state?.sessionId || `${Date.now()}`);
  const role = state?.role;
  const difficulty = state?.difficulty;
  const interviewType = state?.interviewType || "Technical";
  const questions = useMemo(() => state?.questions || [], [state?.questions]);
  const answers = useMemo(() => state?.answers || [], [state?.answers]);
  const questionTimes = useMemo(
    () => state?.questionTimes || [],
    [state?.questionTimes]
  );
  const isFallback = Boolean(state?.isFallback);
  const savedAnalysis = state?.savedAnalysis || null;
  const [createdAt] = useState(
    () => state?.createdAt || new Date().toISOString()
  );

  const [analysis, setAnalysis] = useState(savedAnalysis);
  const [loadingAnalysis, setLoadingAnalysis] = useState(
    !savedAnalysis && !isFallback
  );
  const [evalError, setEvalError] = useState("");
  const [copied, setCopied] = useState(false);
  const [shareMsg, setShareMsg] = useState("");
  const [challengeCopied, setChallengeCopied] = useState(false);
  const [bookmarks, setBookmarks] = useState(() => getBookmarks());
  const [studyPlan, setStudyPlan] = useState(null);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [byokOpen, setByokOpen] = useState(false);
  const [byokReason, setByokReason] = useState("");

  const answeredCount = answers.filter((a) => a && a.trim().length > 0).length;
  const completionRate = questions.length
    ? Math.round((answeredCount / questions.length) * 100)
    : 0;

  useEffect(() => {
    if (!state) return;

    if (savedAnalysis) {
      return;
    }

    if (isFallback) {
      saveSessionWithSync(
        {
          id: sessionId,
          role,
          difficulty,
          interviewType,
          questions,
          answers,
          isFallback: true,
          overallScore: null,
          analysis: null,
          createdAt,
        },
        user?.id
      );
      return;
    }

    async function analyzeInterview() {
      setEvalError("");
      try {
        const result = await evaluateInterview(
          role,
          difficulty,
          questions,
          answers,
          interviewType
        );
        setAnalysis(result);
        if (result?.questionScores) {
          enrichBookmarkAnswers(questions, result.questionScores, user?.id);
          recordWeakSpotsFromSession({
            questions,
            questionScores: result.questionScores,
            role,
            difficulty,
          });
        }
        saveSessionWithSync(
          {
            id: sessionId,
            role,
            difficulty,
            interviewType,
            questions,
            answers,
            isFallback: false,
            overallScore: result?.overallScore ?? null,
            analysis: result,
            createdAt,
          },
          user?.id
        );
      } catch (error) {
        console.error(error);
        if (
          error?.code === "DEMO_LIMIT_REACHED" ||
          error?.code === "USER_KEY_INVALID"
        ) {
          setByokReason(error.message);
          setByokOpen(true);
        }
        setEvalError(
          error?.code === "DEMO_LIMIT_REACHED" || error?.code === "USER_KEY_INVALID"
            ? error.message
            : "Unable to generate AI score right now. You can retry below."
        );
        saveSessionWithSync(
          {
            id: sessionId,
            role,
            difficulty,
            interviewType,
            questions,
            answers,
            isFallback: false,
            overallScore: null,
            analysis: null,
            createdAt,
          },
          user?.id
        );
      } finally {
        setLoadingAnalysis(false);
      }
    }

    analyzeInterview();
  }, [
    state,
    sessionId,
    role,
    difficulty,
    interviewType,
    questions,
    answers,
    isFallback,
    savedAnalysis,
    createdAt,
    user?.id,
  ]);

  if (!state) {
    return <Navigate to="/setup" replace />;
  }

  const buildMarkdownReport = () => {
    const lines = [
      `# PrepForge — Interview Report`,
      `- **Role:** ${role}`,
      `- **Style:** ${interviewType}`,
      `- **Difficulty:** ${difficulty}`,
      `- **Completion:** ${answeredCount}/${questions.length} (${completionRate}%)`,
    ];

    if (analysis) {
      lines.push(
        `- **Overall Score:** ${analysis.overallScore}/100`,
        `- **Technical Knowledge:** ${analysis.technicalKnowledge}/10`,
        `- **Communication:** ${analysis.communication}/10`,
        `- **Problem Solving:** ${analysis.problemSolving}/10`,
        ``,
        `## Strengths`,
        ...(analysis.strengths || []).map((s) => `- ${s}`),
        ``,
        `## Areas for Improvement`,
        ...(analysis.weaknesses || []).map((w) => `- ${w}`),
        ``,
        `## Actionable Suggestions`,
        ...(analysis.suggestions || []).map((s) => `- ${s}`)
      );
    }

    lines.push(``, `## Questions & Answers`);
    questions.forEach((q, idx) => {
      const ideal =
        analysis?.questionScores?.[idx]?.suggestedAnswer ||
        fallbackAnswers[q] ||
        "N/A";
      lines.push(
        `### Q${idx + 1}: ${q}`,
        `**Your Answer:** ${answers[idx]?.trim() || "(Skipped)"}`,
        `**Suggested Answer:** ${ideal}`,
        ``
      );
    });

    return lines.join("\n");
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownReport());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const handleDownloadReport = () => {
    const blob = new Blob([buildMarkdownReport()], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prepforge-${role.toLowerCase().replace(/\s+/g, "-")}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRetryEvaluation = async () => {
    setLoadingAnalysis(true);
    setEvalError("");
    try {
      const result = await evaluateInterview(
        role,
        difficulty,
        questions,
        answers,
        interviewType
      );
      setAnalysis(result);
      saveSessionWithSync(
        {
          id: sessionId,
          role,
          difficulty,
          interviewType,
          questions,
          answers,
          isFallback: false,
          overallScore: result?.overallScore ?? null,
          analysis: result,
          createdAt,
        },
        user?.id
      );
    } catch {
      setEvalError("AI evaluation failed again. Please check your API keys or try later.");
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const handleToggleBookmark = (questionText, suggestedAnswer) => {
    const updated = toggleBookmarkItem(
      {
        question: questionText,
        role,
        difficulty,
        suggestedAnswer,
      },
      user?.id
    );
    setBookmarks(updated);
  };

  const handleShareReport = async () => {
    try {
      const shareUrl = await publishSessionForShare(
        {
          id: sessionId,
          role,
          difficulty,
          interviewType,
          questions,
          answers,
          isFallback,
          overallScore: analysis?.overallScore ?? null,
          analysis,
          createdAt,
        },
        user?.id
      );
      await navigator.clipboard.writeText(shareUrl);
      setShareMsg("Public link copied");
      setTimeout(() => setShareMsg(""), 3000);
    } catch (err) {
      setShareMsg(err.message || "Sign in to share");
      setTimeout(() => setShareMsg(""), 3000);
    }
  };

  const handleCopyChallenge = async () => {
    try {
      const payload = {
        role,
        difficulty,
        interviewType,
        questions,
      };
      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
      const url = `${window.location.origin}/setup?challenge=${encodeURIComponent(encoded)}`;
      await navigator.clipboard.writeText(url);
      setChallengeCopied(true);
      setTimeout(() => setChallengeCopied(false), 2500);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleGenerateStudyPlan = async () => {
    if (loadingPlan) return;
    setLoadingPlan(true);
    try {
      const lowScoreQuestions = questions.filter((_, idx) => {
        const s = analysis?.questionScores?.[idx]?.score;
        return typeof s === "number" && s < 7;
      });
      const plan = await generateStudyPlan(
        role,
        difficulty,
        analysis?.weaknesses || [],
        lowScoreQuestions
      );
      setStudyPlan(plan);
    } catch {
      setStudyPlan([
        {
          day: "Day 1–2",
          topic: `${role} Core Fundamentals`,
          tasks: ["Review missed concepts from this session", "Practice 5 core questions"],
        },
        {
          day: "Day 3–4",
          topic: "Practical Implementation & Edge Cases",
          tasks: ["Build or trace real examples", "Practice timed answers"],
        },
        {
          day: "Day 5–7",
          topic: "Mock Retake & Review",
          tasks: ["Re-attempt bookmarked questions", "Run a full timed mock interview"],
        },
      ]);
    } finally {
      setLoadingPlan(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-6xl">
          {/* Header */}
          <div className="mb-8 text-center">
            <h1 className="mb-3 text-4xl font-semibold tracking-tight sm:text-5xl">
              Interview Performance Report
            </h1>

            <p className="text-sm text-zinc-400 sm:text-base">
              Review your interview session, detailed feedback, and suggested answers below.
            </p>

            {/* Export Actions */}
            <div className="no-print mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={handleCopyReport}
                className="rounded-lg border border-white/[0.1] bg-zinc-950 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
              >
                {copied ? "✓ Copied Summary" : "Copy Report"}
              </button>
              <button
                type="button"
                onClick={handleDownloadReport}
                className="rounded-lg border border-white/[0.1] bg-zinc-950 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
              >
                Download Markdown (.md)
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg border border-white/[0.1] bg-zinc-950 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
              >
                Export PDF
              </button>
              <button
                type="button"
                onClick={handleShareReport}
                className="rounded-lg border border-white/[0.1] bg-zinc-950 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
              >
                {shareMsg || "Share Scorecard"}
              </button>
              <button
                type="button"
                onClick={handleCopyChallenge}
                className="rounded-lg border border-white/[0.1] bg-zinc-950 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
              >
                {challengeCopied ? "✓ Challenge Copied" : "Copy Challenge Link"}
              </button>
              {!isFallback && analysis && !studyPlan && (
                <button
                  type="button"
                  onClick={handleGenerateStudyPlan}
                  disabled={loadingPlan}
                  className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
                >
                  {loadingPlan ? "Building Roadmap..." : "Generate 7-Day Study Plan"}
                </button>
              )}
            </div>
          </div>

          {/* Session Summary */}
          <div className="mb-10 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5">
              <h3 className="mb-1 text-xs uppercase tracking-wider text-zinc-500">
                Role
              </h3>
              <p className="font-semibold text-white">{role}</p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5">
              <h3 className="mb-1 text-xs uppercase tracking-wider text-zinc-500">
                Style &amp; Difficulty
              </h3>
              <p className="font-semibold text-white">
                {interviewType} • {difficulty}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5">
              <h3 className="mb-1 text-xs uppercase tracking-wider text-zinc-500">
                Questions Answered
              </h3>
              <p className="font-semibold text-white">
                {answeredCount} / {questions.length}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5">
              <h3 className="mb-1 text-xs uppercase tracking-wider text-zinc-500">
                Completion Rate
              </h3>
              <p className="font-semibold text-emerald-400">{completionRate}%</p>
            </div>
          </div>

          {/* Analysis Section */}
          {loadingAnalysis ? (
            <div className="mb-10 flex flex-col items-center rounded-2xl border border-white/[0.08] bg-zinc-950 p-10 text-center">
              <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-zinc-800 border-t-white" />
              <h2 className="text-lg font-semibold">Analyzing Performance...</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Scoring your answers and generating personalized feedback.
              </p>
            </div>
          ) : (
            !isFallback &&
            analysis && (
              <>
                <div className="mb-10 rounded-3xl border border-white/[0.08] bg-zinc-950 p-10 text-center">
                  <p className="mb-2 text-xs uppercase tracking-widest text-zinc-500">
                    Overall Score
                  </p>
                  <h2 className="text-7xl font-bold tracking-tight text-white">
                    {analysis.overallScore}
                  </h2>
                  <p className="mt-2 text-sm text-zinc-500">out of 100</p>
                </div>

                {/* Skill Breakdown */}
                <div className="mb-10 grid gap-6 md:grid-cols-3">
                  {[
                    {
                      label: "Technical Knowledge",
                      score: analysis.technicalKnowledge,
                    },
                    {
                      label: "Communication",
                      score: analysis.communication,
                    },
                    {
                      label: "Problem Solving",
                      score: analysis.problemSolving,
                    },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6"
                    >
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-sm text-zinc-400">{metric.label}</h3>
                        <p className="text-2xl font-bold text-white">
                          {metric.score}/10
                        </p>
                      </div>
                      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-zinc-900">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#a78bfa] to-emerald-400"
                          style={{
                            width: `${Math.min(100, (metric.score || 0) * 10)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mb-10 grid gap-6 md:grid-cols-2">
                  <div className="rounded-2xl border border-emerald-500/20 bg-zinc-950 p-6">
                    <h2 className="mb-4 text-base font-semibold text-emerald-400">
                      Strengths
                    </h2>
                    <ul className="space-y-2.5">
                      {analysis.strengths?.map((item, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2.5 text-sm text-zinc-300"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-red-500/20 bg-zinc-950 p-6">
                    <h2 className="mb-4 text-base font-semibold text-red-400">
                      Areas for Improvement
                    </h2>
                    <ul className="space-y-2.5">
                      {analysis.weaknesses?.map((item, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2.5 text-sm text-zinc-300"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mb-10 rounded-2xl border border-white/[0.08] bg-zinc-950 p-6">
                  <h2 className="mb-4 text-base font-semibold text-white">
                    Actionable Suggestions
                  </h2>
                  <ul className="space-y-2.5">
                    {analysis.suggestions?.map((item, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-2.5 text-sm text-zinc-300"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#a78bfa]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )
          )}

          {!loadingAnalysis && !isFallback && evalError && !analysis && (
            <div className="mb-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-red-500/25 bg-red-500/10 p-6 sm:flex-row">
              <div>
                <h2 className="text-base font-semibold text-red-300">
                  Evaluation Unavailable
                </h2>
                <p className="mt-1 text-sm text-red-200/80">{evalError}</p>
              </div>
              <button
                type="button"
                onClick={handleRetryEvaluation}
                className="shrink-0 rounded-lg bg-white px-5 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
              >
                Retry Evaluation
              </button>
            </div>
          )}

          {isFallback && (
            <div className="mb-10 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-6">
              <h2 className="mb-1.5 text-base font-semibold text-amber-300">
                Curated Question Bank Session
              </h2>
              <p className="text-sm text-amber-200/85">
                This session used the curated question bank. Review your answers and
                the reference solutions below.
              </p>
            </div>
          )}

          {/* 7-Day Skill Gap Study Plan */}
          {Array.isArray(studyPlan) && studyPlan.length > 0 && (
            <div className="mb-10 rounded-2xl border border-white/[0.08] bg-zinc-950 p-6">
              <h2 className="mb-4 text-lg font-semibold text-white">
                7-Day Skill Gap Study Plan
              </h2>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {studyPlan.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/[0.06] bg-black p-4"
                  >
                    <p className="font-mono text-xs font-semibold text-indigo-400">
                      {item.day}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-white">
                      {item.topic}
                    </h3>
                    <ul className="mt-2.5 space-y-1.5">
                      {(item.tasks || []).map((task, tIdx) => (
                        <li key={tIdx} className="text-xs text-zinc-400">
                          • {task}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Question-by-Question Review */}
          <div className="mb-10">
            <h2 className="mb-6 text-2xl font-semibold tracking-tight">
              Interview Review
            </h2>
            <div className="space-y-5">
              {questions.map((question, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                      Question {index + 1}
                    </h3>

                    <div className="flex items-center gap-2">
                      {typeof questionTimes[index] === "number" && (
                        <span className="rounded-md border border-white/[0.08] bg-black px-2.5 py-1 font-mono text-xs text-zinc-400">
                          {Math.floor(questionTimes[index] / 60)}:
                          {String(questionTimes[index] % 60).padStart(2, "0")}
                        </span>
                      )}

                      {!isFallback && analysis?.questionScores?.[index] && (
                        <span className="rounded-md border border-white/[0.1] bg-black px-3 py-1 text-xs font-semibold text-white">
                          Score: {analysis.questionScores[index].score}/10
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          handleToggleBookmark(
                            question,
                            analysis?.questionScores?.[index]?.suggestedAnswer ||
                              fallbackAnswers[question] ||
                              ""
                          )
                        }
                        title="Bookmark question"
                        className={`no-print rounded-md border p-1.5 transition ${
                          bookmarks.some((b) => b.question === question)
                            ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                            : "border-white/[0.08] bg-black text-zinc-500 hover:text-white"
                        }`}
                      >
                        <svg
                          className="h-3.5 w-3.5"
                          fill={
                            bookmarks.some((b) => b.question === question)
                              ? "currentColor"
                              : "none"
                          }
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <p className="mb-6 text-base font-medium text-white">
                    {question}
                  </p>

                  <div>
                    <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
                      Your Answer
                    </h4>
                    <div className="rounded-xl border border-white/[0.06] bg-black p-4 text-sm text-zinc-300">
                      {answers[index]?.trim() || "No answer provided (Skipped)"}
                    </div>

                    {!isFallback &&
                      (() => {
                        const rawSuggested =
                          analysis?.questionScores?.[index]?.suggestedAnswer;
                        const isGenericPlaceholder =
                          rawSuggested ===
                          "Provide a structured, concept-driven explanation with concrete examples from real projects.";
                        const displaySuggested =
                          !isGenericPlaceholder && rawSuggested
                            ? rawSuggested
                            : fallbackAnswers[question];

                        if (!displaySuggested) return null;
                        return (
                          <div className="mt-4">
                            <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-emerald-400">
                              AI Suggested Answer
                            </h4>
                            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-100">
                              {displaySuggested}
                            </div>
                          </div>
                        );
                      })()}

                    {isFallback && (
                      <div className="mt-4">
                        <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-emerald-400">
                          Suggested Answer
                        </h4>
                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-100">
                          {fallbackAnswers[question] || "Answer not available."}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer CTAs */}
          <div className="no-print flex flex-wrap justify-center gap-3">
            <Link
              to="/setup"
              className="rounded-lg bg-white px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200"
            >
              Practice Again
            </Link>

            <Link
              to="/history"
              className="rounded-lg border border-white/[0.12] bg-zinc-950 px-6 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
            >
              View History
            </Link>

            <Link
              to="/"
              className="rounded-lg border border-white/[0.12] px-6 py-2.5 text-sm font-medium text-zinc-400 transition hover:border-white/25 hover:text-white"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>

      <Footer />

      <ByokModal
        open={byokOpen}
        onClose={() => setByokOpen(false)}
        reason={byokReason}
        onSaved={() => handleRetryEvaluation()}
      />
    </div>
  );
}
