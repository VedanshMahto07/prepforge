import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import { useAuth } from "../Context/AuthContext.jsx";
import { useDebouncedValue } from "../Hooks/useDebouncedValue.js";
import {
  clearHistoryWithSync,
  deleteSessionWithSync,
  fetchUserHistory,
  getInterviewHistory,
} from "../Services/HistoryStorage.js";

const difficultyFilters = ["All", "Easy", "Medium", "Hard"];
const PAGE_SIZE = 10;

export default function History() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sessions, setSessions] = useState(() => getInterviewHistory());
  const [loadingCloud, setLoadingCloud] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery, 250);
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest"); // "newest" | "highest" | "lowest"
  const [currentPage, setCurrentPage] = useState(1);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user?.id) return;

    async function loadCloudHistory() {
      setLoadingCloud(true);
      const data = await fetchUserHistory(user.id);
      if (active) {
        setSessions(data);
        setLoadingCloud(false);
      }
    }

    loadCloudHistory();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const scoredSessions = useMemo(
    () => sessions.filter((s) => typeof s.overallScore === "number"),
    [sessions]
  );

  const avgScore = scoredSessions.length
    ? Math.round(
        scoredSessions.reduce((acc, s) => acc + s.overallScore, 0) /
          scoredSessions.length
      )
    : null;

  const totalQuestions = sessions.reduce(
    (acc, s) => acc + (s.questions?.length || 0),
    0
  );

  const bestScore = scoredSessions.length
    ? Math.max(...scoredSessions.map((s) => s.overallScore))
    : null;

  const filteredSessions = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const list = sessions.filter((s) => {
      const matchesDiff =
        difficultyFilter === "All" ||
        (s.difficulty || "").toLowerCase() === difficultyFilter.toLowerCase();
      const matchesSearch =
        !query ||
        (s.role || "").toLowerCase().includes(query) ||
        (s.interviewType || "").toLowerCase().includes(query);
      return matchesDiff && matchesSearch;
    });

    if (sortBy === "highest") {
      return [...list].sort(
        (a, b) => (b.overallScore ?? -1) - (a.overallScore ?? -1)
      );
    }
    if (sortBy === "lowest") {
      return [...list].sort(
        (a, b) => (a.overallScore ?? 999) - (b.overallScore ?? 999)
      );
    }
    return [...list].sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
  }, [sessions, debouncedSearch, difficultyFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSessions = useMemo(
    () =>
      filteredSessions.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE
      ),
    [filteredSessions, safePage]
  );

  const handleDelete = async (id) => {
    const updated = await deleteSessionWithSync(id, user?.id);
    setSessions(updated);
  };

  const handleClearAll = async () => {
    const updated = await clearHistoryWithSync(user?.id);
    setSessions(updated);
    setConfirmClear(false);
  };

  const handleViewReport = (session) => {
    navigate("/result", {
      state: {
        sessionId: session.id,
        role: session.role,
        difficulty: session.difficulty,
        interviewType: session.interviewType || "Technical",
        questions: session.questions,
        answers: session.answers,
        isFallback: session.isFallback,
        savedAnalysis: session.analysis || null,
        createdAt: session.createdAt,
      },
    });
  };

  const formatDate = (iso) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Recent";
    }
  };

  const getScoreStroke = (score) => {
    if (typeof score !== "number") return "#3f3f46";
    if (score >= 75) return "#34d399";
    if (score >= 45) return "#fbbf24";
    return "#f87171";
  };

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Interview History
              </h1>
              <p className="mt-1.5 text-sm text-zinc-400">
                Review past mock interviews, compare skill scores, and revisit reports.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {sessions.length > 0 &&
                (confirmClear ? (
                  <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5">
                    <span className="text-xs text-red-200">Clear all?</span>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="rounded bg-red-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-600"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="text-xs text-zinc-300 hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="rounded-lg border border-white/[0.1] bg-zinc-950 px-4 py-2 text-xs font-medium text-zinc-400 transition hover:border-red-500/40 hover:text-red-300"
                  >
                    Clear All
                  </button>
                ))}

              <Link
                to="/setup"
                className="rounded-lg bg-white px-5 py-2 text-xs font-semibold text-black shadow-[0_0_20px_rgba(255,255,255,0.12)] transition hover:bg-zinc-200"
              >
                New Interview →
              </Link>
            </div>
          </div>

          {/* KPI Summary */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              <p className="text-xs uppercase tracking-wider text-zinc-500">
                Total Sessions
              </p>
              <p className="mt-2 font-mono text-3xl font-bold text-white">
                {sessions.length}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              <p className="text-xs uppercase tracking-wider text-zinc-500">
                Average Score
              </p>
              <p className="mt-2 font-mono text-3xl font-bold text-white">
                {avgScore !== null ? `${avgScore}/100` : "—"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              <p className="text-xs uppercase tracking-wider text-zinc-500">
                Best Score
              </p>
              <p className="mt-2 font-mono text-3xl font-bold text-emerald-400">
                {bestScore !== null ? `${bestScore}/100` : "—"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              <p className="text-xs uppercase tracking-wider text-zinc-500">
                Questions Practiced
              </p>
              <p className="mt-2 font-mono text-3xl font-bold text-white">
                {totalQuestions}
              </p>
            </div>
          </div>

          {/* Filter & Search Toolbar */}
          {sessions.length > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-zinc-950 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] md:flex-row md:items-center md:justify-between">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by role or interview style..."
                className="w-full rounded-xl border border-white/[0.1] bg-black px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30 md:w-72"
              />

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-xl border border-white/[0.1] bg-black p-1">
                  {difficultyFilters.map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDifficultyFilter(diff)}
                      className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                        difficultyFilter === diff
                          ? "bg-white text-black"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-xl border border-white/[0.1] bg-black px-3 py-2 text-xs text-zinc-300 outline-none focus:border-white/30"
                >
                  <option value="newest">Newest First</option>
                  <option value="highest">Highest Score</option>
                  <option value="lowest">Lowest Score</option>
                </select>
              </div>
            </div>
          )}

          {/* Sessions List */}
          {loadingCloud ? (
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-10 text-center text-sm text-zinc-400">
              Loading your interview history...
            </div>
          ) : sessions.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-12 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              <h2 className="text-lg font-semibold text-white">
                No interviews recorded yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
                Complete a mock interview to save your answers, AI feedback, and
                scores here.
              </p>
              <Link
                to="/setup"
                className="mt-6 inline-block rounded-lg bg-white px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200"
              >
                Start Your First Interview →
              </Link>
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-10 text-center text-sm text-zinc-400">
              No sessions match your current filters.
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedSessions.map((session) => (
                <div
                  key={session.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-zinc-950 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] transition hover:border-white/20 sm:flex-row sm:items-center"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-white">
                        {session.role}
                      </h3>
                      <span className="rounded-md border border-white/[0.08] bg-black px-2 py-0.5 text-[11px] text-zinc-300">
                        {session.interviewType || "Technical"}
                      </span>
                      <span className="rounded-md border border-white/[0.08] bg-black px-2 py-0.5 text-[11px] text-zinc-400">
                        {session.difficulty}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                      <span className="font-mono">
                        {formatDate(session.createdAt)}
                      </span>
                      <span>{session.questions?.length || 0} questions</span>
                      {session.analysis && (
                        <span className="font-mono text-zinc-400">
                          Tech {session.analysis.technicalKnowledge}/10 • Comm{" "}
                          {session.analysis.communication}/10 • Problem{" "}
                          {session.analysis.problemSolving}/10
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {typeof session.overallScore === "number" ? (
                      <div className="flex items-center gap-2.5 pr-1">
                        <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36">
                          <circle
                            cx="18"
                            cy="18"
                            r="14"
                            fill="none"
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth="3"
                          />
                          <circle
                            cx="18"
                            cy="18"
                            r="14"
                            fill="none"
                            stroke={getScoreStroke(session.overallScore)}
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeDasharray={87.96}
                            strokeDashoffset={
                              87.96 - (session.overallScore / 100) * 87.96
                            }
                          />
                        </svg>
                        <div className="leading-tight">
                          <span className="font-mono text-sm font-bold text-white">
                            {session.overallScore}
                          </span>
                          <span className="font-mono text-[11px] text-zinc-500">
                            /100
                          </span>
                        </div>
                      </div>
                    ) : (
                      <span className="font-mono text-xs text-zinc-500">
                        Unscored
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        navigate("/setup", {
                          state: { preselectedRole: session.role },
                        })
                      }
                      className="rounded-lg border border-white/[0.1] bg-black px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
                    >
                      Retake
                    </button>

                    <button
                      type="button"
                      onClick={() => handleViewReport(session)}
                      className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-zinc-200"
                    >
                      View Report
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(session.id)}
                      aria-label="Delete session"
                      title="Delete session"
                      className="rounded-lg border border-white/[0.08] bg-black p-1.5 text-zinc-500 transition hover:border-red-500/40 hover:text-red-300"
                    >
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.75}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <span className="text-xs text-zinc-500">
                    Showing {(safePage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safePage * PAGE_SIZE, filteredSessions.length)} of{" "}
                    {filteredSessions.length} sessions
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={safePage <= 1}
                      className="rounded-lg border border-white/[0.1] bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      ← Prev
                    </button>
                    <span className="font-mono text-xs text-zinc-400">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={safePage >= totalPages}
                      className="rounded-lg border border-white/[0.1] bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
