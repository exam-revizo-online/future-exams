import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Crown, BookOpen, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MEMBERSHIP_PLANS } from "@/lib/membership-plans";
import { PASS_PLANS, REVIZO_PASS_INCLUDES, formatPassPrice, getPassPlan } from "@/lib/pass-plan";
import { createPassCheckout, createPassPortalSession } from "@/lib/pass.functions";
import { useAuth } from "@/hooks/use-auth";
import type { PassState, PassPlan } from "@/lib/pass-plan";

function PlanCard({ plan, pass, isAdmin, onChooseSubjects }: {
  plan: PassPlan;
  pass?: PassState | null;
  isAdmin?: boolean;
  onChooseSubjects?: () => void;
}) {
  const { user } = useAuth();
  const checkout = useServerFn(createPassCheckout);
  const portal = useServerFn(createPassPortalSession);
  const [busy, setBusy] = useState(false);
  const current = !!pass?.active && pass.planKey === plan.key;
  const Icon = plan.subjectCap === null ? Crown : BookOpen;
  const subscribe = async () => {
    setBusy(true);
    try {
      if (pass?.active) {
        const result = await portal();
        if ("error" in result) { toast.error(result.error); return; }
        window.open(result.url, "_blank", "noopener");
      } else {
        const result = await checkout({ data: { planKey: plan.key } });
        if ("error" in result) { toast.error(result.error); return; }
        window.location.href = result.url;
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open billing. Please try again.");
    } finally { setBusy(false); }
  };

  return (
    <section className={`relative flex flex-col overflow-hidden rounded-lg border bg-card p-6 ${plan.subjectCap === null ? "border-neon-pink/25" : "border-primary/25"}`}>
      <div className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" aria-hidden="true" />
      <div className="flex items-center justify-between gap-3">
        <span className={`rounded-lg p-2 ${plan.subjectCap === null ? "bg-neon-pink/10 text-neon-pink" : "bg-primary/10 text-primary"}`}><Icon className="h-6 w-6" aria-hidden="true" /></span>
        {current && <span className="text-xs font-medium text-success">Your plan</span>}
      </div>
      <h2 className="mt-4 text-xl font-semibold">{plan.label}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{plan.tagline}</p>
      <p className="mt-6"><span className="text-3xl font-semibold">{formatPassPrice(plan.pricePence)}</span><span className="text-sm text-muted-foreground"> /month</span></p>
      <ul className="mt-5 flex-1 space-y-3 text-sm text-muted-foreground">
        {REVIZO_PASS_INCLUDES.map((item) => <li key={item} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /><span>{item}</span></li>)}
      </ul>
      <div className="mt-6">
        {isAdmin ? <p className="text-sm text-muted-foreground">Included with admin access.</p> : current && pass?.subjectCap !== null && !pass?.legacyAllAccess ? (
          <Button variant="outline" className="w-full" onClick={onChooseSubjects}>Choose or change subjects</Button>
        ) : !user ? (
          <Button asChild className="w-full"><Link to="/sign-in">Sign in to start</Link></Button>
        ) : (
          <Button onClick={subscribe} disabled={busy} variant={pass?.active ? "outline" : "default"} className="w-full">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {pass?.active ? current ? "Manage subscription" : `Switch to ${plan.shortLabel}` : `Start ${plan.shortLabel}`}
          </Button>
        )}
      </div>
    </section>
  );
}

export function PassTierLadder({ pass, isAdmin, onChooseSubjects }: {
  pass?: PassState | null;
  isAdmin?: boolean;
  onChooseSubjects?: () => void;
}) {
  return (
    <div>
      {pass?.active && pass.legacyAllAccess && <p className="mb-5 text-sm text-muted-foreground">You keep your existing all-subject access at your current price unless you choose to change your subscription.</p>}
      <div className="grid gap-6 sm:grid-cols-2">
        {MEMBERSHIP_PLANS.map(({ key }) => <PlanCard key={key} plan={PASS_PLANS[key]} pass={pass} isAdmin={isAdmin} onChooseSubjects={onChooseSubjects} />)}
      </div>
      <p className="mt-5 text-sm text-muted-foreground">Cancel any time. Access continues until the end of your paid period. Papers and bundles bought separately stay yours. Payments already taken are non-refundable.</p>
    </div>
  );
}

export function PassTierBadge({ pass }: { pass?: PassState | null }) {
  if (!pass?.active) return null;
  return <span className="inline-flex items-center gap-1.5 text-xs text-primary"><Crown className="h-3.5 w-3.5" />{getPassPlan(pass.planKey).label}</span>;
}
