import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import { roles } from "../Data/Roles.js";
import { difficulties } from "../Data/Difficulties.js";
import { fallbackQuestions } from "../Data/FallBackQuestions.js";
import { fallbackAnswers } from "../Data/FallBackAnswers.js";
import { useAuth } from "../Context/AuthContext.jsx";
import { useDebouncedValue } from "../Hooks/useDebouncedValue.js";
import {
  getBookmarks,
  getUserSettings,
  toggleBookmarkItem,
} from "../Services/UserDataStorage.js";

const roleToKey = {
  "Frontend Developer": "frontend",
  "Backend Developer": "backend",
  "Full Stack Developer": "fullstack",
  "React Developer": "react",
  "Java Developer": "java",
  "Python Developer": "python",
  "Data Analyst": "dataanalyst",
  "Data Scientist": "datascientist",
  "Machine Learning Engineer": "ml",
  "DevOps Engineer": "devops",
  "Cloud Engineer": "cloud",
  "Cybersecurity Analyst": "cybersecurity",
  "QA Engineer": "qa",
  "Business Analyst": "business",
  "Product Manager": "pm",
};

export default function QuestionBank() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedRole, setSelectedRole] = useState(
    () => getUserSettings().targetRole || roles[0]
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState("Medium");
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery, 250);
  const [revealed, setRevealed] = useState({});
  const [viewMode, setViewMode] = useState("all"); // "all" | "bookmarked"
  const [bookmarks, setBookmarks] = useState(() => getBookmarks());
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  // Custom SaaS Role Combobox state
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState("");
  const debouncedRoleFilter = useDebouncedValue(roleFilter, 150);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const roleKey = roleToKey[selectedRole] || "frontend";
  const diffKey = selectedDifficulty.toLowerCase();

  const items =
    viewMode === "bookmarked"
      ? bookmarks.map((b) => ({
          question: b.question,
          role: b.role,
          difficulty: b.difficulty,
          answer: b.suggestedAnswer || fallbackAnswers[b.question] || "",
        }))
      : (fallbackQuestions[roleKey]?.[diffKey] || []).map((q) => ({
          question: q,
          role: selectedRole,
          difficulty: selectedDifficulty,
          answer: fallbackAnswers[q] || "",
        }));

  const filteredQuestions = items.filter((item) =>
    item.question.toLowerCase().includes(debouncedSearch.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedQuestions = filteredQuestions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleToggleBookmark = (questionText) => {
    const updated = toggleBookmarkItem(
      {
        question: questionText,
        role: selectedRole,
        difficulty: selectedDifficulty,
        suggestedAnswer: fallbackAnswers[questionText] || "",
      },
      user?.id
    );
    setBookmarks(updated);
  };

  const handlePracticeBookmarked = () => {
    if (!bookmarks.length) return;
    navigate("/interview", {
      state: {
        role: "Bookmarked Review",
        difficulty: "Mixed",
        count: bookmarks.length,
        interviewType: "Review",
        customQuestions: bookmarks.map((b) => b.question),
      },
    });
  };

  const filteredRoles = roles.filter((r) =>
    r.toLowerCase().includes(debouncedRoleFilter.toLowerCase())
  );

  const toggleReveal = (index) => {
    setRevealed((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const allRevealed =
    filteredQuestions.length > 0 &&
    filteredQuestions.every((_, idx) => Boolean(revealed[idx]));

  const toggleRevealAll = () => {
    if (allRevealed) {
      setRevealed({});
    } else {
      const next = {};
      filteredQuestions.forEach((_, idx) => {
        next[idx] = true;
      });
      setRevealed(next);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight">
                Question Bank
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                Study curated questions and ideal answers across 15 tech &amp; product roles.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-lg border border-white/[0.1] bg-zinc-950 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("all");
                    setRevealed({});
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    viewMode === "all"
                      ? "bg-white text-black"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  All Roles
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("bookmarked");
                    setRevealed({});
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    viewMode === "bookmarked"
                      ? "bg-white text-black"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Bookmarked ({bookmarks.length})
                </button>
              </div>

              {viewMode === "bookmarked" && bookmarks.length > 0 ? (
                <button
                  type="button"
                  onClick={handlePracticeBookmarked}
                  className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black shadow-[0_0_20px_rgba(255,255,255,0.12)] transition hover:bg-zinc-200"
                >
                  Practice Bookmarked ({bookmarks.length}) →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    navigate("/setup", {
                      state: { preselectedRole: selectedRole },
                    })
                  }
                  className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black shadow-[0_0_20px_rgba(255,255,255,0.12)] transition hover:bg-zinc-200"
                >
                  Practice {selectedRole} →
                </button>
              )}
            </div>
          </div>

          {/* Filters */}
          <div className="mb-8 rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
            <div className="grid gap-5 md:grid-cols-3">
              {/* Custom Searchable Role Combobox */}
              <div className="relative" ref={dropdownRef}>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Role Track
                </label>

                <button
                  type="button"
                  onClick={() => setRoleMenuOpen((prev) => !prev)}
                  className={`flex w-full items-center justify-between rounded-xl border bg-black px-3.5 py-2.5 text-left text-sm transition ${
                    roleMenuOpen
                      ? "border-white/40 text-white"
                      : "border-white/[0.1] text-white hover:border-white/25"
                  }`}
                >
                  <span className="truncate font-medium">{selectedRole}</span>
                  <svg
                    className={`ml-2 h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                      roleMenuOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {roleMenuOpen && (
                  <div className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-xl border border-white/[0.12] bg-zinc-950/95 shadow-[0_20px_50px_rgba(0,0,0,0.9)] backdrop-blur-xl">
                    <div className="border-b border-white/[0.08] p-2">
                      <input
                        type="text"
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                        placeholder="Search role..."
                        autoFocus
                        className="w-full rounded-lg border border-white/[0.08] bg-black px-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-white/25"
                      />
                    </div>

                    <div className="max-h-60 overflow-y-auto p-1.5">
                      {filteredRoles.length === 0 ? (
                        <p className="px-3 py-2 text-xs text-zinc-500">
                          No matching roles
                        </p>
                      ) : (
                        filteredRoles.map((r) => {
                          const isSelected = r === selectedRole;
                          const rKey = roleToKey[r] || "frontend";
                          const count =
                            fallbackQuestions[rKey]?.[diffKey]?.length || 0;
                          return (
                            <button
                              key={r}
                              type="button"
                              onClick={() => {
                                setSelectedRole(r);
                                setRevealed({});
                                setRoleMenuOpen(false);
                                setRoleFilter("");
                              }}
                              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                                isSelected
                                  ? "bg-zinc-900 font-semibold text-white"
                                  : "text-zinc-400 hover:bg-zinc-900/60 hover:text-white"
                              }`}
                            >
                              <span className="truncate">{r}</span>
                              <span className="ml-2 flex items-center gap-2 font-mono text-[11px] text-zinc-500">
                                {count}Q
                                {isSelected && (
                                  <svg
                                    className="h-3.5 w-3.5 text-emerald-400"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2.5}
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M5 13l4 4L19 7"
                                    />
                                  </svg>
                                )}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Difficulty Segmented Control */}
              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Difficulty
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/[0.1] bg-black p-1">
                  {difficulties.map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => {
                        setSelectedDifficulty(diff);
                        setRevealed({});
                      }}
                      className={`rounded-lg py-1.5 text-xs font-medium transition ${
                        selectedDifficulty === diff
                          ? "bg-white text-black shadow-sm"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search */}
              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Search Questions
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by keyword..."
                  className="w-full rounded-xl border border-white/[0.1] bg-black px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                />
              </div>
            </div>
          </div>

          <div className="mb-4 flex items-center justify-between text-xs text-zinc-500">
            <span>
              {viewMode === "bookmarked" ? (
                <>
                  Showing {filteredQuestions.length} bookmarked{" "}
                  {filteredQuestions.length === 1 ? "question" : "questions"}
                </>
              ) : (
                <>
                  Showing {filteredQuestions.length} questions for{" "}
                  <span className="font-medium text-zinc-300">{selectedRole}</span> (
                  {selectedDifficulty})
                </>
              )}
            </span>

            {filteredQuestions.length > 0 && (
              <button
                type="button"
                onClick={toggleRevealAll}
                className="font-medium text-zinc-400 transition hover:text-white"
              >
                {allRevealed ? "Collapse All" : "Reveal All Answers"}
              </button>
            )}
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-10 text-center text-sm text-zinc-400">
              No matching questions found. Try clearing your search filter.
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedQuestions.map((item, idx) => {
                const index = (safePage - 1) * PAGE_SIZE + idx;
                const isOpen = Boolean(revealed[index]);
                const q = item.question;
                const answer = item.answer;
                return (
                  <div
                    key={`${q}-${index}`}
                    className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 transition hover:border-white/20"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 font-mono text-xs font-semibold text-zinc-500">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div>
                          {viewMode === "bookmarked" && (
                            <div className="mb-1.5 flex flex-wrap gap-1.5">
                              <span className="rounded border border-white/[0.08] bg-black px-2 py-0.5 text-[11px] text-zinc-300">
                                {item.role}
                              </span>
                              <span className="rounded border border-white/[0.08] bg-black px-2 py-0.5 text-[11px] text-zinc-500">
                                {item.difficulty}
                              </span>
                            </div>
                          )}
                          <h3 className="text-sm font-medium text-white sm:text-base">
                            {q}
                          </h3>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(q)}
                          title="Bookmark question"
                          className={`rounded-lg border p-2 transition ${
                            bookmarks.some((b) => b.question === q)
                              ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                              : "border-white/[0.1] bg-black text-zinc-400 hover:border-white/25 hover:text-white"
                          }`}
                        >
                          <svg
                            className="h-4 w-4"
                            fill={
                              bookmarks.some((b) => b.question === q)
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

                        <button
                          type="button"
                          onClick={() => toggleReveal(index)}
                          className="rounded-lg border border-white/[0.1] bg-black px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
                        >
                          {isOpen ? "Hide Answer" : "Reveal Answer"}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm leading-relaxed text-emerald-100">
                        {answer ||
                          "Suggested answer is not available for this question yet."}
                      </div>
                    )}
                  </div>
                );
              })}

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <span className="text-xs text-zinc-500">
                    Showing {(safePage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safePage * PAGE_SIZE, filteredQuestions.length)} of{" "}
                    {filteredQuestions.length} questions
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
