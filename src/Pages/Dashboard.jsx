import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import { useAuth } from "../Context/AuthContext.jsx";
import {
  fetchUserHistory,
  getInterviewHistory,
} from "../Services/HistoryStorage.js";
import {
  getBookmarks,
  getUserSettings,
  getWeakSpots,
  removeWeakSpot,
} from "../Services/UserDataStorage.js";
import { fetchByokStatus } from "../Services/Gemini.js";

function toDateKey(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sessions, setSessions] = useState(() => getInterviewHistory());
  const [loading, setLoading] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [hoveredDay, setHoveredDay] = useState(null);
  const [settings] = useState(() => getUserSettings());
  const [bookmarks] = useState(() => getBookmarks());
  const [weakSpots, setWeakSpots] = useState(() => getWeakSpots());
  const [nowTs] = useState(() => Date.now());
  const [hasByokKey, setHasByokKey] = useState(true);

  useEffect(() => {
    let active = true;
    if (!user?.id) return;

    async function load() {
      setLoading(true);
      const [data, keyStatus] = await Promise.all([
        fetchUserHistory(user.id),
        fetchByokStatus(),
      ]);
      if (active) {
        setSessions(data);
        setHasByokKey(Boolean(keyStatus?.hasKey));
        setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "Guest User";

  const avatarUrl =
    user?.user_metadata?.avatar_url || user?.user_metadata?.picture || "";

  const provider =
    user?.app_metadata?.provider === "google" ? "Google" : "Email";

  const formatDateTime = (iso) => {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };

  const formatShortDate = (iso) => {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "—";
    }
  };

  const analytics = useMemo(() => {
    const scored = sessions.filter((s) => typeof s.overallScore === "number");
    const avgScore = scored.length
      ? Math.round(
          scored.reduce((acc, s) => acc + s.overallScore, 0) / scored.length
        )
      : null;
    const bestScore = scored.length
      ? Math.max(...scored.map((s) => s.overallScore))
      : null;
    const latestScore = scored.length ? scored[0].overallScore : null;
    const totalQuestions = sessions.reduce(
      (acc, s) => acc + (s.questions?.length || 0),
      0
    );

    const withSkills = scored.filter((s) => s.analysis);
    const avgSkill = (key) => {
      const vals = withSkills
        .map((s) => Number(s.analysis?.[key]))
        .filter((v) => !Number.isNaN(v));
      if (!vals.length) return null;
      return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
    };

    // Recent scored trend (up to 10 sessions, oldest -> newest)
    const trend = [...scored].slice(0, 10).reverse();

    // Recent AI strengths & areas to improve
    const recentStrengths = [];
    const recentWeaknesses = [];
    withSkills.slice(0, 3).forEach((s) => {
      (s.analysis?.strengths || []).slice(0, 2).forEach((item) => {
        if (!recentStrengths.includes(item)) recentStrengths.push(item);
      });
      (s.analysis?.weaknesses || []).slice(0, 2).forEach((item) => {
        if (!recentWeaknesses.includes(item)) recentWeaknesses.push(item);
      });
    });

    // Role breakdown
    const roleMap = {};
    sessions.forEach((s) => {
      if (!s.role) return;
      if (!roleMap[s.role]) {
        roleMap[s.role] = { role: s.role, count: 0, scores: [] };
      }
      roleMap[s.role].count += 1;
      if (typeof s.overallScore === "number") {
        roleMap[s.role].scores.push(s.overallScore);
      }
    });
    const topRoles = Object.values(roleMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 4)
      .map((r) => ({
        role: r.role,
        count: r.count,
        avg: r.scores.length
          ? Math.round(r.scores.reduce((a, b) => a + b, 0) / r.scores.length)
          : null,
      }));

    // GitHub-style 28-week calendar-aligned activity heatmap (Sun -> Sat)
    const dayCounts = {};
    sessions.forEach((s) => {
      const key = toDateKey(s.createdAt);
      if (key) dayCounts[key] = (dayCounts[key] || 0) + 1;
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const totalWeeks = 28;

    // Align end of grid to the Saturday of the current week
    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + (6 - today.getDay()));

    const start = new Date(endOfWeek);
    start.setDate(endOfWeek.getDate() - (totalWeeks * 7 - 1));

    const weeks = [];
    const monthLabels = [];
    let lastMonth = -1;

    for (let w = 0; w < totalWeeks; w++) {
      const days = [];
      for (let d = 0; d < 7; d++) {
        const cellDate = new Date(start);
        cellDate.setDate(start.getDate() + w * 7 + d);
        const key = toDateKey(cellDate);
        const isFuture = cellDate > today;

        if (d === 0) {
          const m = cellDate.getMonth();
          if (m !== lastMonth) {
            monthLabels.push({
              weekIndex: w,
              label: cellDate.toLocaleDateString(undefined, { month: "short" }),
            });
            lastMonth = m;
          }
        }

        days.push({
          key,
          isFuture,
          count: isFuture ? 0 : dayCounts[key] || 0,
          label: cellDate.toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        });
      }
      weeks.push(days);
    }

    let streak = 0;
    const cursor = new Date(today);
    while (true) {
      const key = toDateKey(cursor);
      if (dayCounts[key]) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    const activeDays = Object.keys(dayCounts).length;

    // Sessions in the last 7 days for Weekly Goal
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 6);
    const weeklySessions = sessions.filter((s) => {
      const d = new Date(s.createdAt);
      return !Number.isNaN(d.getTime()) && d >= weekAgo;
    }).length;

    // Pillar readiness across interview styles
    const pillars = ["Technical", "Behavioral (STAR)", "System Design", "Mixed"].map(
      (style) => {
        const matching = scored.filter(
          (s) => (s.interviewType || "Technical") === style
        );
        const avg = matching.length
          ? Math.round(
              matching.reduce((acc, s) => acc + s.overallScore, 0) /
                matching.length
            )
          : null;
        return { style, count: matching.length, avg };
      }
    );

    const readinessTier =
      avgScore === null
        ? "Not Assessed"
        : avgScore >= 80
        ? "Interview Ready"
        : avgScore >= 60
        ? "Building Momentum"
        : "Needs Practice";

    return {
      scoredCount: scored.length,
      avgScore,
      bestScore,
      latestScore,
      totalQuestions,
      techAvg: avgSkill("technicalKnowledge"),
      commAvg: avgSkill("communication"),
      probAvg: avgSkill("problemSolving"),
      trend,
      recentStrengths: recentStrengths.slice(0, 4),
      recentWeaknesses: recentWeaknesses.slice(0, 4),
      topRoles,
      weeks,
      monthLabels,
      streak,
      activeDays,
      weeklySessions,
      pillars,
      readinessTier,
    };
  }, [sessions]);

  const getCellColor = (count) => {
    if (count === 0) return "bg-zinc-900/90 border-white/[0.04]";
    if (count === 1) return "bg-emerald-900/80 border-emerald-700/50";
    if (count === 2) return "bg-emerald-600/85 border-emerald-500/60";
    return "bg-emerald-400 border-emerald-300";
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

  // SVG circular gauge math
  const gaugeRadius = 42;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugePercent = analytics.avgScore ?? 0;
  const gaugeOffset =
    gaugeCircumference - (gaugePercent / 100) * gaugeCircumference;

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Profile & Performance Hero Header */}
          <section className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-zinc-950/90 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
            <div className="pointer-events-none absolute -top-24 right-0 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="flex items-center gap-4">
                {user && avatarUrl && !avatarError ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="h-16 w-16 rounded-full object-cover ring-2 ring-white/15"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/[0.12] bg-zinc-900 text-xl font-semibold text-white">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-semibold tracking-tight text-white">
                      {displayName}
                    </h1>
                    {user && (
                      <span className="rounded-md border border-white/[0.1] bg-black px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-300">
                        {provider}
                      </span>
                    )}
                  </div>

                  {user ? (
                    <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-400">
                      <span>{user.email}</span>
                      <span>
                        Last sign-in:{" "}
                        <strong className="font-medium text-zinc-200">
                          {formatDateTime(user.last_sign_in_at)}
                        </strong>
                      </span>
                      <span>
                        Member since:{" "}
                        <strong className="font-medium text-zinc-200">
                          {formatShortDate(user.created_at)}
                        </strong>
                      </span>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-zinc-400">
                      Sign in to sync your interview scores and view login activity.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!user && (
                  <Link
                    to="/auth"
                    className="rounded-lg border border-white/[0.12] bg-black px-4 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
                  >
                    Sign In
                  </Link>
                )}
                <Link
                  to="/setup"
                  className="rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-black shadow-[0_0_20px_rgba(255,255,255,0.12)] transition hover:bg-zinc-200"
                >
                  New Interview →
                </Link>
              </div>
            </div>
          </section>

          {/* Optional BYOK Setup Banner for Signed-In Users Without a Key */}
          {user && !hasByokKey && !loading && (
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-indigo-400/25 bg-indigo-500/[0.06] px-5 py-4 sm:flex-row sm:items-center">
              <p className="text-xs text-zinc-300">
                <strong className="text-white">Free demo quota active.</strong>{" "}
                Connect your own free Google Gemini API key for unlimited mock interviews, ATS scans, and Mentor chats.
              </p>
              <Link
                to="/settings?tab=api-key"
                className="shrink-0 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
              >
                Add Gemini Key →
              </Link>
            </div>
          )}

          {/* Top Analytics Row: Average Score Gauge + KPI Grid */}
          <section className="grid gap-4 lg:grid-cols-12">
            {/* Circular AI Score Gauge */}
            <div className="flex items-center gap-6 rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] lg:col-span-4">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={gaugeRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.07)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={gaugeRadius}
                    fill="none"
                    stroke="url(#dash-score-grad)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={gaugeCircumference}
                    strokeDashoffset={
                      analytics.avgScore !== null ? gaugeOffset : gaugeCircumference
                    }
                  />
                  <defs>
                    <linearGradient id="dash-score-grad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#818cf8" />
                      <stop offset="100%" stopColor="#34d399" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute text-center">
                  <span className="font-mono text-xl font-bold text-white">
                    {analytics.avgScore !== null ? analytics.avgScore : "—"}
                  </span>
                  <span className="block text-[10px] text-zinc-500">/100</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Average AI Score
                </p>
                <p className="mt-1 text-sm font-medium text-zinc-200">
                  Across {analytics.scoredCount} evaluated{" "}
                  {analytics.scoredCount === 1 ? "session" : "sessions"}
                </p>
                {analytics.latestScore !== null && (
                  <p className="mt-1.5 font-mono text-xs text-emerald-400">
                    Latest: {analytics.latestScore}/100
                  </p>
                )}
              </div>
            </div>

            {/* 3 KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
              <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                <p className="text-xs uppercase tracking-wider text-zinc-500">
                  Weekly Goal
                </p>
                <p className="mt-3 font-mono text-3xl font-bold text-white">
                  {analytics.weeklySessions}
                  <span className="text-lg font-normal text-zinc-500">
                    /{settings.weeklyGoal || 5}
                  </span>
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-900">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (analytics.weeklySessions /
                            (settings.weeklyGoal || 5)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                <p className="text-xs uppercase tracking-wider text-zinc-500">
                  Personal Best
                </p>
                <p className="mt-3 font-mono text-3xl font-bold text-emerald-400">
                  {analytics.bestScore !== null ? `${analytics.bestScore}` : "—"}
                </p>
                <p className="mt-1 text-xs text-zinc-500">Highest score / 100</p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                <p className="text-xs uppercase tracking-wider text-zinc-500">
                  Saved Questions
                </p>
                <p className="mt-3 font-mono text-3xl font-bold text-white">
                  {bookmarks.length}
                </p>
                <Link
                  to="/questions"
                  className="mt-1 inline-block text-xs text-zinc-400 transition hover:text-white"
                >
                  Review in Question Bank →
                </Link>
              </div>
            </div>
          </section>

          {/* Score Trend + Skill Averages */}
          <section className="grid gap-6 lg:grid-cols-12">
            {/* Score Trend Chart */}
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] lg:col-span-7">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Score Progression
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Last {analytics.trend.length || 0} evaluated interviews
                  </p>
                </div>
                {analytics.avgScore !== null && (
                  <span className="font-mono text-xs text-zinc-400">
                    Avg {analytics.avgScore}%
                  </span>
                )}
              </div>

              {analytics.trend.length === 0 ? (
                <div className="flex h-40 items-center justify-center rounded-xl border border-white/[0.05] bg-black/50 text-xs text-zinc-500">
                  Complete an AI-evaluated interview to visualize your score trend.
                </div>
              ) : (
                <div className="flex h-44 items-end gap-2.5 rounded-xl border border-white/[0.05] bg-black/50 px-4 pt-6 pb-3">
                  {analytics.trend.map((s) => (
                    <div
                      key={s.id}
                      className="group flex flex-1 flex-col items-center gap-2"
                    >
                      <span className="font-mono text-[11px] font-semibold text-zinc-300">
                        {s.overallScore}
                      </span>
                      <div className="flex h-24 w-full max-w-[36px] items-end rounded-md bg-zinc-900 p-0.5">
                        <div
                          className="w-full rounded-sm bg-gradient-to-t from-indigo-500 to-emerald-400 transition-all group-hover:opacity-90"
                          style={{ height: `${Math.max(8, s.overallScore)}%` }}
                        />
                      </div>
                      <span className="max-w-[56px] truncate text-[10px] text-zinc-500">
                        {s.role.split(" ")[0]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Skill Averages */}
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] lg:col-span-5">
              <h2 className="mb-1 text-base font-semibold text-white">
                Skill Averages
              </h2>
              <p className="mb-5 text-xs text-zinc-500">
                Aggregated from Gemini evaluations
              </p>

              <div className="space-y-4">
                {[
                  {
                    label: "Technical Knowledge",
                    value: analytics.techAvg,
                    color: "bg-indigo-400",
                  },
                  {
                    label: "Communication",
                    value: analytics.commAvg,
                    color: "bg-emerald-400",
                  },
                  {
                    label: "Problem Solving",
                    value: analytics.probAvg,
                    color: "bg-violet-400",
                  },
                ].map((skill) => (
                  <div key={skill.label}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="text-zinc-300">{skill.label}</span>
                      <span className="font-mono text-xs font-semibold text-white">
                        {skill.value !== null ? `${skill.value}/10` : "—"}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-zinc-900">
                      <div
                        className={`h-full rounded-full ${skill.color} transition-all`}
                        style={{
                          width: skill.value
                            ? `${Math.min(100, Number(skill.value) * 10)}%`
                            : "0%",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* GitHub-Style Practice Activity Heatmap */}
          <section className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Practice Activity
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {analytics.activeDays} active{" "}
                  {analytics.activeDays === 1 ? "day" : "days"} • Current streak:{" "}
                  <span className="font-semibold text-emerald-400">
                    {analytics.streak} {analytics.streak === 1 ? "day" : "days"}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-4">
                <span className="hidden font-mono text-[11px] text-zinc-400 sm:inline">
                  {hoveredDay
                    ? `${hoveredDay.count} ${
                        hoveredDay.count === 1 ? "interview" : "interviews"
                      } on ${hoveredDay.label}`
                    : "Hover any day for details"}
                </span>

                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <span>Less</span>
                  <span className="h-3 w-3 rounded-[3px] border border-white/[0.04] bg-zinc-900" />
                  <span className="h-3 w-3 rounded-[3px] border border-emerald-700/50 bg-emerald-900/80" />
                  <span className="h-3 w-3 rounded-[3px] border border-emerald-500/60 bg-emerald-600/85" />
                  <span className="h-3 w-3 rounded-[3px] border border-emerald-300 bg-emerald-400" />
                  <span>More</span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="min-w-[680px]">
                {/* Month Labels */}
                <div className="mb-2 flex pl-9">
                  <div className="grid flex-1 grid-cols-28 gap-1.5 font-mono text-[10px] text-zinc-500">
                    {analytics.weeks.map((_, wIdx) => {
                      const found = analytics.monthLabels.find(
                        (m) => m.weekIndex === wIdx
                      );
                      return (
                        <span key={wIdx} className="truncate">
                          {found ? found.label : ""}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Heatmap Rows */}
                <div className="flex items-stretch gap-2">
                  <div className="grid w-7 shrink-0 grid-rows-7 gap-1.5 font-mono text-[10px] text-zinc-500">
                    <span className="flex items-center" />
                    <span className="flex items-center">Mon</span>
                    <span className="flex items-center" />
                    <span className="flex items-center">Wed</span>
                    <span className="flex items-center" />
                    <span className="flex items-center">Fri</span>
                    <span className="flex items-center" />
                  </div>

                  <div className="grid flex-1 grid-cols-28 gap-1.5">
                    {analytics.weeks.map((week, wIdx) => (
                      <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                        {week.map((day) => (
                          <div
                            key={day.key}
                            onMouseEnter={() => !day.isFuture && setHoveredDay(day)}
                            onMouseLeave={() => setHoveredDay(null)}
                            className={`aspect-square w-full rounded-[4px] border transition ${
                              day.isFuture
                                ? "border-transparent bg-transparent"
                                : `${getCellColor(day.count)} hover:ring-1 hover:ring-white/40`
                            }`}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Pillar Readiness Breakdown */}
          <section className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Interview Readiness by Track
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Performance across Technical, Behavioral, System Design, and Mixed rounds
                </p>
              </div>
              <span className="rounded-md border border-white/[0.1] bg-black px-3 py-1 font-mono text-xs font-medium text-emerald-400">
                {analytics.readinessTier}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {analytics.pillars.map((p) => (
                <div
                  key={p.style}
                  className="rounded-xl border border-white/[0.06] bg-black p-4"
                >
                  <p className="text-xs font-medium text-zinc-400">{p.style}</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-white">
                    {p.avg !== null ? `${p.avg}%` : "—"}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">
                    {p.count} {p.count === 1 ? "session" : "sessions"}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* AI Strengths & Focus Areas + Top Roles */}
          <section className="grid gap-6 md:grid-cols-2">
            {/* Aggregated AI Feedback Themes */}
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              <h2 className="mb-4 text-base font-semibold text-white">
                AI Insights Summary
              </h2>

              {analytics.recentStrengths.length === 0 &&
              analytics.recentWeaknesses.length === 0 ? (
                <p className="text-sm text-zinc-500">
                  Your top strengths and focus areas from recent evaluations will appear here.
                </p>
              ) : (
                <div className="space-y-4">
                  {analytics.recentStrengths.length > 0 && (
                    <div>
                      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-emerald-400">
                        Key Strengths
                      </p>
                      <ul className="space-y-1.5">
                        {analytics.recentStrengths.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs text-zinc-300"
                          >
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {analytics.recentWeaknesses.length > 0 && (
                    <div>
                      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-amber-400">
                        Focus Areas
                      </p>
                      <ul className="space-y-1.5">
                        {analytics.recentWeaknesses.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs text-zinc-300"
                          >
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Top Practiced Roles */}
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              <h2 className="mb-4 text-base font-semibold text-white">
                Top Practiced Roles
              </h2>

              {analytics.topRoles.length === 0 ? (
                <p className="text-sm text-zinc-500">
                  Complete an interview to see your role breakdown.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {analytics.topRoles.map((item) => (
                    <div
                      key={item.role}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-black px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">
                          {item.role}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {item.count}{" "}
                          {item.count === 1 ? "session" : "sessions"}
                        </p>
                      </div>
                      <span className="rounded-md border border-white/[0.08] bg-zinc-950 px-2.5 py-1 font-mono text-xs font-semibold text-zinc-200">
                        {item.avg !== null ? `${item.avg}/100` : "Unscored"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Weak-Spot Spaced Repetition Queue */}
          <section className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Weak-Spot Review Queue
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Questions scored below 6/10 are queued here automatically and graduate once you score 7/10+.
                </p>
              </div>
              {weakSpots.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    navigate("/interview", {
                      state: {
                        role: weakSpots[0].role || "Software Engineer",
                        difficulty: weakSpots[0].difficulty || "Medium",
                        count: Math.min(weakSpots.length, 10),
                        interviewType: "Mixed",
                        customQuestions: weakSpots.slice(0, 10).map((w) => w.question),
                      },
                    })
                  }
                  className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
                >
                  Practice Weak Queue ({Math.min(weakSpots.length, 10)}) →
                </button>
              )}
            </div>

            {weakSpots.length === 0 ? (
              <p className="text-sm text-zinc-500">
                No weak spots queued right now. Questions scored below 6/10 will appear here for spaced repetition.
              </p>
            ) : (
              <div className="space-y-2.5">
                {weakSpots.slice(0, 5).map((item) => {
                  const isDue = new Date(item.nextReviewAt).getTime() <= nowTs;
                  return (
                    <div
                      key={item.question}
                      className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-black px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100">
                          {item.question}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {item.role} • {item.difficulty} • Last score:{" "}
                          <span className="font-mono text-amber-300">
                            {item.lastScore}/10
                          </span>{" "}
                          • {isDue ? "Due for review" : `Review ${formatShortDate(item.nextReviewAt)}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWeakSpots(removeWeakSpot(item.question))}
                        title="Dismiss from weak queue"
                        className="shrink-0 rounded-md border border-white/[0.08] px-2 py-1 text-xs text-zinc-500 transition hover:border-white/20 hover:text-white"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Sessions */}
          <section className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Recent Sessions
              </h2>
              <Link
                to="/history"
                className="text-xs font-medium text-zinc-400 transition hover:text-white"
              >
                View All History →
              </Link>
            </div>

            {loading ? (
              <p className="text-sm text-zinc-400">Loading recent sessions...</p>
            ) : sessions.length === 0 ? (
              <p className="text-sm text-zinc-500">
                No interviews yet. Start one to populate your dashboard.
              </p>
            ) : (
              <div className="space-y-2.5">
                {sessions.slice(0, 5).map((session) => (
                  <div
                    key={session.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.06] bg-black px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">
                        {session.role}{" "}
                        <span className="text-xs font-normal text-zinc-500">
                          • {session.interviewType || "Technical"} •{" "}
                          {session.difficulty}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {formatShortDate(session.createdAt)} •{" "}
                        {session.questions?.length || 0} questions
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-zinc-300">
                        {typeof session.overallScore === "number"
                          ? `${session.overallScore}/100`
                          : "Unscored"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleViewReport(session)}
                        className="rounded-lg border border-white/[0.1] bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
                      >
                        Report
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
