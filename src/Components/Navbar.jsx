import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../Context/AuthContext.jsx";
import BrandLogo from "./BrandLogo.jsx";

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => setInstallPrompt(null);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice?.outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  const scrollToSection = (sectionId) => {
    setMobileOpen(false);
    if (location.pathname === "/") {
      document
        .getElementById(sectionId)
        ?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("/");
      setTimeout(() => {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: "smooth" });
      }, 120);
    }
  };

  const navLinkClass = (path) =>
    `text-sm transition-colors ${
      location.pathname === path
        ? "font-medium text-white"
        : "text-zinc-400 hover:text-white"
    }`;

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "Account";

  const avatarUrl =
    user?.user_metadata?.avatar_url || user?.user_metadata?.picture || "";

  const initial = displayName.charAt(0).toUpperCase();

  return (
    <nav className="sticky top-0 z-50 border-b border-white/[0.08] bg-black/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <BrandLogo className="h-8 w-8" />
          <span className="text-base font-semibold tracking-tight text-white">
            PrepForge
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-6 lg:flex">
          <button
            onClick={() => scrollToSection("features")}
            className="text-sm text-zinc-400 transition-colors hover:text-white"
          >
            Features
          </button>

          <button
            onClick={() => scrollToSection("how-it-works")}
            className="text-sm text-zinc-400 transition-colors hover:text-white"
          >
            How It Works
          </button>

          <Link to="/questions" className={navLinkClass("/questions")}>
            Question Bank
          </Link>

          <Link to="/mentor" className={navLinkClass("/mentor")}>
            AI Mentor
          </Link>

          <Link to="/dashboard" className={navLinkClass("/dashboard")}>
            Dashboard
          </Link>

          <Link to="/history" className={navLinkClass("/history")}>
            History
          </Link>

          <Link to="/settings" className={navLinkClass("/settings")}>
            Settings
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {isOffline && (
            <span
              title="Offline mode — curated question bank & JS sandbox available"
              className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 font-mono text-[11px] text-amber-300"
            >
              Offline
            </span>
          )}

          {installPrompt && (
            <button
              type="button"
              onClick={handleInstallApp}
              className="hidden items-center gap-1.5 rounded-lg border border-white/[0.12] bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white sm:inline-flex"
            >
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3"
                />
              </svg>
              Install App
            </button>
          )}
          {user ? (
            <div className="hidden items-center gap-2.5 sm:flex">
              <Link
                to="/dashboard"
                className="flex items-center gap-2 rounded-full border border-white/[0.1] bg-zinc-950 py-1 pl-1.5 pr-3 text-xs font-medium text-zinc-200 transition hover:border-white/25"
              >
                {avatarUrl && !avatarError ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="h-6 w-6 rounded-full object-cover ring-1 ring-white/15"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-[11px] font-semibold text-white">
                    {initial}
                  </span>
                )}
                <span className="max-w-[120px] truncate">{displayName}</span>
              </Link>

              <button
                type="button"
                onClick={signOut}
                className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-white/25 hover:text-white"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden rounded-lg border border-white/[0.1] bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white sm:inline-flex"
            >
              Sign In
            </Link>
          )}

          <Link
            to="/setup"
            className="hidden rounded-lg bg-white px-4 py-1.5 text-xs font-semibold text-black transition hover:bg-zinc-200 sm:inline-flex"
          >
            Start Practicing
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-zinc-950 text-zinc-300 transition hover:border-white/25 lg:hidden"
          >
            {mobileOpen ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-black px-4 py-4 sm:px-6 lg:hidden">
          <div className="flex flex-col gap-3">
            <button
              onClick={() => scrollToSection("features")}
              className="text-left text-sm text-zinc-400 transition hover:text-white"
            >
              Features
            </button>
            <button
              onClick={() => scrollToSection("how-it-works")}
              className="text-left text-sm text-zinc-400 transition hover:text-white"
            >
              How It Works
            </button>
            <Link
              to="/questions"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass("/questions")}
            >
              Question Bank
            </Link>
            <Link
              to="/mentor"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass("/mentor")}
            >
              AI Mentor
            </Link>
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass("/dashboard")}
            >
              Dashboard
            </Link>
            <Link
              to="/history"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass("/history")}
            >
              History
            </Link>
            <Link
              to="/settings"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass("/settings")}
            >
              Settings
            </Link>
            {user ? (
              <div className="flex items-center justify-between border-t border-white/[0.08] pt-3">
                <div className="flex items-center gap-2.5">
                  {avatarUrl && !avatarError ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="h-7 w-7 rounded-full object-cover ring-1 ring-white/15"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-800 text-xs font-semibold text-white">
                      {initial}
                    </span>
                  )}
                  <span className="text-sm font-medium text-white">
                    {displayName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    setMobileOpen(false);
                  }}
                  className="text-xs font-medium text-zinc-400 hover:text-white"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/auth")}
              >
                Sign In / Sign Up
              </Link>
            )}
            <Link
              to="/setup"
              onClick={() => setMobileOpen(false)}
              className="mt-2 rounded-lg bg-white px-4 py-2.5 text-center text-sm font-semibold text-black transition hover:bg-zinc-200"
            >
              Start Practicing →
            </Link>
            {installPrompt && (
              <button
                type="button"
                onClick={() => {
                  handleInstallApp();
                  setMobileOpen(false);
                }}
                className="rounded-lg border border-white/[0.12] bg-zinc-950 px-4 py-2.5 text-center text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
              >
                Install PrepForge App
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
