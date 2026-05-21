import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, FileText, Eye, Download, TrendingUp, Clock } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { SupportWidget } from "@/components/revizo/SupportWidget";
import { pastPapers } from "@/lib/exam-data";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/past-papers")({
  head: () => ({
    meta: [
      { title: "Past Papers — Revizo" },
      { name: "description", content: "Search official UK exam board past papers by qualification, subject, year and board." },
    ],
  }),
  component: PastPapersPage,
});

const BOARDS = ["All", "AQA", "Edexcel", "OCR", "WJEC", "Eduqas", "CCEA", "SQA", "Cambridge"];
const QUALS = ["All", "GCSE", "A-Level", "AS-Level"];
const YEARS = ["All", "2024", "2023", "2022"];

function PastPapersPage() {
  const [q, setQ] = useState("");
  const [board, setBoard] = useState("All");
  const [qual, setQual] = useState("All");
  const [year, setYear] = useState("All");

  const filtered = useMemo(() => {
    return pastPapers.filter((p) =>
      (board === "All" || p.board === board) &&
      (qual === "All" || p.qualification === qual) &&
      (year === "All" || String(p.year) === year) &&
      (q === "" || p.subject.toLowerCase().includes(q.toLowerCase()))
    ).slice(0, 60);
  }, [q, board, qual, year]);

  const trending = useMemo(() => [...pastPapers].sort((a, b) => b.downloads - a.downloads).slice(0, 6), []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Past Papers</h1>
        <p className="mt-2 text-muted-foreground">Direct links to official UK exam board past paper archives.</p>

        {/* Search & filters */}
        <div className="mt-6 glass rounded-3xl p-4 md:p-5 grid md:grid-cols-[1fr_auto_auto_auto] gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search subjects (e.g. Maths, Biology)"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-secondary/40 border border-border/60 text-sm outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          {[
            { value: board, set: setBoard, opts: BOARDS, label: "Board" },
            { value: qual, set: setQual, opts: QUALS, label: "Qualification" },
            { value: year, set: setYear, opts: YEARS, label: "Year" },
          ].map((f) => (
            <select key={f.label} value={f.value} onChange={(e) => f.set(e.target.value)} className="bg-secondary/40 border border-border/60 rounded-xl px-3 py-2.5 text-sm">
              {f.opts.map((o) => <option key={o} value={o}>{f.label}: {o}</option>)}
            </select>
          ))}
        </div>

        {/* Trending */}
        <div className="mt-8">
          <h2 className="font-semibold flex items-center gap-2 mb-3"><TrendingUp className="h-4 w-4 text-warning" /> Trending this week</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {trending.map((p) => (
              <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="glass rounded-2xl p-4 hover:-translate-y-0.5 transition-transform block">
                <div className="text-xs text-muted-foreground">{p.board} · {p.qualification} · {p.year}</div>
                <div className="font-semibold mt-1">{p.subject}</div>
                <div className="text-xs text-muted-foreground">{p.paper} · {p.downloads.toLocaleString()} downloads</div>
              </a>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> Results ({filtered.length})</h2>
          </div>
          {filtered.length === 0 ? (
            <div className="glass rounded-2xl p-8 text-center text-sm text-muted-foreground">No papers match your filters. Try widening your search.</div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((p) => (
                <div key={p.id} className="glass rounded-2xl p-5">
                  <div className="flex items-start justify-between">
                    <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-primary"><FileText className="h-5 w-5" /></div>
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground">Official · {p.year}</span>
                  </div>
                  <h3 className="mt-3 font-semibold">{p.subject}</h3>
                  <p className="text-sm text-muted-foreground">{p.qualification} · {p.board} · {p.paper}</p>
                  <div className="mt-4 flex gap-2">
                    <Button asChild size="sm" variant="outline" className="flex-1 glass border-border/60">
                      <a href={p.url} target="_blank" rel="noopener noreferrer"><Eye className="h-3.5 w-3.5 mr-1.5" /> Preview</a>
                    </Button>
                    <Button asChild size="sm" className="flex-1 bg-brand-gradient border-0">
                      <a href={p.url} target="_blank" rel="noopener noreferrer"><Download className="h-3.5 w-3.5 mr-1.5" /> Open</a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="mt-10 text-xs text-muted-foreground max-w-3xl">
          Revizo links to official past paper archives published by the relevant exam boards. We do not host or redistribute exam materials.
        </p>
      </main>
      <Footer />
      <SupportWidget />
    </div>
  );
}
