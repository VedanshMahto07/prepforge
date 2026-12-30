import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import ByokModal from "../Components/ByokModal.jsx";
import {
  generateFollowUp,
  generateQuestions,
  getQuestionHint,
} from "../Services/Gemini.js";
import { getQuestions } from "../Data/FallBackQuestions.js";
import {
  getBookmarks,
  toggleBookmarkItem,
} from "../Services/UserDataStorage.js";
import { useAuth } from "../Context/AuthContext.jsx";
import { runJavaScriptInSandbox } from "../Services/CodeRunner.js";

const codeLanguages = ["JavaScript", "TypeScript", "Python", "Java", "SQL"];

export default function Interview() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const state = location.state;
  const role = state?.role;
  const difficulty = state?.difficulty;
  const count = state?.count;
  const interviewType = state?.interviewType || "Technical";
  const companyTrack = state?.companyTrack || "Standard";
  const timerSeconds = state?.timerSeconds || 0;
  const focusArea = state?.focusArea || "";
  const resumeText = state?.resumeText || "";
  const customQuestions = state?.customQuestions || null;

  const hasCustomQuestions =
    Array.isArray(customQuestions) && customQuestions.length > 0;

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState(() =>
    hasCustomQuestions ? new Array(customQuestions.length).fill("") : []
  );
  const [questionTimes, setQuestionTimes] = useState(() =>
    hasCustomQuestions ? new Array(customQuestions.length).fill(0) : []
  );
  const [questions, setQuestions] = useState(() =>
    hasCustomQuestions ? customQuestions : []
  );
  const [loading, setLoading] = useState(!hasCustomQuestions);
  const [apiError, setApiError] = useState(false);
  const [demoLimitReached, setDemoLimitReached] = useState(false);
  const [byokOpen, setByokOpen] = useState(false);
  const [byokReason, setByokReason] = useState("");

  const isDemoOrByokError = (err) =>
    err?.code === "DEMO_LIMIT_REACHED" ||
    err?.code === "USER_KEY_INVALID" ||
    err?.status === 429;

  const [timeLeft, setTimeLeft] = useState(timerSeconds);

  // Voice input (STT)
  const [isListening, setIsListening] = useState(false);
  const [speechSupported] = useState(
    typeof window !== "undefined" &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
  const recognitionRef = useRef(null);

  // Text-to-Speech (TTS)
  const [ttsSupported] = useState(
    typeof window !== "undefined" && "speechSynthesis" in window
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);

  // Code Editor Mode
  const [answerMode, setAnswerMode] = useState("text"); // "text" | "code"
  const [codeLang, setCodeLang] = useState("JavaScript");
  const [codeOutputs, setCodeOutputs] = useState({});
  const [runningCode, setRunningCode] = useState(false);

  // Hint & Follow-up state
  const [hints, setHints] = useState({});
  const [loadingHint, setLoadingHint] = useState(false);
  const [followUps, setFollowUps] = useState({});
  const [followUpAnswers, setFollowUpAnswers] = useState({});
  const [loadingFollowUp, setLoadingFollowUp] = useState(false);

  // Bookmarks
  const [bookmarks, setBookmarks] = useState(() => getBookmarks());

  useEffect(() => {
    if (!state || hasCustomQuestions) return;

    async function loadQuestions() {
      try {
        const generatedQuestions = await generateQuestions(
          role,
          difficulty,
          count,
          interviewType,
          focusArea,
          companyTrack,
          resumeText
        );
        setQuestions(generatedQuestions);
        setAnswers(new Array(generatedQuestions.length).fill(""));
        setQuestionTimes(new Array(generatedQuestions.length).fill(0));
      } catch (error) {
        console.error(error);
        setApiError(true);
        if (isDemoOrByokError(error)) {
          setDemoLimitReached(true);
          setByokReason(error.message || "");
          setByokOpen(true);
        }
        const fallback = getQuestions(role, difficulty, count);
        setQuestions(fallback);
        setAnswers(new Array(fallback.length).fill(""));
        setQuestionTimes(new Array(fallback.length).fill(0));
      } finally {
        setLoading(false);
      }
    }

    loadQuestions();
  }, [
    state,
    hasCustomQuestions,
    role,
    difficulty,
    count,
    interviewType,
    focusArea,
    companyTrack,
    resumeText,
  ]);

  // Track elapsed time invested on the active question
  useEffect(() => {
    if (loading || !questions.length) return;

    const interval = setInterval(() => {
      setQuestionTimes((prev) => {
        const copy = [...prev];
        copy[currentQuestion] = (copy[currentQuestion] || 0) + 1;
        return copy;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [loading, questions.length, currentQuestion]);

  useEffect(() => {
    if (!timerSeconds || loading || !questions.length || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [timerSeconds, loading, questions.length, timeLeft]);

  // Auto-speak question when enabled
  useEffect(() => {
    if (!autoSpeak || !ttsSupported || loading || !questions[currentQuestion]) {
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(questions[currentQuestion]);
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utter);

    return () => {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    };
  }, [autoSpeak, ttsSupported, loading, questions, currentQuestion]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentQuestion]);

  if (!state) {
    return <Navigate to="/setup" replace />;
  }

  const currentAnswer = answers[currentQuestion] || "";
  const activeQuestionText = questions[currentQuestion] || "";
  const isBookmarked = bookmarks.some((b) => b.question === activeQuestionText);

  const updateCurrentAnswer = (value) => {
    setAnswers((prev) => {
      const copy = [...prev];
      copy[currentQuestion] = value;
      return copy;
    });
  };

  const toggleSpeakQuestion = () => {
    if (!ttsSupported) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(activeQuestionText);
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      if (transcript.trim()) {
        setAnswers((prev) => {
          const copy = [...prev];
          const existing = copy[currentQuestion] || "";
          copy[currentQuestion] = existing
            ? `${existing.trim()} ${transcript.trim()}`
            : transcript.trim();
          return copy;
        });
      }
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const handleGetHint = async () => {
    if (hints[currentQuestion] || loadingHint) return;
    setLoadingHint(true);
    try {
      const hintText = await getQuestionHint(
        role,
        difficulty,
        activeQuestionText
      );
      setHints((prev) => ({ ...prev, [currentQuestion]: hintText }));
    } catch (error) {
      if (isDemoOrByokError(error)) {
        setDemoLimitReached(true);
        setByokReason(error.message || "");
        setByokOpen(true);
      }
      setHints((prev) => ({
        ...prev,
        [currentQuestion]:
          "Break the problem into core concepts, explain trade-offs, and give a concrete real-world example.",
      }));
    } finally {
      setLoadingHint(false);
    }
  };

  const handleGenerateFollowUp = async () => {
    if (!currentAnswer.trim() || loadingFollowUp || followUps[currentQuestion]) {
      return;
    }
    setLoadingFollowUp(true);
    try {
      const q = await generateFollowUp(
        role,
        difficulty,
        activeQuestionText,
        currentAnswer
      );
      setFollowUps((prev) => ({ ...prev, [currentQuestion]: q }));
    } catch (error) {
      if (isDemoOrByokError(error)) {
        setDemoLimitReached(true);
        setByokReason(error.message || "");
        setByokOpen(true);
      }
      setFollowUps((prev) => ({
        ...prev,
        [currentQuestion]:
          "What edge cases or performance trade-offs would you consider if this scaled 10x in production?",
      }));
    } finally {
      setLoadingFollowUp(false);
    }
  };

  const handleRunCode = async () => {
    if (runningCode || codeLang !== "JavaScript") return;
    setRunningCode(true);
    const result = await runJavaScriptInSandbox(currentAnswer);
    setCodeOutputs((prev) => ({ ...prev, [currentQuestion]: result }));
    setRunningCode(false);
  };

  const handleToggleBookmark = () => {
    const updated = toggleBookmarkItem(
      {
        question: activeQuestionText,
        role,
        difficulty,
      },
      user?.id
    );
    setBookmarks(updated);
  };

  const stopAudioAndVoice = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    if (ttsSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const handleFinish = (finalAnswers) => {
    stopAudioAndVoice();
    // Combine primary answer with any code output & follow-up answer for evaluation
    const mergedAnswers = finalAnswers.map((ans, idx) => {
      const exec = codeOutputs[idx];
      const execNote = exec
        ? `\n\n[JS Sandbox Output (${exec.durationMs}ms)]: ${
            exec.ok ? exec.logs.join(" | ") || "(no console output)" : exec.error
          }`
        : "";
      const fuQ = followUps[idx];
      const fuA = followUpAnswers[idx]?.trim();
      if (fuQ && fuA) {
        return `${ans}${execNote}\n\n[Follow-up: ${fuQ}]\n${fuA}`;
      }
      return `${ans}${execNote}`;
    });

    navigate("/result", {
      state: {
        sessionId: `${Date.now()}`,
        role,
        difficulty,
        interviewType,
        questions,
        answers: mergedAnswers,
        questionTimes,
        isFallback: apiError,
        createdAt: new Date().toISOString(),
      },
    });
  };

  const handleNextOrFinish = () => {
    stopAudioAndVoice();
    if (currentQuestion === questions.length - 1) {
      handleFinish(answers);
      return;
    }
    setTimeLeft(timerSeconds);
    setCurrentQuestion((prev) => prev + 1);
  };

  const handleSkip = () => {
    stopAudioAndVoice();
    const updated = [...answers];
    if (!updated[currentQuestion]?.trim()) {
      updated[currentQuestion] = "";
      setAnswers(updated);
    }
    if (currentQuestion === questions.length - 1) {
      handleFinish(updated);
      return;
    }
    setTimeLeft(timerSeconds);
    setCurrentQuestion((prev) => prev + 1);
  };

  const handlePrevious = () => {
    if (currentQuestion === 0) return;
    stopAudioAndVoice();
    setTimeLeft(timerSeconds);
    setCurrentQuestion((prev) => prev - 1);
  };

  const formatTime = (sec) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins}:${rem < 10 ? "0" : ""}${rem}`;
  };

  const wordCount = currentAnswer.trim()
    ? currentAnswer.trim().split(/\s+/).length
    : 0;

  const progress =
    questions.length > 0
      ? ((currentQuestion + 1) / questions.length) * 100
      : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-black px-6 text-center text-white">
        <div className="mb-4 h-9 w-9 animate-spin rounded-full border-2 border-zinc-800 border-t-white" />
        <h1 className="text-xl font-semibold tracking-tight">
          Generating Interview Questions...
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Preparing {count} {difficulty.toLowerCase()} {interviewType.toLowerCase()} questions for {role}
        </p>
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black text-zinc-400">
        No questions available.
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-4xl">
          {/* Top Metadata & Progress */}
          <div className="mb-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-400">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-white/[0.1] bg-zinc-950 px-2.5 py-1 text-xs font-medium text-white">
                  {role}
                </span>
                <span className="rounded-md border border-white/[0.08] bg-zinc-950 px-2.5 py-1 text-xs text-zinc-400">
                  {companyTrack}
                </span>
                <span className="rounded-md border border-white/[0.08] bg-zinc-950 px-2.5 py-1 text-xs text-zinc-400">
                  {difficulty}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span
                  title="Time invested on this question"
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-zinc-950 px-2.5 py-1 font-mono text-xs font-medium text-zinc-200"
                >
                  <svg
                    className="h-3.5 w-3.5 text-indigo-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  {formatTime(questionTimes[currentQuestion] || 0)}
                </span>

                {timerSeconds > 0 && (
                  <span
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs font-medium ${
                      timeLeft === 0
                        ? "border-red-500/40 bg-red-500/15 text-red-300"
                        : timeLeft <= 30
                        ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                        : "border-white/[0.1] bg-zinc-950 text-emerald-400"
                    }`}
                  >
                    {timeLeft === 0 ? "Time's Up" : `Left ${formatTime(timeLeft)}`}
                  </span>
                )}

                <span className="text-xs font-medium text-zinc-400">
                  Q{currentQuestion + 1}/{questions.length} ({Math.round(progress)}%)
                </span>
              </div>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-zinc-900">
              <div
                className="h-full bg-white transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {apiError && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-sm text-amber-200">
              <span>
                {demoLimitReached
                  ? "Free demo limit reached. Sign in and add your own free Gemini API key to unlock AI questions, hints, and evaluations."
                  : "AI quota limit reached. Using curated interview questions for this session."}
              </span>
              {demoLimitReached && (
                <button
                  type="button"
                  onClick={() => setByokOpen(true)}
                  className="shrink-0 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-zinc-200"
                >
                  Sign In & Add Key →
                </button>
              )}
            </div>
          )}

          {/* Question Card */}
          <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-4 sm:p-8">
            <div className="mb-5 flex items-start justify-between gap-4">
              <h2 className="text-xl font-semibold leading-snug text-white sm:text-2xl">
                {activeQuestionText}
              </h2>

              <button
                type="button"
                onClick={handleToggleBookmark}
                title={isBookmarked ? "Remove bookmark" : "Bookmark question"}
                className={`shrink-0 rounded-lg border px-2.5 py-2 transition ${
                  isBookmarked
                    ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                    : "border-white/[0.1] bg-black text-zinc-400 hover:border-white/25 hover:text-white"
                }`}
              >
                <svg
                  className="h-4 w-4"
                  fill={isBookmarked ? "currentColor" : "none"}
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

            {/* Toolbar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      isListening
                        ? "border-red-500/50 bg-red-500/15 text-red-300"
                        : "border-white/[0.1] bg-black text-zinc-300 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isListening ? "animate-ping bg-red-400" : "bg-emerald-400"
                      }`}
                    />
                    {isListening ? "Stop Mic" : "Speak"}
                  </button>
                )}

                {ttsSupported && (
                  <>
                    <button
                      type="button"
                      onClick={toggleSpeakQuestion}
                      className="rounded-lg border border-white/[0.1] bg-black px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
                    >
                      {isSpeaking ? "Stop Audio" : "Read Aloud"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setAutoSpeak((prev) => !prev)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        autoSpeak
                          ? "border-indigo-400/40 bg-indigo-400/10 text-indigo-300"
                          : "border-white/[0.1] bg-black text-zinc-400 hover:text-white"
                      }`}
                    >
                      Auto-Read: {autoSpeak ? "On" : "Off"}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleGetHint}
                  disabled={loadingHint}
                  className="rounded-lg border border-white/[0.1] bg-black px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white disabled:opacity-50"
                >
                  {loadingHint ? "Thinking..." : "Hint"}
                </button>

                <button
                  type="button"
                  onClick={handleGenerateFollowUp}
                  disabled={!currentAnswer.trim() || loadingFollowUp || Boolean(followUps[currentQuestion])}
                  className="rounded-lg border border-white/[0.1] bg-black px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white disabled:opacity-40"
                >
                  {loadingFollowUp ? "Generating..." : "AI Follow-Up"}
                </button>
              </div>

              {/* Text vs Code Mode Switch */}
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-white/[0.1] bg-black p-0.5">
                  <button
                    type="button"
                    onClick={() => setAnswerMode("text")}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      answerMode === "text"
                        ? "bg-white text-black"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnswerMode("code")}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      answerMode === "code"
                        ? "bg-white text-black"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Code
                  </button>
                </div>

                {answerMode === "code" && (
                  <>
                    <select
                      value={codeLang}
                      onChange={(e) => setCodeLang(e.target.value)}
                      className="rounded-lg border border-white/[0.1] bg-black px-2.5 py-1 text-xs text-zinc-300 outline-none"
                    >
                      {codeLanguages.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                    {codeLang === "JavaScript" ? (
                      <button
                        type="button"
                        onClick={handleRunCode}
                        disabled={runningCode || !currentAnswer.trim()}
                        className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:border-emerald-400/50 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {runningCode ? "Running..." : "▶ Run JS"}
                      </button>
                    ) : (
                      <span className="rounded-lg border border-white/[0.08] bg-zinc-950 px-2.5 py-1 text-[11px] text-zinc-400">
                        AI-evaluated (live run: JS)
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>

            {hints[currentQuestion] && (
              <div className="mb-4 rounded-xl border border-white/[0.12] bg-zinc-900 p-4 text-sm text-zinc-200">
                <span className="font-semibold text-white">Hint: </span>
                {hints[currentQuestion]}
              </div>
            )}

            <textarea
              value={currentAnswer}
              onChange={(e) => updateCurrentAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (answerMode === "code" && e.key === "Tab") {
                  e.preventDefault();
                  const start = e.target.selectionStart;
                  const end = e.target.selectionEnd;
                  const next =
                    currentAnswer.substring(0, start) +
                    "  " +
                    currentAnswer.substring(end);
                  updateCurrentAnswer(next);
                  setTimeout(() => {
                    e.target.selectionStart = e.target.selectionEnd = start + 2;
                  }, 0);
                  return;
                }
                if (e.ctrlKey && e.key === "Enter" && currentAnswer.trim()) {
                  handleNextOrFinish();
                }
              }}
              placeholder={
                answerMode === "code"
                  ? `// Write your ${codeLang} solution here...`
                  : "Type or speak your answer here..."
              }
              className={`min-h-[210px] w-full rounded-xl border border-white/[0.1] bg-black p-4 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30 ${
                answerMode === "code" ? "font-mono leading-relaxed" : ""
              }`}
            />

            <div className="mt-2 flex justify-end text-xs text-zinc-500">
              {wordCount} {wordCount === 1 ? "word" : "words"} • Ctrl+Enter for next
            </div>

            {answerMode === "code" && codeOutputs[currentQuestion] && (
              <div className="mt-4 rounded-xl border border-white/[0.08] bg-black p-4 font-mono text-xs">
                <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-500">
                  <span>Sandbox Console ({codeLang})</span>
                  <span
                    className={
                      codeOutputs[currentQuestion].ok
                        ? "text-emerald-400"
                        : "text-red-400"
                    }
                  >
                    {codeOutputs[currentQuestion].ok
                      ? `Executed in ${codeOutputs[currentQuestion].durationMs}ms`
                      : "Runtime Error"}
                  </span>
                </div>
                {codeOutputs[currentQuestion].logs?.length > 0 && (
                  <pre className="whitespace-pre-wrap text-zinc-200">
                    {codeOutputs[currentQuestion].logs.join("\n")}
                  </pre>
                )}
                {codeOutputs[currentQuestion].error && (
                  <pre className="mt-1 whitespace-pre-wrap text-red-400">
                    {codeOutputs[currentQuestion].error}
                  </pre>
                )}
                {codeOutputs[currentQuestion].ok &&
                  codeOutputs[currentQuestion].logs?.length === 0 && (
                    <span className="text-zinc-500">
                      (No console output. Use console.log(...) to inspect values.)
                    </span>
                  )}
              </div>
            )}

            {/* AI Follow-Up Box */}
            {followUps[currentQuestion] && (
              <div className="mt-5 rounded-xl border border-indigo-400/25 bg-indigo-500/[0.05] p-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-indigo-300">
                  Interviewer Follow-Up
                </p>
                <p className="mt-1.5 text-sm font-medium text-white">
                  {followUps[currentQuestion]}
                </p>
                <textarea
                  value={followUpAnswers[currentQuestion] || ""}
                  onChange={(e) =>
                    setFollowUpAnswers((prev) => ({
                      ...prev,
                      [currentQuestion]: e.target.value,
                    }))
                  }
                  placeholder="Answer the follow-up question..."
                  rows={3}
                  className="mt-3 w-full rounded-lg border border-white/[0.1] bg-black p-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                />
              </div>
            )}

            {/* Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrevious}
                  disabled={currentQuestion === 0}
                  className="rounded-lg border border-white/[0.1] px-4 py-2 text-sm font-medium text-zinc-300 transition hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Previous
                </button>

                <button
                  type="button"
                  onClick={handleSkip}
                  className="rounded-lg border border-white/[0.1] px-4 py-2 text-sm font-medium text-zinc-400 transition hover:border-white/25 hover:text-white"
                >
                  Skip
                </button>
              </div>

              <button
                type="button"
                onClick={handleNextOrFinish}
                disabled={!currentAnswer.trim()}
                className="rounded-lg bg-white px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {currentQuestion === questions.length - 1
                  ? "Finish Interview"
                  : "Next Question →"}
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      <ByokModal
        open={byokOpen}
        onClose={() => setByokOpen(false)}
        reason={byokReason}
        onSaved={() => {
          setDemoLimitReached(false);
          setApiError(false);
        }}
      />
    </div>
  );
}
