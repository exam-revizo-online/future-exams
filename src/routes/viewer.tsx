/**
 * Secure in-browser PDF viewer.
 *
 * The URL only ever carries a purchase id (and optional bundle item slug) —
 * never a storage path. Ownership is re-checked server-side on every load, and
 * the signed view/download links it returns are short-lived, so a copied link
 * stops working shortly after it is shared.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, ExternalLink, Loader2, Printer, RefreshCw, ShieldCheck, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getGuestId } from "@/lib/guest-id";
import {
  getPaperViewerLinks,
  getGuestPaperViewerLinks,
  getBundleItemViewerLinks,
  advancePaperForViewer,
  advanceGuestPaperForViewer,
  advanceBundleItem,
  type ViewerResult,
} from "@/lib/paper-viewer.functions";

type Resource = "question" | "markscheme" | "both";

export const Route = createFileRoute("/viewer")({
  // Session lives in the browser (Clerk/Supabase), and guests are identified by
  // localStorage, so this screen is deliberately client-rendered.
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    purchase: typeof s.purchase === "string" ? s.purchase : "",
    item: typeof s.item === "string" ? s.item : undefined,
    resource: (s.resource === "markscheme" || s.resource === "both" ? s.resource : "question") as Resource,
    g: s.g === "1" ? "1" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Your Revizo PDF viewer" },
      { name: "description", content: "Read, print or download your purchased Revizo practice paper securely in your browser." },
      { property: "og:title", content: "Your secure Revizo document" },
      { property: "og:description", content: "Open your purchased Revizo question paper and matching mark scheme." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ViewerPage,
});

function isIos() {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function ViewerPage() {
  const { purchase, item, resource, g } = useSearch({ from: "/viewer" });
  const isGuest = g === "1";

  const memberLinks = useServerFn(getPaperViewerLinks);
  const guestLinks = useServerFn(getGuestPaperViewerLinks);
  const bundleLinks = useServerFn(getBundleItemViewerLinks);
  const advanceMember = useServerFn(advancePaperForViewer);
  const advanceGuest = useServerFn(advanceGuestPaperForViewer);
  const advanceBundle = useServerFn(advanceBundleItem);

  const [result, setResult] = useState<ViewerResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(true);
  const [iosMode, setIosMode] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const stop = useRef(false);

  useEffect(() => {
    setIosMode(isIos());
    return () => {
      stop.current = true;
    };
  }, []);

  const fetchLinks = useCallback(async (): Promise<ViewerResult> => {
    if (item) return bundleLinks({ data: { purchaseId: purchase, itemSlug: item, resource } });
    if (isGuest) return guestLinks({ data: { purchaseId: purchase, guestId: getGuestId(), resource } });
    return memberLinks({ data: { purchaseId: purchase, resource } });
  }, [bundleLinks, guestLinks, isGuest, item, memberLinks, purchase, resource]);

  const advance = useCallback(async () => {
    if (item) return advanceBundle({ data: { purchaseId: purchase, itemSlug: item } });
    if (isGuest) return advanceGuest({ data: { purchaseId: purchase, guestId: getGuestId() } });
    return advanceMember({ data: { purchaseId: purchase } });
  }, [advanceBundle, advanceGuest, advanceMember, isGuest, item, purchase]);

  const run = useCallback(async () => {
    if (!purchase) {
      setError("This link is missing its purchase reference.");
      setWorking(false);
      return;
    }
    setWorking(true);
    setError(null);
    try {
      let res = await fetchLinks();
      setResult(res);
      let polls = 0;
      while (!res.ready && res.advanceable && polls < 60 && !stop.current) {
        const progress = await advance();
        if (progress.status === "failed") {
          setError("This paper hasn't passed preparation yet. Please contact Revizo support; no incomplete PDF has been released.");
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1500));
        res = await fetchLinks();
        setResult(res);
        polls += 1;
      }
      if (!res.ready && (!res.advanceable || polls >= 60)) {
        setError(res.message);
      }
    } catch (e) {
      setError((e as Error)?.message ?? "We couldn't open this document.");
    } finally {
      setWorking(false);
    }
  }, [advance, fetchLinks, purchase]);

  useEffect(() => {
    stop.current = false;
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchase, item, resource, isGuest]);

  const ready = result?.ready ? result : null;

  // Read a private cross-origin PDF into a same-origin browser preview; storage
  // frame restrictions must not prevent the separate signed download link.
  useEffect(() => {
    setPreviewUrl(null);
    setPreviewError(false);
    if (!ready || ready.resource === "both" || iosMode) return;
    const controller = new AbortController();
    let objectUrl: string | null = null;
    fetch(ready.viewUrl, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error("Preview unavailable");
      const blob = await response.blob();
      if (!blob.type.includes("pdf")) throw new Error("Not a PDF");
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setPreviewUrl(objectUrl);
    }).catch(() => { if (!controller.signal.aborted) setPreviewError(true); });
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [ready?.viewUrl, ready?.resource, iosMode]);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      fetchLinks().then(setResult).catch(() => setError("Your link expired. Reopen this document to download it."));
    }, Math.max(30, ready.expiresIn - 60) * 1000);
    return () => clearTimeout(timer);
  }, [ready?.downloadUrl, fetchLinks]);

  const print = () => {
    if (!ready) return;
    // Printing an iframe is blocked cross-origin, so open the inline link and
    // let the browser's own viewer handle printing.
    const w = window.open(ready.viewUrl, "_blank", "noopener");
    if (!w) window.location.href = ready.viewUrl;
  };

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col">
      <header className="border-b border-border/50 bg-card/40 px-4 py-3 md:px-6">
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-sm md:text-base font-semibold truncate">
              {result?.title ?? "Your Revizo document"}
            </h1>
            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
              <ShieldCheck className="h-3 w-3" />
              Secure, time-limited link{ready ? ` · expires in ${Math.round(ready.expiresIn / 60)} min` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {ready && (
              <>
                <Button size="sm" asChild className="bg-brand-gradient border-0">
                  <a href={ready.downloadUrl} download={ready.fileName}>
                    <Download className="h-3.5 w-3.5 mr-1.5" /> Download
                  </a>
                </Button>
                <Button size="sm" variant="outline" className="glass border-border/60" onClick={print}>
                  <Printer className="h-3.5 w-3.5 mr-1.5" /> Print
                </Button>
                <Button size="sm" variant="ghost" className="text-muted-foreground" asChild>
                  <a href={ready.viewUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> Open in new tab
                  </a>
                </Button>
              </>
            )}
            {!ready && !working && (
              <Button size="sm" variant="outline" className="glass border-border/60" onClick={() => void run()}>
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Try again
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl p-3 md:p-6">
        {working && !ready && (
          <div className="rounded-2xl border border-border/50 bg-card/30 p-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
            <p className="mt-3 text-sm text-muted-foreground">
              {result && !result.ready ? result.message : "Checking your access and opening your PDF…"}
            </p>
          </div>
        )}

        {!working && error && (
          <div className="rounded-2xl border border-border/50 bg-card/30 p-6 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-medium">We couldn't open this document</div>
              <p className="text-xs text-muted-foreground mt-1">{error}</p>
            </div>
          </div>
        )}

        {ready && (
          ready.resource === "both" ? (
            <div className="rounded-lg border border-border bg-card p-6 text-center">
              <p className="font-semibold">Your question paper and mark scheme are ready.</p>
              <Button asChild className="mt-4"><a href={ready.downloadUrl}><Download className="h-4 w-4" />Download both as ZIP</a></Button>
            </div>
          ) : iosMode ? (
            // iOS Safari renders PDFs inside an iframe as a single unscrollable
            // page, so we give it a real link instead of a broken preview.
            <div className="rounded-2xl border border-border/50 bg-card/30 p-6 text-center space-y-3">
              <p className="text-sm">Your PDF is ready.</p>
              <p className="text-xs text-muted-foreground">
                On iPhone and iPad, PDFs open best in their own tab where you can read, print and save to Files.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild className="bg-brand-gradient border-0">
                  <a href={ready.viewUrl} target="_blank" rel="noopener noreferrer">Open PDF</a>
                </Button>
                <Button asChild variant="outline" className="glass border-border/60">
                  <a href={ready.downloadUrl} download={ready.fileName}>Save to Files</a>
                </Button>
              </div>
            </div>
          ) : previewUrl ? (
            <iframe
              ref={frame}
              title={ready.title}
              src={previewUrl}
              className="w-full h-[calc(100dvh-9rem)] rounded-2xl border border-border/50 bg-card/30"
            />
          ) : (
            <div className="rounded-lg border border-border bg-card p-6 text-center">
              <p className="text-sm text-muted-foreground">{previewError ? "The preview couldn't load. You can still download your PDF or open it in a new tab above." : "Opening your PDF preview…"}</p>
            </div>
          )
        )}
      </main>
    </div>
  );
}
