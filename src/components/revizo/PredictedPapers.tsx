import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Sparkles, ShieldCheck, ShoppingCart, Package, ArrowRight,
  FileCheck2, Download, GraduationCap, FileText, Eye,
} from "lucide-react";
import { predictedPapers, gcseStorefront } from "@/lib/exam-data";
import { coverUrlForSubject } from "@/lib/paper-cover-urls";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/revizo/Reveal";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SamplePaperViewer } from "@/components/revizo/SamplePaperViewer";

const HIGHLIGHTS = [
  { icon: FileCheck2, label: "Separate mark scheme" },
  { icon: Download, label: "Instant PDF download" },
  { icon: GraduationCap, label: "Exam-board style" },
  { icon: FileText, label: "Digital download" },
];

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
  const stack = storefront.slice(0, 3);

  return (
    <section id="premium" className="relative container-x pt-24 pb-20 md:pt-36 md:pb-28">
      {/* ── Premium split showcase ─────────────────────────── */}
      <div className="relative overflow-hidden rounded-[2rem] border border-primary/25 bg-gradient-to-br from-primary/15 via-accent/10 to-background p-4 sm:p-8 md:p-12">
        <div className="absolute -top-32 -right-24 h-80 w-80 rounded-full bg-brand-gradient opacity-25 blur-3xl" aria-hidden />
        <div className="absolute -bottom-40 -left-24 h-80 w-80 rounded-full bg-accent/30 opacity-25 blur-3xl" aria-hidden />

        <div className="relative grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-4 sm:gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14 items-center">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full glass px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Sparkles className="h-3 w-3 text-primary" /> Revizo Practice Papers
            </span>

            <h2 className="mt-3 sm:mt-5 text-xl sm:text-4xl md:text-5xl lg:text-[3.4rem] font-semibold tracking-tight leading-[1.08] sm:leading-[1.03]">
              Papers that feel like the{" "}
              <span className="font-serif italic text-gradient">real exam.</span>
            </h2>

            <p className="mt-3 sm:mt-5 max-w-xl text-[13px] sm:text-base md:text-lg leading-relaxed text-muted-foreground">
              Custom Revizo GCSE Practice Papers written to match official AQA, Edexcel and OCR
              structure, mark allocation and difficulty. Every paper ships with a{" "}
              <strong className="text-foreground">separate mark scheme</strong>, delivered instantly
              to your account.
            </p>

            <div className="mt-4 sm:mt-7 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-6">
              <Link
                to="/predicted"
                className="min-h-11 text-[13px] sm:text-sm font-medium text-primary hover:text-foreground transition-colors story-link"
              >
                <span className="flex min-h-11 flex-nowrap items-center gap-2">
                  <ShoppingCart className="h-4 w-4 shrink-0" />
                  <span className="min-w-0">Shop GCSE Practice Papers</span>
                </span>
              </Link>
              <Link
                to="/bundles"
                className="min-h-11 text-[13px] sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors story-link"
              >
                <span className="flex min-h-11 flex-nowrap items-center gap-2">
                  <Package className="h-4 w-4 shrink-0" />
                  <span className="min-w-0">Full Pack, £19.99 · save over 60%</span>
                </span>
              </Link>
            </div>




            <ul className="mt-4 sm:mt-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 sm:gap-y-3 max-w-lg">
              {HIGHLIGHTS.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2 text-[12px] sm:text-sm text-muted-foreground">
                  <span className="grid h-5 w-5 sm:h-6 sm:w-6 shrink-0 place-items-center rounded-full bg-success/15 text-success">
                    <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </span>
                  <span className="min-w-0 truncate">{label}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Overlapping cover stack */}
          <div className="relative">
            <div className="relative mx-auto w-full lg:w-full max-w-md aspect-[3/4]">

              <div className="absolute -inset-10 rounded-[3rem] bg-brand-gradient opacity-25 blur-3xl -z-10" aria-hidden />
              {stack.map((e, i) => (
                <div
                  key={e.productKey}
                  className="paper-tile absolute inset-0 rounded-2xl overflow-hidden border border-primary/25"
                  style={{
                    transform: `translate(${(2 - i) * 5}%, ${(i - 2) * 4}%) rotate(${(i - 2) * 3.5}deg)`,
                    zIndex: i + 1,
                  }}
                >
                  {e.coverUrl ? (
                    <img
                      src={e.coverUrl}
                      alt={`Revizo GCSE ${e.subject} Practice Paper front cover`}
                      className="h-full w-full object-cover contrast-[1.08] saturate-[1.05]"
                      loading="lazy"
                    />
                  ) : (
                    <div className="h-full w-full bg-secondary/60" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Product showcase ───────────────────────────────── */}
      <Reveal><div className="mt-12 md:mt-16 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 sm:flex sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-2xl md:text-3xl font-semibold tracking-tight">Browse Practice Papers</h3>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Eight GCSE subjects, each with a matching mark scheme. Launch price £6.99 each.
          </p>
        </div>
        <Button asChild variant="ghost" className="shrink-0 hidden sm:inline-flex">
          <Link to="/predicted">
            Browse all Practice Papers <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
        </Button>
      </div></Reveal>

      <Reveal delay={120}><div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {featured.map((e) => (
          <div
            key={e.productKey}
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/40 backdrop-blur-md transition-all duration-300 hover:-translate-y-2 hover:scale-[1.02] hover:border-primary/50 hover:shadow-[0_36px_90px_-32px_oklch(0.6_0.24_272/0.6)]"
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
                  className="h-full w-full object-cover contrast-[1.08] saturate-[1.05] transition-transform duration-500 group-hover:scale-[1.06]"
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
                <span className="text-base sm:text-lg font-semibold text-gradient">
                  £{(e.pricePence / 100).toFixed(2)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1.5 text-xs font-medium transition-colors group-hover:border-primary/50 group-hover:text-primary">
                  View paper <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSample(e)}
                className="pointer-events-auto relative z-10 mt-3 inline-flex items-center justify-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
              >
                <Eye className="h-3.5 w-3.5" /> See a sample question
              </button>
            </div>
          </div>
        ))}
      </div></Reveal>

      <div className="mt-8 flex justify-center sm:hidden">
        <Button asChild variant="outline" className="glass border-border/60 w-full">
          <Link to="/predicted">
            Browse all Practice Papers <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
        </Button>
      </div>

      <div className="mt-10 glass rounded-2xl p-5 flex items-start gap-3 max-w-3xl">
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
