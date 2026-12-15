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

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-zinc-950 p-8">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              {mode === "signin" ? "Sign in to PrepForge" : "Create your account"}
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              {mode === "signin"
                ? "Access your interview history and performance analytics."
                : "Save your progress, AI feedback, and score trends."}
            </p>
          </div>

          {!isConfigured && (
            <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
              <strong>Supabase keys not detected.</strong> Add{" "}
              <code className="text-amber-100">VITE_SUPABASE_URL</code> and{" "}
              <code className="text-amber-100">VITE_SUPABASE_ANON_KEY</code> to
              your <code className="text-amber-100">.env</code> and Vercel
              Environment Variables.
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
              {message}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={!isConfigured || submitting}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-white/[0.12] bg-black px-4 py-2.5 text-sm font-medium text-white transition hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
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

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-xs uppercase text-zinc-500">or</span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Vedansh Mahto"
                  className="w-full rounded-lg border border-white/[0.1] bg-black px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs text-zinc-400">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-white/[0.1] bg-black px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-zinc-400">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-white/[0.1] bg-black px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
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

          <p className="mt-6 text-center text-xs text-zinc-400">
            {mode === "signin" ? "Don't have an account? " : "Already have an account? "}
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

          <div className="mt-6 rounded-xl border border-white/[0.08] bg-black p-4 text-xs leading-relaxed text-zinc-400">
            <p className="font-medium text-zinc-200">
              Want unlimited AI interviews &amp; Mentor chats?
            </p>
            <p className="mt-1">
              After signing in, open{" "}
              <span className="font-medium text-white">
                Settings → Gemini API Key
              </span>{" "}
              to paste your free key from{" "}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-400 underline"
              >
                Google AI Studio
              </a>
              .
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
