import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import { fetchSharedSession } from "../Services/HistoryStorage.js";

export default function ShareReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const data = await fetchSharedSession(id);
      if (active) {
        setSession(data);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleTakeChallenge = () => {
    if (!session) return;
    navigate("/interview", {
      state: {
        role: session.role,
        difficulty: session.difficulty,
        count: session.questions?.length || 5,
        interviewType: session.interviewType || "Technical",
        customQuestions: session.questions || [],
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-black text-white">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-6">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-800 border-t-white" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex flex-col bg-black text-white">
        <Navbar />
        <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <h1 className="text-2xl font-semibold">Report Not Found</h1>
          <p className="mt-2 max-w-md text-sm text-zinc-400">
            This shared interview report may be private or no longer available.
          </p>
          <Link
            to="/setup"
            className="mt-6 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200"
          >
            Start Your Own Interview →
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const score = typeof session.overallScore === "number" ? session.overallScore : 0;
  const radius = 44;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (score / 100) * circ;

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="flex-1 px-6 py-10">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="rounded-3xl border border-white/[0.1] bg-zinc-950 p-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.06)]">
            <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
              Verified PrepForge Scorecard
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
              {session.role}
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              {session.interviewType || "Technical"} • {session.difficulty} •{" "}
              {session.questions?.length || 0} Questions
            </p>

            {/* Score Ring */}
            <div className="my-8 flex justify-center">
              <div className="relative flex h-32 w-32 items-center justify-center">
                <svg className="h-32 w-32 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="url(#share-score-grad)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={
                      typeof session.overallScore === "number" ? offset : circ
                    }
                  />
                  <defs>
                    <linearGradient id="share-score-grad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#818cf8" />
                      <stop offset="100%" stopColor="#34d399" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute text-center">
                  <span className="font-mono text-3xl font-bold text-white">
                    {typeof session.overallScore === "number" ? score : "—"}
                  </span>
                  <span className="block text-xs text-zinc-500">/100</span>
                </div>
              </div>
            </div>

            {session.analysis && (
              <div className="grid gap-4 text-left sm:grid-cols-3">
                {[
                  {
                    label: "Technical",
                    val: session.analysis.technicalKnowledge,
                  },
                  {
                    label: "Communication",
                    val: session.analysis.communication,
                  },
                  {
                    label: "Problem Solving",
                    val: session.analysis.problemSolving,
                  },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl border border-white/[0.08] bg-black p-4"
                  >
                    <p className="text-xs text-zinc-500">{m.label}</p>
                    <p className="mt-1 font-mono text-xl font-bold text-white">
                      {m.val}/10
                    </p>
                  </div>
                ))}
              </div>
            )}

            {session.analysis?.strengths?.length > 0 && (
              <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-left">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Key Strengths
                </p>
                <ul className="space-y-1.5">
                  {session.analysis.strengths.map((s, idx) => (
                    <li key={idx} className="text-sm text-zinc-200">
                      • {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={handleTakeChallenge}
                className="rounded-lg bg-white px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200"
              >
                Take This Exact Interview →
              </button>
              <Link
                to="/setup"
                className="rounded-lg border border-white/[0.12] bg-black px-6 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
              >
                Configure Custom Session
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
