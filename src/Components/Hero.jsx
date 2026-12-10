import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getUserSettings } from "../Services/UserDataStorage.js";

const popularRoles = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Data Scientist",
  "Machine Learning Engineer",
  "Product Manager",
];

export default function Hero() {
  const navigate = useNavigate();
  const [quickRole, setQuickRole] = useState(
    () => getUserSettings().targetRole || ""
  );

  const scrollToHowItWorks = () => {
    document
      .getElementById("how-it-works")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const handleQuickLaunch = () => {
    navigate("/setup", {
      state: quickRole ? { preselectedRole: quickRole } : undefined,
    });
  };

  return (
    <section className="relative flex flex-1 flex-col items-center justify-center overflow-hidden border-b border-white/[0.08] bg-black px-6 py-14 text-center sm:py-16">
      {/* Subtle SaaS dot-grid & ambient spotlight */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_20%,#000_40%,transparent_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(ellipse_55%_45%_at_50%_0%,rgba(129,140,248,0.14),transparent)]" />

      <h1 className="relative max-w-4xl text-5xl font-bold leading-[1.05] tracking-[-0.035em] text-white md:text-7xl">
        Ace your next
        <br />
        <span className="bg-gradient-to-r from-indigo-300 via-white to-emerald-300 bg-clip-text text-transparent">
          job interview
        </span>
      </h1>

      <p className="relative mt-4 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
        Practice with role-specific questions, answer by voice or text, get
        structured AI evaluations with ideal answers, and track your growth over time.
      </p>

      <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/setup"
          className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-black shadow-[0_0_25px_rgba(255,255,255,0.16)] transition hover:bg-zinc-200"
        >
          Start Interview →
        </Link>

        <Link
          to="/questions"
          className="rounded-lg border border-white/[0.12] bg-zinc-950 px-6 py-3 text-sm font-medium text-zinc-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] transition hover:border-white/25 hover:text-white"
        >
          Browse Question Bank
        </Link>

        <button
          type="button"
          onClick={scrollToHowItWorks}
          className="rounded-lg px-4 py-3 text-sm font-medium text-zinc-400 transition hover:text-white"
        >
          How It Works ↓
        </button>
      </div>

      {/* Interactive Quick-Start Role Launcher */}
      <div className="relative mt-10 w-full max-w-4xl rounded-2xl border border-white/[0.1] bg-zinc-950/80 p-5 text-left shadow-[0_24px_80px_rgba(0,0,0,0.8),inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-md sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-white">
              Choose a role to start practicing
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Select a track below and jump straight into a tailored mock interview.
            </p>
          </div>
          <button
            type="button"
            onClick={handleQuickLaunch}
            className="shrink-0 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-black transition hover:bg-zinc-200"
          >
            {quickRole ? `Practice ${quickRole.split(" ")[0]} →` : "Choose a Role →"}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {popularRoles.map((role) => {
            const active = quickRole === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setQuickRole(role)}
                className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                  active
                    ? "border-white/40 bg-zinc-900 font-medium text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                    : "border-white/[0.07] bg-black/60 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                }`}
              >
                {role}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
