import { Download, Eye, FileText } from "lucide-react";
import { pastPapers } from "@/lib/exam-data";
import { Button } from "@/components/ui/button";

export function PastPapers() {
  return (
    <section id="past-papers" className="relative mx-auto max-w-7xl px-6 py-20">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
        <div>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Past Papers</h2>
          <p className="mt-2 text-muted-foreground">Download by board, year, qualification and paper type.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {["All", "AQA", "Edexcel", "OCR", "WJEC"].map((t) => (
            <button
              key={t}
              className="text-xs px-3 py-1.5 rounded-full glass hover:bg-secondary/70 transition-colors"
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pastPapers.map((p, i) => (
          <div key={i} className="glass rounded-2xl p-5 group hover:-translate-y-0.5 transition-transform">
            <div className="flex items-start justify-between">
              <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground">
                PDF · {p.year}
              </span>
            </div>
            <h3 className="mt-3 font-semibold">{p.subject}</h3>
            <p className="text-sm text-muted-foreground">{p.qualification} · {p.board} · {p.paper}</p>
            <div className="mt-4 flex gap-2">
              <Button size="sm" variant="outline" className="flex-1 glass border-border/60">
                <Eye className="h-3.5 w-3.5 mr-1.5" /> Preview
              </Button>
              <Button size="sm" className="flex-1 bg-brand-gradient border-0">
                <Download className="h-3.5 w-3.5 mr-1.5" /> Download
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
