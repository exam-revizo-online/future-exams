/**
 * THE single Practice Paper purchase flow.
 *
 * Every "Buy" entry point in the app (storefront grid, product page, sample
 * modal, promos) opens this dialog. It always runs:
 *   configure board style / tier / paper  →  review the exact version  →  Stripe
 *
 * There is no legacy shortcut: the generic "Confirm your purchase" modal is
 * gone, and the confirmation step always names the exact variant being bought.
 */
import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingCart,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VariantConfigurator, type VariantDraft } from "@/components/revizo/VariantConfigurator";
import { WelcomeOfferPrice } from "@/components/revizo/WelcomeOfferBanner";

import {
  defaultSelection,
  resolveVariant,
  variantConfigForProduct,
  variantIncludes,
  variantLabel,
} from "@/lib/variants/catalogue";
import { gcseStorefront, predictedPapers } from "@/lib/exam-data";
import { useAuth } from "@/hooks/use-auth";
import { getGuestId } from "@/lib/guest-id";
import { createPredictedPaperCheckout } from "@/lib/checkout.functions";
import {
  createGuestPredictedPaperCheckout,
  GUEST_PURCHASE_LIMIT,
} from "@/lib/guest-checkout.functions";
import {
  ensureClerkSupabaseToken,
  logProtectedActionError,
} from "@/integrations/clerk/token-bridge";

export function emptyDraft(productKey: string): VariantDraft {
  const sel = defaultSelection(productKey);
  return {
    boardStyle: sel?.boardStyle ?? null,
    tier: sel?.tier ?? null,
    paperId: sel?.paperId ?? null,
  };
}

function checkoutEnvironment() {
  const t = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;
  if (t?.startsWith("pk_test_")) return "sandbox" as const;
  if (t?.startsWith("pk_live_")) return "live" as const;
  return null;
}

interface Props {
  /** Product key of the subject being bought, or null when closed. */
  productKey: string | null;
  onClose: () => void;
  /** Seed the picker (e.g. the product page's on-page selection). */
  initialDraft?: VariantDraft;
  /** Called when the buyer wants to see the sample for the current selection. */
  onViewSample?: (draft: VariantDraft) => void;
  /** Guest purchases left on this device, when known. */
  guestRemaining?: number;
}

export function PaperPurchaseFlow({
  productKey,
  onClose,
  initialDraft,
  onViewSample,
  guestRemaining,
}: Props) {
  const open = !!productKey;
  const card = productKey
    ? (gcseStorefront.find((c) => c.productKey === productKey) ?? null)
    : null;
  const product = productKey ? (predictedPapers.find((p) => p.id === productKey) ?? null) : null;
  const config = productKey ? variantConfigForProduct(productKey) : null;

  const { user, loading: authLoading } = useAuth();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const startCheckout = useServerFn(createPredictedPaperCheckout);
  const startGuestCheckout = useServerFn(createGuestPredictedPaperCheckout);

  const [step, setStep] = useState<"configure" | "review">(config ? "configure" : "review");
  const [draft, setDraft] = useState<VariantDraft>({ boardStyle: null, tier: null, paperId: null });
  const [agreed, setAgreed] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limitHit, setLimitHit] = useState(false);

  // Reset whenever a different subject is opened.
  useEffect(() => {
    if (!productKey) return;
    setDraft(initialDraft ?? emptyDraft(productKey));
    setStep(variantConfigForProduct(productKey) ? "configure" : "review");
    setAgreed(false);
    setError(null);
    setLimitHit(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productKey]);

  const resolution = useMemo(
    () => (productKey && config ? resolveVariant({ productKey, ...draft }) : null),
    [productKey, config, draft],
  );
  const selection = resolution?.selection ?? null;
  const ready = !config || !!selection;

  const price = product?.pricePence ?? 699;
  const label = selection
    ? variantLabel(selection)
    : `GCSE ${card?.subject ?? "Practice Paper"} (${product?.board ?? "AQA-style"}), Revizo Practice Paper`;
  const variantPayload = selection
    ? {
        boardStyle: selection.boardStyle,
        tier: selection.tier ?? undefined,
        paperId: selection.paperId,
      }
    : undefined;

  const guestLimitReached = !user && !authLoading && guestRemaining === 0;

  const onConfirm = async () => {
    if (!productKey) return;
    if (!ready) {
      toast.error(resolution?.reason ?? "Choose your exam board style, tier and paper first.");
      return;
    }
    if (!agreed) {
      toast.error("Please confirm the non-refundable digital policy.");
      return;
    }
    if (!checkoutEnvironment()) {
      const m = "Payments are not configured for this build yet.";
      setError(m);
      toast.error(m);
      return;
    }
    setError(null);
    setLoading(true);
    let redirecting = false;
    try {
      if (user) {
        await ensureClerkSupabaseToken({
          action: "predicted checkout",
          getToken,
          isLoaded: isLoaded === true,
          isSignedIn: isSignedIn === true,
        });
        const res = await startCheckout({
          data: { productKey, paperLabel: label, variant: variantPayload },
        });
        if (res?.error) {
          setError(res.error);
          toast.error(res.error);
          setLoading(false);
          return;
        }
        if (res?.url) {
          redirecting = true;
          window.location.assign(res.url);
          return;
        }
      } else {
        const guestId = getGuestId();
        const res = await startGuestCheckout({
          data: {
            productKey,
            paperLabel: label,
            guestId,
            email: email || undefined,
            variant: variantPayload,
          },
        });
        if ("error" in res && res.error) {
          if ("limitReached" in res && res.limitReached) setLimitHit(true);
          setError(res.error);
          toast.error(res.error);
          setLoading(false);
          return;
        }
        if ("url" in res && res.url) {
          redirecting = true;
          window.location.assign(res.url);
          return;
        }
      }
      const m = "Could not start checkout.";
      setError(m);
      toast.error(m);
    } catch (e) {
      logProtectedActionError("predicted checkout", e);
      const m = (e as Error).message || "Checkout failed.";
      setError(m);
      toast.error(m);
    } finally {
      if (!redirecting) setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="glass-strong border-border/60 max-w-lg w-[calc(100vw-1.5rem)] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">
            {step === "configure" ? "Choose your paper" : "Confirm your Practice Paper"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            GCSE {card?.subject ?? "Practice Paper"} · £{(price / 100).toFixed(2)} · permanent
            access
          </DialogDescription>
        </DialogHeader>

        {limitHit || guestLimitReached ? (
          <>
            <div className="glass rounded-xl p-4 flex items-start gap-3">
              <UserPlus className="h-5 w-5 text-primary mt-0.5" />
              <p className="text-sm text-muted-foreground">
                You've reached the guest purchase limit ({GUEST_PURCHASE_LIMIT} papers). Create a
                free account to keep buying and to keep every paper in one library.
              </p>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button asChild className="bg-brand-gradient border-0">
                <Link to="/sign-up">Create free account</Link>
              </Button>
            </DialogFooter>
          </>
        ) : step === "configure" && config ? (
          <>
            <VariantConfigurator config={config} draft={draft} onChange={setDraft} compact />

            {!ready && resolution?.reason && (
              <p className="flex items-center gap-1.5 text-xs text-warning">
                <Lock className="h-3.5 w-3.5" /> {resolution.reason}
              </p>
            )}

            <DialogFooter className="gap-2 sm:justify-between">
              {onViewSample ? (
                <Button
                  variant="outline"
                  className="glass border-border/60"
                  onClick={() => onViewSample(draft)}
                >
                  <Eye className="h-4 w-4 mr-2" /> View sample
                </Button>
              ) : (
                <span />
              )}
              <Button
                onClick={() => setStep("review")}
                disabled={!ready}
                className="bg-brand-gradient border-0 glow-blue"
              >
                Review selection <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
              <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Your selection
              </div>
              <div className="mt-2 text-base font-semibold">GCSE {card?.subject}</div>
              {selection ? (
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <Row term="Exam board style" value={selection.boardStyle} />
                  {selection.tier && <Row term="Tier" value={`${selection.tier} tier`} />}
                  <Row term="Paper" value={selection.paperLabel} />
                  <Row term="Access" value="Permanent" />
                </dl>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  {product?.board ?? "AQA-style"} · single version
                </p>
              )}
              <ul className="mt-3 space-y-1.5">
                {(selection
                  ? variantIncludes(selection)
                  : [
                      "Complete question paper (PDF)",
                      "Matching mark scheme (PDF)",
                      "Relevant diagrams and resources",
                    ]
                ).map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success mt-0.5 shrink-0" /> {item}
                  </li>
                ))}
              </ul>
              <div className="mt-3 text-2xl font-semibold text-gradient">
                £{(price / 100).toFixed(2)}
              </div>
            </div>

            <WelcomeOfferPrice kind="paper" amountPence={price} enabled={!!user} />


            {!user && !authLoading && (
              <div className="space-y-1.5">
                <Label htmlFor="flow-email" className="text-xs">
                  Email for your receipt & download link
                </Label>
                <Input
                  id="flow-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
                <p className="text-[11px] text-muted-foreground">
                  Or{" "}
                  <Link to="/sign-in" className="underline">
                    sign in
                  </Link>{" "}
                  to link this paper to your account.
                  {typeof guestRemaining === "number" &&
                    ` ${guestRemaining} guest purchase${guestRemaining === 1 ? "" : "s"} left on this device.`}
                </p>
              </div>
            )}

            <div className="flex items-start gap-2 glass rounded-xl p-3">
              <Checkbox
                id="flow-agree"
                checked={agreed}
                onCheckedChange={(v) => setAgreed(Boolean(v))}
                className="mt-0.5"
              />
              <Label
                htmlFor="flow-agree"
                className="text-xs leading-snug font-normal cursor-pointer"
              >
                I understand digital products are non-refundable once accessed or delivered, except
                where required by law.
              </Label>
            </div>

            {error && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <p className="font-medium">Checkout error</p>
                <p className="mt-1 leading-relaxed">{error}</p>
              </div>
            )}

            <p className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> Secure UK checkout
            </p>

            <DialogFooter className="gap-2 sm:justify-between">
              {config ? (
                <Button variant="ghost" onClick={() => setStep("configure")}>
                  <ArrowLeft className="h-4 w-4 mr-2" /> Change selection
                </Button>
              ) : (
                <Button variant="ghost" onClick={onClose}>
                  Cancel
                </Button>
              )}
              <Button
                onClick={onConfirm}
                disabled={loading || !agreed || !ready}
                className="bg-brand-gradient border-0 glow-blue"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Redirecting…
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4 mr-2" /> Buy this version
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Row({ term, value }: { term: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="font-medium text-foreground">{value}</dd>
    </div>
  );
}
