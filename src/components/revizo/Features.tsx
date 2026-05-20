import { features } from "@/lib/exam-data";

export function Features() {
  return (
    <section className="relative mx-auto max-w-7xl px-6 py-20">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Everything you need to revise smarter</h2>
        <p className="mt-3 text-muted-foreground">
          A calm, premium toolkit built around the real UK exam calendar.
        </p>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {features.map((f) => (
          <div key={f.title} className="glass rounded-2xl p-6 hover:glow-soft transition-shadow">
            <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-xl">
              {f.icon}
            </div>
            <h3 className="mt-4 font-semibold text-foreground">{f.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
