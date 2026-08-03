import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Download, Eye, FileText, ArrowRight, ScrollText } from "lucide-react";
import { pastPapers, type PastPaper } from "@/lib/exam-data";
import { Button } from "@/components/ui/button";
import { PaperPreviewModal } from "@/components/revizo/PaperPreviewModal";

export function PastPapers() {
  const [filter, setFilter] = useState<string>("All");
  const [preview, setPreview] = useState<PastPaper | null>(null);
  const filtered = useMemo(() => {
    const list = filter === "All" ? pastPapers : pastPapers.filter((p) => p.board === filter);
    return list.slice(0, 9);
  }, [filter]);

  return (
    <section id="past-papers" className="relative mx-auto max-w-7xl px-6 py-20">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
        <div>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Past Papers</h2>
          <p className="mt-2 text-muted-foreground">Direct links to official board past paper archives, mark schemes and examiner reports.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {["All", "AQA", "Edexcel", "OCR", "WJEC", "Eduqas"].map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`text-xs px-3 py-1.5 rounded-full transition-colors ${
                filter === t ? "bg-brand-gradient text-primary-foreground" : "glass hover:bg-secondary/70"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {filtered.map((p) => (
          <div key={p.id} className="glass rounded-2xl p-3.5 sm:p-5 group hover:-translate-y-0.5 transition-transform">
            <div className="flex items-start justify-between">
              <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground">
                Official · {p.year}
              </span>
            </div>
            <h3 className="mt-3 font-semibold text-sm sm:text-base">{p.subject}</h3>
            <p className="text-xs sm:text-sm text-muted-foreground">{p.qualification} · {p.board} · {p.paper}</p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button onClick={() => setPreview(p)} size="sm" variant="outline" className="min-h-11 glass border-border/60">
                <Eye className="h-3.5 w-3.5 mr-1.5" /> View details
              </Button>
              <Button asChild size="sm" className="min-h-11 bg-brand-gradient border-0">
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  <Download className="h-3.5 w-3.5 mr-1.5" /> Open
                </a>
              </Button>
              {p.markSchemeUrl && (
                <Button asChild size="sm" variant="ghost" className="col-span-full min-h-11 text-xs justify-start">
                  <a href={p.markSchemeUrl} target="_blank" rel="noopener noreferrer">
                    <ScrollText className="h-3.5 w-3.5 mr-1.5" /> Mark scheme
                  </a>
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 text-center">
        <Button asChild variant="outline" className="glass border-border/60">
          <Link to="/past-papers">Browse all past papers <ArrowRight className="ml-2 h-4 w-4" /></Link>
        </Button>
      </div>

      <PaperPreviewModal paper={preview} onOpenChange={(o) => !o && setPreview(null)} />
    </section>
  );
}
