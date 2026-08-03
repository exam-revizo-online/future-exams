import { Link } from "@tanstack/react-router";
import { SUBJECTS } from "@/lib/subjects-data";
import { ArrowUpRight, FileText, Sparkles, Layers, ClipboardList, Youtube } from "lucide-react";

export function Subjects() {
  return (
    <section id="subjects" className="relative mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-24">
      <div className="mb-10 text-center">
        <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-[11px] tracking-widest text-muted-foreground uppercase">
          Subjects
        </div>
        <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight">
          Every core UK subject, one clean hub
        </h2>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
          Tap a subject to jump straight into past papers, practice papers, flashcards,
          quizzes and recommended tutors, filtered by your exam board.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {SUBJECTS.map((s) => (
          <Link
            key={s.slug}
            to="/past-papers"
            search={{ subject: s.name }}
            className={`group relative glass rounded-2xl p-3.5 sm:p-5 border border-white/5 hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200 overflow-hidden`}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient} opacity-60 group-hover:opacity-100 transition-opacity pointer-events-none`} />
            <div className="relative">
              <div className="flex items-start justify-between">
                <div className="h-11 w-11 rounded-xl glass-strong flex items-center justify-center text-2xl">
                  {s.emoji}
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight">{s.name}</h3>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {s.qualifications.map((q) => (
                  <span key={q} className="text-[10px] uppercase tracking-wider rounded-full bg-white/5 px-2 py-0.5 text-muted-foreground">
                    {q}
                  </span>
                ))}
              </div>
              <div className="mt-3 text-[11px] text-muted-foreground">
                Boards: {s.boards.join(" · ")}
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-lg glass-strong px-2 py-1"><FileText className="h-3 w-3" /> Past</span>
                <span className="inline-flex items-center gap-1 rounded-lg glass-strong px-2 py-1"><Sparkles className="h-3 w-3" /> Practice</span>
                <span className="inline-flex items-center gap-1 rounded-lg glass-strong px-2 py-1"><Layers className="h-3 w-3" /> Flashcards</span>
                <span className="inline-flex items-center gap-1 rounded-lg glass-strong px-2 py-1"><ClipboardList className="h-3 w-3" /> Quizzes</span>
                <span className="inline-flex items-center gap-1 rounded-lg glass-strong px-2 py-1"><Youtube className="h-3 w-3" /> Tutors</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
