import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Check, Loader2, ShieldCheck, Sparkle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { createPassCheckout, joinPassWaitlist } from "@/lib/pass.functions";
import {
  PASS_PLANS,
  PASS_PLAN_ORDER,
  REVIZO_PASS_INCLUDES,
  formatPassPrice,
  getPassPlan,
  passPlanRank,
} from "@/lib/pass-plan";
import type { PassPlan, PassState } from "@/lib/pass-plan";

/** Waitlist form shown on the Diamond tier while it's still coming soon. */
function DiamondWaitlist({ planKey }: { planKey: string }) {
  const { user } = useAuth();
  const join = useServerFn(joinPassWaitlist);
  const [email, setEmail] = useState(user?.primaryEmailAddress?.emailAddress ?? "");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <p className="inline-flex items-center gap-1.5 text-xs text-sky-200">
        <Check className="h-3.5 w-3.5" /> You're on the list. We'll email you the moment it launches.
      </p>
    );
  }

  const onJoin = async () => {
    setBusy(true);
    try {
      const res = await join({ data: { email, planKey, source: "pass_ladder" } });
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      setDone(true);
      toast.success(
        res.alreadyJoined ? "You were already on the list." : "Added to the waitlist.",
      );
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-9 text-sm"
          aria-label="Email for the Revizo Diamond Pass waitlist"
        />
        <Button size="sm" variant="outline" onClick={onJoin} disabled={busy || !email}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Notify me"}
        </Button>
      </div>
      <p className="text-[11px] text-muted-foreground">
        One email at launch. No marketing, and you can unsubscribe any time.
      </p>
    </div>
  );
}

function TierCard({
  plan,
  pass,
  isAdmin,
  onChooseSubjects,
}: {
  plan: PassPlan;
  pass?: PassState | null;
  isAdmin?: boolean;
  onChooseSubjects?: () => void;
}) {
  const { user } = useAuth();
  const subscribe = useServerFn(createPassCheckout);
  const [busy, setBusy] = useState(false);

  const isCurrent = !!pass?.active && pass.planKey === plan.key && !pass.legacyAllAccess;
  const currentRank = pass?.active ? passPlanRank(pass.planKey) : -1;
  const thisRank = passPlanRank(plan.key);

  const onSubscribe = async () => {
    if (!user) {
      toast.info("Please sign in to start a Revizo Pass.");
      return;
    }
    setBusy(true);
    try {
      const res = await subscribe({ data: { planKey: plan.key } });
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      window.location.href = res.url;
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const capLine =
    plan.subjectCap === null
      ? plan.key === "revizo_pass_diamond"
        ? "Every subject, GCSE and A-Level"
        : "Every GCSE subject"
      : `${plan.subjectCap} GCSE subjects of your choice`;

  return (
    <div
      className={cn(
        "relative flex flex-col rounded-3xl border bg-card/60 p-5 backdrop-blur transition",
        plan.accent.ring,
        isCurrent && plan.accent.glow,
        plan.comingSoon && "opacity-95",
      )}
    >
      {isCurrent && (
        <span
          className={cn(
            "absolute -top-2.5 left-5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
            plan.accent.chip,
          )}
        >
          Your plan
        </span>
      )}
      {plan.comingSoon && (
        <span
          className={cn(
            "absolute -top-2.5 left-5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
            plan.accent.chip,
          )}
        >
          Coming soon
        </span>
      )}

      {/* Official tier icon. Do not substitute or recolour these. */}
      <img
        src={plan.icon}
        alt={`${plan.label} icon`}
        width={64}
        height={64}
        loading="lazy"
        className="h-16 w-16 rounded-2xl"
      />

      <h3 className={cn("mt-3 text-lg font-semibold tracking-tight", plan.accent.text)}>
        {plan.label}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>

      <p className="mt-4">
        {plan.comingSoon ? (
          <span className="text-2xl font-semibold tracking-tight text-muted-foreground">TBC</span>
        ) : (
          <>
            <span className="text-3xl font-semibold tracking-tight">
              {formatPassPrice(plan.pricePence)}
            </span>
            <span className="text-sm text-muted-foreground"> /month</span>
          </>
        )}
      </p>

      <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium">
        <Sparkle className={cn("h-3.5 w-3.5", plan.accent.text)} />
        {capLine}
      </p>

      <ul className="mt-4 grid gap-1.5 text-sm text-muted-foreground">
        {REVIZO_PASS_INCLUDES.slice(0, 4).map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 pt-1">
        {isAdmin ? (
          <p className="inline-flex items-center gap-1.5 text-xs text-primary">
            <ShieldCheck className="h-3.5 w-3.5" /> Included with admin access
          </p>
        ) : plan.comingSoon ? (
          <DiamondWaitlist planKey={plan.key} />
        ) : isCurrent ? (
          plan.subjectCap !== null ? (
            <Button size="sm" variant="outline" onClick={onChooseSubjects} className="w-full">
              {pass!.selectedKeys.length >= plan.subjectCap
                ? "Change your subjects"
                : `Choose your ${plan.subjectCap} subjects`}
            </Button>
          ) : (
            <p className="text-xs text-success">Everything unlocked. Nothing to choose.</p>
          )
        ) : !user ? (
          <Button asChild size="sm" className="w-full bg-brand-gradient border-0">
            <Link to="/sign-in">Sign in to start</Link>
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={onSubscribe}
            disabled={busy}
            variant={currentRank >= 0 ? "outline" : "default"}
            className={cn("w-full", currentRank < 0 && "bg-brand-gradient border-0")}
          >
            {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {currentRank < 0
              ? `Start ${plan.shortLabel}`
              : thisRank > currentRank
                ? `Upgrade to ${plan.shortLabel}`
                : `Switch to ${plan.shortLabel}`}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * The full four-tier Revizo Pass ladder.
 *
 * Diamond is shown so students can see where the product is going, but it
 * cannot be checked out; the server refuses it too.
 */
export function PassTierLadder({
  pass,
  isAdmin,
  onChooseSubjects,
}: {
  pass?: PassState | null;
  isAdmin?: boolean;
  onChooseSubjects?: () => void;
}) {
  const legacy = !!pass?.active && pass.legacyAllAccess;

  return (
    <div>
      {legacy && (
        <p className="mb-5 rounded-2xl border border-success/25 bg-success/5 px-4 py-3 text-sm">
          <span className="font-medium text-success">You're on an original Revizo Pass.</span>{" "}
          You keep every GCSE subject at the price you already pay, with no subject limit. Nothing
          changes unless you choose to switch plans yourself.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PASS_PLAN_ORDER.map((key) => (
          <TierCard
            key={key}
            plan={PASS_PLANS[key]}
            pass={pass}
            isAdmin={isAdmin}
            onChooseSubjects={onChooseSubjects}
          />
        ))}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Cancel any time and you keep access until the end of the period you've paid for. Anything you
        buy outright, including the Ultimate GCSE Bundle, stays yours forever and is never affected
        by a subscription ending. Prices include VAT where applicable.
      </p>
    </div>
  );
}

/** Small inline badge showing which tier a member is on. */
export function PassTierBadge({ pass }: { pass?: PassState | null }) {
  if (!pass?.active) return null;
  const plan = getPassPlan(pass.planKey);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
        plan.accent.chip,
      )}
    >
      <img src={plan.icon} alt="" className="h-3.5 w-3.5 rounded" />
      {pass.legacyAllAccess ? "Revizo Pass · all subjects" : plan.label}
    </span>
  );
}
