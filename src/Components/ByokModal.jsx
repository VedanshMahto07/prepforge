import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../Context/AuthContext.jsx";
import { saveByokKey } from "../Services/Gemini.js";

export default function ByokModal({ open, onClose, onSaved, reason }) {
  const { user } = useAuth();
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await saveByokKey(apiKey);
      setApiKey("");
      onSaved?.(res);
      onClose?.();
    } catch (err) {
      setError(err.message || "Could not verify your Gemini API key.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.12] bg-zinc-950 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.9)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Unlock Unlimited AI Practice
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {reason ||
                "You've used your free demo AI sessions. Connect your own free Gemini API key for unlimited interviews, ATS scans, and Mentor chats."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/[0.1] px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {!user ? (
          <div className="mt-5 space-y-4 rounded-xl border border-white/[0.08] bg-black p-4">
            <p className="text-xs leading-relaxed text-zinc-300">
              Sign in first so your Gemini API key can be encrypted and stored securely under your account.
            </p>
            <Link
              to="/auth?next=/settings?tab=api-key"
              onClick={onClose}
              className="block w-full rounded-lg bg-white py-2.5 text-center text-xs font-semibold text-black transition hover:bg-zinc-200"
            >
              Sign In / Create Account →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="rounded-xl border border-white/[0.08] bg-black p-3.5 text-xs text-zinc-400">
              <p className="font-medium text-zinc-200">How to get a free key (15 sec):</p>
              <ol className="mt-1.5 list-inside list-decimal space-y-1">
                <li>
                  Open{" "}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-indigo-400 underline"
                  >
                    Google AI Studio
                  </a>
                </li>
                <li>Click <strong>Create API Key</strong> and copy it</li>
                <li>Paste below — we verify &amp; encrypt it with AES-256</li>
              </ol>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                Your Gemini API Key
              </label>
              <input
                type="password"
                required
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full rounded-xl border border-white/[0.1] bg-black px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/[0.1] px-4 py-2 text-xs font-medium text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-white px-5 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
              >
                {saving ? "Verifying..." : "Verify & Save Key"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
