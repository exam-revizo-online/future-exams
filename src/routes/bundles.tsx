import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Sparkles, ShieldCheck, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { listBundles, createBundleCheckout, type BundleRow } from "@/lib/bundles.functions";
import { useAuth } from "@/hooks/use-auth";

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
      { title: "Revision Bundles — Revizo" },
      { name: "description", content: "Premium GCSE revision bundles: predicted papers, mark schemes, checklists. Instant PDF download after payment." },
      { property: "og:title", content: "Revision Bundles — Revizo" },
      { property: "og:description", content: "Premium GCSE revision bundles for Maths, Science, English and a full GCSE exam pack." },
      { property: "og:url", content: "https://examrevizo.online/bundles" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/bundles" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Revision Bundles",
        url: "https://examrevizo.online/bundles",
        description: "Premium GCSE revision bundles with predicted papers, mark schemes and checklists.",
      }),
    }],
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
  const [active, setActive] = useState<BundleRow | null>(null);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        <header className="text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-accent" /> Premium revision packs
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold mt-4 tracking-tight">
            Revision <span className="text-gradient">Bundles</span>
          </h1>
          <p className="text-muted-foreground mt-4">
            Calm, premium revision packs hand-built by Revizo tutors. Predicted papers, mark schemes
            and checklists — delivered as instant PDF downloads after payment.
          </p>
          <p className="text-xs text-muted-foreground mt-3 inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Secure UK checkout · Instant digital access · Non-refundable once accessed or delivered
          </p>
        </header>

        <div className="mt-12 grid md:grid-cols-2 xl:grid-cols-4 gap-5">
          {bundles.map((b) => <BundleCard key={b.id} bundle={b} onBuy={() => setActive(b)} />)}
        </div>

        <div className="mt-16 glass rounded-3xl p-6 md:p-8 text-center">
          <h2 className="text-xl font-semibold">Not sure which bundle to pick?</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-xl mx-auto">
            The <strong className="text-foreground">Full GCSE Exam Pack</strong> includes all three subject bundles plus
            extra tools and priority access to new papers — our best value option for students taking the core subjects.
          </p>
          <Button asChild className="mt-5 bg-brand-gradient border-0 glow-blue">
            <Link to="/bundles/$slug" params={{ slug: "full-gcse-pack" }}>
              View the Full GCSE Exam Pack <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </Button>
        </div>
      </main>
      <BuyBundleDialog bundle={active} onClose={() => setActive(null)} />
      <Footer />
    </div>
  );
}

function BundleCard({ bundle, onBuy }: { bundle: BundleRow; onBuy: () => void }) {
  const isFeatured = bundle.badge === "Best Value";
  return (
    <article
      className={`group relative glass rounded-3xl p-6 flex flex-col transition-all duration-300 hover:-translate-y-1 ${
        isFeatured ? "ring-1 ring-primary/40" : ""
      }`}
    >
      <div className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
           style={{ boxShadow: "0 0 0 1px oklch(0.7 0.22 255 / 0.35), 0 20px 60px -20px oklch(0.65 0.27 295 / 0.5)" }} />

      {bundle.badge && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-brand-gradient text-xs font-semibold text-primary-foreground shadow-lg">
          {bundle.badge}
        </div>
      )}

      <h2 className="text-lg font-semibold leading-tight">{bundle.title}</h2>
      <p className="text-sm text-muted-foreground mt-2 min-h-[3rem]">{bundle.short_description}</p>

      <div className="mt-4 flex items-baseline gap-2 flex-wrap">
        <span className="text-3xl font-semibold text-gradient">£{(bundle.price_pence / 100).toFixed(2)}</span>
        <span className="text-xs text-muted-foreground">one-off · bundle deal</span>
      </div>
      <div className="mt-1 flex flex-wrap gap-1.5">
        <span className="text-[10px] uppercase tracking-wide font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">Launch Price</span>
        <span className="text-[10px] uppercase tracking-wide font-semibold px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20">Bundle Deal</span>
      </div>

      <ul className="mt-5 space-y-2 flex-1">
        {bundle.included_items.slice(0, 6).map((item) => (
          <li key={item} className="flex items-start gap-2 text-sm">
            <Check className="h-4 w-4 mt-0.5 text-success shrink-0" />
            <span className="text-muted-foreground">{item}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-col gap-2">
        <Button onClick={onBuy} className="w-full bg-brand-gradient border-0 hover:opacity-90 glow-blue">
          Buy Bundle
        </Button>
        <Button asChild variant="outline" className="w-full glass border-border/60">
          <Link to="/bundles/$slug" params={{ slug: bundle.slug }}>View Details</Link>
        </Button>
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
      toast.info("Please sign in to purchase a bundle.");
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
              <DialogTitle className="text-xl">{bundle.title}</DialogTitle>
              <DialogDescription>{bundle.short_description}</DialogDescription>
            </DialogHeader>
            <div className="text-3xl font-semibold text-gradient">£{(bundle.price_pence / 100).toFixed(2)}</div>
            <div>
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Included</div>
              <ul className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {bundle.included_items.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm">
                    <Check className="h-4 w-4 mt-0.5 text-success shrink-0" />
                    <span className="text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex items-start gap-2">
              <Checkbox id="agree-bundle-modal" checked={agreed} onCheckedChange={(v) => setAgreed(Boolean(v))} className="mt-0.5" />
              <Label htmlFor="agree-bundle-modal" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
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
