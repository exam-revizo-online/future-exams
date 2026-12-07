import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Loader2,
  Package,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Share2,
  Crown,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { predictedPapers, gcseStorefront } from "@/lib/exam-data";
import { PaperPurchaseFlow } from "@/components/revizo/PaperPurchaseFlow";
import { coverUrlForSubject } from "@/lib/paper-cover-urls";
import { useAuth } from "@/hooks/use-auth";
import { usePaperDownload } from "@/hooks/use-paper-download";
import {
  getPaperResourceState,
  type PaperResourceKind,
  type PaperResourceState,
} from "@/lib/paper-jobs.functions";
import {
  ensureClerkSupabaseToken,
  logProtectedActionError,
} from "@/integrations/clerk/token-bridge";
import { triggerDownload, withTimeout, sharePaper } from "@/lib/download";
import { SamplePaperViewer } from "@/components/revizo/SamplePaperViewer";
import {
  getMyOwnedPapers,
  getAdminPaperDownloadUrl,
  type OwnedPapers,
} from "@/lib/predicted-paper.functions";
import { VariantConfigurator, type VariantDraft } from "@/components/revizo/VariantConfigurator";
import {
  defaultSelection,
  resolveVariant,
  variantConfigForProduct,
  variantLabel,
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
    const coverUrl = coverUrlForSubject(card?.coverSubject ?? subject);
    const socialImage = coverUrl?.startsWith("https://") ? coverUrl : null;
    return {
      meta: [
        { title: `GCSE ${subject} Practice Paper Coming Soon, Revizo` },
        {
          name: "description",
          content: `Revizo GCSE ${subject} practice paper coming soon. Find official past papers while the paper and mark scheme are checked.`,
        },
        { property: "og:title", content: `GCSE ${subject} Practice Paper Coming Soon, Revizo` },
        {
          property: "og:description",
          content: `GCSE ${subject} practice paper and mark scheme coming soon; official past papers are available now.`,
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(socialImage ? [
          { property: "og:image", content: socialImage },
          { name: "twitter:image", content: socialImage },
        ] : []),
      ],
    };
  },
  loader: ({ params }) => {
    const card = gcseStorefront.find((c) => c.productKey === params.productKey);
    if (!card) throw notFound();
    return null;
  },
  component: ProductPage,
  notFoundComponent: () => (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main className="pt-32 mx-auto max-w-2xl px-4 text-center">
        <h1 className="text-2xl font-semibold">Paper not found</h1>
        <p className="mt-2 text-muted-foreground text-sm">
          This Practice Paper doesn't exist or has been retired.
        </p>
        <Button asChild className="mt-6 bg-brand-gradient border-0">
          <Link to="/predicted">Browse Practice Papers</Link>
        </Button>
      </main>
      <Footer />
    </div>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <div className="min-h-dvh bg-background text-foreground grid place-items-center p-6">
      <div className="glass rounded-3xl p-8 max-w-md text-center">
        <h1 className="text-xl font-semibold">Couldn't load this paper</h1>
        <p className="text-sm text-muted-foreground mt-2">{error instanceof Error ? error.message : String(error)}</p>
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
  const {
    download: downloadPaper,
    share: sharePurchase,
    canShare,
    canShareId,
    isBusyResource,
    lastUrl,
  } = usePaperDownload();
  const getAdminUrl = useServerFn(getAdminPaperDownloadUrl);
  const fetchResourceState = useServerFn(getPaperResourceState);

  const [owned, setOwned] = useState<OwnedPapers | null>(null);
  const [samplePreview, setSamplePreview] = useState(false);
  const [buying, setBuying] = useState(false);
  const [dlResource, setDlResource] = useState<PaperResourceKind | null>(null);
  const [resState, setResState] = useState<PaperResourceState | null>(null);

  // Direct (admin) download URL kept so the Share button can hand the PDF to the OS.
  const [adminShareUrl, setAdminShareUrl] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !user) return;
    fetchOwned()
      .then(setOwned)
      .catch(() => {});
  }, [authLoading, user, fetchOwned]);


  // Permanent ownership is surfaced ahead of Revizo Pass so students can see
  // what stays theirs if the subscription ever lapses.
  const ownership: "individual" | "bundle" | "admin" | "pass" | "none" = !owned
    ? "none"
    : owned.isAdmin
      ? "admin"
      : owned.sources?.[productKey] === "purchase"
        ? "individual"
        : owned.sources?.[productKey] === "bundle" || owned.sources?.[productKey] === "ultimate"
          ? "bundle"
          : owned.pass?.active
            ? "pass"
            : owned.ownedProductKeys[productKey]
              ? "individual"
              : "none";
  const isOwned = ownership !== "none";

  const price = product?.pricePence ?? 699;

  // Board / tier / paper selection. Subjects with no variant config keep the
  // old single-version behaviour, so the picker only renders where it applies.
  const variantConfig = variantConfigForProduct(productKey);
  const [variantDraft, setVariantDraft] = useState<VariantDraft>(() => defaultDraft(variantConfig));
  const variantResolution = variantConfig ? resolveVariant({ productKey, ...variantDraft }) : null;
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

  // Which files really exist for an individually purchased paper, so the mark
  // scheme / paired buttons are only offered when they will actually work.
  const purchaseId = owned?.ownedProductKeys[productKey];
  useEffect(() => {
    if (ownership !== "individual" || !purchaseId) return;
    let live = true;
    fetchResourceState({ data: { purchaseId } })
      .then((s) => {
        if (live) setResState(s);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [ownership, purchaseId, fetchResourceState]);

  // A legacy purchase only has an older combined booklet: offer that single
  // download rather than pretending a separated pair exists.
  const legacyOnly = ownership === "individual" && resState?.legacyOnly === true;
  const pairOffered = isOwned && !legacyOnly;

  const doDownload = async (resource: PaperResourceKind = "question") => {
    if (dlResource) return; // duplicate-click guard
    try {
      setDlResource(resource);
      await ensureClerkSupabaseToken({
        action: "predicted download",
        getToken,
        isLoaded: isLoaded === true,
        isSignedIn: isSignedIn === true,
      });
      if (ownership === "individual") {
        await downloadPaper(owned!.ownedProductKeys[productKey], resource);
        return;
      }
      let res: { url: string; fileName?: string } | null = null;
      // Admin and Pass access read the shared master files, gated server-side.
      if (ownership === "admin" || ownership === "pass")
        res = await withTimeout(getAdminUrl({ data: { productKey, resource } }), 120_000);
      else if (ownership === "bundle" && owned?.bundlePurchaseId) {
        // Bundle downloads go through the bundle route (per-item), so send them there.
        navigate({ to: "/dashboard" });
        return;
      }
      if (!res) throw new Error("No download available");
      setAdminShareUrl(res.url);
      triggerDownload(res.url, res.fileName);
    } catch (e) {
      logProtectedActionError("predicted download", e);
      toast.error((e as Error).message || "Download didn't finish. Tap the button again to retry.");
    } finally {
      setDlResource(null);
    }
  };

  const busyFor = (resource: PaperResourceKind) =>
    dlResource === resource ||
    (ownership === "individual" && Boolean(purchaseId) && isBusyResource(purchaseId as string, resource));


  // Purchasing always happens through the shared PaperPurchaseFlow, seeded with
  // whatever the buyer already picked on this page.

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main className="pt-24 pb-24 mx-auto max-w-6xl px-4 md:px-6">
        <Link
          to="/predicted"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All Practice Papers
        </Link>

        <section className="mt-6 grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-8">
          {/* Cover */}
          <div className="relative rounded-3xl overflow-hidden border border-border/60 bg-muted aspect-[3/4] shadow-2xl">
            {coverUrl && (
              <img
                src={coverUrl}
                alt={`Revizo GCSE ${card.subject} Practice Paper cover`}
                className="h-full w-full object-cover"
              />
            )}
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
            <p className="mt-1 text-sm text-muted-foreground">
              {product?.board ?? "AQA-style"} · {card.format}
            </p>

            <p className="mt-5 text-muted-foreground leading-relaxed">
              {product?.description ??
                "Complete Revizo Practice Paper, written in official exam-board style with a matching mark scheme."}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
              <Stat label="Questions" value={String(card.questions)} />
              <Stat label="Marks" value={String(card.marks)} />
              <Stat
                label="Board"
                value={variantSelection?.boardStyle ?? product?.board ?? "AQA-style"}
              />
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
                      <Crown className="h-3 w-3" /> Included with your subscription
                    </span>
                  )}
                  {ownership === "bundle" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 text-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                      <Package className="h-3 w-3" />
                      {owned?.ultimateOwned
                        ? "Included with Ultimate"
                        : "Included with your bundle"}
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
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  What's included
                </div>
                <ul className="mt-3 space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <FileText className="h-4 w-4 text-primary mt-0.5 shrink-0" /> Complete Question
                    Paper (PDF)
                  </li>
                  <li className="flex items-start gap-2">
                    <FileText className="h-4 w-4 text-primary mt-0.5 shrink-0" /> Separate Mark
                    Scheme (PDF)
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-success mt-0.5 shrink-0" /> Available
                    once the checked paper is released
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-success mt-0.5 shrink-0" /> Permanent
                    re-download from your dashboard
                  </li>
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
                <Crown className="h-4 w-4" /> Unlocked by your subscription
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
                <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
                  <Sparkles className="h-4 w-4" /> Coming soon
                </span>
              )}
            </div>

            {isOwned && (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                <Button
                  onClick={() => void doDownload("question")}
                  size="lg"
                  disabled={Boolean(dlResource) || !variantReady}
                  className="bg-brand-gradient border-0 glow-blue w-full justify-center"
                >
                  {busyFor("question") ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  <span className="truncate">
                    {legacyOnly ? "Download Paper" : "Download Question Paper"}
                  </span>
                </Button>
                {pairOffered && (
                  <>
                    <Button
                      onClick={() => void doDownload("markscheme")}
                      size="lg"
                      variant="outline"
                      disabled={Boolean(dlResource) || !variantReady}
                      className="glass border-border/60 w-full justify-center"
                    >
                      {busyFor("markscheme") ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <FileText className="h-4 w-4 mr-2" />
                      )}
                      <span className="truncate">Download Mark Scheme</span>
                    </Button>
                    <Button
                      onClick={() => void doDownload("both")}
                      size="lg"
                      variant="outline"
                      disabled={Boolean(dlResource) || !variantReady}
                      className="glass border-border/60 w-full justify-center"
                    >
                      {busyFor("both") ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Package className="h-4 w-4 mr-2" />
                      )}
                      <span className="truncate">Download Both (ZIP)</span>
                    </Button>
                  </>
                )}
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {!isOwned && (
                <Button asChild size="lg" className="bg-brand-gradient border-0 glow-blue">
                  <Link to="/past-papers">Find official past papers</Link>
                </Button>
              )}
              {(adminShareUrl || lastUrl) && (
                <Button
                  size="lg"
                  variant="outline"
                  className="glass border-border/60"
                  onClick={() => triggerDownload((adminShareUrl ?? lastUrl) as string)}
                >
                  <Eye className="h-4 w-4 mr-2" /> Open PDF
                </Button>
              )}
              {canShare &&
                (adminShareUrl ||
                  (ownership === "individual" &&
                    canShareId(owned?.ownedProductKeys[productKey] ?? ""))) && (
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

              <Button
                onClick={() => setSamplePreview(true)}
                size="lg"
                variant="outline"
                className="glass border-border/60"
              >
                <Eye className="h-4 w-4 mr-2" /> View sample
              </Button>
            </div>

            <p className="mt-4 text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> Existing purchases stay available in your library
            </p>
          </div>
        </section>

        {/* Related */}
        <section className="mt-16">
          <h2 className="text-xl md:text-2xl font-semibold tracking-tight">
            Related Practice Papers
          </h2>
          <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
            Same format, different subject. Each paper is written in the style of the board
            shown, with a full mark scheme and the same question count and mark total as the
            real exam.
          </p>
          <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((r) => {
              const cover = coverUrlForSubject(r.coverSubject);
              const info = predictedPapers.find((p) => p.id === r.productKey);
              return (
                <Link
                  key={r.productKey}
                  to="/predicted/$productKey"
                  params={{ productKey: r.productKey }}
                  className="group flex flex-col rounded-2xl overflow-hidden border border-border/60 bg-card hover:-translate-y-1 transition-transform"
                >
                  <div className="aspect-[3/4] bg-muted overflow-hidden">
                    {cover && (
                      <img
                        src={cover}
                        alt=""
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    )}
                  </div>
                  <div className="p-3 flex flex-col gap-2 flex-1">
                    <div>
                      <div className="font-medium text-sm">{r.subject}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {info?.board ?? "GCSE"} · {r.format}
                      </div>
                    </div>
                    {info?.description && (
                      <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2">
                        {info.description}
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-1 border-t border-border/50 text-[11px]">
                      <span className="text-muted-foreground">
                        {r.questions} questions · {r.marks} marks
                      </span>
                      {info && <span className="font-medium">Coming soon</span>}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      {/* Sample — always follows the current board / tier / paper selection */}
      <Dialog open={samplePreview} onOpenChange={setSamplePreview}>
        <DialogContent className="glass-strong border-border/60 max-w-4xl w-[calc(100vw-1.5rem)] max-h-[90vh] sm:h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="px-6 pt-5 pb-3 border-b border-border/60">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <DialogTitle className="text-lg">GCSE {card.subject} · Sample Preview</DialogTitle>
                <DialogDescription className="text-xs mt-1">
                  {variantSelection
                    ? `${variantSelection.boardStyle}${variantSelection.tier ? ` · ${variantSelection.tier}` : ""} · ${variantSelection.paperLabel}. Sample only; the full Revizo paper is coming soon.`
                    : "Sample only. The full Revizo paper is coming soon."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-y-auto bg-muted/30 p-4">
            {/* Keyed on the selection so switching paper reloads the preview. */}
            <SamplePaperViewer
              key={
                variantSelection
                  ? `${variantSelection.boardStyle}-${variantSelection.tier ?? "single"}-${variantSelection.paperId}`
                  : "default"
              }
              subject={card.subject}
              coverSubject={card.coverSubject}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Purchase — same shared flow as every other Buy button in the app */}
      <PaperPurchaseFlow
        productKey={buying ? productKey : null}
        onClose={() => setBuying(false)}
        initialDraft={variantDraft}
        onViewSample={(draft) => {
          setVariantDraft(draft);
          setBuying(false);
          setSamplePreview(true);
        }}
      />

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
