import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import {
  ArrowLeft, CheckCircle2, Download, Eye, FileText, Loader2, Package,
  ShieldCheck, ShoppingCart, Sparkles, X, Share2, Crown,

} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { predictedPapers, gcseStorefront } from "@/lib/exam-data";
import { coverUrlForSubject } from "@/lib/paper-cover-urls";
import { useAuth } from "@/hooks/use-auth";
import { usePaperDownload } from "@/hooks/use-paper-download";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { createPredictedPaperCheckout } from "@/lib/checkout.functions";
import {
  createGuestPredictedPaperCheckout, GUEST_PURCHASE_LIMIT,
} from "@/lib/guest-checkout.functions";
import { getGuestId } from "@/lib/guest-id";
import { triggerDownload, withTimeout, sharePaper } from "@/lib/download";
import { SamplePaperViewer } from "@/components/revizo/SamplePaperViewer";
import {
  getMyOwnedPapers, getAdminPaperDownloadUrl,
  type OwnedPapers,
} from "@/lib/predicted-paper.functions";
import {
  VariantConfigurator, type VariantDraft,
} from "@/components/revizo/VariantConfigurator";
import {
  defaultSelection, resolveVariant, variantConfigForProduct, variantLabel,
  type SubjectVariantConfig,
} from "@/lib/variants/catalogue";

/** Pre-select the most common combination so the buy button is never dead. */
function defaultDraft(config: SubjectVariantConfig | null): VariantDraft {
  const sel = config ? defaultSelection(config.productKey) : null;
  return {
    boardStyle: sel?.boardStyle ?? null,
    tier: sel?.tier ?? null,
    paperId: sel?.paperId ?? null,
  };
}


function getCheckoutEnvironment() {
  const t = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;
  if (t?.startsWith("pk_test_")) return "sandbox" as const;
  if (t?.startsWith("pk_live_")) return "live" as const;
  return null;
}

export const Route = createFileRoute("/predicted/$productKey")({
  head: ({ params }) => {
    const card = gcseStorefront.find((c) => c.productKey === params.productKey);
    const subject = card?.subject ?? "Practice Paper";
    return {
      meta: [
        { title: `GCSE ${subject} Practice Paper, Revizo` },
        { name: "description", content: `Custom Revizo GCSE ${subject} Practice Paper with a separate mark scheme, written in official board style. Instant download.` },
        { property: "og:title", content: `GCSE ${subject} Practice Paper, Revizo` },
        { property: "og:description", content: `Complete GCSE ${subject} Practice Paper plus mark scheme. Instant download after purchase.` },
      ],
    };
  },
  loader: ({ params }) => {
    const card = gcseStorefront.find((c) => c.productKey === params.productKey);
    console.log("[dbg loader]", JSON.stringify(params), gcseStorefront.length, !!card);
    if (!card) throw notFound();
    return null;
  },
  component: ProductPage,
  notFoundComponent: () => (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main className="pt-32 mx-auto max-w-2xl px-4 text-center">
        <h1 className="text-2xl font-semibold">Paper not found</h1>
        <p className="mt-2 text-muted-foreground text-sm">This Practice Paper doesn't exist or has been retired.</p>
        <Button asChild className="mt-6 bg-brand-gradient border-0"><Link to="/predicted">Browse Practice Papers</Link></Button>
      </main>
      <Footer />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="min-h-dvh bg-background text-foreground grid place-items-center p-6">
      <div className="glass rounded-3xl p-8 max-w-md text-center">
        <h1 className="text-xl font-semibold">Couldn't load this paper</h1>
        <p className="text-sm text-muted-foreground mt-2">{error.message}</p>
      </div>
    </div>
  ),
});

function ProductPage() {
  const { productKey } = Route.useParams();
  const card = gcseStorefront.find((c) => c.productKey === productKey)!;
  const product = predictedPapers.find((p) => p.id === productKey);
  const coverUrl = coverUrlForSubject(card.coverSubject);
  const related = gcseStorefront.filter((c) => c.productKey !== productKey).slice(0, 4);

  const { user, loading: authLoading } = useAuth();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const navigate = useNavigate();
  const fetchOwned = useServerFn(getMyOwnedPapers);
  const { download: downloadPaper, share: sharePurchase, canShare, canShareId } = usePaperDownload();
  const getAdminUrl = useServerFn(getAdminPaperDownloadUrl);
  const startCheckout = useServerFn(createPredictedPaperCheckout);
  const startGuestCheckout = useServerFn(createGuestPredictedPaperCheckout);
  const checkoutEnv = getCheckoutEnvironment();

  const [owned, setOwned] = useState<OwnedPapers | null>(null);
  const [samplePreview, setSamplePreview] = useState(false);
  const [buying, setBuying] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [dlLoading, setDlLoading] = useState(false);
  // Direct (admin) download URL kept so the Share button can hand the PDF to the OS.
  const [adminShareUrl, setAdminShareUrl] = useState<string | null>(null);


  useEffect(() => {
    if (authLoading || !user) return;
    fetchOwned().then(setOwned).catch(() => {});
  }, [authLoading, user, fetchOwned]);

  // Permanent ownership is surfaced ahead of Revizo Pass so students can see
  // what stays theirs if the subscription ever lapses.
  const ownership: "individual" | "bundle" | "admin" | "pass" | "none" = !owned ? "none"
    : owned.isAdmin ? "admin"
    : owned.sources?.[productKey] === "purchase" ? "individual"
    : owned.sources?.[productKey] === "bundle" || owned.sources?.[productKey] === "ultimate" ? "bundle"
    : owned.pass?.active ? "pass"
    : owned.ownedProductKeys[productKey] ? "individual"
    : "none";
  const isOwned = ownership !== "none";

  const price = product?.pricePence ?? 699;

  // Board / tier / paper selection. Subjects with no variant config keep the
  // old single-version behaviour, so the picker only renders where it applies.
  const variantConfig = variantConfigForProduct(productKey);
  const [variantDraft, setVariantDraft] = useState<VariantDraft>(() => defaultDraft(variantConfig));
  const variantResolution = variantConfig
    ? resolveVariant({ productKey, ...variantDraft })
    : null;
  const variantSelection = variantResolution?.selection ?? null;
  const variantReady = !variantConfig || Boolean(variantSelection);

  const label = variantSelection
    ? variantLabel(variantSelection)
    : `GCSE ${card.subject} (${product?.board ?? "AQA-style"}), Revizo Practice Paper`;
  const variantPayload = variantSelection
    ? {
        boardStyle: variantSelection.boardStyle,
        tier: variantSelection.tier ?? undefined,
        paperId: variantSelection.paperId,
      }
    : undefined;


  const doDownload = async () => {
    try {
      setDlLoading(true);
      await ensureClerkSupabaseToken({
        action: "predicted download", getToken,
        isLoaded: isLoaded === true, isSignedIn: isSignedIn === true,
      });
      if (ownership === "individual") {
        await downloadPaper(owned!.ownedProductKeys[productKey]);
        return;
      }
      let res: { url: string } | null = null;
      // Admin and Pass access read the shared master file, gated server-side.
      if (ownership === "admin" || ownership === "pass") res = await withTimeout(getAdminUrl({ data: { productKey } }));
      else if (ownership === "bundle" && owned?.bundlePurchaseId) {
        // Bundle downloads go through the bundle route (per-item), so send them there.
        navigate({ to: "/dashboard" });
        return;
      }
      if (!res) throw new Error("No download available");
      setAdminShareUrl(res.url);
      triggerDownload(res.url);

    } catch (e) {
      logProtectedActionError("predicted download", e);
      toast.error((e as Error).message || "Download failed, tap to retry");
    } finally {
      setDlLoading(false);
    }
  };

  const onBuy = async () => {
    if (!agreed) { toast.error("Please confirm the non-refundable digital policy."); return; }
    if (!variantReady) {
      toast.error(variantResolution?.reason ?? "Choose your exam board style, tier and paper first.");
      return;
    }
    if (!checkoutEnv) { toast.error("Payments are not configured for this build yet."); return; }
    setLoading(true);
    try {
      if (user) {
        await ensureClerkSupabaseToken({ action: "predicted checkout", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
        const res = await startCheckout({ data: { productKey, paperLabel: label, variant: variantPayload } });
        if (res?.error) { toast.error(res.error); setLoading(false); return; }
        if (res?.url) { window.location.assign(res.url); return; }
      } else {
        const guestId = getGuestId();
        const res = await startGuestCheckout({ data: { productKey, paperLabel: label, guestId, email: email || undefined, variant: variantPayload } });

        if ("error" in res && res.error) { toast.error(res.error); setLoading(false); return; }
        if ("url" in res && res.url) { window.location.assign(res.url); return; }
      }
    } catch (e) {
      toast.error((e as Error).message || "Checkout failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main className="pt-24 pb-24 mx-auto max-w-6xl px-4 md:px-6">
        <Link to="/predicted" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> All Practice Papers
        </Link>

        <section className="mt-6 grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-8">
          {/* Cover */}
          <div className="relative rounded-3xl overflow-hidden border border-border/60 bg-muted aspect-[3/4] shadow-2xl">
            {coverUrl && <img src={coverUrl} alt={`Revizo GCSE ${card.subject} Practice Paper cover`} className="h-full w-full object-cover" />}
            {isOwned && (
              <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-success/95 text-white px-3 py-1 text-xs font-bold uppercase tracking-wide">
                <CheckCircle2 className="h-3.5 w-3.5" /> Owned
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col">
            <span className="inline-flex items-center gap-1.5 self-start rounded-full glass px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Sparkles className="h-3 w-3 text-primary" /> GCSE Practice Paper
            </span>
            <h1 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight leading-tight">
              GCSE {card.subject}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{product?.board ?? "AQA-style"} · {card.format}</p>

            <p className="mt-5 text-muted-foreground leading-relaxed">
              {product?.description ?? "Complete Revizo Practice Paper, written in official exam-board style with a matching mark scheme."}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
              <Stat label="Questions" value={String(card.questions)} />
              <Stat label="Marks" value={String(card.marks)} />
              <Stat label="Board" value={variantSelection?.boardStyle ?? product?.board ?? "AQA-style"} />
            </div>

            {/* Board style / tier / paper picker. Shown to EVERYONE with a
                variant config — it selects which version to open, not just to
                buy. Entitlement only changes the call to action below. */}
            {variantConfig && (
              <div className="mt-6 glass rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Choose your paper
                  </div>
                  {ownership === "admin" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 text-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                      <ShieldCheck className="h-3 w-3" /> All variants unlocked
                    </span>
                  )}
                  {ownership === "pass" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 text-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                      <Crown className="h-3 w-3" /> Included with Revizo Pass
                    </span>
                  )}
                  {ownership === "bundle" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 text-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                      <Package className="h-3 w-3" />
                      {owned?.ultimateOwned ? "Included with Ultimate" : "Included with your bundle"}
                    </span>
                  )}
                  {ownership === "individual" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 text-success px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                      <CheckCircle2 className="h-3 w-3" /> Your version · owned
                    </span>
                  )}
                </div>
                <div className="mt-4">
                  <VariantConfigurator
                    config={variantConfig}
                    draft={variantDraft}
                    onChange={setVariantDraft}
                  />
                </div>
              </div>
            )}

            {!variantConfig && (
              <div className="mt-6 glass rounded-2xl p-5">
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">What's included</div>
                <ul className="mt-3 space-y-2 text-sm">
                  <li className="flex items-start gap-2"><FileText className="h-4 w-4 text-primary mt-0.5 shrink-0" /> Complete Question Paper (PDF)</li>
                  <li className="flex items-start gap-2"><FileText className="h-4 w-4 text-primary mt-0.5 shrink-0" /> Separate Mark Scheme (PDF)</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success mt-0.5 shrink-0" /> Instant download after purchase</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success mt-0.5 shrink-0" /> Permanent re-download from your dashboard</li>
                </ul>
              </div>
            )}



            {ownership === "bundle" && (
              <p className="mt-4 text-sm text-primary inline-flex items-center gap-1.5">
                <Package className="h-4 w-4" /> Included in your Revizo GCSE Full Pack
              </p>
            )}
            {ownership === "pass" && (
              <p className="mt-4 text-sm text-primary inline-flex items-center gap-1.5">
                <Crown className="h-4 w-4" /> Unlocked by your Revizo Pass
              </p>
            )}
            {ownership === "admin" && (
              <p className="mt-4 text-sm text-primary inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" /> Admin access, all papers unlocked
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-baseline gap-3">
              {isOwned ? (
                <span className="text-2xl font-semibold text-success">
                  {ownership === "pass" ? "Unlocked" : "Owned"}
                </span>
              ) : (
                <>
                  <span className="text-4xl font-semibold text-gradient">£{(price / 100).toFixed(2)}</span>
                  <span className="text-xs text-muted-foreground">one-off · instant download</span>
                </>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {isOwned ? (
                <Button onClick={doDownload} size="lg" disabled={dlLoading || !variantReady} className="bg-brand-gradient border-0 glow-blue">
                  {dlLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                  {variantSelection
                    ? `Open ${variantSelection.paperLabel} · ${variantSelection.boardStyle}`
                    : "Download Question Paper"}
                </Button>
              ) : (

                <Button onClick={() => { setBuying(true); setAgreed(false); }} size="lg" className="bg-brand-gradient border-0 glow-blue">
                  <ShoppingCart className="h-4 w-4 mr-2" /> Buy for £{(price / 100).toFixed(2)}
                </Button>
              )}
              {canShare && (adminShareUrl || (ownership === "individual" && canShareId(owned?.ownedProductKeys[productKey] ?? ""))) && (
                <Button
                  size="lg"
                  variant="outline"
                  className="glass border-border/60"
                  onClick={() => {
                    if (adminShareUrl) void sharePaper(adminShareUrl);
                    else void sharePurchase(owned!.ownedProductKeys[productKey]);
                  }}
                >
                  <Share2 className="h-4 w-4 mr-2" /> Share / Save to Files
                </Button>
              )}
              <Button onClick={() => setSamplePreview(true)} size="lg" variant="outline" className="glass border-border/60">
                <Eye className="h-4 w-4 mr-2" /> View sample
              </Button>

            </div>

            <p className="mt-4 text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> Secure UK checkout · Non-refundable once accessed or delivered
            </p>
          </div>
        </section>

        {/* Related */}
        <section className="mt-16">
          <h2 className="text-xl md:text-2xl font-semibold tracking-tight">Related Practice Papers</h2>
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((r) => {
              const cover = coverUrlForSubject(r.coverSubject);
              return (
                <Link
                  key={r.productKey}
                  to="/predicted/$productKey"
                  params={{ productKey: r.productKey }}
                  className="group rounded-2xl overflow-hidden border border-border/60 bg-card hover:-translate-y-1 transition-transform"
                >
                  <div className="aspect-[3/4] bg-muted overflow-hidden">
                    {cover && <img src={cover} alt="" className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />}
                  </div>
                  <div className="p-3">
                    <div className="font-medium text-sm">{r.subject}</div>
                    <div className="text-[11px] text-muted-foreground">Practice Paper</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      {/* Sample */}
      <Dialog open={samplePreview} onOpenChange={setSamplePreview}>
        <DialogContent className="glass-strong border-border/60 max-w-4xl w-[calc(100vw-1.5rem)] max-h-[90vh] sm:h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="px-6 pt-5 pb-3 border-b border-border/60">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <DialogTitle className="text-lg">GCSE {card.subject} · Sample Preview</DialogTitle>
                <DialogDescription className="text-xs mt-1">Sample only. Full paper unlocks after purchase.</DialogDescription>
              </div>
              <button onClick={() => setSamplePreview(false)} className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted/50 shrink-0" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-y-auto bg-muted/30 p-4">
            <SamplePaperViewer subject={card.subject} coverSubject={card.coverSubject} />
          </div>

        </DialogContent>
      </Dialog>

      {/* Purchase */}
      <Dialog open={buying} onOpenChange={setBuying}>
        <DialogContent className="glass-strong border-border/60">
          <DialogHeader>
            <DialogTitle>Confirm your purchase</DialogTitle>
            <DialogDescription>GCSE {card.subject}, £{(price / 100).toFixed(2)}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            {!user && !authLoading && (
              <div className="space-y-1.5">
                <Label htmlFor="p-email" className="text-xs">Email for receipt (recommended)</Label>
                <Input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                <div className="text-[11px] text-muted-foreground">Or <Link to="/sign-in" className="underline">sign in</Link> to link this to your account. Up to {GUEST_PURCHASE_LIMIT} guest purchases.</div>
              </div>
            )}
            <div className="flex items-start gap-2 glass rounded-xl p-3">
              <Checkbox id="agree-p" checked={agreed} onCheckedChange={(v) => setAgreed(Boolean(v))} className="mt-0.5" />
              <Label htmlFor="agree-p" className="text-xs leading-snug font-normal cursor-pointer">
                I understand digital products are non-refundable once accessed or delivered, except where required by law.
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setBuying(false)}>Cancel</Button>
            <Button onClick={onBuy} disabled={loading || !agreed || !variantReady} className="bg-brand-gradient border-0">
              {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Redirecting…</> : "Continue to secure checkout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 font-semibold">{value}</div>
    </div>
  );
}
