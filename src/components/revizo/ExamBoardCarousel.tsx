/**
 * Auto-scrolling carousel of UK exam board "logos" (SVG wordmarks).
 * No third-party logo assets — we render stylised text plates with the
 * correct disclaimer below: Revizo is not affiliated with any exam board.
 */

const BOARDS = [
  { name: "AQA", color: "from-rose-500/80 to-rose-400/60" },
  { name: "Edexcel", color: "from-sky-500/80 to-sky-400/60" },
  { name: "OCR", color: "from-violet-500/80 to-fuchsia-400/60" },
  { name: "WJEC", color: "from-emerald-500/80 to-teal-400/60" },
  { name: "Eduqas", color: "from-amber-500/80 to-orange-400/60" },
  { name: "CCEA", color: "from-indigo-500/80 to-blue-400/60" },
  { name: "SQA", color: "from-pink-500/80 to-rose-400/60" },
  { name: "Cambridge", color: "from-purple-500/80 to-violet-400/60" },
];

export function ExamBoardCarousel({ heading = "Aligned to every major UK exam board" }: { heading?: string }) {
  // Duplicate the list to create a seamless loop
  const items = [...BOARDS, ...BOARDS];

  return (
    <section className="relative overflow-hidden py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-center text-xs uppercase tracking-[0.2em] text-muted-foreground mb-6">
          {heading}
        </p>

        {/* Fade edges */}
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-background to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-background to-transparent z-10" />

          <div className="overflow-hidden">
            <div className="flex gap-4 animate-[scroll-x_30s_linear_infinite] w-max">
              {items.map((b, i) => (
                <div
                  key={`${b.name}-${i}`}
                  className={`shrink-0 px-6 py-3.5 rounded-xl bg-gradient-to-br ${b.color} backdrop-blur-sm border border-white/10 shadow-lg`}
                >
                  <span className="text-white font-bold tracking-wider text-lg drop-shadow">{b.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-[10px] text-muted-foreground/70 mt-5 max-w-2xl mx-auto">
          Revizo is an independent revision platform. We are not affiliated with, endorsed by, or sponsored by AQA,
          Pearson Edexcel, OCR, WJEC, Eduqas, CCEA, SQA or Cambridge International. Exam board names are used solely
          to indicate the syllabus our content is aligned to.
        </p>
      </div>

      <style>{`
        @keyframes scroll-x {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
      `}</style>
    </section>
  );
}
