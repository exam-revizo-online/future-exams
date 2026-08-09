import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Sparkles } from "lucide-react";
import { listActiveCampaigns } from "@/lib/campaigns.functions";
import { currentSeason } from "@/lib/seasonal";

/**
 * Seasonal promo card. Content comes from the live campaigns table and falls
 * back to the date-driven season, so Results Day content disappears and Back to
 * School takes over automatically from 22 August.
 */
export function SeasonalPromo({ className = "" }: { className?: string }) {
  const { data } = useQuery({
    queryKey: ["active-campaigns"],
    queryFn: () => listActiveCampaigns(),
    staleTime: 10 * 60 * 1000,
  });

  const season = currentSeason();
  const campaign = data?.[0];

  const title = campaign?.title ?? (season.kind !== "none" ? season.title : null);
  if (!title) return null;

  const body = campaign?.body ?? season.blurb;
  const ctaLabel = campaign?.cta_label ?? season.ctaLabel;
  const href = campaign?.cta_href ?? season.ctaHref;
  const isResults = (campaign?.kind ?? season.kind) === "results_day";

  return (
    <section
      className={`glass rounded-3xl border border-primary/20 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 ${className}`}
      aria-label={title}
    >
      <div className="h-10 w-10 shrink-0 rounded-2xl bg-brand-gradient/20 flex items-center justify-center">
        {isResults ? (
          <CalendarDays className="h-5 w-5 text-primary" />
        ) : (
          <Sparkles className="h-5 w-5 text-primary" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold text-base">{title}</h2>
        <p className="text-sm text-muted-foreground mt-0.5">{body}</p>
      </div>
      <Link
        to={href}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-gradient px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        {ctaLabel} <ArrowRight className="h-4 w-4" />
      </Link>
    </section>
  );
}
