import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { CheckCircle2, Download, Loader2, Mail, ShieldCheck, Sparkles, AlertTriangle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Button } from "@/components/ui/button";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { verifyCheckoutSession } from "@/lib/checkout.functions";
import { usePaperDownload } from "@/hooks/use-paper-download";
import {
  verifyGuestCheckoutSession,
} from "@/lib/guest-checkout.functions";
import { getGuestId } from "@/lib/guest-id";
import { triggerDownload, withTimeout } from "@/lib/download";
import { useAuth } from "@/hooks/use-auth";
import { ProtectedLink } from "@/components/revizo/ProtectedLink";
import { OpenPdfButtons } from "@/components/revizo/OpenPdfButtons";

export const Route = createFileRoute("/thank-you")({
  validateSearch: (s: Record<string, unknown>) => ({
    purchase: typeof s.purchase === "string" ? s.purchase : undefined,
    session_id: typeof s.session_id === "string" ? s.session_id : undefined,
    g: typeof s.g === "string" ? s.g : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Thank you, Revizo" },
      { name: "description", content: "Your Revizo order is confirmed. Download your practice papers and revision bundle PDFs instantly." },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/thank-you" }],
  }),
  component: ThankYouPage,
});

type Status = "verifying" | "paid" | "pending" | "missing" | "error";

function ThankYouPage() {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useAuth();
  const { purchase, session_id, g } = useSearch({ from: "/thank-you" });
  const [status, setStatus] = useState<Status>("verifying");
  const [label, setLabel] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<"sent" | "failed" | "unavailable" | null>(null);
  const [purchaseId, setPurchaseId] = useState<string | null>(purchase ?? null);
  const [isGuest, setIsGuest] = useState(false);
  const verify = useServerFn(verifyCheckoutSession);
  const verifyGuest = useServerFn(verifyGuestCheckoutSession);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!session_id) { setStatus("missing"); return; }

    // Guest flow: ?g=<guestId> on URL OR no signed-in user
    const guestIdFromUrl = g;
    const localGuestId = typeof window !== "undefined" ? getGuestId() : "";
    const useGuestFlow = !user && (Boolean(guestIdFromUrl) || Boolean(localGuestId));

    let attempts = 0;
    const tick = async () => {
      try {
        if (useGuestFlow) {
          setIsGuest(true);
          const guestId = guestIdFromUrl || localGuestId;
          const res = await verifyGuest({ data: { sessionId: session_id, guestId } });
          if ("error" in res && res.error) { setErrorMsg(res.error); setStatus("error"); return; }
          if ("status" in res) {
            setLabel(res.paperLabel ?? null);
            setPurchaseId(res.purchaseId ?? null);
            if (res.status === "paid") { setStatus("paid"); setEmailStatus("unavailable"); return; }
          }
        } else {
          await ensureClerkSupabaseToken({ action: "thank you verify", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
          const res = await verify({ data: { purchaseId: purchase, sessionId: session_id } });
          if ("error" in res) { setErrorMsg(res.error); setStatus("error"); return; }
          setLabel(res.paperLabel ?? null);
          setPurchaseId(res.purchaseId);
          if (res.status === "paid") { setStatus("paid"); setEmailStatus(res.emailStatus); return; }
        }
        if (++attempts < 8) setTimeout(tick, 1500);
        else setStatus("pending");
      } catch (e) {
        logProtectedActionError("thank you verify", e);
        setErrorMsg((e as Error).message);
        setStatus("error");
      }
    };
    tick();
  }, [purchase, session_id, g, user, verify, verifyGuest, getToken, isLoaded, isSignedIn]);


  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-3xl px-4 md:px-6">
        <div className="glass rounded-3xl p-8 md:p-10 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-gradient opacity-20 blur-3xl" />
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl glass-strong text-success flex items-center justify-center">
              {status === "verifying" ? <Loader2 className="h-6 w-6 animate-spin" /> : <CheckCircle2 className="h-6 w-6" />}
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold">
                {status === "paid" ? "Purchase confirmed" : "Thank you for your purchase"}
              </h1>
              <p className="text-muted-foreground text-sm mt-0.5">
                {status === "verifying" && "Verifying your payment with Stripe…"}
                {status === "paid" && "Your practice paper is unlocked and linked to your Revizo account."}
                {status === "pending" && "Payment received, still syncing."}
                {status === "missing" && "We couldn't find this order."}
                {status === "error" && "We hit a snag verifying your payment."}
              </p>
            </div>
          </div>

          {status === "error" && (
            <div className="mt-6 glass-strong rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-muted-foreground">
                {errorMsg ?? "Verification failed."} If you were charged, please open your dashboard or contact support, we'll resolve this for you.
              </p>
            </div>
          )}

          {status === "pending" && (
            <p className="mt-6 text-sm text-muted-foreground">
              Stripe confirmed your payment but our system is still finalising. Refresh in a minute or open your dashboard, your purchase will appear there.
            </p>
          )}

          {status === "missing" && (
            <p className="mt-6 text-sm text-muted-foreground">
              Open your dashboard or contact support.
            </p>
          )}

          {status === "paid" && (
            <div className="mt-6 space-y-4">
              {label && (
                <div className="glass-strong rounded-2xl p-4 flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-accent" />
                  <div>
                    <div className="font-semibold">{label}</div>
                    <div className="text-xs text-muted-foreground">Custom Revizo Practice Paper, not an official exam board paper.</div>
                  </div>
                </div>
              )}

              <div className="glass-strong rounded-2xl p-4 flex items-start gap-3">
                <Download className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-foreground">Download ready</div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Your secure PDF link is generated on demand and is always available in <strong className="text-foreground">My Purchased Papers</strong> on your dashboard.
                  </p>
                  <div className="mt-3 space-y-2">
                    {purchaseId && <OpenPdfButtons target={{ purchaseId, guest: isGuest }} showPair />}
                    {purchaseId && <ThankYouDownloadButton purchaseId={purchaseId} isGuest={isGuest} />}
                  </div>

                </div>
              </div>

              <div className="glass-strong rounded-2xl p-4 flex items-start gap-3">
                <Mail className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  {emailStatus === "sent" && "A confirmation email is on its way to your registered address."}
                  {emailStatus === "failed" && (
                    <>
                      <strong className="text-foreground">Email couldn't be sent</strong>, but your download is unlocked in your dashboard.
                    </>
                  )}
                  {(emailStatus === "unavailable" || emailStatus === null) &&
                    "Email confirmations are being set up. Your paper is already unlocked in your dashboard and can be re-downloaded anytime."}
                </p>
              </div>

              <div className="glass-strong rounded-2xl p-4 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  <strong className="text-foreground">Your purchase has been delivered.</strong> As this is digital content, it is non-refundable once accessed, except where required by law. If you experienced a duplicate payment or did not receive your product, contact support.
                </p>
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-2">
            <Button asChild className="bg-brand-gradient border-0 glow-blue"><ProtectedLink to="/dashboard">Open dashboard</ProtectedLink></Button>
            <Button asChild variant="outline" className="glass border-border/60"><ProtectedLink to="/predicted">Browse more practice papers</ProtectedLink></Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function ThankYouDownloadButton({ purchaseId, isGuest }: { purchaseId: string; isGuest: boolean }) {
  const [loading, setLoading] = useState(false);
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { download, isBusy, share, canShare, canShareId } = usePaperDownload(isGuest ? { guestId: getGuestId() } : undefined);
  const [failed, setFailed] = useState(false);
  const onClick = async () => {
    try {
      setLoading(true);
      setFailed(false);
      if (!isGuest) {
        await ensureClerkSupabaseToken({ action: "thank you download", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      }
      await download(purchaseId);
    } catch (e) {
      logProtectedActionError("thank you download", e);
      setFailed(true);
      toast.error((e as Error).message || "Download failed, tap to retry");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" className="bg-brand-gradient border-0" onClick={onClick} disabled={loading || isBusy(purchaseId)}>
        {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
        {failed ? "Download failed, tap to retry" : "Download PDF"}
      </Button>
      {canShare && canShareId(purchaseId) && (
        <Button size="sm" variant="outline" className="glass border-border/60" onClick={() => void share(purchaseId)}>
          <Share2 className="h-4 w-4 mr-2" /> Share / Save to Files
        </Button>
      )}
    </div>
  );
}

