import { Link } from "@tanstack/react-router";
import { qualifications } from "@/lib/exam-data";
import { ArrowUpRight } from "lucide-react";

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
    <section id="qualifications" className="relative mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20">
      <div className="mb-8 text-center">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Choose your qualification</h2>
        <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
          Choose your qualification so Revizo shows the right subjects, papers and tools.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {qualifications.map((q) => {
          const search = QUAL_LINK[q.name] ?? {};
          return (
            <Link
              key={q.name}
              to="/past-papers"
              search={search}
              className="group glass rounded-xl p-4 flex flex-col h-full min-h-[140px] border border-white/5 hover:border-primary/40 hover:-translate-y-0.5 hover:bg-white/[0.04] transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`h-8 w-8 rounded-lg bg-gradient-to-br ${q.color} flex items-center justify-center text-sm shadow-sm shrink-0`}
                >
                  {q.icon}
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
              </div>
              <h3 className="mt-3 font-semibold text-foreground text-sm leading-snug">{q.name}</h3>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed line-clamp-2">{q.desc}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
