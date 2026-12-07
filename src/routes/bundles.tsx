import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  ShieldCheck,
  ShoppingCart,
  Loader2,
  Sparkles,
  Clock,
  Lock,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  BundleConfigurator,
  bundleSubjects,
  type BundleVariantPayload,
} from "@/components/revizo/BundleConfigurator";
import {
  listBundles,
  listBundleItems,
  createBundleCheckout,
  claimBundleFree,
  type BundleRow,
} from "@/lib/bundles.functions";

import { useAdminStatus } from "@/hooks/useAdminStatus";
import { useAuth } from "@/hooks/use-auth";
import {
  getBundleCover,
  ultimateBundleCover,
  ULTIMATE_BUNDLE_SLUG,
  formatPence,
  daysUntil,
} from "@/lib/bundle-covers";
import { bundleIncludesPe, PE_PRE_PURCHASE_NOTICE } from "@/lib/pe-availability";
import { RevizoPassCard } from "@/components/revizo/RevizoPassCard";
import { getMyOwnedPapers, type OwnedPapers } from "@/lib/predicted-paper.functions";
import { REVIZO_PAPERS_COMING_SOON } from "@/lib/paper-availability";

/** Pre-purchase warning that the PE paper hasn't been released yet. */
function PeNotice({ slug, className = "" }: { slug: string; className?: string }) {
  if (!bundleIncludesPe(slug)) return null;
  return (
    <p
      className={`flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-warning ${className}`}
    >
      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
      <span>
        Please note: {PE_PRE_PURCHASE_NOTICE} It's added automatically at no extra cost once
        released.
      </span>
    </p>
  );
}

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
      { title: "Revizo Practice Paper Bundles Coming Soon" },
      {
        name: "description",
        content:
          "Revizo practice paper bundles are coming soon. Find official past papers while every paper and mark scheme is checked.",
      },
      { property: "og:title", content: "GCSE Practice Paper Bundles, Revizo" },
      {
        property: "og:description",
        content:
          "Revizo GCSE bundles are coming soon; official past papers are available to use now.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://examrevizo.online/bundles" },
      { property: "og:image", content: ultimateBundleCover },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: ultimateBundleCover },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/bundles" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(bundlesQuery),
  component: BundlesPage,
  errorComponent: () => (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
      <div className="glass rounded-3xl p-8 max-w-md text-center">
        <h1 className="text-xl font-semibold">Couldn't load bundles</h1>
        <p className="text-sm text-muted-foreground mt-2">Please refresh and try again.</p>
      </div>
    </div>
  ),
});

function BundlesPage() {
  const { data: bundles } = useSuspenseQuery(bundlesQuery);
  const ultimate = bundles.find((b) => b.slug === ULTIMATE_BUNDLE_SLUG) ?? null;
  const others = bundles.filter((b) => b.slug !== ULTIMATE_BUNDLE_SLUG);
  const [buying, setBuying] = useState<BundleRow | null>(null);
  const { isAdmin } = useAdminStatus();
  const claimFree = useServerFn(claimBundleFree);
  const navigate = useNavigate();
  const { user } = useAuth();
  const fetchOwned = useServerFn(getMyOwnedPapers);
  const [owned, setOwned] = useState<OwnedPapers | null>(null);

  // Access state powers the Revizo Pass panel below the bundle grid.
  useEffect(() => {
    if (!user) {
      setOwned(null);
      return;
    }
    let cancelled = false;
    void fetchOwned()
      .then((res) => {
        if (!cancelled) setOwned(res);
      })
      .catch(() => {
        if (!cancelled) setOwned(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user, fetchOwned]);

  // Admins get complimentary access to every bundle: skip checkout entirely.
  const handleBuy = async (bundle: BundleRow) => {
    if (!isAdmin) {
      setBuying(bundle);
      return;
    }
    try {
      const res = await claimFree({ data: { slug: bundle.slug } });
      if ("error" in res && res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(`${bundle.title} unlocked, admin access.`);
      navigate({ to: "/dashboard" });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-24 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        <section className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide">
            <Sparkles className="h-3 w-3" /> GCSE 2026/2027 bundles
          </div>
          <h1 className="mt-4 text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-[1.05]">
            Everything you need. All in one place.
          </h1>
          <p className="mt-3 text-muted-foreground text-sm md:text-base">
            Our Revizo paper bundles are <strong className="text-foreground">coming soon</strong> while we finish checking every paper and mark scheme. Existing owners keep their library access.
          </p>
          <Button asChild className="mt-6 bg-brand-gradient border-0"><Link to="/past-papers">Find official past papers</Link></Button>
        </section>

        {ultimate && (
          <UltimateCard bundle={ultimate} isAdmin={isAdmin} onBuy={() => handleBuy(ultimate)} />
        )}

        <section className="mt-16">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">Subject bundles</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Pick the bundle that matches your options.
          </p>

          <div className="mt-8 grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
            {others.map((b) => (
              <BundleCard key={b.id} bundle={b} isAdmin={isAdmin} onBuy={() => handleBuy(b)} />
            ))}
          </div>
        </section>

        <RevizoPassCard pass={owned?.pass} isAdmin={owned?.isAdmin} />

        <p className="mt-10 text-[11px] text-muted-foreground flex items-start gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          New bundle sales are paused while the papers are checked. Existing purchases remain available in your dashboard.
        </p>
      </main>
      <BuyBundleDialog bundle={buying} onClose={() => setBuying(null)} />
      <Footer />
    </div>
  );
}

function SaleBadge({ bundle }: { bundle: BundleRow }) {
  const days = daysUntil(bundle.sale_ends_at);
  if (
    !bundle.list_price_pence ||
    bundle.list_price_pence <= bundle.price_pence ||
    days === null ||
    days === 0
  )
    return null;
  const saving = bundle.list_price_pence - bundle.price_pence;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-success/40 bg-success/15 px-3 py-1 text-xs font-semibold text-success">
        Save {formatPence(saving)}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-3 py-1 text-xs font-semibold text-warning">
        <Clock className="h-3 w-3" /> Offer ends in {days} day{days === 1 ? "" : "s"}
      </span>
    </div>
  );
}

function UltimateCard({
  bundle,
  onBuy,
  isAdmin,
}: {
  bundle: BundleRow;
  onBuy: () => void;
  isAdmin: boolean;
}) {
  const cover = getBundleCover(bundle.slug);
  return (
    <article className="mt-10 relative overflow-hidden rounded-[2rem] border border-primary/30 bg-gradient-to-br from-card via-background to-card shadow-[0_30px_80px_-30px_rgba(59,130,246,0.4)]">
      <div
        className="absolute -top-32 -left-32 h-80 w-80 rounded-full bg-brand-gradient opacity-20 blur-3xl"
        aria-hidden
      />
      <div className="relative grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="relative bg-black">
          {cover && (
            <img
              src={cover}
              alt="Ultimate GCSE Bundle, every practice paper and mark scheme"
              className="h-full w-full object-cover object-top"
              loading="eager"
            />
          )}
          {bundle.badge && (
            <div className="absolute top-4 left-4 rounded-full bg-brand-gradient px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-lg">
              {bundle.badge}
            </div>
          )}
        </div>

        <div className="p-6 md:p-10 flex flex-col">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">{bundle.title}</h2>
          <p className="mt-2 text-sm md:text-base text-muted-foreground max-w-lg">
            {bundle.long_description}
          </p>

          <div className="mt-5 flex items-baseline gap-3 flex-wrap">
            <span className="text-5xl font-semibold text-gradient">
              {formatPence(bundle.price_pence)}
            </span>
            {bundle.list_price_pence && bundle.list_price_pence > bundle.price_pence && (
              <span className="text-base text-muted-foreground line-through">
                {formatPence(bundle.list_price_pence)}
              </span>
            )}
            <span className="text-xs text-muted-foreground">one-off · lifetime access</span>
          </div>
          <SaleBadge bundle={bundle} />

          <ul className="mt-6 grid sm:grid-cols-2 gap-x-6 gap-y-2">
            {bundle.included_items.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm">
                <Check className="h-4 w-4 mt-0.5 text-success shrink-0" />
                <span className="text-muted-foreground">{item}</span>
              </li>
            ))}
          </ul>

          <PeNotice slug={bundle.slug} className="mt-6 max-w-lg" />

          <div className="mt-8 flex flex-wrap gap-3">
            {REVIZO_PAPERS_COMING_SOON || bundle.coming_soon ? (
              <>
                <Button size="lg" disabled variant="outline"><Lock className="mr-2 h-4 w-4" /> Coming soon</Button>
                <Button asChild size="lg" variant="outline"><Link to="/past-papers">Find past papers</Link></Button>
              </>
            ) : (
              <Button size="lg" onClick={onBuy} className="bg-brand-gradient border-0 glow-blue">
                <ShoppingCart className="h-4 w-4 mr-2" />
                {isAdmin ? "Unlock free (admin)" : `Buy the Ultimate Bundle, ${formatPence(bundle.price_pence)}`}
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function BundleCard({
  bundle,
  onBuy,
  isAdmin,
}: {
  bundle: BundleRow;
  onBuy: () => void;
  isAdmin: boolean;
}) {
  const cover = getBundleCover(bundle.slug);
  return (
    <article className="group glass rounded-2xl md:rounded-3xl overflow-hidden border border-border/60 flex flex-col">
      <Link to="/bundles/$slug" params={{ slug: bundle.slug }} className="relative block bg-black">
        {cover && (
          <img
            src={cover}
            alt={`${bundle.title} cover`}
            className="w-full aspect-[3/4] object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        )}
        {bundle.badge ? (
          <span className="absolute top-2 left-2 md:top-3 md:left-3 rounded-full bg-brand-gradient px-2 py-0.5 text-[9px] md:text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
            {bundle.badge}
          </span>
        ) : null}
      </Link>

      <div className="p-3 md:p-5 flex flex-col flex-1">
        <h3 className="text-sm md:text-lg font-semibold tracking-tight leading-snug">
          {bundle.title}
        </h3>
        <p className="mt-1 text-[11px] md:text-sm text-muted-foreground line-clamp-2">
          {bundle.short_description}
        </p>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg md:text-2xl font-semibold text-gradient">
            {formatPence(bundle.price_pence)}
          </span>
          <span className="text-[10px] md:text-xs text-muted-foreground">one-off</span>
        </div>

        <div className="mt-3 md:mt-4 mt-auto flex flex-col gap-2">
          {REVIZO_PAPERS_COMING_SOON || bundle.coming_soon ? (
            <Button
              disabled
              size="sm"
              variant="outline"
              className="w-full glass border-border/60 text-[11px] md:text-sm"
            >
              <Lock className="h-3.5 w-3.5 mr-1.5" /> Coming soon
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={onBuy}
              className="w-full bg-brand-gradient border-0 text-[11px] md:text-sm"
            >
              <ShoppingCart className="h-3.5 w-3.5 mr-1.5" /> {isAdmin ? "Unlock free" : "Buy now"}
            </Button>
          )}

          <Button
            asChild
            size="sm"
            variant="ghost"
            className="w-full text-[11px] md:text-xs text-muted-foreground"
          >
            <Link to="/bundles/$slug" params={{ slug: bundle.slug }}>
              View details
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

/**
 * Bundle purchase = configure every subject (board style / tier / paper) with the
 * same variant system used for individual papers, review, then Stripe. There is
 * no generic "confirm purchase" shortcut.
 */
function BuyBundleDialog({ bundle, onClose }: { bundle: BundleRow | null; onClose: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const buy = useServerFn(createBundleCheckout);
  const loadItems = useServerFn(listBundleItems);
  const [loading, setLoading] = useState(false);

  const { data: items } = useQuery({
    queryKey: ["bundle-items", bundle?.slug],
    queryFn: () => loadItems({ data: { slug: bundle!.slug } }),
    enabled: !!bundle,
  });

  const subjects = useMemo(
    () => bundleSubjects((items ?? []).filter((i) => !i.coming_soon).map((i) => i.product_key)),
    [items],
  );

  const startCheckout = async (variants: BundleVariantPayload[]) => {
    if (!bundle) return;
    if (!user) {
      toast.info("Please sign in to purchase a bundle.");
      navigate({ to: "/sign-in" });
      return;
    }
    const env = getCheckoutEnvironment();
    if (!env) {
      toast.error("Payments aren't configured for this build yet.");
      return;
    }
    setLoading(true);
    try {
      const res = await buy({ data: { slug: bundle.slug, variants } });
      if ("error" in res && res.error) {
        toast.error(res.error);
        setLoading(false);
        return;
      }
      if ("url" in res && res.url) window.location.href = res.url;
    } catch (e) {
      toast.error((e as Error).message);
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={!!bundle}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-lg glass-strong border-border/60 max-h-[90vh] overflow-y-auto">
        {bundle && (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl">Configure your {bundle.title}</DialogTitle>
              <DialogDescription>{bundle.short_description}</DialogDescription>
            </DialogHeader>
            <div className="flex items-baseline gap-2">
              <div className="text-4xl font-semibold text-gradient">
                {formatPence(bundle.price_pence)}
              </div>
              {bundle.list_price_pence && bundle.list_price_pence > bundle.price_pence && (
                <span className="text-sm text-muted-foreground line-through">
                  {formatPence(bundle.list_price_pence)}
                </span>
              )}
            </div>
            <PeNotice slug={bundle.slug} />

            {!items ? (
              <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading subjects…
              </div>
            ) : subjects.length === 0 ? (
              // Nothing configurable in this bundle: go straight to review + checkout.
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  This bundle has no per-subject options. Digital purchases are non-refundable once
                  accessed or delivered, except where required by law.
                </p>
                <Button
                  onClick={() => startCheckout([])}
                  disabled={loading}
                  className="w-full bg-brand-gradient border-0 glow-blue"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 mr-2" />
                  )}
                  {loading ? "Opening checkout…" : "Continue to secure checkout"}
                </Button>
              </div>
            ) : (
              <BundleConfigurator
                subjects={subjects}
                submitting={loading}
                onCancel={onClose}
                onConfirm={startCheckout}
                confirmLabel={`Buy for ${formatPence(bundle.price_pence)}`}
              />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
