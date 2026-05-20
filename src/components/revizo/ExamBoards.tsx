import { examBoards } from "@/lib/exam-data";

export function ExamBoards() {
  return (
    <section className="relative mx-auto max-w-7xl px-6 py-16">
      <p className="text-center text-sm text-muted-foreground mb-8">We partner with the official exam boards</p>
      <div className="glass rounded-2xl p-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
        {examBoards.map((b) => (
          <span key={b} className="text-lg md:text-xl font-semibold text-muted-foreground/80 hover:text-foreground transition-colors">
            {b}
          </span>
        ))}
      </div>
    </section>
  );
}
