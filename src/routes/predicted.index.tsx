import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import {
  Lock, ShieldCheck, Sparkles, Loader2, UserPlus, Eye, ShoppingCart, X,
  Clock, Package, Search, Download, CheckCircle2, Filter, Flame, TrendingUp, Share2, Crown,
} from "lucide-react";
import { RevizoPassCard } from "@/components/revizo/RevizoPassCard";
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
import { triggerDownload, sharePaper } from "@/lib/download";
import { isPePaper, PE_UNAVAILABLE_MESSAGE } from "@/lib/pe-availability";

import { usePaperDownload } from "@/hooks/use-paper-download";
import { toast } from "sonner";
import { SamplePaperViewer } from "@/components/revizo/SamplePaperViewer";
import {
  getMyOwnedPapers, getAdminPaperDownloadUrl,
  type OwnedPapers,
} from "@/lib/predicted-paper.functions";

function getCheckoutEnvironment() {
  const t = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;
  if (t?.startsWith("pk_test_")) return "sandbox" as const;
  if (t?.startsWith("pk_live_")) return "live" as const;
  return null;
}

export const Route = createFileRoute("/predicted/")({
  head: () => ({
    meta: [
      { title: "GCSE Practice Papers, Revizo" },
      { name: "description", content: "Premium Revizo GCSE Practice Papers across 8 subjects, with matching mark schemes. Instant download, secure checkout, exam-board style." },
      { property: "og:title", content: "GCSE Practice Papers, Revizo" },
      { property: "og:description", content: "Custom Revizo GCSE Practice Papers written in official board style, with a separate mark scheme for every paper." },
      { property: "og:url", content: "https://examrevizo.online/predicted" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/predicted" }],
  }),
  component: PredictedPage,
});

// ─── Storefront helpers ────────────────────────────────────────────────
interface StorefrontEntry {
  card: GcseStorefrontCard;
  product: PredictedPaper;
  coverUrl: string | null;
  /** Curated flags for card badges. */
  popular?: boolean;
  isNew?: boolean;
}

const POPULAR_KEYS = new Set(["predicted_gcse_maths_aqa", "predicted_gcse_biology_aqa", "predicted_gcse_english_lang_aqa"]);
const NEW_KEYS = new Set(["predicted_gcse_cs_ocr", "predicted_gcse_history_aqa"]);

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
      popular: POPULAR_KEYS.has(card.productKey),
      isNew: NEW_KEYS.has(card.productKey),
    };
  });
}

type SortKey = "newest" | "alpha" | "subject" | "price";

function PredictedPage() {
  useRecordActivity("predicted_paper");
  const storefront = useMemo(() => buildStorefront(), []);
  const [selected, setSelected] = useState<StorefrontEntry | null>(null);
  const [samplePreview, setSamplePreview] = useState<StorefrontEntry | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [guestCount, setGuestCount] = useState(0);
  const [limitHit, setLimitHit] = useState(false);

  // Filters / sort / search
  const [query, setQuery] = useState("");
  const [boardFilter, setBoardFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");

  const { user, loading: authLoading } = useAuth();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const navigate = useNavigate();
  const startCheckout = useServerFn(createPredictedPaperCheckout);
  const startGuestCheckout = useServerFn(createGuestPredictedPaperCheckout);
  const fetchGuestCount = useServerFn(getGuestPurchaseCount);
  const fetchOwned = useServerFn(getMyOwnedPapers);
  const checkoutEnv = getCheckoutEnvironment();

  // Ownership state
  const [owned, setOwned] = useState<OwnedPapers | null>(null);
  const [ownedLoading, setOwnedLoading] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setOwned(null); return; }
    setOwnedLoading(true);
    fetchOwned()
      .then((r) => setOwned(r))
      .catch(() => setOwned(null))
      .finally(() => setOwnedLoading(false));
  }, [authLoading, user, fetchOwned]);

  useEffect(() => {
    if (authLoading || user) return;
    const guestId = getGuestId();
    if (!guestId) return;
    fetchGuestCount({ data: { guestId } }).then((r) => setGuestCount(r.count)).catch(() => {});
  }, [authLoading, user, fetchGuestCount]);

  const remaining = Math.max(0, GUEST_PURCHASE_LIMIT - guestCount);
  const guestLimitReached = !user && !authLoading && remaining === 0;

  const boards = useMemo(() => {
    const s = new Set(storefront.map((e) => e.product.board));
    return ["all", ...Array.from(s)];
  }, [storefront]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = storefront.filter((e) => {
      if (boardFilter !== "all" && e.product.board !== boardFilter) return false;
      if (!q) return true;
      return (
        e.card.subject.toLowerCase().includes(q) ||
        e.product.board.toLowerCase().includes(q) ||
        e.product.description.toLowerCase().includes(q)
      );
    });
    switch (sortBy) {
      case "alpha":
      case "subject":
        list = list.slice().sort((a, b) => a.card.subject.localeCompare(b.card.subject));
        break;
      case "price":
        list = list.slice().sort((a, b) => a.product.pricePence - b.product.pricePence);
        break;
      case "newest":
      default:
        // Keep storefront definition order (newest first).
        break;
    }
    return list;
  }, [storefront, query, boardFilter, sortBy]);

  const ownership = (entry: StorefrontEntry): Ownership => {
    if (!owned) return "none";
    if (owned.isAdmin) return "admin";
    const source = owned.sources?.[entry.card.productKey];
    // Permanent ownership is shown ahead of subscription access so members can
    // see what stays theirs if Revizo Pass ever lapses.
    if (source === "purchase") return "individual";
    if (source === "bundle" || source === "ultimate") return "bundle";
    if (owned.pass?.active) return "pass";
    if (owned.ownedProductKeys[entry.card.productKey]) return "individual";
    return "none";
  };

  const openBuy = (entry: StorefrontEntry) => {
    if (ownership(entry) !== "none") return; // guard: cannot buy owned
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
        {/* ── Hero ─────────────────────────────────────────── */}
        <section className="relative overflow-hidden rounded-[2rem] border border-primary/25 bg-gradient-to-br from-primary/15 via-accent/10 to-background p-5 sm:p-6 md:p-12">
          <div className="absolute -top-32 -right-32 h-80 w-80 rounded-full bg-brand-gradient opacity-25 blur-3xl" aria-hidden />
          <div className="absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-accent/30 opacity-25 blur-3xl" aria-hidden />
          <div className="relative grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-8 items-center">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full glass px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <Sparkles className="h-3 w-3 text-primary" /> Revizo Practice Papers
              </span>
              <h1 className="mt-4 text-3xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-[1.02]">
                Papers that feel like the <span className="text-gradient">real exam</span>.
              </h1>
              <p className="mt-4 text-muted-foreground text-base md:text-lg leading-relaxed max-w-2xl">
                Custom Revizo GCSE Practice Papers written to match official AQA, Edexcel and OCR
                structure and difficulty. Every paper ships with a <strong className="text-foreground">separate mark scheme</strong>,
                delivered instantly to your account.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild size="lg" className="bg-brand-gradient border-0 glow-blue">
                  <a href="#gcse-practice-papers"><ShoppingCart className="h-4 w-4 mr-2" /> Shop GCSE Practice Papers</a>
                </Button>
                <Button asChild size="lg" variant="outline" className="glass border-border/60">
                  <Link to="/bundles"><Package className="h-4 w-4 mr-2" /> Shop GCSE Bundle Papers</Link>
                </Button>
              </div>
              <div className="mt-6 flex flex-wrap gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> Question paper + mark scheme</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> Instant PDF download</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> Written in board style</span>
              </div>
            </div>
            {/* Small stacked preview */}
            <div className="relative">
              <div className="relative mx-auto w-[70%] sm:w-[55%] lg:w-full max-w-sm aspect-[3/4]">
                {storefront.slice(0, 3).map((e, i) => (
                  <div
                    key={e.card.productKey}
                    className="absolute inset-0 rounded-2xl overflow-hidden border border-border/60 shadow-2xl"
                    style={{
                      transform: `translate(${i * 14}px, ${i * -10}px) rotate(${(i - 1) * 3}deg)`,
                      zIndex: 10 - i,
                    }}
                  >
                    {e.coverUrl && (
                      <img src={e.coverUrl} alt="" className="h-full w-full object-cover" loading="eager" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Guest banner */}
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

        {/* Admin banner */}
        {owned?.isAdmin && (
          <div className="mt-6 rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm flex items-center gap-3">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span className="text-foreground">Admin access, every Practice Paper is unlocked for you.</span>
          </div>
        )}

        {/* ── GCSE storefront ────────────────────────────── */}
        <section id="gcse-practice-papers" className="mt-14 scroll-mt-24">
          <div className="flex items-end justify-between flex-wrap gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide">
                Available now
              </div>
              <h2 className="mt-3 text-2xl md:text-3xl font-semibold tracking-tight">GCSE Practice Papers</h2>
              <p className="text-sm text-muted-foreground mt-1">Eight core subjects, every paper includes a separate mark scheme.</p>
            </div>
            <div className="text-xs text-muted-foreground">Launch price · £6.99 each</div>
          </div>

          {/* Toolbar */}
          <div className="mt-6 glass rounded-2xl p-3 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search subject, board…"
                className="pl-9 bg-transparent border-border/60"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <select
                value={boardFilter}
                onChange={(e) => setBoardFilter(e.target.value)}
                className="h-9 rounded-md bg-background border border-border/60 text-sm px-2"
                aria-label="Filter by exam board"
              >
                {boards.map((b) => (
                  <option key={b} value={b}>{b === "all" ? "All boards" : b}</option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="h-9 rounded-md bg-background border border-border/60 text-sm px-2"
                aria-label="Sort papers"
              >
                <option value="newest">Newest</option>
                <option value="alpha">A–Z</option>
                <option value="subject">Subject</option>
                <option value="price">Price</option>
              </select>
            </div>
          </div>

          {ownedLoading && (
            <div className="mt-4 text-xs text-muted-foreground inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking your library…
            </div>
          )}

          {/* Cards */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
            {filtered.map((entry) => (
              <PaperCard
                key={entry.card.productKey}
                entry={entry}
                ownership={ownership(entry)}
                owned={owned}
                onSample={() => setSamplePreview(entry)}
                onBuy={() => openBuy(entry)}
              />
            ))}
            {filtered.length === 0 && (
              <div className="col-span-full text-center text-sm text-muted-foreground py-16">
                No papers match your filters.
              </div>
            )}
          </div>

          <div className="mt-8 glass rounded-2xl p-5 flex items-start gap-3 max-w-3xl">
            <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p><strong className="text-foreground">Authenticity.</strong> Custom Revizo Practice Papers written using official specifications and examiner reports as structural references only. Never copied from real exam papers.</p>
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

        <RevizoPassCard pass={owned?.pass} isAdmin={owned?.isAdmin} />
      </main>

      {/* Sample preview modal */}
      <Dialog open={!!samplePreview} onOpenChange={(o) => !o && setSamplePreview(null)}>
        <DialogContent className="glass-strong border-border/60 max-w-4xl w-[calc(100vw-1.5rem)] max-h-[90vh] sm:h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="px-6 pt-5 pb-3 border-b border-border/60">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <DialogTitle className="text-lg">
                  {samplePreview && `GCSE ${samplePreview.card.subject} · Sample Preview`}
                </DialogTitle>
                <DialogDescription className="text-xs mt-1">
                  Sample only. The full Practice Paper and mark scheme unlock after purchase.
                </DialogDescription>
              </div>
              <button
                onClick={() => setSamplePreview(null)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted/50 shrink-0"
                aria-label="Close sample preview"
              ><X className="h-4 w-4" /></button>
            </div>
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-y-auto bg-muted/30 p-4" onContextMenu={(e) => e.preventDefault()}>
            {samplePreview && (
              <SamplePaperViewer
                subject={samplePreview.card.subject}
                coverSubject={samplePreview.card.coverSubject}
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

// ─── Card component ────────────────────────────────────────────────────
type Ownership = "individual" | "bundle" | "admin" | "pass" | "none";

function PaperCard({
  entry, ownership, owned, onSample, onBuy,
}: {
  entry: StorefrontEntry;
  ownership: Ownership;
  owned: OwnedPapers | null;
  onSample: () => void;
  onBuy: () => void;
}) {
  const isOwned = ownership !== "none";
  const purchaseId =
    ownership === "individual" ? owned?.ownedProductKeys[entry.card.productKey] :
    ownership === "bundle" ? owned?.bundlePurchaseId :
    null;
  // Admin and Revizo Pass access read the shared master file by product key
  // instead of a purchase row.
  const useMasterFile = ownership === "admin" || ownership === "pass";

  return (
    <article className="group relative flex flex-col rounded-2xl overflow-hidden bg-card border border-border/60 shadow-[0_2px_20px_-8px_rgba(0,0,0,0.35)] hover:shadow-[0_24px_60px_-16px_rgba(59,130,246,0.4)] hover:-translate-y-1 transition-all duration-300">
      {/* Cover */}
      <Link
        to="/predicted/$productKey"
        params={{ productKey: entry.card.productKey }}
        className="relative aspect-[3/4] overflow-hidden bg-muted block"
        aria-label={`View ${entry.card.subject} Practice Paper`}
      >
        {entry.coverUrl ? (
          <img
            src={entry.coverUrl}
            alt={`Revizo GCSE ${entry.card.subject} Practice Paper cover`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">Coming soon</div>
        )}
        {/* Top-left badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          <span className="rounded-full bg-black/60 backdrop-blur px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">GCSE</span>
          {entry.popular && (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              <Flame className="h-3 w-3" /> Popular
            </span>
          )}
          {entry.isNew && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              <TrendingUp className="h-3 w-3" /> New
            </span>
          )}
        </div>
        {/* Top-right price / owned */}
        <div className="absolute top-3 right-3">
          {isOwned ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success/95 text-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide shadow">
              <CheckCircle2 className="h-3 w-3" /> Owned
            </span>
          ) : (
            <span className="rounded-full bg-white/90 text-black px-2.5 py-1 text-[10px] font-bold">
              £{(entry.product.pricePence / 100).toFixed(2)}
            </span>
          )}
        </div>
      </Link>

      {/* Body */}
      <div className="flex flex-col flex-1 p-3 sm:p-4">
        <h3 className="font-semibold text-sm sm:text-base leading-tight tracking-tight">{entry.card.subject}</h3>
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

        {ownership === "bundle" && (
          <p className="mt-2 text-[11px] text-primary inline-flex items-center gap-1">
            <Package className="h-3 w-3" /> Included in your bundle
          </p>
        )}
        {ownership === "admin" && (
          <p className="mt-2 text-[11px] text-primary inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" /> Admin access
          </p>
        )}
        {ownership === "pass" && (
          <p className="mt-2 text-[11px] text-primary inline-flex items-center gap-1">
            <Crown className="h-3 w-3" /> Included with Revizo Pass
          </p>
        )}

        <div className="mt-4 flex flex-col sm:flex-row gap-2 mt-auto">
          <Button onClick={onSample} size="sm" variant="outline" className="flex-1 min-h-11 glass border-border/60">
            <Eye className="h-3.5 w-3.5 mr-1.5" /> Sample
          </Button>

          {isOwned ? (
            <DownloadInlineButton
              productKey={entry.card.productKey}
              purchaseId={useMasterFile ? null : purchaseId ?? null}
              isAdmin={useMasterFile}
            />
          ) : (
            <Button onClick={onBuy} size="sm" className="flex-1 min-h-11 bg-brand-gradient border-0 glow-blue">
              <ShoppingCart className="h-3.5 w-3.5 mr-1.5" /> Buy
            </Button>

          )}
        </div>
      </div>
    </article>
  );
}

function DownloadInlineButton({
  productKey, purchaseId, isAdmin,
}: { productKey: string; purchaseId: string | null; isAdmin: boolean }) {
  const [loading, setLoading] = useState(false);
  const [adminShareUrl, setAdminShareUrl] = useState<string | null>(null);
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const getAdminUrl = useServerFn(getAdminPaperDownloadUrl);
  const { download, isBusy, share, canShare, canShareId } = usePaperDownload();
  const busy = loading || (purchaseId ? isBusy(purchaseId) : false);
  const shareable = canShare && (adminShareUrl !== null || (purchaseId ? canShareId(purchaseId) : false));

  // PE papers aren't written yet: never start a generation the user can't finish.
  if (isPePaper(productKey)) {
    return (
      <span className="flex-1 text-xs text-warning self-center">{PE_UNAVAILABLE_MESSAGE}</span>
    );
  }

  const onClick = async () => {
    try {
      setLoading(true);
      await ensureClerkSupabaseToken({
        action: "predicted download",
        getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true,
      });
      if (isAdmin && !purchaseId) {
        const res = await getAdminUrl({ data: { productKey } });
        setAdminShareUrl(res.url);
        triggerDownload(res.url);
        return;
      }
      if (!purchaseId) throw new Error("No download available");
      await download(purchaseId);
    } catch (e) {
      logProtectedActionError("predicted download", e);
      toast.error((e as Error).message || "Could not generate download link");
    } finally {
      setLoading(false);
    }
  };

  const onShare = async () => {
    if (adminShareUrl) {
      const result = await sharePaper(adminShareUrl);
      if (result === "copied") toast.success("Link copied");
      if (result === "unsupported") toast.error("Sharing isn't supported on this device");
      return;
    }
    if (purchaseId) await share(purchaseId);
  };

  return (
    <>
      <Button onClick={onClick} disabled={busy} size="sm" className="flex-1 bg-brand-gradient border-0 glow-blue">
        {busy ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Download className="h-3.5 w-3.5 mr-1.5" />}
        {busy ? "Preparing…" : "Download"}
      </Button>
      {shareable && (
        <Button onClick={onShare} size="sm" variant="outline" className="glass border-border/60" aria-label="Share or save the paper to Files">
          <Share2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </>
  );
}

