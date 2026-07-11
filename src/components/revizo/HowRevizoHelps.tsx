import { ListChecks, LineChart, Target } from "lucide-react";

const STEPS = [
  {
    icon: ListChecks,
    title: "Tell us what you're studying",
    body: "Pick your qualification, exam board, subjects and target grades. Takes about a minute.",
  },
  {
    icon: LineChart,
    title: "Log short sessions as you revise",
    body: "One tap: subject, topic, how confident you felt, and any past-paper score. That's it.",
  },
  {
    icon: Target,
    title: "Get one clear next step",
    body: "Revizo predicts your current grade and tells you exactly which topic to revise next.",
  },
];

export function HowRevizoHelps() {
  return (
    <section className="relative mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-24">
      <div className="max-w-2xl">
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">
          How Revizo helps you improve grades
        </div>
        <h2 className="text-3xl md:text-5xl font-semibold tracking-tight">
          Less browsing, more <span className="font-serif italic text-gradient">actual revision.</span>
        </h2>
      </div>

      <div className="mt-12 grid md:grid-cols-3 gap-4">
        {STEPS.map((s, i) => (
          <div key={s.title} className="glass rounded-3xl p-6">
            <div className="text-xs text-muted-foreground mb-4">Step {i + 1}</div>
            <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-primary mb-4">
              <s.icon className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
