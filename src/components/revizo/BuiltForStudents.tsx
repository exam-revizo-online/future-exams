import { GraduationCap, BookOpen, Wrench } from "lucide-react";

const TIERS = [
  {
    icon: GraduationCap,
    title: "GCSE",
    tagline: "Years 9, 11",
    points: [
      "Foundation & Higher past papers",
      "AI flashcards by topic",
      "Practice papers for 2026",
      "Grade boundary estimator",
    ],
  },
  {
    icon: BookOpen,
    title: "A-Level",
    tagline: "Years 12, 13",
    points: [
      "Paper 1, 2 & 3 practice",
      "Exam-style marking with EduOwl",
      "Weak-topic quizzes",
      "Progress vs target grade",
    ],
  },
  {
    icon: Wrench,
    title: "BTEC",
    tagline: "Level 2 & 3",
    points: [
      "Pearson BTEC coverage",
      "Unit-based revision plans",
      "Assignment-style flashcards",
      "Applied topic quizzes",
    ],
  },
];

export function BuiltForStudents() {
  return (
    <section className="relative mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-[11px] tracking-widest text-muted-foreground uppercase">
          Built for UK students
        </div>
        <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight">
          One platform. Every stage of school.
        </h2>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
          Revizo is designed around the real UK exam calendar and the qualifications
          students actually sit, not a generic global textbook app.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {TIERS.map((t) => {
          const Icon = t.icon;
          return (
            <div
              key={t.title}
              className="glass rounded-2xl p-6 border border-white/5 hover:border-primary/40 hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-brand-gradient flex items-center justify-center text-primary-foreground">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-lg font-semibold">{t.title}</div>
                  <div className="text-[11px] uppercase tracking-widest text-muted-foreground">{t.tagline}</div>
                </div>
              </div>
              <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
                {t.points.map((p) => (
                  <li key={p} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
