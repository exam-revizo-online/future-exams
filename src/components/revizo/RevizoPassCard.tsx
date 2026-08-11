import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Check, Crown, Loader2, ExternalLink, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createPassCheckout, createPassPortalSession } from "@/lib/pass.functions";
import { REVIZO_PASS_INCLUDES, REVIZO_PASS_PENCE } from "@/lib/pass-plan";
import type { PassState } from "@/lib/entitlements.server";
import { useAuth } from "@/hooks/use-auth";

const price = `£${(REVIZO_PASS_PENCE / 100).toFixed(2)}`;

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/London",
  });
}

/** Subscribe / manage button pair for Revizo Pass. */
export function PassActions({ pass, isAdmin, compact = false }: { pass?: PassState | null; isAdmin?: boolean; compact?: boolean }) {
  const { user } = useAuth();
  const subscribe = useServerFn(createPassCheckout);
  const portal = useServerFn(createPassPortalSession);
  const [busy, setBusy] = useState(false);

  if (isAdmin) {
    return (
      <p className="inline-flex items-center gap-1.5 text-xs text-primary">
        <ShieldCheck className="h-3.5 w-3.5" /> Admin access, everything is already unlocked.
      </p>
    );
  }

  const onSubscribe = async () => {
    if (!user) {
      toast.info("Please sign in to start Revizo Pass.");
      return;
    }
    setBusy(true);
    try {
      const res = await subscribe();
      if ("error" in res) { toast.error(res.error); return; }
      window.location.href = res.url;
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onManage = async () => {
    setBusy(true);
    try {
      const res = await portal();
      if ("error" in res) { toast.error(res.error); return; }
      window.open(res.url, "_blank", "noopener");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (pass?.active) {
    return (
      <Button onClick={onManage} disabled={busy} size={compact ? "sm" : "default"} variant="outline" className="glass border-border/60">
        {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ExternalLink className="h-4 w-4 mr-2" />}
        Manage subscription
      </Button>
    );
  }

  if (!user) {
    return (
      <Button asChild size={compact ? "sm" : "default"} className="bg-brand-gradient border-0 glow-blue">
        <Link to="/sign-in">Sign in to start Revizo Pass</Link>
      </Button>
    );
  }

  return (
    <Button onClick={onSubscribe} disabled={busy} size={compact ? "sm" : "default"} className="bg-brand-gradient border-0 glow-blue">
      {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Crown className="h-4 w-4 mr-2" />}
      Start Revizo Pass, {price}/month
    </Button>
  );
}

/** Plain-English status line for a member's Pass. */
export function PassStatusLine({ pass }: { pass?: PassState | null }) {
  if (!pass || pass.status === "none") return <span className="text-muted-foreground">Not subscribed</span>;
  if (pass.status === "past_due")
    return <span className="text-warning">Payment issue, access continues while we retry</span>;
  if (pass.status === "cancelling")
    return <span className="text-warning">Cancelled, access until {formatDate(pass.currentPeriodEnd)}</span>;
  if (pass.status === "expired")
    return <span className="text-muted-foreground">Expired{pass.currentPeriodEnd ? ` on ${formatDate(pass.currentPeriodEnd)}` : ""}</span>;
  return (
    <span className="text-success">
      Active{pass.currentPeriodEnd ? ` · renews ${formatDate(pass.currentPeriodEnd)}` : ""}
    </span>
  );
}

/**
 * Compact Revizo Pass panel used on the Practice Papers and Bundles pages.
 * One-off purchases stay permanent, so this is presented as an alternative,
 * never a replacement.
 */
export function RevizoPassCard({ pass, isAdmin }: { pass?: PassState | null; isAdmin?: boolean }) {
  return (
    <section className="mt-14 rounded-3xl border border-primary/30 bg-gradient-to-br from-card via-background to-card p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide">
            <Crown className="h-3 w-3" /> Revizo Pass
          </div>
          <h2 className="mt-3 text-2xl md:text-3xl font-semibold tracking-tight">
            Everything unlocked for {price} a month
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Prefer to subscribe instead of buying papers one at a time? Revizo Pass unlocks every subject while it's
            active. Cancel any time, you keep access until the end of the period you've paid for, and anything you've
            bought outright stays yours forever.
          </p>
          <p className="mt-3 text-sm"><PassStatusLine pass={pass} /></p>
          <div className="mt-4"><PassActions pass={pass} isAdmin={isAdmin} /></div>
        </div>
        <ul className="grid gap-2 min-w-[16rem]">
          {REVIZO_PASS_INCLUDES.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
              <Check className="h-4 w-4 mt-0.5 text-success shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
