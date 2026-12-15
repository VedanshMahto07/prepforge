import { useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import { roles } from "../Data/Roles.js";
import { difficulties } from "../Data/Difficulties.js";
import { questionCounts } from "../Data/QuestionCount.js";
import { getUserSettings } from "../Services/UserDataStorage.js";
import { extractTextFromResumeFile } from "../Services/ResumeParser.js";

const interviewTypes = [
  { id: "Technical", label: "Technical", desc: "Core concepts & coding" },
  { id: "Behavioral (STAR)", label: "Behavioral", desc: "Situational & teamwork" },
  { id: "System Design", label: "System Design", desc: "Architecture & scale" },
  { id: "Mixed", label: "Mixed", desc: "Balanced full-loop" },
];

const companyTracks = [
  { id: "Standard", label: "Standard", desc: "Balanced industry questions" },
  { id: "FAANG / Big Tech", label: "FAANG / Big Tech", desc: "Deep scale & edge cases" },
  { id: "Early-Stage Startup", label: "Startup", desc: "Practical shipping & ownership" },
  { id: "Campus Placement", label: "Campus / Fresher", desc: "Fundamentals & projects" },
];

const timerOptions = [
  { label: "Untimed", seconds: 0 },
  { label: "2 min / Q", seconds: 120 },
  { label: "3 min / Q", seconds: 180 },
];

const quickFocusChips = [
  "React Hooks",
  "TypeScript",
  "REST APIs",
  "SQL & Indexing",
  "Data Structures",
  "Microservices",
  "CI/CD",
];

export default function Setup() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [defaults] = useState(() => getUserSettings());

  const challengeData = useMemo(() => {
    const raw = searchParams.get("challenge");
    if (!raw) return null;
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(raw))));
      return Array.isArray(parsed?.questions) ? parsed : null;
    } catch {
      return null;
    }
  }, [searchParams]);

  const [selectedRole, setSelectedRole] = useState(
    location.state?.preselectedRole || defaults.targetRole || ""
  );
  const [customRole, setCustomRole] = useState("");
  const [roleSearch, setRoleSearch] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState(
    defaults.defaultDifficulty || "Medium"
  );
  const [selectedCount, setSelectedCount] = useState(5);
  const [interviewType, setInterviewType] = useState("Technical");
  const [companyTrack, setCompanyTrack] = useState("Standard");
  const [timerSeconds, setTimerSeconds] = useState(defaults.defaultTimer || 0);
  const [focusArea, setFocusArea] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [parsingResume, setParsingResume] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState("");

  const filteredRoles = roles.filter((r) =>
    r.toLowerCase().includes(roleSearch.toLowerCase())
  );

  const activeRole = customRole.trim() || selectedRole;

  const toggleFocusChip = (chip) => {
    const current = focusArea
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (current.includes(chip)) {
      setFocusArea(current.filter((c) => c !== chip).join(", "));
    } else {
      setFocusArea([...current, chip].join(", "));
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeFileName(file.name);
    setError("");
    setParsingResume(true);

    try {
      const extracted = await extractTextFromResumeFile(file);
      if (!extracted) {
        setError("Could not extract text from this file. Please paste your resume text below.");
      } else {
        setResumeText(extracted);
      }
    } catch (err) {
      console.error("Resume parse error:", err);
      setError("Failed to read file. Please paste your resume text below.");
    } finally {
      setParsingResume(false);
    }
  };

  const handleStartInterview = () => {
    if (!activeRole || !selectedDifficulty) {
      setError("Please select or enter a role and choose a difficulty level.");
      return;
    }
    setError("");
    navigate("/interview", {
      state: {
        role: activeRole,
        difficulty: selectedDifficulty,
        count: selectedCount,
        interviewType,
        companyTrack,
        timerSeconds,
        focusArea: focusArea.trim(),
        resumeText: resumeText.trim(),
      },
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="flex-1 px-6 py-10">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 text-center">
            <h1 className="mb-3 text-4xl font-semibold tracking-tight">
              Configure Interview
            </h1>
            <p className="text-sm text-zinc-400 sm:text-base">
              Customize your role, company track, interview style, timer, and resume context.
            </p>
          </div>

          {challengeData && (
            <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-indigo-300">
                  Peer Interview Challenge
                </p>
                <p className="mt-1 text-sm font-medium text-white">
                  {challengeData.role} • {challengeData.interviewType || "Technical"} •{" "}
                  {challengeData.difficulty} ({challengeData.questions.length} Questions)
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate("/interview", {
                    state: {
                      role: challengeData.role,
                      difficulty: challengeData.difficulty,
                      count: challengeData.questions.length,
                      interviewType: challengeData.interviewType || "Technical",
                      customQuestions: challengeData.questions,
                    },
                  })
                }
                className="shrink-0 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-black transition hover:bg-zinc-200"
              >
                Accept Challenge →
              </button>
            </div>
          )}

          {error && (
            <div className="mb-8 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Role Selection */}
          <section className="mb-8">
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="text-base font-semibold text-white">1. Select Role</h2>
              <input
                type="text"
                value={roleSearch}
                onChange={(e) => setRoleSearch(e.target.value)}
                placeholder="Search roles..."
                className="w-full rounded-lg border border-white/[0.1] bg-zinc-950 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30 sm:w-64"
              />
            </div>

            <div className="grid gap-2.5 md:grid-cols-3 lg:grid-cols-4">
              {filteredRoles.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setSelectedRole(role);
                    setCustomRole("");
                    setError("");
                  }}
                  className={`rounded-xl border p-3 text-left text-sm transition ${
                    selectedRole === role && !customRole.trim()
                      ? "border-white bg-zinc-900 font-medium text-white"
                      : "border-white/[0.08] bg-zinc-950 text-zinc-400 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>

            <div className="mt-4">
              <input
                type="text"
                value={customRole}
                onChange={(e) => {
                  setCustomRole(e.target.value);
                  if (e.target.value.trim()) setError("");
                }}
                placeholder="Or enter a custom role (e.g., iOS Developer, Staff SRE)..."
                className="w-full rounded-xl border border-white/[0.1] bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
              />
            </div>
          </section>

          {/* Collapsible Advanced Customization */}
          <div className="mb-8">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-2xl border border-white/[0.08] bg-zinc-950 px-5 py-3.5 text-left text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
            >
              <span>
                Customize Style, Company Track, Timer &amp; Resume{" "}
                <span className="text-xs font-normal text-zinc-500">
                  (Optional)
                </span>
              </span>
              <span className="font-mono text-xs text-zinc-400">
                {showAdvanced ? "Hide −" : "Expand +"}
              </span>
            </button>

            {showAdvanced && (
              <div className="mt-4 space-y-8 rounded-2xl border border-white/[0.08] bg-zinc-950/60 p-6">
                {/* Interview Style */}
                <section>
                  <h2 className="mb-3 text-sm font-semibold text-white">
                    Interview Style
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {interviewTypes.map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => setInterviewType(type.id)}
                        className={`rounded-xl border p-4 text-left transition ${
                          interviewType === type.id
                            ? "border-white bg-zinc-900"
                            : "border-white/[0.08] bg-black hover:border-white/25"
                        }`}
                      >
                        <p className="text-sm font-medium text-white">{type.label}</p>
                        <p className="mt-1 text-xs text-zinc-400">{type.desc}</p>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Company Track */}
                <section>
                  <h2 className="mb-3 text-sm font-semibold text-white">
                    Company Track
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {companyTracks.map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => setCompanyTrack(track.id)}
                        className={`rounded-xl border p-4 text-left transition ${
                          companyTrack === track.id
                            ? "border-white bg-zinc-900"
                            : "border-white/[0.08] bg-black hover:border-white/25"
                        }`}
                      >
                        <p className="text-sm font-medium text-white">{track.label}</p>
                        <p className="mt-1 text-xs text-zinc-400">{track.desc}</p>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Timer Mode */}
                <section>
                  <h2 className="mb-3 text-sm font-semibold text-white">
                    Timer Mode
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {timerOptions.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setTimerSeconds(opt.seconds)}
                        className={`rounded-lg border px-4 py-2 text-sm transition ${
                          timerSeconds === opt.seconds
                            ? "border-white bg-zinc-900 font-medium text-white"
                            : "border-white/[0.08] bg-black text-zinc-400 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Focus Topics & Resume Context */}
                <div className="grid gap-6 md:grid-cols-2">
                  <section>
                    <h2 className="mb-1.5 text-sm font-semibold text-white">
                      Focus Topics / JD
                    </h2>
                    <p className="mb-3 text-xs text-zinc-400">
                      Select tags or paste a job description snippet.
                    </p>

                    <div className="mb-3 flex flex-wrap gap-2">
                      {quickFocusChips.map((chip) => {
                        const active = focusArea
                          .split(",")
                          .map((s) => s.trim())
                          .includes(chip);
                        return (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => toggleFocusChip(chip)}
                            className={`rounded-full border px-3 py-1 text-xs transition ${
                              active
                                ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300"
                                : "border-white/[0.08] bg-black text-zinc-400 hover:border-white/25 hover:text-white"
                            }`}
                          >
                            {active ? "✓ " : "+ "}
                            {chip}
                          </button>
                        );
                      })}
                    </div>

                    <textarea
                      value={focusArea}
                      onChange={(e) => setFocusArea(e.target.value)}
                      placeholder="e.g. React performance optimization, GraphQL, system scalability..."
                      rows={3}
                      className="w-full rounded-xl border border-white/[0.1] bg-black p-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                    />
                  </section>

                  <section>
                    <div className="mb-1.5 flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-white">
                        Resume Context
                      </h2>
                      <label className="cursor-pointer rounded-lg border border-white/[0.12] bg-black px-3 py-1 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white">
                        {parsingResume
                          ? "Reading PDF..."
                          : resumeFileName
                          ? "Change File"
                          : "Upload PDF / TXT"}
                        <input
                          type="file"
                          accept=".pdf,.txt,.md"
                          onChange={handleResumeUpload}
                          disabled={parsingResume}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <p className="mb-3 text-xs text-zinc-400">
                      {resumeFileName
                        ? `Loaded: ${resumeFileName}`
                        : "Upload or paste your resume so AI probes your actual projects."}
                    </p>

                    <textarea
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                      placeholder="Paste your skills, projects, or experience summary..."
                      rows={5}
                      className="w-full rounded-xl border border-white/[0.1] bg-black p-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                    />
                  </section>
                </div>
              </div>
            )}
          </div>

          {/* Core Difficulty & Question Count */}
          <div className="mb-8 grid gap-8 md:grid-cols-2">
            <section>
              <h2 className="mb-3 text-sm font-semibold text-white">
                2. Difficulty
              </h2>
              <div className="flex flex-wrap gap-2">
                {difficulties.map((difficulty) => (
                  <button
                    key={difficulty}
                    type="button"
                    onClick={() => setSelectedDifficulty(difficulty)}
                    className={`rounded-lg border px-4 py-2 text-sm transition ${
                      selectedDifficulty === difficulty
                        ? "border-white bg-zinc-900 font-medium text-white"
                        : "border-white/[0.08] bg-zinc-950 text-zinc-400 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {difficulty}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-3 text-sm font-semibold text-white">
                3. Questions
              </h2>
              <div className="flex flex-wrap gap-2">
                {questionCounts.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setSelectedCount(count)}
                    className={`rounded-lg border px-4 py-2 text-sm transition ${
                      selectedCount === count
                        ? "border-white bg-zinc-900 font-medium text-white"
                        : "border-white/[0.08] bg-zinc-950 text-zinc-400 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Summary & Start */}
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 sm:flex-row">
            <div className="text-sm text-zinc-400">
              <span className="font-medium text-white">
                {activeRole || "No role selected"}
              </span>{" "}
              • {companyTrack} • {interviewType} • {selectedDifficulty} •{" "}
              {selectedCount} Questions
              {timerSeconds > 0 ? ` • ${timerSeconds / 60}m timer` : " • Untimed"}
            </div>

            <button
              type="button"
              onClick={handleStartInterview}
              className="w-full rounded-lg bg-white px-7 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200 sm:w-auto"
            >
              Start Interview →
            </button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
