import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { Lock, ShieldCheck, Sparkles, Loader2, UserPlus, Eye, ShoppingCart, X, Clock, Zap, Package } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import {
  predictedPapers, gcseStorefront, alevelComingSoon,
  type PredictedPaper, type GcseStorefrontCard,
} from "@/lib/exam-data";
import { coverUrlForSubject } from "@/lib/paper-cover-urls";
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
      { title: "GCSE Practice Papers, Revizo" },
      { name: "description", content: "Premium Revizo GCSE Practice Papers across 8 subjects, watermarked samples, instant download, secure checkout." },
      { property: "og:title", content: "GCSE Practice Papers, Revizo" },
      { property: "og:description", content: "Custom Revizo GCSE Practice Papers written in official board style. A-Level coming soon." },
      { property: "og:url", content: "https://examrevizo.online/predicted" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/predicted" }],
  }),
  component: PredictedPage,
});

interface StorefrontEntry {
  card: GcseStorefrontCard;
  product: PredictedPaper;
  coverUrl: string | null;
}

function buildStorefront(): StorefrontEntry[] {
  return gcseStorefront.map((card) => {
    const product = predictedPapers.find((p) => p.id === card.productKey);
    return {
      card,
      product: product ?? {
        id: card.productKey, priceId: card.productKey + "_price",
        subject: card.subject, qualification: "GCSE", board: "AQA-style",
        pricePence: 699, description: "",
      },
      coverUrl: coverUrlForSubject(card.coverSubject),
    };
  });
}

function PredictedPage() {
  useRecordActivity("predicted_paper");
  const storefront = buildStorefront();
  const [selected, setSelected] = useState<StorefrontEntry | null>(null);
  const [samplePreview, setSamplePreview] = useState<StorefrontEntry | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [guestCount, setGuestCount] = useState(0);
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
    fetchGuestCount({ data: { guestId } }).then((r) => setGuestCount(r.count)).catch(() => {});
  }, [authLoading, user, fetchGuestCount]);

  const remaining = Math.max(0, GUEST_PURCHASE_LIMIT - guestCount);
  const guestLimitReached = !user && !authLoading && remaining === 0;

  const openBuy = (entry: StorefrontEntry) => {
    setSelected(entry);
    setAgreed(false);
    setCheckoutError(null);
    setLimitHit(false);
    setGuestMode(!user);
    setEmail("");
  };

  const onBuy = async () => {
    if (!selected) return;
    if (!agreed) { toast.error("Please confirm the non-refundable digital policy."); return; }
    if (!checkoutEnv) {
      const m = "Payments are not configured for this build yet.";
      setCheckoutError(m); toast.error(m); return;
    }
    setCheckoutError(null); setLoading(true);
    let redirecting = false;
    const label = `GCSE ${selected.card.subject} (${selected.product.board}), Revizo Practice Paper`;
    try {
      if (user) {
        await ensureClerkSupabaseToken({ action: "predicted checkout", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
        const res = await startCheckout({ data: { productKey: selected.product.id, paperLabel: label } });
        if (res?.error) { setCheckoutError(res.error); toast.error(res.error); setLoading(false); return; }
        if (res?.url) { redirecting = true; window.location.assign(res.url); return; }
      } else {
        const guestId = getGuestId();
        const res = await startGuestCheckout({
          data: { productKey: selected.product.id, paperLabel: label, guestId, email: email || undefined },
        });
        if ("error" in res && res.error) {
          if ("limitReached" in res && res.limitReached) setLimitHit(true);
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
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-24 pb-24 mx-auto max-w-7xl px-4 md:px-6">
        {/* Back to School promotional banner */}
        <section className="relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/15 via-accent/10 to-background p-5 md:p-8">
          <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-brand-gradient opacity-25 blur-3xl" aria-hidden />
          <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-accent/30 opacity-25 blur-3xl" aria-hidden />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 backdrop-blur border border-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
              <Zap className="h-3 w-3 text-amber-300" /> Limited-Time Back to School Offer
            </span>
            <h1 className="mt-3 text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-[1.05]">
              🎒 Back to School Sale
            </h1>
            <p className="mt-3 text-muted-foreground max-w-2xl text-sm md:text-base">
              Start the school year with confidence using Revizo's professionally designed GCSE Practice Papers and matching mark schemes.
              Save more with the <strong className="text-foreground">Revizo GCSE Full Pack</strong>, all 8 GCSE Practice Papers for just £19.99.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild size="lg" className="bg-brand-gradient border-0 glow-blue">
                <a href="#gcse-practice-papers"><ShoppingCart className="h-4 w-4 mr-2" /> Shop GCSE Practice Papers</a>
              </Button>
              <Button asChild size="lg" variant="outline" className="glass border-border/60">
                <Link to="/bundles"><Package className="h-4 w-4 mr-2" /> Get the GCSE Full Pack</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Hero */}
        <div className="mt-12 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-muted-foreground mb-4">
            <Sparkles className="h-3.5 w-3.5 text-accent" /> Revizo Storefront
          </div>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight leading-[1.05]">
            Practice Papers built to feel like the real exam
          </h2>
          <p className="mt-4 text-muted-foreground text-base md:text-lg leading-relaxed">
            Custom Revizo papers written to match official AQA, Edexcel and OCR structure, mark
            allocation and assessment objectives. Preview a watermarked sample before you buy,
            then get the complete paper and mark scheme instantly.
          </p>
        </div>


        {!authLoading && !user && (
          <div className="mt-6 glass rounded-2xl p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-3 justify-between border border-primary/20">
            <div className="text-sm">
              <div className="font-semibold">Buying as a guest? That's fine.</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {guestLimitReached
                  ? "You've reached the guest purchase limit (3 papers). Create a free account to keep buying."
                  : `You can buy up to ${GUEST_PURCHASE_LIMIT} papers without signing up, ${remaining} left on this device.`}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button asChild size="sm" variant="ghost"><Link to="/sign-in">Sign in</Link></Button>
              <Button asChild size="sm" className="bg-brand-gradient border-0 glow-blue"><Link to="/sign-up">Create free account</Link></Button>
            </div>
          </div>
        )}

        {/* GCSE section */}
        <section id="gcse-practice-papers" className="mt-14 scroll-mt-24">
          <div className="flex items-end justify-between flex-wrap gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide">
                Available now
              </div>
              <h2 className="mt-3 text-2xl md:text-3xl font-semibold tracking-tight">GCSE Practice Papers</h2>
              <p className="text-sm text-muted-foreground mt-1">Eight core subjects, complete paper + mark scheme, instant download.</p>
            </div>
            <div className="text-xs text-muted-foreground">Launch price · £6.99 each</div>
          </div>

          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {storefront.map((entry) => (
              <article
                key={entry.card.productKey}
                className="group relative flex flex-col rounded-2xl overflow-hidden bg-card border border-border/60 shadow-[0_2px_20px_-8px_rgba(0,0,0,0.35)] hover:shadow-[0_20px_50px_-12px_rgba(59,130,246,0.35)] hover:-translate-y-1 transition-all duration-300"
              >
                {/* Cover */}
                <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                  {entry.coverUrl ? (
                    <img
                      src={entry.coverUrl}
                      alt={`Revizo GCSE ${entry.card.subject} Practice Paper cover`}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">Coming soon</div>
                  )}
                  <div className="absolute top-3 left-3 rounded-full bg-black/60 backdrop-blur px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                    GCSE
                  </div>
                  <div className="absolute top-3 right-3 rounded-full bg-white/90 text-black px-2.5 py-1 text-[10px] font-bold">
                    £{(entry.product.pricePence / 100).toFixed(2)}
                  </div>
                </div>

                {/* Body */}
                <div className="flex flex-col flex-1 p-4">
                  <h3 className="font-semibold text-base leading-tight">{entry.card.subject}</h3>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground mt-0.5">
                    Practice Paper · {entry.product.board}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-lg bg-muted/50 px-2 py-1.5">
                      <div className="text-muted-foreground">Questions</div>
                      <div className="font-semibold">{entry.card.questions}</div>
                    </div>
                    <div className="rounded-lg bg-muted/50 px-2 py-1.5">
                      <div className="text-muted-foreground">Marks</div>
                      <div className="font-semibold">{entry.card.marks}</div>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-2">{entry.card.format}</p>

                  <div className="mt-4 flex gap-2 mt-auto">
                    <Button
                      onClick={() => setSamplePreview(entry)}
                      size="sm" variant="outline"
                      className="flex-1 glass border-border/60"
                    >
                      <Eye className="h-3.5 w-3.5 mr-1.5" /> Sample
                    </Button>
                    <Button
                      onClick={() => openBuy(entry)}
                      size="sm"
                      className="flex-1 bg-brand-gradient border-0 glow-blue"
                    >
                      <ShoppingCart className="h-3.5 w-3.5 mr-1.5" /> Buy
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-8 glass rounded-2xl p-5 flex items-start gap-3 max-w-3xl">
            <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p><strong className="text-foreground">Authenticity.</strong> Custom Revizo Practice Papers written using official specifications, mark schemes and examiner reports as structural references only. Never copied from real exam papers.</p>
              <p className="mt-2"><strong className="text-foreground">Refund policy.</strong> All digital purchases are non-refundable once the paper has been accessed or delivered, except where required by law.</p>
            </div>
          </div>
        </section>

        {/* A-Level coming soon */}
        <section className="mt-16">
          <div className="rounded-3xl border border-border/60 bg-gradient-to-br from-muted/30 via-background to-muted/20 p-8 md:p-10 overflow-hidden relative">
            <div className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-brand-gradient opacity-10 blur-3xl" />
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-amber-500">
              <Clock className="h-3.5 w-3.5" /> Coming soon
            </div>
            <h2 className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight">A-Level Practice Papers</h2>
            <p className="mt-2 text-muted-foreground max-w-2xl">
              We're currently developing professional A-Level Practice Papers with the same premium
              quality as our GCSE range. They will be available in a future update.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {alevelComingSoon.map((s) => (
                <div key={s} className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/60 backdrop-blur px-3 py-1.5 text-xs">
                  <Lock className="h-3 w-3 text-muted-foreground" /> {s}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Sample preview modal */}
      <Dialog open={!!samplePreview} onOpenChange={(o) => !o && setSamplePreview(null)}>
        <DialogContent className="glass-strong border-border/60 max-w-4xl h-[85vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-6 pt-5 pb-3 border-b border-border/60">
            <div className="flex items-start justify-between gap-4">
              <div>
                <DialogTitle className="text-lg">
                  {samplePreview && `GCSE ${samplePreview.card.subject} · Sample Preview`}
                </DialogTitle>
                <DialogDescription className="text-xs mt-1">
                  Sample only. The full Practice Paper and mark scheme unlock after purchase.
                </DialogDescription>
              </div>
              <button
                onClick={() => setSamplePreview(null)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted/50"
                aria-label="Close sample preview"
              ><X className="h-4 w-4" /></button>
            </div>
          </DialogHeader>

          <div className="flex-1 min-h-0 bg-muted/30 relative" onContextMenu={(e) => e.preventDefault()}>
            {samplePreview && (
              <iframe
                title={`Revizo ${samplePreview.card.subject} sample`}
                src={`/api/public/sample-paper/${encodeURIComponent(samplePreview.card.coverSubject)}#toolbar=0&navpanes=0&scrollbar=0`}
                className="absolute inset-0 h-full w-full"
                sandbox="allow-same-origin"
              />
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t border-border/60 flex-row justify-between gap-3 sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Watermarked sample. Downloading, printing and copying are disabled.
            </p>
            {samplePreview && (
              <Button
                onClick={() => { const s = samplePreview; setSamplePreview(null); openBuy(s); }}
                size="sm" className="bg-brand-gradient border-0 glow-blue"
              >
                <ShoppingCart className="h-3.5 w-3.5 mr-1.5" /> Unlock full paper, £{(samplePreview.product.pricePence / 100).toFixed(2)}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Purchase modal */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="glass-strong border-border/60">
          <DialogHeader>
            <DialogTitle>Confirm your purchase</DialogTitle>
            <DialogDescription>
              {selected && <>GCSE {selected.card.subject} ({selected.product.board}), £{(selected.product.pricePence / 100).toFixed(2)}</>}
            </DialogDescription>
          </DialogHeader>

          {limitHit || guestLimitReached ? (
            <div className="space-y-3 text-sm">
              <div className="glass rounded-xl p-4 flex items-start gap-3">
                <UserPlus className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  You've reached the guest purchase limit. Create a free account to continue.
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
                  You're buying a Custom Revizo Practice Paper. {user
                    ? "It will be linked to your account with permanent re-download access from your dashboard."
                    : `You can complete this purchase as a guest. You have ${remaining} guest purchases remaining on this device.`}
                </div>

                {guestMode && (
                  <div className="space-y-1.5">
                    <Label htmlFor="guest-email" className="text-xs">Email for receipt & download link (recommended)</Label>
                    <Input id="guest-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                  </div>
                )}

                <div className="flex items-start gap-2 glass rounded-xl p-3">
                  <Checkbox id="agree-nonrefund" checked={agreed} onCheckedChange={(v) => setAgreed(Boolean(v))} className="mt-0.5" />
                  <Label htmlFor="agree-nonrefund" className="text-xs leading-snug font-normal cursor-pointer">
                    I understand digital products are non-refundable once accessed or delivered, except where required by law.
                  </Label>
                </div>

                {!user && !authLoading && (
                  <button type="button" onClick={() => navigate({ to: "/sign-in" })} className="text-xs text-primary underline-offset-2 hover:underline">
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
