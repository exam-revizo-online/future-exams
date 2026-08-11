import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, Crown, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createPassPortalSession } from "@/lib/pass.functions";
import {
  REVIZO_PASS_PENCE,
  formatPassPrice,
  getPassPlan,
  passNeedsSelection,
  passSlotsRemaining,
} from "@/lib/pass-plan";
import type { PassState } from "@/lib/pass-plan";
import { useAuth } from "@/hooks/use-auth";
import { PassSubjectPicker } from "@/components/revizo/PassSubjectPicker";
import { PassTierBadge, PassTierLadder } from "@/components/revizo/PassTierLadder";

const price = formatPassPrice(REVIZO_PASS_PENCE);

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/London",
  });
}

/**
 * Manage / subscribe controls for Revizo Pass.
 *
 * Subscribing now happens on the tier ladder, because the member has to pick a
 * tier first, so this points there instead of starting a checkout blind.
 */
export function PassActions({
  pass,
  isAdmin,
  compact = false,
}: {
  pass?: PassState | null;
  isAdmin?: boolean;
  compact?: boolean;
}) {
  const { user } = useAuth();
  const portal = useServerFn(createPassPortalSession);
  const [busy, setBusy] = useState(false);

  if (isAdmin) {
    return (
      <p className="inline-flex items-center gap-1.5 text-xs text-primary">
        <ShieldCheck className="h-3.5 w-3.5" /> Admin access, everything is already unlocked.
      </p>
    );
  }

  const onManage = async () => {
    setBusy(true);
    try {
      const res = await portal();
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      window.open(res.url, "_blank", "noopener");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (pass?.active) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <PassTierBadge pass={pass} />
        <Button
          onClick={onManage}
          disabled={busy}
          size={compact ? "sm" : "default"}
          variant="outline"
          className="glass border-border/60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <ExternalLink className="h-4 w-4 mr-2" />
          )}
          Manage subscription
        </Button>
      </div>
    );
  }

  if (!user) {
    return (
      <Button
        asChild
        size={compact ? "sm" : "default"}
        className="bg-brand-gradient border-0 glow-blue"
      >
        <Link to="/sign-in">Sign in to start Revizo Pass</Link>
      </Button>
    );
  }

  return (
    <Button
      asChild
      size={compact ? "sm" : "default"}
      className="bg-brand-gradient border-0 glow-blue"
    >
      <Link to="/pass">
        <Crown className="h-4 w-4 mr-2" />
        Choose a Revizo Pass, from {price}/month
      </Link>
    </Button>
  );
}

/** Plain-English status line for a member's Pass. */
export function PassStatusLine({ pass }: { pass?: PassState | null }) {
  if (!pass || pass.status === "none")
    return <span className="text-muted-foreground">Not subscribed</span>;

  const plan = getPassPlan(pass.planKey);
  const name = pass.legacyAllAccess ? "Revizo Pass" : plan.label;

  if (pass.status === "past_due")
    return <span className="text-warning">Payment issue, access continues while we retry</span>;
  if (pass.status === "cancelling")
    return (
      <span className="text-warning">
        {name} cancelled, access until {formatDate(pass.currentPeriodEnd)}
      </span>
    );
  if (pass.status === "expired")
    return (
      <span className="text-muted-foreground">
        {name} expired{pass.currentPeriodEnd ? ` on ${formatDate(pass.currentPeriodEnd)}` : ""}
      </span>
    );
  return (
    <span className="text-success">
      {name} active{pass.currentPeriodEnd ? ` · renews ${formatDate(pass.currentPeriodEnd)}` : ""}
    </span>
  );
}

/**
 * Prompt shown when a capped member hasn't used all their subject slots yet.
 * Without this a new Pass member sees a subscription with nothing unlocked.
 */
export function PassSelectionPrompt({ pass }: { pass?: PassState | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (!pass || !passNeedsSelection(pass)) return null;

  const plan = getPassPlan(pass.planKey);
  const remaining = passSlotsRemaining(pass);
  const none = pass.selectedKeys.length === 0;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/30 bg-warning/5 px-4 py-3">
        <p className="flex items-start gap-2 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            {none ? (
              <>
                <span className="font-medium">Choose your subjects to start revising.</span>{" "}
                {plan.label} covers {plan.subjectCap} GCSE subjects, and you haven't picked yet.
              </>
            ) : (
              <>
                <span className="font-medium">
                  You have {remaining} subject {remaining === 1 ? "slot" : "slots"} left.
                </span>{" "}
                Add {remaining === 1 ? "one more subject" : "more subjects"} to get the most from{" "}
                {plan.label}.
              </>
            )}
          </span>
        </p>
        <Button size="sm" onClick={() => setOpen(true)} className="bg-brand-gradient border-0">
          {none ? "Choose subjects" : "Add subjects"}
        </Button>
      </div>
      <PassSubjectPicker
        open={open}
        onOpenChange={setOpen}
        pass={pass}
        onSaved={() => router.invalidate()}
      />
    </>
  );
}

/**
 * Full Revizo Pass panel used on the Practice Papers and Bundles pages.
 * One-off purchases stay permanent, so this is presented as an alternative,
 * never a replacement.
 */
export function RevizoPassCard({ pass, isAdmin }: { pass?: PassState | null; isAdmin?: boolean }) {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <section className="mt-14 rounded-3xl border border-primary/30 bg-gradient-to-br from-card via-background to-card p-6 md:p-8">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide">
          <Crown className="h-3 w-3" /> Revizo Pass
        </div>
        <h2 className="mt-3 text-2xl md:text-3xl font-semibold tracking-tight">
          Subscribe instead of buying papers one at a time
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Four tiers, so you only pay for the number of subjects you actually study. Start with three,
          go up to eight, or unlock every GCSE subject.
        </p>
        <p className="mt-3 text-sm">
          <PassStatusLine pass={pass} />
        </p>
      </div>

      <div className="mt-6">
        <PassSelectionPrompt pass={pass} />
      </div>

      <div className="mt-6">
        <PassTierLadder
          pass={pass}
          isAdmin={isAdmin}
          onChooseSubjects={() => setPickerOpen(true)}
        />
      </div>

      {pass && pass.subjectCap !== null && (
        <PassSubjectPicker
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          pass={pass}
          onSaved={() => router.invalidate()}
        />
      )}
    </section>
  );
}
