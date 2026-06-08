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
    <section className="relative overflow-hidden py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-center text-xs uppercase tracking-[0.2em] text-muted-foreground mb-8">
          {heading}
        </p>

        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-background to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-background to-transparent z-10" />

          <div className="overflow-hidden">
            <div className="flex items-center gap-12 md:gap-16 animate-[scroll-x_40s_linear_infinite] w-max">
              {items.map((b, i) => (
                <div
                  key={`${b.name}-${i}`}
                  className="shrink-0 h-16 md:h-20 flex items-center justify-center px-4"
                >
                  <img
                    src={b.src}
                    alt={`${b.name} logo`}
                    loading="lazy"
                    className="max-h-full max-w-[180px] md:max-w-[200px] object-contain bg-white rounded-lg p-3 shadow-sm"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-[10px] text-muted-foreground/70 mt-6 max-w-2xl mx-auto">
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
