import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ShieldCheck, ArrowRight, FileText, Eye,
} from "lucide-react";
import { predictedPapers, gcseStorefront } from "@/lib/exam-data";
import { coverUrlForSubject } from "@/lib/paper-cover-urls";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SamplePaperViewer } from "@/components/revizo/SamplePaperViewer";

function useStorefront() {
  return useMemo(
    () =>
      gcseStorefront.map((card) => {
        const product = predictedPapers.find((p) => p.id === card.productKey);
        return {
          productKey: card.productKey,
          subject: card.subject,
          coverSubject: card.coverSubject,
          board: product?.board ?? "AQA-style",
          pricePence: product?.pricePence ?? 699,
          format: card.format,
          coverUrl: coverUrlForSubject(card.coverSubject),
        };
      }),
    []
  );
}

export function PredictedPapers() {
  const storefront = useStorefront();
  const [sample, setSample] = useState<ReturnType<typeof useStorefront>[number] | null>(null);
  const featured = storefront.slice(0, 4);

  return (
    <section id="premium" className="container-x py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-semibold text-neon-pink">YOUR NEXT CHALLENGE</p>
          <h2 className="text-2xl md:text-3xl font-semibold">Practice papers</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Eight GCSE subjects, each with a matching mark scheme. Launch price £6.99 each.
          </p>
        </div>
        <Button asChild variant="ghost" className="shrink-0 hidden sm:inline-flex">
          <Link to="/predicted">
            Browse all Practice Papers <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {featured.map((e) => (
          <div
            key={e.productKey}
            className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary/50"
          >
            {/* Full-card link sits behind the content so the sample button
                stays independently tappable on touch devices. */}
            <Link
              to="/predicted/$productKey"
              params={{ productKey: e.productKey }}
              aria-label={`View GCSE ${e.subject} Practice Paper`}
              className="absolute inset-0 z-0"
            />
            <div className="pointer-events-none relative aspect-[3/4] overflow-hidden bg-secondary/40">
              {e.coverUrl ? (
                <img
                  src={e.coverUrl}
                  alt={`Revizo GCSE ${e.subject} Practice Paper front cover`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="h-full w-full grid place-items-center text-muted-foreground">
                  <FileText className="h-8 w-8" />
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background/90 to-transparent" aria-hidden />
              <span className="absolute bottom-3 left-3 rounded-full bg-background/70 backdrop-blur px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground border border-border/50">
                {e.board}
              </span>
            </div>

            <div className="pointer-events-none relative flex flex-1 flex-col p-3 sm:p-4">
              <div className="min-w-0">
                <h4 className="truncate font-semibold text-sm sm:text-base leading-tight">{e.subject}</h4>
                <p className="mt-1 text-xs text-muted-foreground truncate">GCSE · {e.format}</p>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-base sm:text-lg font-semibold text-foreground">
                  £{(e.pricePence / 100).toFixed(2)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1.5 text-xs font-medium transition-colors group-hover:border-primary/50 group-hover:text-primary">
                  View paper <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
              <Button
                variant="outline"
                type="button"
                onClick={() => setSample(e)}
                className="pointer-events-auto relative z-10 mt-3 inline-flex items-center justify-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
              >
                <Eye className="h-3.5 w-3.5" /> See a sample question
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex justify-center sm:hidden">
        <Button asChild variant="outline" className="glass border-border/60 w-full">
          <Link to="/predicted">
            Browse all Practice Papers <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
        </Button>
      </div>

      <div className="mt-8 border-t border-border pt-5 flex items-start gap-3 max-w-3xl">
        <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
        <p className="text-sm text-muted-foreground">
          Custom Revizo Practice Paper, not an official exam board paper. Written using the official
          spec and mark schemes as structural references only.
        </p>
      </div>

      <Dialog open={!!sample} onOpenChange={(o) => !o && setSample(null)}>
        <DialogContent className="max-w-3xl w-[calc(100vw-1.5rem)] p-0 glass-strong border-border/60 max-h-[90vh] flex flex-col overflow-hidden">
          {sample && (
            <>
              <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/40 shrink-0">
                <DialogTitle className="text-lg pr-8">GCSE {sample.subject} — sample preview</DialogTitle>
                <DialogDescription className="text-xs">
                  A watermarked cover and example questions. The full paper and mark scheme are included when you buy.
                </DialogDescription>
              </DialogHeader>
              <div className="flex-1 min-h-0 overflow-y-auto p-4">
                <SamplePaperViewer subject={sample.subject} coverSubject={sample.coverSubject} />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
