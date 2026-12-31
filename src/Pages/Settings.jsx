import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import { useAuth } from "../Context/AuthContext.jsx";
import { supabase } from "../Services/Supabase.js";
import { roles } from "../Data/Roles.js";
import { difficulties } from "../Data/Difficulties.js";
import {
  getBookmarks,
  getUserSettings,
  saveUserSettings,
} from "../Services/UserDataStorage.js";
import { clearHistoryWithSync } from "../Services/HistoryStorage.js";
import {
  deleteByokKey,
  fetchByokStatus,
  saveByokKey,
} from "../Services/Gemini.js";

const sections = [
  { id: "profile", label: "Profile & Account" },
  { id: "api-key", label: "Gemini API Key" },
  { id: "defaults", label: "Interview Defaults" },
  { id: "goals", label: "Weekly Goal" },
  { id: "data", label: "Data & Cache" },
];

const timerOptions = [
  { label: "Untimed", value: 0 },
  { label: "2 min / Q", value: 120 },
  { label: "3 min / Q", value: 180 },
];

const goalPresets = [3, 5, 7, 10];

export default function Settings() {
  const { user, signOut } = useAuth();
  const [searchParams] = useSearchParams();
  const [initial] = useState(() => getUserSettings());
  const requestedTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(() =>
    sections.some((s) => s.id === requestedTab) ? requestedTab : "profile"
  );
  const [avatarError, setAvatarError] = useState(false);

  const [fullName, setFullName] = useState(
    user?.user_metadata?.full_name || user?.user_metadata?.name || ""
  );
  const [targetRole, setTargetRole] = useState(initial.targetRole || "");
  const [defaultDifficulty, setDefaultDifficulty] = useState(
    initial.defaultDifficulty || "Medium"
  );
  const [defaultTimer, setDefaultTimer] = useState(initial.defaultTimer || 0);
  const [weeklyGoal, setWeeklyGoal] = useState(initial.weeklyGoal || 5);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [dataNotice, setDataNotice] = useState("");
  const [bookmarkCount, setBookmarkCount] = useState(() => getBookmarks().length);

  // BYOK state
  const [byokStatus, setByokStatus] = useState({
    hasKey: false,
    last4: null,
    isActive: false,
  });
  const [newApiKey, setNewApiKey] = useState("");
  const [keyBusy, setKeyBusy] = useState(false);
  const [keyMsg, setKeyMsg] = useState("");
  const [keyErr, setKeyErr] = useState("");

  useEffect(() => {
    let active = true;
    if (!user?.id) return;
    fetchByokStatus().then((st) => {
      if (active) setByokStatus(st);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleSaveByok = async () => {
    setKeyErr("");
    setKeyMsg("");
    setKeyBusy(true);
    try {
      const res = await saveByokKey(newApiKey);
      setByokStatus(res);
      setNewApiKey("");
      setKeyMsg("Key verified, encrypted, and saved.");
    } catch (err) {
      setKeyErr(err.message || "Failed to validate API key.");
    } finally {
      setKeyBusy(false);
    }
  };

  const handleDeleteByok = async () => {
    setKeyBusy(true);
    setKeyErr("");
    setKeyMsg("");
    try {
      await deleteByokKey();
      setByokStatus({ hasKey: false, last4: null, isActive: false });
      setKeyMsg("API key removed.");
    } finally {
      setKeyBusy(false);
    }
  };

  const displayName =
    fullName.trim() ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "Guest User";

  const avatarUrl =
    user?.user_metadata?.avatar_url || user?.user_metadata?.picture || "";

  const provider =
    user?.app_metadata?.provider === "google" ? "Google OAuth" : "Email";

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");

    saveUserSettings(
      {
        targetRole,
        defaultDifficulty,
        defaultTimer: Number(defaultTimer),
        weeklyGoal: Math.max(1, Math.min(30, Number(weeklyGoal) || 5)),
      },
      user?.id
    );

    if (supabase && user && fullName.trim()) {
      try {
        await supabase.auth.updateUser({
          data: { full_name: fullName.trim() },
        });
      } catch {
        // Non-blocking
      }
    }

    setSaving(false);
    setSavedMsg("Changes saved");
    setTimeout(() => setSavedMsg(""), 2500);
  };

  const handleClearAiCache = () => {
    try {
      localStorage.removeItem("prepforge_ai_cache_v1");
      setDataNotice("AI response cache cleared.");
      setTimeout(() => setDataNotice(""), 2500);
    } catch {
      // Ignore
    }
  };

  const handleClearBookmarks = () => {
    try {
      localStorage.removeItem("prepforge_bookmarks_v1");
      setBookmarkCount(0);
      setDataNotice("Saved bookmarks cleared.");
      setTimeout(() => setDataNotice(""), 2500);
    } catch {
      // Ignore
    }
  };

  const handleClearHistory = async () => {
    await clearHistoryWithSync(user?.id);
    setDataNotice("Interview history cleared.");
    setTimeout(() => setDataNotice(""), 2500);
  };

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 border-b border-white/[0.08] pb-6">
            <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Manage your account profile, default interview configuration, and workspace data.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-12">
            {/* Left Sidebar */}
            <aside className="space-y-4 md:col-span-4 lg:col-span-3">
              <nav className="flex flex-row gap-1 overflow-x-auto md:flex-col">
                {sections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveTab(sec.id)}
                    className={`shrink-0 rounded-lg px-3.5 py-2 text-left text-sm transition ${
                      activeTab === sec.id
                        ? "bg-zinc-900 font-medium text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                        : "text-zinc-400 hover:bg-zinc-950 hover:text-zinc-200"
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </nav>

              <div className="hidden rounded-2xl border border-white/[0.08] bg-zinc-950 p-4 md:block">
                <div className="flex items-center gap-3">
                  {user && avatarUrl && !avatarError ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="h-10 w-10 rounded-full object-cover ring-1 ring-white/15"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-zinc-900 text-sm font-semibold text-white">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {displayName}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {user ? user.email : "Guest session"}
                    </p>
                  </div>
                </div>
              </div>
            </aside>

            {/* Right Settings Content */}
            <div className="md:col-span-8 lg:col-span-9">
              <form onSubmit={handleSave} className="space-y-6">
                {activeTab === "profile" && (
                  <section className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                    <h2 className="text-base font-semibold text-white">
                      Profile &amp; Account
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Your identity and authentication details.
                    </p>

                    {!user ? (
                      <div className="mt-6 rounded-xl border border-white/[0.08] bg-black p-5">
                        <p className="text-sm text-zinc-300">
                          You are currently practicing as a guest. Sign in to sync your
                          profile and interview history across devices.
                        </p>
                        <Link
                          to="/auth"
                          className="mt-4 inline-block rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
                        >
                          Sign In / Create Account →
                        </Link>
                      </div>
                    ) : (
                      <div className="mt-6 space-y-5">
                        <div className="flex items-center gap-4">
                          {avatarUrl && !avatarError ? (
                            <img
                              src={avatarUrl}
                              alt={displayName}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() => setAvatarError(true)}
                              className="h-14 w-14 rounded-full object-cover ring-1 ring-white/20"
                            />
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/[0.12] bg-zinc-900 text-lg font-semibold text-white">
                              {displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-medium text-white">
                              {displayName}
                            </p>
                            <p className="text-xs text-zinc-400">
                              Authenticated via {provider}
                            </p>
                          </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                              Display Name
                            </label>
                            <input
                              type="text"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="Your name"
                              className="w-full rounded-xl border border-white/[0.1] bg-black px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                            />
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                              Email Address
                            </label>
                            <input
                              type="text"
                              disabled
                              value={user.email || ""}
                              className="w-full cursor-not-allowed rounded-xl border border-white/[0.06] bg-black/60 px-4 py-2.5 text-sm text-zinc-500"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
                          <button
                            type="button"
                            onClick={signOut}
                            className="rounded-lg border border-white/[0.1] px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:text-red-300"
                          >
                            Sign Out
                          </button>

                          <div className="flex items-center gap-3">
                            {savedMsg && (
                              <span className="text-xs text-emerald-400">
                                {savedMsg}
                              </span>
                            )}
                            <button
                              type="submit"
                              disabled={saving}
                              className="rounded-lg bg-white px-5 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
                            >
                              {saving ? "Saving..." : "Save Changes"}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {activeTab === "api-key" && (
                  <section className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                    <h2 className="text-base font-semibold text-white">
                      Gemini API Key (BYOK)
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Connect your own free Google Gemini API key for unlimited AI interviews, ATS resume scans, and Mentor chats. Your key is verified before saving and encrypted with AES-256-GCM on the server.
                    </p>

                    {!user ? (
                      <div className="mt-6 rounded-xl border border-white/[0.08] bg-black p-5">
                        <p className="text-sm text-zinc-300">
                          Sign in to securely store and encrypt your Gemini API key under your account.
                        </p>
                        <Link
                          to="/auth"
                          className="mt-4 inline-block rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
                        >
                          Sign In →
                        </Link>
                      </div>
                    ) : (
                      <div className="mt-6 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-black p-4">
                          <div>
                            <p className="text-xs uppercase tracking-wider text-zinc-500">
                              Key Status
                            </p>
                            <p className="mt-1 font-mono text-sm text-white">
                              {byokStatus.hasKey
                                ? `•••• •••• •••• ${byokStatus.last4}`
                                : "No personal key connected (using demo quota)"}
                            </p>
                          </div>
                          {byokStatus.hasKey && (
                            <div className="flex items-center gap-2.5">
                              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
                                Active
                              </span>
                              <button
                                type="button"
                                onClick={handleDeleteByok}
                                disabled={keyBusy}
                                className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs text-zinc-400 transition hover:border-red-500/40 hover:text-red-300"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>

                        {keyErr && (
                          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
                            {keyErr}
                          </div>
                        )}
                        {keyMsg && (
                          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
                            {keyMsg}
                          </div>
                        )}

                        <div>
                          <div className="mb-2 flex items-center justify-between">
                            <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                              {byokStatus.hasKey ? "Replace API Key" : "Add Gemini API Key"}
                            </label>
                            <a
                              href="https://aistudio.google.com/apikey"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-medium text-indigo-400 hover:underline"
                            >
                              Get free key from Google AI Studio ↗
                            </a>
                          </div>
                          <div className="flex flex-col gap-3 sm:flex-row">
                            <input
                              type="password"
                              value={newApiKey}
                              onChange={(e) => setNewApiKey(e.target.value)}
                              placeholder="AIzaSy..."
                              className="flex-1 rounded-xl border border-white/[0.1] bg-black px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                            />
                            <button
                              type="button"
                              onClick={handleSaveByok}
                              disabled={keyBusy || !newApiKey.trim()}
                              className="shrink-0 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-40"
                            >
                              {keyBusy ? "Verifying..." : "Verify & Save Key"}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {activeTab === "defaults" && (
                  <section className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                    <h2 className="text-base font-semibold text-white">
                      Interview Defaults
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Pre-fill your preferred role, difficulty, and timer whenever you start a new session.
                    </p>

                    <div className="mt-6 space-y-5">
                      <div>
                        <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                          Default Target Role
                        </label>
                        <select
                          value={targetRole}
                          onChange={(e) => setTargetRole(e.target.value)}
                          className="w-full rounded-xl border border-white/[0.1] bg-black px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
                        >
                          <option value="">None (Choose each time)</option>
                          {roles.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                          Default Difficulty
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/[0.1] bg-black p-1">
                          {difficulties.map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setDefaultDifficulty(d)}
                              className={`rounded-lg py-2 text-xs font-medium transition ${
                                defaultDifficulty === d
                                  ? "bg-white text-black"
                                  : "text-zinc-400 hover:text-white"
                              }`}
                            >
                              {d}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                          Default Timer Mode
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/[0.1] bg-black p-1">
                          {timerOptions.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setDefaultTimer(opt.value)}
                              className={`rounded-lg py-2 text-xs font-medium transition ${
                                Number(defaultTimer) === opt.value
                                  ? "bg-white text-black"
                                  : "text-zinc-400 hover:text-white"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
                        {savedMsg && (
                          <span className="text-xs text-emerald-400">
                            {savedMsg}
                          </span>
                        )}
                        <button
                          type="submit"
                          disabled={saving}
                          className="rounded-lg bg-white px-5 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
                        >
                          {saving ? "Saving..." : "Save Defaults"}
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {activeTab === "goals" && (
                  <section className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                    <h2 className="text-base font-semibold text-white">
                      Weekly Practice Goal
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Set a weekly target to track consistency on your Dashboard.
                    </p>

                    <div className="mt-6 space-y-5">
                      <div className="flex flex-wrap gap-2">
                        {goalPresets.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setWeeklyGoal(preset)}
                            className={`rounded-lg border px-4 py-2 font-mono text-xs font-medium transition ${
                              Number(weeklyGoal) === preset
                                ? "border-white bg-white text-black"
                                : "border-white/[0.1] bg-black text-zinc-400 hover:border-white/25 hover:text-white"
                            }`}
                          >
                            {preset} / week
                          </button>
                        ))}
                      </div>

                      <div>
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="text-zinc-400">Custom Target</span>
                          <span className="font-mono font-semibold text-white">
                            {weeklyGoal} interviews / week
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={20}
                          value={weeklyGoal}
                          onChange={(e) => setWeeklyGoal(Number(e.target.value))}
                          className="w-full accent-white"
                        />
                      </div>

                      <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
                        {savedMsg && (
                          <span className="text-xs text-emerald-400">
                            {savedMsg}
                          </span>
                        )}
                        <button
                          type="submit"
                          disabled={saving}
                          className="rounded-lg bg-white px-5 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
                        >
                          {saving ? "Saving..." : "Save Goal"}
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {activeTab === "data" && (
                  <section className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-base font-semibold text-white">
                          Data &amp; Cache Management
                        </h2>
                        <p className="mt-1 text-xs text-zinc-400">
                          Manage locally cached AI responses, bookmarks, and interview history.
                        </p>
                      </div>
                      {dataNotice && (
                        <span className="text-xs text-emerald-400">
                          {dataNotice}
                        </span>
                      )}
                    </div>

                    <div className="mt-6 space-y-3">
                      <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-black p-4">
                        <div>
                          <p className="text-sm font-medium text-white">
                            AI Response Cache
                          </p>
                          <p className="text-xs text-zinc-500">
                            Clear cached questions and evaluations to force fresh AI output.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleClearAiCache}
                          className="rounded-lg border border-white/[0.12] px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/30 hover:text-white"
                        >
                          Clear Cache
                        </button>
                      </div>

                      <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-black p-4">
                        <div>
                          <p className="text-sm font-medium text-white">
                            Bookmarked Questions ({bookmarkCount})
                          </p>
                          <p className="text-xs text-zinc-500">
                            Remove all saved questions from your Question Bank bookmarks.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleClearBookmarks}
                          className="rounded-lg border border-white/[0.12] px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:text-red-300"
                        >
                          Clear Bookmarks
                        </button>
                      </div>

                      <div className="flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4">
                        <div>
                          <p className="text-sm font-medium text-red-200">
                            Interview History
                          </p>
                          <p className="text-xs text-red-300/70">
                            Permanently delete all saved interview sessions and scores.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleClearHistory}
                          className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/20"
                        >
                          Delete History
                        </button>
                      </div>
                    </div>
                  </section>
                )}
              </form>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
