import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { gcseStorefront } from "@/lib/exam-data";
import { coverUrlForSubject } from "@/lib/paper-cover-urls";

export function PredictedPapers() {
  return (
    <section className="px-4 py-10 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <Clock className="h-3.5 w-3.5" /> Coming soon
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Revizo practice papers
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              We’re checking every new paper and mark scheme before release. For practice you can use now, find official past papers by subject and exam board.
            </p>
          </div>
          <Button asChild variant="outline" className="shrink-0">
            <Link to="/past-papers">Find past papers <ArrowRight className="ml-1 h-4 w-4" /></Link>
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {gcseStorefront.slice(0, 4).map((card) => {
            const cover = coverUrlForSubject(card.coverSubject);
            return (
              <Link
                key={card.productKey}
                to="/past-papers"
                className="overflow-hidden rounded-xl border border-border/60 bg-card transition-colors hover:border-primary/40"
                aria-label={`Find ${card.subject} past papers`}
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                  {cover && (
                    <img
                      src={cover}
                      alt={`Revizo ${card.subject} practice paper cover, coming soon`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  )}
                  <span className="absolute right-2 top-2 rounded-full bg-background/90 px-2 py-1 text-[10px] font-semibold text-foreground">
                    Coming soon
                  </span>
                </div>
                <div className="p-3">
                  <h3 className="text-sm font-semibold">{card.subject}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">Find official past papers</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
