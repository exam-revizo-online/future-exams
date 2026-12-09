import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, FileText, Eye, Download, TrendingUp, Clock, ExternalLink, ScrollText } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { PaperPreviewModal } from "@/components/revizo/PaperPreviewModal";
import { pastPapers, boardPapersUrl, type PastPaper } from "@/lib/exam-data";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { useRecordActivity } from "@/hooks/use-record-activity";
import { track } from "@/lib/analytics";

const BOARDS = ["All", "AQA", "Edexcel", "Pearson", "OCR", "WJEC", "Eduqas", "CCEA", "SQA", "NCFE", "Cambridge International"] as const;
const QUALS = ["All", "GCSE", "A-Level", "AS-Level", "BTEC", "T-Level", "Cambridge Nationals", "Cambridge Technicals", "Functional Skills", "EPQ", "Core Maths", "International GCSE", "International A-Level", "Scottish Highers", "IB Diploma"] as const;
const YEARS = ["All", "2024", "2023", "2022"] as const;
const PAPER_TYPES = ["All", "Question Paper", "Mark Scheme", "Examiner Report"] as const;

type PastPapersSearch = {
  qualification?: string;
  board?: string;
  subject?: string;
  year?: string;
  type?: string;
  q?: string;
};

export const Route = createFileRoute("/past-papers")({
  validateSearch: (raw: Record<string, unknown>): PastPapersSearch => ({
    qualification: typeof raw.qualification === "string" ? raw.qualification : undefined,
    board: typeof raw.board === "string" ? raw.board : undefined,
    subject: typeof raw.subject === "string" ? raw.subject : undefined,
    year: typeof raw.year === "string" ? raw.year : undefined,
    type: typeof raw.type === "string" ? raw.type : undefined,
    q: typeof raw.q === "string" ? raw.q : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Past Papers, Revizo" },
      { name: "description", content: "Search official UK exam board past papers, mark schemes and examiner reports by qualification, subject, year and board." },
      { property: "og:title", content: "Past Papers, Revizo" },
      { property: "og:description", content: "Free UK GCSE, A-Level, BTEC and T-Level past papers, mark schemes and examiner reports." },
      { property: "og:url", content: "https://examrevizo.online/past-papers" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/past-papers" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Past Papers",
        url: "https://examrevizo.online/past-papers",
        description: "Official UK exam board past papers, mark schemes and examiner reports.",
      }),
    }],
  }),
  component: PastPapersPage,
});

function pickValid<T extends string>(value: string | undefined, allowed: readonly T[]): T {
  return (value && (allowed as readonly string[]).includes(value) ? (value as T) : (allowed[0] as T));
}

function PastPapersPage() {
  const { user, loading: authLoading } = useAuth();
  useRecordActivity("past_paper_view");
  useEffect(() => {
    track("browse_papers_open", { mode: user ? "auth" : "free" });
  }, [user]);
  const search = Route.useSearch();
  const [q, setQ] = useState(search.q ?? "");
  const [board, setBoard] = useState<string>(pickValid(search.board, BOARDS));
  const [qual, setQual] = useState<string>(pickValid(search.qualification, QUALS));
  const [year, setYear] = useState<string>(pickValid(search.year, YEARS));
  const [type, setType] = useState<string>(pickValid(search.type, PAPER_TYPES));
  const [preview, setPreview] = useState<PastPaper | null>(null);

  const hasQuery = q.trim().length > 0;
  const hasFilter = board !== "All" || qual !== "All" || year !== "All" || type !== "All";
  const isSearching = hasQuery || hasFilter;

  const filtered = useMemo(() => {
    if (!isSearching) return [];
    const query = q.trim().toLowerCase();
    return pastPapers.filter((p) => {
      const matchesBoard = board === "All" || p.board === board || (board === "Pearson" && p.board === "Edexcel");
      const matchesQual = qual === "All" || p.qualification === qual;
      const matchesYear = year === "All" || String(p.year) === year;
      const matchesType =
        type === "All" ||
        type === "Question Paper" ||
        (type === "Mark Scheme" && p.markSchemeUrl) ||
        (type === "Examiner Report" && p.examinerReportUrl);
      const matchesQuery =
        query === "" ||
        p.subject.toLowerCase().includes(query) ||
        p.paperNumber?.toLowerCase().includes(query) ||
        p.paper.toLowerCase().includes(query);
      return matchesBoard && matchesQual && matchesYear && matchesType && matchesQuery;
    });
  }, [q, board, qual, year, type, isSearching]);

  // Group filtered results by subject so a subject search shows every board together
  const grouped = useMemo(() => {
    const map = new Map<string, PastPaper[]>();
    for (const p of filtered) {
      const key = `${p.subject} · ${p.qualification}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  const subjectRows = useMemo(() => {
    const names = Array.from(new Set(pastPapers.map((p) => p.subject.replace(/\s*\(.*\)$/, "")))).sort();
    const half = Math.ceil(names.length / 2);
    return [names.slice(0, half), names.slice(half)];
  }, []);

  const trending = useMemo(() => [...pastPapers].sort((a, b) => b.downloads - a.downloads).slice(0, 6), []);

  // Group board-archive fallbacks
  const archiveBoards = Object.entries(boardPapersUrl);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-28 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Past Papers</h1>
        <p className="mt-2 text-muted-foreground">
          Direct links to official UK exam board past papers, mark schemes and examiner reports. Revizo links to authentic archives only.
        </p>

        {/* Hero search */}
        <div className="mt-6 glass-strong rounded-2xl p-2 flex items-center gap-2 shadow-[0_0_40px_oklch(0.65_0.22_265_/_0.15)]">
          <Search className="h-5 w-5 text-muted-foreground ml-3 shrink-0" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by subject, paper code or topic (e.g. Maths, 8300/1H, Macbeth)"
            className="flex-1 bg-transparent py-3 text-base outline-none placeholder:text-muted-foreground/70"
          />
          {q && (
            <button
              onClick={() => setQ("")}
              className="text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg hover:bg-white/[0.05]"
            >
              Clear
            </button>
          )}
        </div>

        {/* Playful scrolling subjects */}
        <div className="mt-5 space-y-2 subject-marquee" aria-label="Browse by subject">
          {subjectRows.map((row, i) => (
            <div key={i} className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
              <div className={`flex w-max gap-2 ${i === 0 ? "animate-marquee-left" : "animate-marquee-right"}`}>
                {[...row, ...row].map((name, j) => (
                  <button
                    key={`${name}-${j}`}
                    type="button"
                    tabIndex={j >= row.length ? -1 : 0}
                    aria-hidden={j >= row.length}
                    onClick={() => setQ(name)}
                    className="shrink-0 rounded-full border border-border bg-card px-4 py-1.5 text-sm whitespace-nowrap transition hover:-translate-y-0.5 hover:border-primary hover:bg-brand-gradient hover:text-white"
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2">
          {([
            { value: board, set: setBoard, opts: BOARDS, label: "Board" },
            { value: qual, set: setQual, opts: QUALS, label: "Qualification" },
            { value: year, set: setYear, opts: YEARS, label: "Year" },
            { value: type, set: setType, opts: PAPER_TYPES, label: "Type" },
          ] as const).map((f) => (
            <Select key={f.label} value={f.value} onValueChange={(v) => f.set(v)}>
              <SelectTrigger className="h-11 rounded-xl text-sm">
                <SelectValue>{f.label}: {f.value}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {f.opts.map((o) => <SelectItem key={o} value={o}>{f.label}: {o}</SelectItem>)}
              </SelectContent>
            </Select>
          ))}
        </div>

        {!authLoading && !user && (
          <div className="mt-4 glass rounded-2xl p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-3 justify-between border border-primary/20">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-primary shrink-0">
                <Download className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold text-sm">Past papers are free for everyone</div>
                <div className="text-xs text-muted-foreground mt-0.5">Browse and download official papers and mark schemes, no account needed. Sign up to save favourites and unlock practice papers.</div>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button asChild size="sm" variant="ghost"><Link to="/sign-in">Sign in</Link></Button>
              <Button asChild size="sm" className="bg-brand-gradient border-0 glow-blue"><Link to="/sign-up">Create account</Link></Button>
            </div>
          </div>
        )}


        {/* Trending, only shown when the user hasn't searched yet */}
        {!isSearching && (
          <div className="mt-8">
            <h2 className="font-semibold flex items-center gap-2 mb-3"><TrendingUp className="h-4 w-4 text-warning" /> Popular this week</h2>
            <p className="text-xs text-muted-foreground mb-3">Start typing a subject above to see every board's papers for that subject.</p>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              {trending.map((p) => (
                <button key={p.id} onClick={() => setQ(p.subject)} className="glass rounded-2xl p-4 hover:-translate-y-0.5 transition-transform text-left">
                  <div className="text-xs text-muted-foreground">{p.board} · {p.qualification} · {p.year}</div>
                  <div className="font-semibold mt-1">{p.subject}</div>
                  <div className="text-xs text-muted-foreground">{p.paper}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Results, grouped by subject so a subject search surfaces every board together */}
        {isSearching && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" /> {filtered.length} {filtered.length === 1 ? "result" : "results"}
                {hasQuery && <span className="text-muted-foreground font-normal">for "{q}"</span>}
              </h2>
              <button
                onClick={() => { setQ(""); setBoard("All"); setQual("All"); setYear("All"); setType("All"); }}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Reset
              </button>
            </div>

            {filtered.length === 0 ? (
              <div className="glass rounded-2xl p-8 text-center text-sm text-muted-foreground">
                No papers match your search yet. Try a different subject or use the official board archives below.
              </div>
            ) : (
              <div className="space-y-8">
                {grouped.map(([heading, papers]) => (
                  <div key={heading}>
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                      {heading} <span className="text-muted-foreground/60 normal-case font-normal">· {papers.length} {papers.length === 1 ? "paper" : "papers"}</span>
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {papers.map((p) => (
                        <div key={p.id} className="glass rounded-2xl p-3.5 sm:p-5">
                          <div className="flex items-start justify-between">
                            <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-primary"><FileText className="h-5 w-5" /></div>
                            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground">{p.board} · {p.year}</span>
                          </div>
                          <h4 className="mt-3 font-semibold text-sm sm:text-base">{p.paper}</h4>
                          <p className="text-xs sm:text-sm text-muted-foreground">{p.qualification} · {p.subject}</p>
                          {p.paperNumber && <p className="text-[11px] text-muted-foreground mt-0.5">Code: {p.paperNumber}</p>}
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
                              <Button asChild size="sm" variant="ghost" className="col-span-full min-h-11 justify-start text-xs">
                                <a href={p.markSchemeUrl} target="_blank" rel="noopener noreferrer">
                                  <ScrollText className="h-3.5 w-3.5 mr-1.5" /> Mark scheme
                                </a>
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Board archive fallback */}
        <div className="mt-12">
          <h2 className="font-semibold mb-3">Browse the full official archives</h2>
          <p className="text-sm text-muted-foreground mb-4">Every UK exam board publishes their complete past paper library. Browse them all here:</p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {archiveBoards.map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer" className="glass rounded-2xl p-4 hover:-translate-y-0.5 transition-transform">
                <div className="font-semibold">{name}</div>
                <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><ExternalLink className="h-3 w-3" /> Official archive</div>
              </a>
            ))}
          </div>
        </div>

        <p className="mt-10 text-xs text-muted-foreground max-w-3xl">
          Revizo links to past paper archives published by the relevant exam boards (AQA, Pearson Edexcel, OCR, WJEC, Eduqas, CCEA, SQA, Cambridge International). We do not host or redistribute exam materials. If an individual file is unavailable, we'll show "Official file not available yet."
        </p>
      </main>
      <PaperPreviewModal paper={preview} onOpenChange={(o) => !o && setPreview(null)} />
      <Footer />
    </div>
  );
}
