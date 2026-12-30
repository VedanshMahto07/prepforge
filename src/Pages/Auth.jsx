import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import { useAuth } from "../Context/AuthContext.jsx";

export default function Auth() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const { user, isConfigured, signInWithEmail, signUpWithEmail, signInWithGoogle } =
    useAuth();

  const [mode, setMode] = useState("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  if (user) {
    return <Navigate to={nextPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      if (mode === "signin") {
        await signInWithEmail(email, password);
        navigate(nextPath);
      } else {
        await signUpWithEmail(email, password, fullName);
        setMessage(
          "Account created! Check your email for a confirmation link (if enabled), or sign in now."
        );
      }
    } catch (err) {
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err.message || "Google sign-in failed.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="relative mx-auto flex w-full max-w-4xl flex-1 items-center px-4 py-6 sm:px-6 sm:py-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.045),transparent_70%)]"
        />
        <div className="grid w-full overflow-hidden rounded-2xl border border-white/[0.09] bg-zinc-950/95 shadow-[0_32px_90px_rgba(0,0,0,0.9),inset_0_1px_0_0_rgba(255,255,255,0.08)] md:grid-cols-12">
          {/* Left: Auth Form */}
          <div className="min-w-0 p-6 sm:p-8 md:col-span-7">
            <div className="mb-5">
              <h1 className="text-2xl font-semibold tracking-tight text-white">
                {mode === "signin" ? "Sign in to PrepForge" : "Create your account"}
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                {mode === "signin"
                  ? "Access your interview history, analytics, and personal API key settings."
                  : "Save your progress, AI feedback, and score trends across devices."}
              </p>
            </div>

            {!isConfigured && (
              <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
                <strong>Supabase keys not detected.</strong> Add{" "}
                <code className="text-amber-100">VITE_SUPABASE_URL</code> and{" "}
                <code className="text-amber-100">VITE_SUPABASE_ANON_KEY</code> to
                your <code className="text-amber-100">.env</code> and Vercel
                Environment Variables.
              </div>
            )}

            {error && (
              <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            {message && (
              <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                {message}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={!isConfigured || submitting}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-white/[0.12] bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-white transition hover:border-white/25 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.31 0 3.26 2.69 1.27 6.61l3.67 2.84C5.8 6.87 8.65 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.52-1.14 2.81-2.4 3.68l3.73 2.9c2.18-2.01 3.69-4.97 3.69-8.82z"
                />
                <path
                  fill="#FBBC05"
                  d="M4.94 14.55A7.01 7.01 0 0 1 4.58 12c0-.88.15-1.74.36-2.55L1.27 6.61A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l3.67-2.84z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.73-2.9c-1.08.72-2.45 1.16-4.2 1.16-3.35 0-6.2-1.87-7.06-4.8l-3.67 2.84C3.26 21.31 7.31 24 12 24z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/[0.08]" />
              <span className="text-[11px] uppercase text-zinc-500">or</span>
              <div className="h-px flex-1 bg-white/[0.08]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === "signup" && (
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Vedansh Mahto"
                    className="w-full rounded-lg border border-white/[0.1] bg-black px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-white/[0.1] bg-black px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-white/[0.1] bg-black px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                />
              </div>

              <button
                type="submit"
                disabled={!isConfigured || submitting}
                className="w-full rounded-lg bg-white py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? "Please wait..."
                  : mode === "signin"
                  ? "Sign In"
                  : "Create Account"}
              </button>
            </form>

            <p className="mt-4 text-center text-xs text-zinc-400">
              {mode === "signin"
                ? "Don't have an account? "
                : "Already have an account? "}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "signin" ? "signup" : "signin");
                  setError("");
                  setMessage("");
                }}
                className="font-medium text-white hover:underline"
              >
                {mode === "signin" ? "Sign Up" : "Sign In"}
              </button>
            </p>
          </div>

          {/* Right: BYOK Onboarding Panel */}
          <div className="flex min-w-0 flex-col justify-between border-t border-white/[0.08] bg-gradient-to-b from-white/[0.025] via-black/60 to-black p-6 sm:p-8 md:col-span-5 md:border-t-0 md:border-l">
            <div>
              <div className="mb-3 h-px w-10 bg-gradient-to-r from-white/50 to-transparent" />
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                Bring Your Own Key
              </p>
              <h2 className="mt-2 text-lg font-semibold tracking-tight text-white">
                Unlimited AI with your Gemini key
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">
                Every account starts with free demo sessions. Add a free Google
                Gemini API key once in Settings to remove all session limits.
              </p>

              <div className="mt-5 divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {[
                  {
                    step: "01",
                    title: "Sign in to PrepForge",
                    desc: "Continue with Google OAuth or email.",
                  },
                  {
                    step: "02",
                    title: "Open Settings → Gemini API Key",
                    desc: "Paste your free key from Google AI Studio.",
                  },
                  {
                    step: "03",
                    title: "Practice without limits",
                    desc: "Full 15Q interviews, ATS match, and AI Mentor.",
                  },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3 py-3">
                    <span className="mt-0.5 rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-300">
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-zinc-100">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
                <svg
                  className="h-3.5 w-3.5 text-zinc-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.75}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                AES-256 encrypted
              </span>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white transition hover:border-white/25 hover:bg-white/[0.08]"
              >
                Get free key <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
