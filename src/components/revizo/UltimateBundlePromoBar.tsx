import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Sparkles } from "lucide-react";
import { listBundles } from "@/lib/bundles.functions";
import { ULTIMATE_BUNDLE_SLUG, formatPence } from "@/lib/bundle-covers";

function useTimeLeft(iso: string | null | undefined) {
  // SSR-safe: `now` stays null until after mount so the server HTML and the
  // first client render agree (a Date.now() seed hydration-mismatches).
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!iso) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [iso]);
  if (!iso || now === null) return null;
  const ms = new Date(iso).getTime() - now;
  if (Number.isNaN(ms) || ms <= 0) return null;
  const total = Math.floor(ms / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    mins: Math.floor((total % 3600) / 60),
    secs: total % 60,
  };
}


/**
 * Site-wide promo strip for the Ultimate GCSE Bundle sale, shown above the
 * navigation with a live countdown to the end of the offer.
 */
export function UltimateBundlePromoBar() {
  const { data: bundles } = useQuery({
    queryKey: ["bundles"],
    queryFn: () => listBundles(),
    staleTime: 5 * 60 * 1000,
  });
  const bundle = bundles?.find((b) => b.slug === ULTIMATE_BUNDLE_SLUG);
  const left = useTimeLeft(bundle?.sale_ends_at);

  if (!bundle || !left) return null;
  const onSale = !!bundle.list_price_pence && bundle.list_price_pence > bundle.price_pence;

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="w-full border-b border-primary/25 bg-brand-gradient/90 bg-gradient-to-r from-primary/25 via-accent/20 to-primary/25">
      <Link
        to="/bundles/$slug"
        params={{ slug: ULTIMATE_BUNDLE_SLUG }}
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-1.5 text-center text-[11px] sm:text-xs font-medium"
      >
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Sparkles className="h-3.5 w-3.5 text-accent" /> Ultimate GCSE Bundle
        </span>
        {onSale && (
          <span className="inline-flex items-center gap-1.5">
            <span className="font-semibold text-gradient">{formatPence(bundle.price_pence)}</span>
            <span className="text-muted-foreground line-through">{formatPence(bundle.list_price_pence as number)}</span>
          </span>
        )}
        <span className="text-muted-foreground">Offer ends in</span>
        <span className="font-mono tabular-nums font-semibold">
          {left.days}d {pad(left.hours)}h {pad(left.mins)}m {pad(left.secs)}s
        </span>
        <span className="inline-flex items-center gap-1 text-primary">
          View bundle <ArrowRight className="h-3 w-3" />
        </span>
      </Link>
    </div>
  );
}
