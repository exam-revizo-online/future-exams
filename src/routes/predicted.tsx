import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { Lock, ShieldCheck, Sparkles, Loader2, UserPlus } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { predictedPapers, type PredictedPaper } from "@/lib/exam-data";
import { createPredictedPaperCheckout } from "@/lib/checkout.functions";
import {
  createGuestPredictedPaperCheckout,
  getGuestPurchaseCount,
  GUEST_PURCHASE_LIMIT,
} from "@/lib/guest-checkout.functions";
import { getGuestId } from "@/lib/guest-id";
import { useRecordActivity } from "@/hooks/use-record-activity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { toast } from "sonner";

function getCheckoutEnvironment() {
  const t = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;
  if (t?.startsWith("pk_test_")) return "sandbox" as const;
  if (t?.startsWith("pk_live_")) return "live" as const;
  return null;
}

export const Route = createFileRoute("/predicted")({
  head: () => ({
    meta: [
      { title: "Predicted Papers — Revizo" },
      { name: "description", content: "Custom Revizo predicted papers written in official UK exam board style — GCSE & A-Level, secure checkout." },
      { property: "og:title", content: "Predicted Papers — Revizo" },
      { property: "og:description", content: "AI-crafted predicted exam papers in official UK exam board style, with secure guest or member checkout." },
      { property: "og:url", content: "https://examrevizo.online/predicted" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/predicted" }],
  }),
  component: PredictedPage,
});

function PredictedPage() {
  useRecordActivity("predicted_paper");
  const [selected, setSelected] = useState<PredictedPaper | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [guestCount, setGuestCount] = useState<number>(0);
  const [limitHit, setLimitHit] = useState(false);

  const { user, loading: authLoading } = useAuth();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const navigate = useNavigate();
  const startCheckout = useServerFn(createPredictedPaperCheckout);
  const startGuestCheckout = useServerFn(createGuestPredictedPaperCheckout);
  const fetchGuestCount = useServerFn(getGuestPurchaseCount);
  const checkoutEnv = getCheckoutEnvironment();

  useEffect(() => {
    if (authLoading || user) return;
    const guestId = getGuestId();
    if (!guestId) return;
    fetchGuestCount({ data: { guestId } })
      .then((r) => setGuestCount(r.count))
      .catch(() => {});
  }, [authLoading, user, fetchGuestCount]);

  const remaining = Math.max(0, GUEST_PURCHASE_LIMIT - guestCount);
  const guestLimitReached = !user && !authLoading && remaining === 0;

  const openBuy = (p: PredictedPaper) => {
    setSelected(p);
    setAgreed(false);
    setCheckoutError(null);
    setLimitHit(false);
    setGuestMode(!user);
    setEmail("");
  };

  const onBuy = async () => {
    if (!selected) return;
    if (!agreed) {
      toast.error("Please confirm you understand the non-refundable digital policy.");
      return;
    }
    if (!checkoutEnv) {
      const m = "Payments are not configured for this build yet.";
      setCheckoutError(m); toast.error(m);
      return;
    }
    setCheckoutError(null);
    setLoading(true);
    let redirecting = false;
    try {
      if (user) {
        await ensureClerkSupabaseToken({ action: "predicted checkout", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
        const res = await startCheckout({
          data: {
            productKey: selected.id,
            paperLabel: `${selected.qualification} ${selected.subject} (${selected.board}) — Revizo Predicted Paper`,
          },
        });
        if (res?.error) { setCheckoutError(res.error); toast.error(res.error); setLoading(false); return; }
        if (res?.url) { redirecting = true; window.location.assign(res.url); return; }
      } else {
        const guestId = getGuestId();
        const res = await startGuestCheckout({
          data: {
            productKey: selected.id,
            paperLabel: `${selected.qualification} ${selected.subject} (${selected.board}) — Revizo Predicted Paper`,
            guestId,
            email: email || undefined,
          },
        });
        if ("error" in res && res.error) {
          if ("limitReached" in res && res.limitReached) {
            setLimitHit(true);
          }
          setCheckoutError(res.error); toast.error(res.error); setLoading(false); return;
        }
        if ("url" in res && res.url) { redirecting = true; window.location.assign(res.url); return; }
      }
      const m = "Could not start checkout.";
      setCheckoutError(m); toast.error(m);
    } catch (e) {
      logProtectedActionError("predicted checkout", e);
      const m = (e as Error).message || "Checkout failed.";
      setCheckoutError(m); toast.error(m);
    } finally {
      if (!redirecting) setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background aurora text-foreground">
      <Navbar />
      <main id="main-content" className="pt-28 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-muted-foreground mb-3">
            <Sparkles className="h-3.5 w-3.5 text-accent" /> Premium
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Revizo Predicted Papers</h1>
          <p className="mt-2 text-muted-foreground">
            Custom Revizo papers written to match official AQA, Edexcel, OCR, WJEC, Eduqas and CCEA paper structure,
            assessment objectives and mark allocation. Not copied from official exam board papers.
          </p>
        </div>

        {!authLoading && !user && (
          <div className="mt-6 glass rounded-2xl p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-3 justify-between border border-primary/20">
            <div className="text-sm">
              <div className="font-semibold">Buying as a guest? That's fine.</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {guestLimitReached
                  ? "You've reached the guest purchase limit (3 papers). Create a free account to keep buying and save all your downloads."
                  : `You can buy up to ${GUEST_PURCHASE_LIMIT} predicted papers without signing up — ${remaining} left on this device.`}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button asChild size="sm" variant="ghost"><Link to="/sign-in">Sign in</Link></Button>
              <Button asChild size="sm" className="bg-brand-gradient border-0 glow-blue"><Link to="/sign-up">Create free account</Link></Button>
            </div>
          </div>
        )}

        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {predictedPapers.map((p) => (
            <div key={p.id} className="relative glass rounded-2xl p-5 overflow-hidden flex flex-col">
              <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full bg-brand-gradient opacity-25 blur-2xl" />
              <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-accent">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="mt-3 font-semibold">{p.qualification} {p.subject}</h3>
              <p className="text-sm text-muted-foreground">{p.board}</p>
              <p className="text-xs text-muted-foreground mt-2 line-clamp-3 flex-1">{p.description}</p>
              <div className="mt-4 flex items-baseline gap-2 flex-wrap">
                <div className="text-2xl font-semibold text-gradient">£{(p.pricePence / 100).toFixed(2)}</div>
                <span className="text-[10px] uppercase tracking-wide font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">Launch Price</span>
              </div>
              <Button
                onClick={() => openBuy(p)}
                size="sm"
                className="mt-3 w-full bg-brand-gradient border-0 glow-blue"
              >
                {guestLimitReached ? "Sign up to continue" : "Unlock Securely"}
              </Button>
              <p className="mt-2 text-[10px] text-muted-foreground text-center">Instant digital access. Non-refundable once accessed or delivered.</p>
            </div>
          ))}
        </div>

        <div className="mt-8 glass rounded-2xl p-5 flex items-start gap-3 max-w-3xl">
          <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
          <div className="text-sm text-muted-foreground">
            <p><strong className="text-foreground">Authenticity & ethics.</strong> Revizo predicted papers are written by our team using the official board specification, mark schemes and past examiner reports as structural references only. They are never copied from real exam papers.</p>
            <p className="mt-2"><strong className="text-foreground">Refund policy.</strong> All digital purchases are non-refundable once the paper, bundle, download or paid content has been accessed or delivered, except where required by law. Refunds may only be considered for duplicate payments, technical delivery failures, or cases where the purchased product was not provided.</p>
          </div>
        </div>
      </main>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="glass-strong border-border/60">
          <DialogHeader>
            <DialogTitle>Confirm your purchase</DialogTitle>
            <DialogDescription>
              {selected && <>{selected.qualification} {selected.subject} ({selected.board}) — £{(selected.pricePence / 100).toFixed(2)}</>}
            </DialogDescription>
          </DialogHeader>

          {limitHit || guestLimitReached ? (
            <div className="space-y-3 text-sm">
              <div className="glass rounded-xl p-4 flex items-start gap-3">
                <UserPlus className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  You've reached the guest purchase limit. Create a free account to continue buying predicted papers and keep all your downloads saved.
                </p>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
                <Button asChild className="bg-brand-gradient border-0">
                  <Link to="/sign-up">Create free account</Link>
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <>
              <div className="space-y-3 text-sm">
                <div className="glass rounded-xl p-3 text-muted-foreground">
                  You're buying a Custom Revizo Predicted Paper. {user
                    ? "It will be linked to your account, with permanent re-download access from your dashboard."
                    : `You can complete this purchase as a guest. We'll show your download on the thank-you page${email ? " and email it" : ""}. You have ${remaining} guest purchases remaining on this device.`}
                </div>

                {guestMode && (
                  <div className="space-y-1.5">
                    <Label htmlFor="guest-email" className="text-xs">Email for receipt & download link (optional but recommended)</Label>
                    <Input
                      id="guest-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                )}

                <div className="flex items-start gap-2 glass rounded-xl p-3">
                  <Checkbox
                    id="agree-nonrefund"
                    checked={agreed}
                    onCheckedChange={(v) => setAgreed(Boolean(v))}
                    className="mt-0.5"
                  />
                  <Label htmlFor="agree-nonrefund" className="text-xs leading-snug font-normal cursor-pointer">
                    I understand that digital products are non-refundable once accessed or delivered, except where required by law.
                  </Label>
                </div>

                {!user && !authLoading && (
                  <button
                    type="button"
                    onClick={() => navigate({ to: "/sign-in" })}
                    className="text-xs text-primary underline-offset-2 hover:underline"
                  >
                    Already have an account? Sign in instead
                  </button>
                )}

                {checkoutError && (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    <p className="font-medium">Checkout error</p>
                    <p className="mt-1 leading-relaxed">{checkoutError}</p>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button variant="ghost" onClick={() => { setSelected(null); setCheckoutError(null); }}>Cancel</Button>
                <Button onClick={onBuy} disabled={loading || !agreed} className="bg-brand-gradient border-0">
                  {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Redirecting…</> : (user ? "Continue to secure checkout" : "Continue without signing in")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
