const QUOTES = [
  { text: "Helped me stay organised before mocks.", who: "Year 11 · GCSE" },
  { text: "Past papers and countdowns in one place.", who: "Year 13 · A-Level" },
  { text: "The streaks make revision feel less boring.", who: "Year 12 · A-Level" },
  { text: "I finally knew what to revise next.", who: "Year 11 · GCSE" },
];

export function SocialProof() {
  return (
    <section className="relative mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Built for UK students</h2>
        <p className="mt-2 text-muted-foreground text-sm sm:text-base">
          A calm, focused revision space students actually stick with.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {QUOTES.map((q) => (
          <blockquote key={q.text} className="glass rounded-2xl p-5 text-sm h-full flex flex-col">
            <p className="text-foreground leading-relaxed flex-1">"{q.text}"</p>
            <footer className="mt-4 text-[11px] tracking-widest text-muted-foreground uppercase">{q.who}</footer>
          </blockquote>
        ))}
      </div>
    </section>
  );
}
