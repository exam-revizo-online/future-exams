import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, Youtube, Star } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { tutors } from "@/lib/exam-data";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/tutors")({
  head: () => ({
    meta: [
      { title: "UK Study YouTube Tutors — Revizo" },
      { name: "description", content: "A curated hub of the best UK YouTube tutors for GCSE, A-Level and BTEC revision, by subject and exam board." },
      { property: "og:title", content: "UK Study YouTube Tutors — Revizo" },
      { property: "og:description", content: "The best UK revision channels, organised by subject and qualification." },
      { property: "og:url", content: "https://examrevizo.online/tutors" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/tutors" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "UK Study YouTube Tutors",
        url: "https://examrevizo.online/tutors",
        description: "Curated UK YouTube tutors for GCSE, A-Level and BTEC revision.",
      }),
    }],
  }),
  component: TutorsPage,
});

const CATEGORIES = ["All", "Maths", "Science", "Computer Science", "English", "Business / Economics", "Geography", "Multi-subject", "Study & Productivity"] as const;

function TutorsPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("All");

  const filtered = useMemo(() => {
    return tutors.filter((t) =>
      (cat === "All" || t.category === cat) &&
      (q === "" || t.name.toLowerCase().includes(q.toLowerCase()) || t.description.toLowerCase().includes(q.toLowerCase()))
    );
  }, [q, cat]);

  const featured = useMemo(() => tutors.slice(0, 3), []);

  return (
    <div className="min-h-dvh bg-background text-foreground relative overflow-hidden">
      <div aria-hidden className="aurora" />
      <Navbar />
      <main id="main-content" className="relative pt-28 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-destructive/15 text-destructive flex items-center justify-center"><Youtube className="h-6 w-6" /></div>
          <div>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">UK Study YouTube Tutors</h1>
            <p className="text-muted-foreground text-sm">Curated, official channels trusted by UK students.</p>
          </div>
        </div>

        {/* Featured */}
        <div className="mt-8">
          <h2 className="font-semibold flex items-center gap-2 mb-3"><Star className="h-4 w-4 text-warning" /> Featured</h2>
          <div className="grid md:grid-cols-3 gap-3">
            {featured.map((t) => (
              <div key={t.name} className="glass rounded-2xl p-5 relative overflow-hidden">
                <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full bg-brand-gradient opacity-20 blur-2xl" />
                <div className="text-xs text-muted-foreground">{t.category} · {t.level}</div>
                <div className="text-lg font-semibold mt-1">{t.name}</div>
                <p className="text-sm text-muted-foreground mt-2">{t.description}</p>
                <Button asChild className="mt-4 w-full bg-brand-gradient border-0">
                  <a href={t.channelUrl} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Search & filters */}
        <div className="mt-10 glass rounded-3xl p-4 md:p-5 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search channels (e.g. Maths Genie, Mr Bruff)"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-secondary/40 border border-border/60 text-sm outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`text-xs px-3 py-1.5 rounded-full transition-colors ${cat === c ? "bg-brand-gradient text-primary-foreground" : "glass hover:bg-secondary/70"}`}>
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((t) => (
            <div key={t.name} className="glass rounded-2xl p-5 flex flex-col">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">{t.category}</div>
                  <h3 className="font-semibold mt-0.5">{t.name}</h3>
                </div>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground">{t.level}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2 flex-1">{t.description}</p>
              <div className="mt-4 flex gap-2">
                <Button asChild size="sm" className="flex-1 bg-brand-gradient border-0">
                  <a href={t.channelUrl} target="_blank" rel="noopener noreferrer">
                    <Youtube className="h-3.5 w-3.5 mr-1.5" /> Watch
                  </a>
                </Button>
                <Button size="sm" variant="outline" className="glass border-border/60">Save</Button>
              </div>
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="glass rounded-2xl p-8 mt-6 text-center text-sm text-muted-foreground">No channels match your search.</div>
        )}

        <p className="mt-10 text-xs text-muted-foreground max-w-3xl">
          All channels link to their official public YouTube pages. Revizo does not host any third-party video content.
        </p>
      </main>
      <Footer />
    </div>
  );
}
