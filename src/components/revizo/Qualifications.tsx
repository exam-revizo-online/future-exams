import { Link } from "@tanstack/react-router";
import { qualifications } from "@/lib/exam-data";
import { ArrowUpRight } from "lucide-react";

// Map each qualification card to the filter values used by /past-papers.
// `qualification` matches the QUALS list in past-papers.tsx (which we keep in sync).
// `board` is used when the card is really a board (e.g. WJEC/Eduqas, Scottish Highers).
const QUAL_LINK: Record<string, { qualification?: string; board?: string }> = {
  "GCSE": { qualification: "GCSE" },
  "A-Level": { qualification: "A-Level" },
  "AS-Level": { qualification: "AS-Level" },
  "BTEC": { qualification: "BTEC" },
  "T-Level": { qualification: "T-Level" },
  "Functional Skills": { qualification: "Functional Skills" },
  "Cambridge Nationals": { qualification: "Cambridge Nationals", board: "OCR" },
  "Cambridge Technicals": { qualification: "Cambridge Technicals", board: "OCR" },
  "EPQ": { qualification: "EPQ" },
  "Core Maths": { qualification: "Core Maths" },
  "International A-Level": { qualification: "International A-Level" },
  "Scottish Highers": { qualification: "Scottish Highers", board: "SQA" },
  "IB Diploma": { qualification: "IB Diploma" },
  "WJEC / Eduqas": { board: "Eduqas" },
};

export function Qualifications() {
  return (
    <section id="dashboard" className="relative mx-auto max-w-7xl px-4 sm:px-6 py-20 md:py-28 pb-32 md:pb-32">
      <div className="mb-10 text-center sm:text-left">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Choose your qualification</h2>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          Pick your course type so Revizo can show the right subjects, papers, and resources.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 auto-rows-fr">
        {qualifications.map((q) => {
          const search = QUAL_LINK[q.name] ?? {};
          return (
            <Link
              key={q.name}
              to="/past-papers"
              search={search}
              className="group glass rounded-2xl p-5 flex flex-col h-full min-h-[160px] border border-white/5 hover:border-primary/40 hover:-translate-y-1 hover:shadow-[0_10px_40px_oklch(0.65_0.22_265/0.25)] transition-all duration-300"
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`h-9 w-9 rounded-lg bg-gradient-to-br ${q.color} flex items-center justify-center text-base shadow-md shrink-0`}
                >
                  {q.icon}
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground text-base leading-snug">{q.name}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed line-clamp-2">{q.desc}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
