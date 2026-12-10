export default function Features() {
  const features = [
    {
      title: "AI Question Generation",
      description:
        "Generate role-specific Technical, Behavioral, or System Design questions tailored to your job description.",
      accent: "text-indigo-400",
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
    },
    {
      title: "Voice & Timed Practice",
      description:
        "Speak your answers using built-in speech-to-text and challenge yourself with per-question countdown timers.",
      accent: "text-emerald-400",
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
        </svg>
      ),
    },
    {
      title: "Instant AI Feedback",
      description:
        "Get detailed strengths, improvement areas, per-question scores, and ideal suggested answers.",
      accent: "text-violet-400",
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      title: "History & Analytics",
      description:
        "Save every completed interview to your account, monitor score trends, and export Markdown reports anytime.",
      accent: "text-sky-400",
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
    },
  ];

  return (
    <section id="features" className="border-b border-white/[0.08] bg-black px-6 py-14 sm:py-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 text-center">
          <h2 className="mb-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Built for serious interview prep
          </h2>
          <p className="mx-auto max-w-2xl text-sm text-zinc-400 sm:text-base">
            Everything you need to simulate real interviews and sharpen your answers.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group rounded-2xl border border-white/[0.08] bg-zinc-950/90 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] transition hover:border-white/20 hover:bg-zinc-900/50"
            >
              <div
                className={`mb-5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-black ${feature.accent}`}
              >
                {feature.icon}
              </div>

              <h3 className="mb-2.5 text-base font-semibold tracking-tight text-white">
                {feature.title}
              </h3>

              <p className="text-sm leading-relaxed text-zinc-400">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
