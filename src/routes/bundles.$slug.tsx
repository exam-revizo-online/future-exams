import { useState } from "react";
import { createFileRoute, Link, useNavigate, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  Loader2,
  ShieldCheck,
  Sparkles,
  Users,
  FileText,
  ArrowLeft,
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
  getBundleBySlug,
  listBundleItems,
  createBundleCheckout,
  claimBundleFree,
} from "@/lib/bundles.functions";
import {
  BundleConfigurator,
  bundleSubjects,
  type BundleVariantPayload,
} from "@/components/revizo/BundleConfigurator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAdminStatus } from "@/hooks/useAdminStatus";
import { getBundleCover, formatPence, daysUntil } from "@/lib/bundle-covers";
import { WelcomeOfferPrice } from "@/components/revizo/WelcomeOfferBanner";
import { REVIZO_PAPERS_COMING_SOON } from "@/lib/paper-availability";

import { useAuth } from "@/hooks/use-auth";
import {
  bundleIncludesPe,
  PE_PRE_PURCHASE_NOTICE,
  PE_UNAVAILABLE_MESSAGE,
  isPePaper,
} from "@/lib/pe-availability";

function getCheckoutEnvironment() {
  const t = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;
  if (t?.startsWith("pk_test_")) return "sandbox" as const;
  if (t?.startsWith("pk_live_")) return "live" as const;
  return null;
}

const bundleQuery = (slug: string) =>
  queryOptions({
    queryKey: ["bundle", slug],
    queryFn: () => getBundleBySlug({ data: { slug } }),
  });

const bundleItemsQuery = (slug: string) =>
  queryOptions({
    queryKey: ["bundle-items", slug],
    queryFn: () => listBundleItems({ data: { slug } }),
  });

export const Route = createFileRoute("/bundles/$slug")({
  head: ({ params, loaderData }) => {
    const b = loaderData as
      | { title?: string; short_description?: string; price_cents?: number }
      | undefined;
    const title = b?.title ?? "Bundle";
    const desc = b?.short_description ?? "Premium GCSE revision bundle from Revizo.";
    const url = `https://examrevizo.online/bundles/${params.slug}`;
    const coverUrl = getBundleCover(params.slug);
    const socialImage = coverUrl?.startsWith("https://") ? coverUrl : null;
    const priceGbp = b?.price_cents != null ? (b.price_cents / 100).toFixed(2) : undefined;
    return {
      meta: [
        { title: `${title}, Revizo` },
        { name: "description", content: desc },
        { property: "og:title", content: `${title}, Revizo` },
        { property: "og:description", content: desc },
        { property: "og:type", content: "product" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        ...(socialImage ? [
          { property: "og:image", content: socialImage },
          { name: "twitter:image", content: socialImage },
        ] : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: title,
            description: desc,
            url,
            brand: { "@type": "Brand", name: "Revizo" },
            ...(priceGbp
              ? {
                  offers: {
                    "@type": "Offer",
                    price: priceGbp,
                    priceCurrency: "GBP",
                    url,
                    availability: REVIZO_PAPERS_COMING_SOON ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
                  },
                }
              : {}),
          }),
        },
      ],
    };
  },
  loader: async ({ context, params }) => {
    const [bundle] = await Promise.all([
      context.queryClient.ensureQueryData(bundleQuery(params.slug)),
      context.queryClient.ensureQueryData(bundleItemsQuery(params.slug)),
    ]);
    if (!bundle) throw notFound();
    return bundle;
  },
  component: BundleDetailPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
      <div className="glass rounded-3xl p-8 max-w-md text-center">
        <h1 className="text-xl font-semibold">Bundle not found</h1>
        <p className="text-sm text-muted-foreground mt-2">We couldn't find that bundle.</p>
        <Button asChild className="mt-4 bg-brand-gradient border-0">
          <Link to="/bundles">Back to bundles</Link>
        </Button>
      </div>
    </div>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
      <div className="glass rounded-3xl p-8 max-w-md text-center">
        <h1 className="text-xl font-semibold">Couldn't load bundle</h1>
        <p className="text-sm text-muted-foreground mt-2">{error instanceof Error ? error.message : String(error)}</p>
      </div>
    </div>
  ),
});

function BundleDetailPage() {
  const { slug } = Route.useParams();
  const { data: bundle } = useSuspenseQuery(bundleQuery(slug));
  const { data: items } = useSuspenseQuery(bundleItemsQuery(slug));
  const { user } = useAuth();
  const navigate = useNavigate();
  const buy = useServerFn(createBundleCheckout);
  const claimFree = useServerFn(claimBundleFree);
  const { isAdmin } = useAdminStatus();
  const [loading, setLoading] = useState(false);
  const [configuring, setConfiguring] = useState(false);

  if (!bundle) return null;

  // Configurable subjects in this bundle, driven by the same catalogue the
  // individual Practice Paper pages use.
  const subjects = bundleSubjects(items.filter((i) => !i.coming_soon).map((i) => i.product_key));

  const onBuy = async () => {
    // Admins get complimentary access to every bundle: no checkout, no charge.
    if (isAdmin) {
      setLoading(true);
      try {
        const res = await claimFree({ data: { slug: bundle.slug } });
        if ("error" in res && res.error) {
          toast.error(res.error);
          setLoading(false);
          return;
        }
        toast.success(`${bundle.title} unlocked, admin access.`);
        navigate({ to: "/dashboard" });
      } catch (e) {
        toast.error((e as Error).message);
        setLoading(false);
      }
      return;
    }
    if (!user) {
      toast.info("Please sign in to purchase a bundle.");
      navigate({ to: "/sign-in" });
      return;
    }
    // Never go straight to Stripe: configure board / tier / paper per subject first.
    setConfiguring(true);
  };

  const startCheckout = async (variants: BundleVariantPayload[]) => {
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
      if ("url" in res && res.url) {
        window.location.href = res.url;
      }
    } catch (e) {
      toast.error((e as Error).message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-5xl px-4 md:px-6">
        <Link
          to="/bundles"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> All bundles
        </Link>

        <div className="mt-6 grid lg:grid-cols-3 gap-6">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass rounded-3xl p-6 md:p-8 relative overflow-hidden">
              <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-brand-gradient opacity-20 blur-3xl" />
              {bundle.badge && (
                <span className="inline-block px-3 py-1 rounded-full bg-brand-gradient text-xs font-semibold text-primary-foreground">
                  {bundle.badge}
                </span>
              )}
              {getBundleCover(bundle.slug) && (
                <img
                  src={getBundleCover(bundle.slug) as string}
                  alt={`${bundle.title} cover`}
                  className="mt-4 w-full rounded-2xl border border-border/60 object-cover"
                  loading="eager"
                />
              )}
              {(bundle.coming_soon || REVIZO_PAPERS_COMING_SOON) && (
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                  <Clock className="h-3 w-3" /> Coming soon
                </span>
              )}
              <h1 className="text-3xl md:text-4xl font-semibold mt-3 tracking-tight">
                {bundle.title}
              </h1>
              <p className="text-muted-foreground mt-3">{bundle.long_description}</p>
              <BundleDetailSummary bundle={bundle} items={items} />
            </div>

            <section className="glass rounded-3xl p-6 md:p-8">
              <h2 className="font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-accent" /> What's included
              </h2>
              <ul className="mt-4 grid sm:grid-cols-2 gap-2">
                {bundle.included_items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-sm glass-strong rounded-xl p-3"
                  >
                    <Check className="h-4 w-4 mt-0.5 text-success shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground mt-4">
                {REVIZO_PAPERS_COMING_SOON
                  ? "When released, every paper, mark scheme and resource above will appear in your dashboard. Existing owners keep their downloads."
                  : "After purchase, every paper, mark scheme and resource above appears in your dashboard with its own download button."}
              </p>
            </section>

            {items.length > 0 && (
              <section className="glass rounded-3xl p-6 md:p-8">
                <h2 className="font-semibold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" /> Papers & resources in this bundle
                </h2>
                <ul className="mt-4 space-y-2">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-2 text-sm glass-strong rounded-xl p-3"
                    >
                      {item.coming_soon ? (
                        <Clock className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                      ) : (
                        <Check className="h-4 w-4 mt-0.5 text-success shrink-0" />
                      )}
                      <span className="min-w-0">
                        <span className={item.coming_soon ? "text-muted-foreground" : ""}>
                          {item.title}
                        </span>
                        {item.coming_soon && (
                          <span className="ml-2 inline-flex items-center rounded-full border border-border/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            Coming soon
                          </span>
                        )}
                        {isPePaper(item.title) || isPePaper(item.subject) ? (
                          <span className="block text-xs text-warning">
                            {PE_UNAVAILABLE_MESSAGE}
                          </span>
                        ) : null}
                        {item.subject && (
                          <span className="block text-xs text-muted-foreground">
                            {item.subject}
                            {item.exam_board ? ` · ${item.exam_board}-style` : ""}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground mt-4">
                  Items marked coming soon are added to this bundle automatically at no extra cost
                  as soon as they're released.
                </p>
              </section>
            )}

            <section className="glass rounded-3xl p-6 md:p-8">
              <h2 className="font-semibold flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" /> Who it's for
              </h2>
              <p className="text-sm text-muted-foreground mt-3">{bundle.who_for}</p>
            </section>

            <section className="glass rounded-3xl p-6 md:p-8">
              <h2 className="font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" /> Preview
              </h2>
              <div className="mt-4 glass-strong rounded-2xl p-6 text-center">
                <div className="mx-auto h-32 w-24 rounded-lg bg-gradient-to-br from-primary/30 to-accent/30 border border-border/60 flex items-center justify-center">
                  <FileText className="h-8 w-8 text-muted-foreground" />
                </div>
                <p className="text-xs text-muted-foreground mt-4 max-w-sm mx-auto">
                  {REVIZO_PAPERS_COMING_SOON
                    ? "Sample pages will appear here after the papers and mark schemes have been checked."
                    : "Sample pages from this bundle's practice papers and mark schemes will appear here. Full PDFs are unlocked instantly after payment."}
                </p>
              </div>
            </section>

            <section className="glass-strong rounded-2xl p-4 flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-warning shrink-0 mt-0.5" />
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">Refund policy.</strong> All digital purchases
                are non-refundable once the paper, bundle, download or paid content has been
                accessed or delivered, except where required by law. Refunds may only be considered
                for duplicate payments, technical delivery failures, or cases where the purchased
                product was not provided.
              </p>
            </section>
          </div>

          {/* Buy card */}
          <aside className="lg:col-span-1">
            <div className="glass rounded-3xl p-6 lg:sticky lg:top-24">
              <div className="text-xs text-muted-foreground">One-off price</div>
              <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                <span className="text-4xl font-semibold text-gradient">
                  {formatPence(bundle.price_pence)}
                </span>
                {bundle.list_price_pence && bundle.list_price_pence > bundle.price_pence && (
                  <span className="text-base text-muted-foreground line-through">
                    {formatPence(bundle.list_price_pence)}
                  </span>
                )}
              </div>
              {bundle.list_price_pence &&
              bundle.list_price_pence > bundle.price_pence &&
              daysUntil(bundle.sale_ends_at) ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-success/40 bg-success/15 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                    Save {formatPence(bundle.list_price_pence - bundle.price_pence)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-0.5 text-[11px] font-semibold text-warning">
                    <Clock className="h-3 w-3" /> {daysUntil(bundle.sale_ends_at)} days left
                  </span>
                </div>
              ) : null}
              <p className="text-xs text-muted-foreground mt-2">
                {REVIZO_PAPERS_COMING_SOON ? "Coming soon · Existing owners keep their downloads" : "Instant PDF download · Linked to your Revizo account"}
              </p>

              <div className="mt-4">
                <WelcomeOfferPrice
                  kind="bundle"
                  amountPence={bundle.price_pence}
                  slug={bundle.slug}
                />
              </div>


              {bundleIncludesPe(bundle.slug) && (
                <p className="mt-3 flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>
                    Please note: {PE_PRE_PURCHASE_NOTICE} Every other paper in this bundle is ready
                    to download now, and PE is added automatically at no extra cost when it's
                    released.
                  </span>
                </p>
              )}

              {bundle.coming_soon || REVIZO_PAPERS_COMING_SOON ? (
                <>
                  <Button disabled variant="outline" className="mt-5 w-full glass border-border/60">
                    <Lock className="h-4 w-4 mr-2" /> Coming soon
                  </Button>
                  <p className="text-[11px] text-muted-foreground mt-3 text-center">
                    This bundle isn't on sale yet. Use official past papers while we finish checking it.
                  </p>
                  <Button asChild variant="outline" className="mt-3 w-full"><Link to="/past-papers">Find past papers</Link></Button>
                </>
              ) : (
                <Button
                  onClick={onBuy}
                  disabled={loading}
                  className="mt-5 w-full bg-brand-gradient border-0 hover:opacity-90 glow-blue"
                >
                  {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                  {loading
                    ? isAdmin
                      ? "Unlocking…"
                      : "Opening checkout…"
                    : isAdmin
                      ? "Unlock free (admin)"
                      : "Configure & buy"}
                </Button>
              )}

              <p className="text-[11px] text-muted-foreground mt-3 text-center flex items-center justify-center gap-1">
                <ShieldCheck className="h-3 w-3" /> Secure UK checkout via Stripe
              </p>
            </div>
          </aside>
        </div>
      </main>

      {/* Configure every subject before checkout — same flow as single papers. */}
      <Dialog open={configuring} onOpenChange={(o) => !o && setConfiguring(false)}>
        <DialogContent className="max-w-lg glass-strong border-border/60 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl">Configure your {bundle.title}</DialogTitle>
            <DialogDescription>
              Choose the exam board style, tier and paper for each subject. You can change any of
              them before checkout.
            </DialogDescription>
          </DialogHeader>
          {subjects.length === 0 ? (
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
              onCancel={() => setConfiguring(false)}
              onConfirm={startCheckout}
              confirmLabel="Continue to checkout"
            />
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}

/**
 * Bundle-specific explainer: subjects covered, what you actually get, and how
 * it's delivered, all derived from this bundle's own data (no generic filler).
 */
function BundleDetailSummary({
  bundle,
  items,
}: {
  bundle: { title: string; short_description: string; who_for: string };
  items: Array<{
    kind: string;
    subject: string | null;
    exam_board: string | null;
    coming_soon: boolean;
  }>;
}) {
  const subjects = Array.from(new Set(items.map((i) => i.subject).filter(Boolean))) as string[];
  const boards = Array.from(new Set(items.map((i) => i.exam_board).filter(Boolean))) as string[];
  const papers = items.filter((i) => i.kind === "paper").length;
  const markSchemes = items.filter((i) => i.kind === "mark_scheme").length;
  const extras = items.filter((i) => !["paper", "mark_scheme"].includes(i.kind)).length;
  const upcoming = items.filter((i) => i.coming_soon).length;

  const stats = [
    papers ? `${papers} practice paper${papers === 1 ? "" : "s"}` : null,
    markSchemes ? `${markSchemes} separate mark scheme${markSchemes === 1 ? "" : "s"}` : null,
    extras ? `${extras} revision extra${extras === 1 ? "" : "s"}` : null,
    subjects.length ? `${subjects.length} subject${subjects.length === 1 ? "" : "s"}` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="mt-5 space-y-4">
      <p className="text-sm text-muted-foreground">{bundle.short_description}</p>

      {stats.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {stats.map((s) => (
            <span
              key={s}
              className="rounded-full border border-border/60 bg-background/60 px-3 py-1 text-[11px] font-semibold"
            >
              {s}
            </span>
          ))}
        </div>
      )}

      {subjects.length > 0 && (
        <p className="text-sm text-muted-foreground">
          <strong className="text-foreground">Subjects in {bundle.title}:</strong>{" "}
          {subjects.join(", ")}.{boards.length > 0 && ` Written in ${boards.join(", ")} style.`}
        </p>
      )}

      <p className="text-sm text-muted-foreground">
        <strong className="text-foreground">Best for:</strong> {bundle.who_for}
      </p>

      <p className="text-sm text-muted-foreground">
        Every paper is timed like the real thing, with its own mark scheme so you can grade yourself
        honestly. Downloads appear in your dashboard the moment you unlock the bundle, on any
        device, with lifetime access.
        {upcoming > 0 &&
          ` ${upcoming} item${upcoming === 1 ? " is" : "s are"} still in production and will be added to this bundle free of charge.`}
      </p>
    </div>
  );
}
