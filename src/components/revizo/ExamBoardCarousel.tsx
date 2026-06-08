/**
 * Auto-scrolling carousel of UK exam board logos.
 * Includes the required disclaimer: Revizo is not affiliated with any exam board.
 */
import aqa from "@/assets/boards/aqa.png.asset.json";
import edexcel from "@/assets/boards/edexcel.png.asset.json";
import ocr from "@/assets/boards/ocr.png.asset.json";
import wjec from "@/assets/boards/wjec.png.asset.json";
import eduqas from "@/assets/boards/eduqas.png.asset.json";
import ccea from "@/assets/boards/ccea.png.asset.json";
import sqa from "@/assets/boards/sqa.png.asset.json";
import cambridge from "@/assets/boards/cambridge.png.asset.json";

const BOARDS = [
  { name: "AQA", src: aqa.url },
  { name: "Pearson Edexcel", src: edexcel.url },
  { name: "OCR", src: ocr.url },
  { name: "WJEC", src: wjec.url },
  { name: "Eduqas", src: eduqas.url },
  { name: "CCEA", src: ccea.url },
  { name: "SQA", src: sqa.url },
  { name: "Cambridge Assessment International Education", src: cambridge.url },
];

export function ExamBoardCarousel({ heading = "Aligned to every major UK exam board" }: { heading?: string }) {
  const items = [...BOARDS, ...BOARDS];

  return (
    <section className="relative overflow-hidden py-16 md:py-20">
      {/* Subtle section background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] rounded-full bg-gradient-to-r from-neon-blue/8 to-neon-purple/8 blur-[100px]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground mb-3">
            {heading}
          </p>
          <div className="w-12 h-0.5 bg-gradient-to-r from-transparent via-primary/50 to-transparent mx-auto" />
        </div>

        <div className="relative">
          {/* Softer, wider gradient masks */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-32 md:w-40 bg-gradient-to-r from-background via-background/90 to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-32 md:w-40 bg-gradient-to-l from-background via-background/90 to-transparent z-10" />

          <div className="overflow-hidden">
            <div className="flex items-center gap-12 md:gap-16 animate-[scroll-x_35s_linear_infinite] w-max">
              {items.map((b, i) => (
                <div
                  key={`${b.name}-${i}`}
                  className="shrink-0 h-28 md:h-36 flex items-center justify-center group"
                >
                  <div className="glass hover-lift rounded-xl px-6 py-4 md:px-8 md:py-6 flex items-center justify-center h-full min-w-[200px] md:min-w-[260px]">
                    <img
                      src={b.src}
                      alt={`${b.name} logo`}
                      loading="lazy"
                      className="max-h-14 md:max-h-20 max-w-[180px] md:max-w-[240px] object-contain opacity-80 group-hover:opacity-100 transition-opacity duration-300"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-[10px] text-muted-foreground/50 mt-8 max-w-2xl mx-auto leading-relaxed">
          Revizo is an independent revision platform. We are not affiliated with, endorsed by, or sponsored by AQA,
          Pearson Edexcel, OCR, WJEC, Eduqas, CCEA, SQA or Cambridge Assessment International Education. Exam board
          names and logos are used solely to indicate the syllabus our content is aligned to.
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
