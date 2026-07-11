import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { UPDATES, LATEST_UPDATE_ID, type UpdateStatus } from "@/lib/updates";

export const Route = createFileRoute("/updates")({
  head: () => ({
    meta: [
      { title: "Updates — Revizo" },
      { name: "description", content: "See what's new, what's improved and what we're building next for Revizo." },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/updates" }],
  }),
  component: UpdatesPage,
});

const STATUS_STYLES: Record<UpdateStatus, string> = {
  New: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
  Improved: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30",
  Fixed: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
  "In progress": "bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30",
  "Coming soon": "bg-white/10 text-muted-foreground ring-1 ring-white/15",
};

function StatusTag({ status }: { status: UpdateStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium tracking-wide ${STATUS_STYLES[status]}`}>
      {status}
    </span>
  );
}

function UpdatesPage() {
  const [selectedId, setSelectedId] = useState<string>(LATEST_UPDATE_ID);
  const selected = UPDATES.find((u) => u.id === selectedId) ?? UPDATES[0];

  return (
    <div className="min-h-dvh bg-background text-foreground relative overflow-hidden">
      <div aria-hidden className="aurora" />
      <Navbar />
      <main id="main-content" className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-24 pb-16">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back home
        </Link>

        <header className="mt-4 mb-8">
          <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> Changelog
          </div>
          <h1 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight">Revizo Updates</h1>
          <p className="mt-2 text-muted-foreground max-w-xl">
            See what's new, what's improved, and what we're building next.
          </p>
        </header>

        <div className="grid lg:grid-cols-[280px_1fr] gap-6">
          {/* Sidebar */}
          <aside className="glass rounded-2xl p-3 self-start lg:sticky lg:top-24 max-h-[70vh] overflow-auto">
            <ul className="space-y-1">
              {UPDATES.map((u) => {
                const active = u.id === selectedId;
                return (
                  <li key={u.id}>
                    <button
                      onClick={() => setSelectedId(u.id)}
                      className={`w-full text-left rounded-xl p-3 transition-all ${
                        active ? "bg-brand-gradient text-primary-foreground shadow-md" : "hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium leading-tight truncate">{u.title}</span>
                        {!active && <StatusTag status={u.status} />}
                      </div>
                      <div className={`mt-0.5 text-[11px] ${active ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                        {u.date}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Details */}
          <article className="glass rounded-2xl p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <StatusTag status={selected.status} />
              <span className="text-xs text-muted-foreground">{selected.date}</span>
            </div>
            <h2 className="mt-3 text-2xl md:text-3xl font-semibold tracking-tight">{selected.title}</h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">{selected.summary}</p>

            <div className="mt-6 grid sm:grid-cols-2 gap-3">
              {selected.features.map((f) => (
                <div key={f.title} className="glass-strong rounded-xl p-4 flex items-start gap-3">
                  <div className="h-9 w-9 rounded-lg bg-white/5 flex items-center justify-center text-lg shrink-0">{f.icon}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium leading-snug">{f.title}</div>
                    {f.tag && <div className="mt-1"><StatusTag status={f.tag} /></div>}
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-8 text-xs text-muted-foreground">
              Have feedback? Reach us via Revizo Support at the bottom of any page.
            </p>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
