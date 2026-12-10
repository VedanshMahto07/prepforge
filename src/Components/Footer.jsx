import { Link, useLocation, useNavigate } from "react-router-dom";
import BrandLogo from "./BrandLogo.jsx";

export default function Footer() {
  const location = useLocation();
  const navigate = useNavigate();

  const scrollToSection = (sectionId) => {
    if (location.pathname === "/") {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("/");
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, 120);
    }
  };

  return (
    <footer className="border-t border-white/[0.08] bg-black">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandLogo className="h-8 w-8" />
              <span className="text-lg font-semibold tracking-tight text-white">
                PrepForge
              </span>
            </Link>

            <p className="mt-3 text-sm font-medium text-zinc-300">
              Practice smarter. Interview better.
            </p>

            <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-500">
              AI-powered interview preparation platform helping engineers master
              technical, behavioral, and system design rounds.
            </p>
          </div>

          {/* Platform */}
          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Platform
            </h3>
            <div className="flex flex-col gap-3">
              <Link
                to="/"
                className="text-sm text-zinc-400 transition-colors hover:text-white"
              >
                Home
              </Link>
              <Link
                to="/setup"
                className="text-sm text-zinc-400 transition-colors hover:text-white"
              >
                Start Mock Interview
              </Link>
              <Link
                to="/questions"
                className="text-sm text-zinc-400 transition-colors hover:text-white"
              >
                Question Bank
              </Link>
              <Link
                to="/mentor"
                className="text-sm text-zinc-400 transition-colors hover:text-white"
              >
                AI Mentor
              </Link>
              <Link
                to="/dashboard"
                className="text-sm text-zinc-400 transition-colors hover:text-white"
              >
                Dashboard
              </Link>
              <Link
                to="/history"
                className="text-sm text-zinc-400 transition-colors hover:text-white"
              >
                Interview History
              </Link>
              <Link
                to="/settings"
                className="text-sm text-zinc-400 transition-colors hover:text-white"
              >
                Settings
              </Link>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Capabilities
            </h3>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => scrollToSection("features")}
                className="text-left text-sm text-zinc-400 transition-colors hover:text-white"
              >
                Why PrepForge
              </button>
              <button
                onClick={() => scrollToSection("how-it-works")}
                className="text-left text-sm text-zinc-400 transition-colors hover:text-white"
              >
                How It Works
              </button>
              <span className="text-sm text-zinc-500">15+ Tech &amp; Product Roles</span>
              <span className="text-sm text-zinc-500">Voice &amp; Timed Practice</span>
            </div>
          </div>

          {/* Connect */}
          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Connect
            </h3>
            <div className="flex flex-col gap-3">
              <a
                href="https://github.com/VedanshMahto07"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white"
              >
                <svg className="h-4 w-4 text-zinc-500" fill="currentColor" viewBox="0 0 24 24">
                  <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                </svg>
                GitHub
              </a>

              <a
                href="https://www.linkedin.com/in/vedansh-mahto-948658366/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white"
              >
                <svg className="h-4 w-4 text-zinc-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                </svg>
                LinkedIn
              </a>

              <a
                href="mailto:vedanshmahto07@gmail.com"
                className="inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white"
              >
                <svg className="h-4 w-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                vedanshmahto07@gmail.com
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-white/[0.08] pt-5">
          <div className="flex flex-col items-center justify-between gap-3 text-center md:flex-row">
            <p className="text-xs text-zinc-500">
              © 2026 PrepForge. All rights reserved.
            </p>

            <p className="text-xs text-zinc-500">
              Designed &amp; Developed by{" "}
              <span className="font-medium text-zinc-300">Vedansh Mahto</span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
