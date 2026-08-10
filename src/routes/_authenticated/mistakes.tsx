import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Brain, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRevisionIntel } from "@/hooks/use-revision-intel";
import { markMistakeReviewed } from "@/lib/intel.functions";

export const Route = createFileRoute("/_authenticated/mistakes")({
  head: () => ({
    meta: [
      { title: "My Mistakes, Revizo" },
      { name: "description", content: "Every concept you keep losing marks on, grouped by topic, with targeted Revizo sessions to fix them." },
      { property: "og:title", content: "My Mistakes, Revizo" },
      { property: "og:description", content: "Review the concepts you keep getting wrong and let Atlas retest them." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MistakesPage,
});

function MistakesPage() {
  const intel = useRevisionIntel();
  const review = useServerFn(markMistakeReviewed);
  const [busy, setBusy] = useState<string | null>(null);

  const open = intel.openMistakes;
  const resolved = intel.mistakes.filter((m) => m.resolved_at);

  async function markReviewed(id: string) {
    setBusy(id);
    try {
      await review({ data: { id, resolve: false } });
      await intel.refresh();
      toast.success("Marked as reviewed");
    } catch (e) {
      toast.error((e as Error).message || "Couldn't update that");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-6 sm:py-10">
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Progress</p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">My mistakes</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Concepts you've lost marks on recently. Revizo retests the idea, not the same question.
        </p>

        {intel.loading ? (
          <Card className="mt-6 p-8 text-center">
            <Loader2 className="h-5 w-5 animate-spin mx-auto text-primary" />
          </Card>
        ) : open.length === 0 ? (
          <Card className="mt-6 p-6">
            <p className="text-sm font-medium flex items-center gap-2"><Brain className="h-4 w-4 text-primary" /> Nothing tracked yet</p>
            <p className="text-sm text-muted-foreground mt-2">
              {intel.totalQuestions === 0
                ? "Complete a revision session and any concepts you get wrong will appear here automatically."
                : "You've cleared every tracked mistake. Keep practising and Revizo will flag new ones as they appear."}
            </p>
            <Button asChild className="mt-4 min-h-11">
              <Link to="/revise/session">Start a session</Link>
            </Button>
          </Card>
        ) : (
          <div className="mt-6 space-y-3">
            {open.map((m) => (
              <Card key={m.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">❌ {m.concept}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {m.subject} · {m.topic} · {m.misses} recent mistake{m.misses === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button asChild size="sm" className="min-h-10">
                      <Link to="/revise/session" search={{ subject: m.subject, topic: m.topic, concept: m.concept }}>
                        Review
                      </Link>
                    </Button>
                    <Button
                      size="sm" variant="outline" className="min-h-10"
                      disabled={busy === m.id}
                      onClick={() => markReviewed(m.id)}
                    >
                      {busy === m.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {open.length > 0 && (
          <Card className="mt-4 p-4 flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">{intel.insights[0]}</p>
          </Card>
        )}

        {resolved.length > 0 && (
          <div className="mt-8">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Fixed</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {resolved.slice(0, 20).map((m) => (
                <span key={m.id} className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                  ✅ {m.concept}
                </span>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
