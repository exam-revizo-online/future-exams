/**
 * New Student Offer — display-only UI.
 *
 * Everything shown here comes from the server (`use-welcome-offer`). The
 * WELCOME15 field is a convenience only: typing it never grants a discount,
 * the server decides.
 */
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgePercent, Clock, Gift, Loader2, Tag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useWelcomeOffer, useWelcomeQuote } from "@/hooks/use-welcome-offer";
import { WELCOME_CODE, WELCOME_RATES, formatRemaining, gbp } from "@/lib/welcome-offer";

/** SSR-safe ticking clock: null until mounted so server/client HTML agree. */
function useNow(active: boolean) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    if (!active) return;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

/** Premium banner for the dashboard / storefront. Hidden unless available. */
export function WelcomeOfferBanner({ className = "" }: { className?: string }) {
  const { offer, isAvailable } = useWelcomeOffer();
  const now = useNow(isAvailable);

  if (!isAvailable || !offer?.expiresAt) return null;
  const remaining = now ? formatRemaining(offer.expiresAt, now) : null;
  if (remaining === "Expired") return null;

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/15 via-accent/10 to-primary/15 p-4 sm:p-5 ${className}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-primary font-semibold">
            <BadgePercent className="h-3.5 w-3.5" /> New Student Offer
          </div>
          <h2 className="mt-1.5 text-lg sm:text-xl font-semibold leading-tight">
            {offer.paperPercent}% off your first Practice Paper ·{" "}
            <span className="font-serif italic text-gradient font-normal">
              {offer.bundlePercent}% off your first bundle
            </span>
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Applied automatically at checkout, plus a free subject Revision Checklist.
            {remaining && (
              <span className="ml-1 inline-flex items-center gap-1 text-foreground/80">
                <Clock className="h-3 w-3" /> {remaining} left
              </span>
            )}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button asChild size="sm" className="bg-brand-gradient border-0 glow-blue">
            <Link to="/predicted">
              Browse papers <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="glass border-border/60">
            <Link to="/bundles">Bundles</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

/**
 * Checkout-step price block: shows the server-quoted discount, an optional
 * WELCOME15 field and the bonus line.
 */
export function WelcomeOfferPrice({
  kind,
  amountPence,
  slug,
  enabled = true,
}: {
  kind: "paper" | "bundle";
  amountPence: number;
  slug?: string;
  enabled?: boolean;
}) {
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<string | undefined>(undefined);
  const { quote, loading } = useWelcomeQuote({
    kind,
    amountPence,
    ...(slug ? { slug } : {}),
    ...(applied ? { code: applied } : {}),
    enabled,
  });

  if (!enabled) return null;

  const showCodeField = !quote?.applies;

  return (
    <div className="space-y-2">
      {loading && !quote && (
        <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" /> Checking your offers…
        </p>
      )}

      {quote?.applies && (
        <div className="rounded-xl border border-success/30 bg-success/10 p-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] font-semibold text-success">
            <BadgePercent className="h-3.5 w-3.5" /> New Student Offer applied
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-gradient">
              {gbp(quote.totalPence)}
            </span>
            <span className="text-sm text-muted-foreground line-through">
              {gbp(quote.subtotalPence)}
            </span>
            <span className="text-xs font-medium text-success">
              −{quote.percentOff}% ({gbp(quote.discountPence)} off)
            </span>
          </div>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Gift className="h-3 w-3 text-accent" /> Includes a free subject Revision Checklist
          </p>
        </div>
      )}

      {quote && !quote.applies && quote.reason && (
        <p className="text-[11px] text-muted-foreground">{quote.reason}</p>
      )}

      {showCodeField && (
        <div className="space-y-1.5">
          <Label htmlFor="welcome-code" className="text-xs inline-flex items-center gap-1.5">
            <Tag className="h-3 w-3" /> Promo code (optional)
          </Label>
          <div className="flex gap-2">
            <Input
              id="welcome-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={WELCOME_CODE}
              className="h-9 text-sm"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="glass border-border/60 h-9"
              onClick={() => setApplied(code.trim() || undefined)}
              disabled={!code.trim() || loading}
            >
              Apply
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            New accounts get {WELCOME_RATES.paper}% off a first Practice Paper and{" "}
            {WELCOME_RATES.bundle}% off a first bundle automatically — no code needed.
          </p>
        </div>
      )}
    </div>
  );
}
