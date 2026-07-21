import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, ShieldCheck, ShoppingCart, Loader2, Lock, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { listBundles, createBundleCheckout, type BundleRow } from "@/lib/bundles.functions";
import { useAuth } from "@/hooks/use-auth";
import fullPackCover from "@/assets/bundles/gcse-full-pack-cover.png.asset.json";

const FULL_PACK_SLUG = "full-gcse-pack";

const COMING_SOON_BUNDLES = [
  { title: "A-Level Full Pack", subtitle: "Every A-Level Practice Paper in one purchase", accent: "from-fuchsia-500/20 to-purple-500/10" },
  { title: "GCSE Revision Toolkit", subtitle: "Flashcards, checklists and topic guides", accent: "from-sky-500/20 to-cyan-500/10" },
  { title: "Exam Week Bundle", subtitle: "Timetables, last-minute drills and cheat sheets", accent: "from-emerald-500/20 to-teal-500/10" },
];

function getCheckoutEnvironment() {
  const t = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;
  if (t?.startsWith("pk_test_")) return "sandbox" as const;
  if (t?.startsWith("pk_live_")) return "live" as const;
  return null;
}

const bundlesQuery = queryOptions({
  queryKey: ["bundles"],
  queryFn: () => listBundles(),
});

export const Route = createFileRoute("/bundles")({
  head: () => ({
    meta: [
      { title: "Revizo GCSE Full Pack, All 8 Subjects for £19.99" },
      { name: "description", content: "Get all 8 Revizo GCSE Practice Papers and matching mark schemes in one purchase for £19.99. Instant download, exam-focused, professionally designed." },
      { property: "og:title", content: "Revizo GCSE Full Pack, £19.99" },
      { property: "og:description", content: "All 8 GCSE Practice Papers and mark schemes in one purchase. Instant access." },
      { property: "og:url", content: "https://examrevizo.online/bundles" },
      { property: "og:image", content: fullPackCover.url },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: fullPackCover.url },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/bundles" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(bundlesQuery),
  component: BundlesPage,
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
      <div className="glass rounded-3xl p-8 max-w-md text-center">
        <h1 className="text-xl font-semibold">Couldn't load bundles</h1>
        <p className="text-sm text-muted-foreground mt-2">{error.message}</p>
      </div>
    </div>
  ),
});

function BundlesPage() {
  const { data: bundles } = useSuspenseQuery(bundlesQuery);
  const fullPack = bundles.find((b) => b.slug === FULL_PACK_SLUG) ?? null;
  const [buying, setBuying] = useState<BundleRow | null>(null);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-24 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        {/* Back to School banner */}
        <section className="relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/15 via-accent/10 to-background p-6 md:p-10">
          <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-gradient opacity-25 blur-3xl" aria-hidden />
          <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-accent/30 opacity-25 blur-3xl" aria-hidden />
          <div className="relative grid md:grid-cols-[1fr_auto] gap-6 items-center">
            <div className="min-w-0">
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
                  <Link to="/predicted">Shop GCSE Practice Papers</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="glass border-border/60">
                  <a href="#full-pack">Get the GCSE Full Pack</a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Flagship Full Pack */}
        <section id="full-pack" className="mt-16 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide">
              <Sparkles className="h-3 w-3" /> Flagship bundle
            </div>
            <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight">Revizo GCSE Full Pack</h2>
            <p className="mt-2 text-muted-foreground">One purchase. All 8 subjects. Complete preparation.</p>
          </div>

          {fullPack ? (
            <FullPackCard bundle={fullPack} onBuy={() => setBuying(fullPack)} />
          ) : (
            <div className="glass rounded-3xl p-8 mt-8 text-center text-sm text-muted-foreground">
              The Full Pack is being prepared. Please check back shortly.
            </div>
          )}
        </section>

        {/* Other bundles coming soon */}
        <section className="mt-16">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <Lock className="h-3.5 w-3.5" /> In development
          </div>
          <h2 className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight">Other Bundles Coming Soon</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            We're building more Revizo bundles to cover every stage of revision. The GCSE Full Pack remains our featured bundle for now.
          </p>

          <div className="mt-6 grid md:grid-cols-3 gap-4">
            {COMING_SOON_BUNDLES.map((b) => (
              <div
                key={b.title}
                aria-disabled
                className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5 opacity-70 select-none"
              >
                <div className={`absolute -top-16 -right-16 h-40 w-40 rounded-full bg-gradient-to-br ${b.accent} blur-2xl`} aria-hidden />
                <div className="relative">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-background/70 backdrop-blur border border-border/60 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <Lock className="h-3 w-3" /> Coming soon
                  </span>
                  <h3 className="mt-3 text-lg font-semibold">{b.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{b.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <BuyBundleDialog bundle={buying} onClose={() => setBuying(null)} />
      <Footer />
    </div>
  );
}

function FullPackCard({ bundle, onBuy }: { bundle: BundleRow; onBuy: () => void }) {
  return (
    <article className="mt-10 relative overflow-hidden rounded-[2rem] border border-primary/30 bg-gradient-to-br from-card via-background to-card shadow-[0_30px_80px_-30px_rgba(59,130,246,0.4)]">
      <div className="absolute -top-32 -left-32 h-80 w-80 rounded-full bg-brand-gradient opacity-20 blur-3xl" aria-hidden />
      <div className="absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-accent/30 opacity-20 blur-3xl" aria-hidden />

      <div className="relative grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* Cover */}
        <div className="relative bg-black">
          <img
            src={fullPackCover.url}
            alt="Revizo GCSE Full Pack cover, all 8 GCSE Practice Papers"
            className="h-full w-full object-cover object-center"
            loading="eager"
          />
          <div className="absolute top-4 left-4 rounded-full bg-brand-gradient px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-lg">
            Best Value
          </div>
        </div>

        {/* Details */}
        <div className="p-6 md:p-10 flex flex-col">
          <h3 className="text-2xl md:text-3xl font-semibold tracking-tight">{bundle.title}</h3>
          <p className="mt-2 text-sm md:text-base text-muted-foreground max-w-lg">
            Includes all 8 GCSE Practice Papers and matching mark schemes. Instant access after purchase, permanently linked to your account.
          </p>

          <div className="mt-5 flex items-baseline gap-3 flex-wrap">
            <span className="text-5xl font-semibold text-gradient">£19.99</span>
            <span className="text-xs text-muted-foreground">one-off · lifetime access</span>
          </div>

          <ul className="mt-6 grid sm:grid-cols-2 gap-x-6 gap-y-2">
            {[
              "8 Complete Practice Papers",
              "8 Matching Mark Schemes",
              "GCSE Mathematics",
              "GCSE English Language",
              "GCSE Biology",
              "GCSE Chemistry",
              "GCSE Physics",
              "GCSE Geography",
              "GCSE Computer Science",
              "GCSE History",
              "Instant download",
              "Lifetime access to updates",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm">
                <Check className="h-4 w-4 mt-0.5 text-success shrink-0" />
                <span className="text-muted-foreground">{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={onBuy} className="bg-brand-gradient border-0 glow-blue">
              <ShoppingCart className="h-4 w-4 mr-2" /> Buy the GCSE Full Pack, £19.99
            </Button>
            <Button asChild size="lg" variant="outline" className="glass border-border/60">
              <Link to="/predicted">Browse individual subjects</Link>
            </Button>
          </div>

          <p className="mt-4 text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Secure UK checkout · Instant digital access · Non-refundable once accessed or delivered
          </p>
        </div>
      </div>
    </article>
  );
}

function BuyBundleDialog({ bundle, onClose }: { bundle: BundleRow | null; onClose: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const buy = useServerFn(createBundleCheckout);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);

  const onConfirm = async () => {
    if (!bundle) return;
    if (!user) {
      toast.info("Please sign in to purchase the Full Pack.");
      navigate({ to: "/sign-in" });
      return;
    }
    if (!agreed) {
      toast.error("Please confirm the non-refundable digital policy.");
      return;
    }
    const env = getCheckoutEnvironment();
    if (!env) {
      toast.error("Payments aren't configured for this build yet.");
      return;
    }
    setLoading(true);
    try {
      const res = await buy({ data: { slug: bundle.slug } });
      if ("error" in res && res.error) {
        toast.error(res.error);
        setLoading(false);
        return;
      }
      if ("url" in res && res.url) {
        window.location.href = res.url;
      }
    } catch (e) {
      toast.error((e as Error).message);
      setLoading(false);
    }
  };

  return (
    <Dialog open={!!bundle} onOpenChange={(open) => { if (!open) { setAgreed(false); onClose(); } }}>
      <DialogContent className="max-w-md glass-strong border-border/60">
        {bundle && (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl">Revizo GCSE Full Pack</DialogTitle>
              <DialogDescription>All 8 GCSE Practice Papers and mark schemes, one purchase.</DialogDescription>
            </DialogHeader>
            <div className="text-4xl font-semibold text-gradient">£19.99</div>
            <div className="flex items-start gap-2">
              <Checkbox id="agree-fullpack" checked={agreed} onCheckedChange={(v) => setAgreed(Boolean(v))} className="mt-0.5" />
              <Label htmlFor="agree-fullpack" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
                I understand that digital products are non-refundable once accessed or delivered, except where required by law.
              </Label>
            </div>
            <Button onClick={onConfirm} disabled={loading} className="w-full bg-brand-gradient border-0 glow-blue">
              {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
              {loading ? "Opening checkout…" : "Continue to secure checkout"}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
