import { Link } from "react-router-dom";

export default function HowItWorks() {
  const steps = [
    {
      number: "01",
      title: "Configure Session",
      description:
        "Pick a role (or type your own), difficulty, interview style, timer, and optional focus topics.",
    },
    {
      number: "02",
      title: "Generate Questions",
      description:
        "Get AI-powered interview questions tailored to your exact role and context.",
    },
    {
      number: "03",
      title: "Answer & Practice",
      description:
        "Type or speak your answers, request hints when stuck, and stay sharp under optional timers.",
    },
    {
      number: "04",
      title: "Review & Track",
      description:
        "Receive detailed scores, ideal answers, exportable reports, and full session history.",
    },
  ];

  return (
    <section id="how-it-works" className="bg-black px-6 py-14 sm:py-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 text-center">
          <h2 className="mb-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            How It Works
          </h2>
          <p className="mx-auto max-w-2xl text-sm text-zinc-400 sm:text-base">
            Prepare for interviews in four focused steps and improve with every session.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <div
              key={step.number}
              className="rounded-2xl border border-white/[0.08] bg-zinc-950/90 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] transition hover:border-white/20 hover:bg-zinc-900/50"
            >
              <span className="mb-5 inline-block rounded-md border border-white/[0.08] bg-black px-2.5 py-1 font-mono text-xs font-semibold tracking-wider text-zinc-300">
                STEP {step.number}
              </span>

              <h3 className="mb-2.5 text-lg font-semibold tracking-tight text-white">
                {step.title}
              </h3>

              <p className="text-sm leading-relaxed text-zinc-400">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom SaaS CTA */}
        <div className="mt-10 flex flex-col items-center justify-between gap-5 rounded-2xl border border-white/[0.1] bg-gradient-to-r from-zinc-950 via-zinc-900/60 to-zinc-950 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] sm:flex-row">
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-white">
              Ready to test your interview readiness?
            </h3>
            <p className="mt-1 text-sm text-zinc-400">
              Start a tailored mock session in under 15 seconds.
            </p>
          </div>
          <Link
            to="/setup"
            className="shrink-0 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-black shadow-[0_0_25px_rgba(255,255,255,0.14)] transition hover:bg-zinc-200"
          >
            Start Practicing →
          </Link>
        </div>
      </div>
    </section>
  );
}
