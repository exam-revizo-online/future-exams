import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { Lock, ShieldCheck, Sparkles, Loader2 } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { SupportWidget } from "@/components/revizo/SupportWidget";
import { predictedPapers, type PredictedPaper } from "@/lib/exam-data";
import { createPredictedPaperCheckout } from "@/lib/checkout.functions";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

function getCheckoutEnvironment() {
  const clientToken = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;

  if (clientToken?.startsWith("pk_test_")) return "sandbox" as const;
  if (clientToken?.startsWith("pk_live_")) return "live" as const;

  return null;
}

export const Route = createFileRoute("/predicted")({
  head: () => ({
    meta: [
      { title: "Predicted Papers — Revizo" },
      { name: "description", content: "Custom Revizo predicted papers written in official UK exam board style — GCSE & A-Level, secure checkout." },
    ],
  }),
  component: PredictedPage,
});

function PredictedPage() {
  const [selected, setSelected] = useState<PredictedPaper | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const { user, loading: authLoading } = useAuth();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const navigate = useNavigate();
  const startCheckout = useServerFn(createPredictedPaperCheckout);

  const checkoutEnv = getCheckoutEnvironment();

  const onBuy = async () => {
    if (!selected) return;
    if (!user) {
      toast.info("Please sign in to purchase predicted papers.");
      navigate({ to: "/sign-in" });
      return;
    }
    if (!agreed) {
      toast.error("Please confirm you understand the non-refundable digital policy.");
      return;
    }
    if (!checkoutEnv) {
      const message = "Payments are not configured for this build yet. Preview should use sandbox checkout, and production should use live checkout.";
      setCheckoutError(message);
      toast.error(message);
      return;
    }
    setCheckoutError(null);
    setLoading(true);
    let redirecting = false;
    try {
      const { token } = await ensureClerkSupabaseToken({ action: "predicted checkout", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      await supabase.auth.setSession({ access_token: token, refresh_token: token });
      const res = await startCheckout({
        data: {
          productKey: selected.id,
          paperLabel: `${selected.qualification} ${selected.subject} (${selected.board}) — Revizo Predicted Paper`,
        },
      });
      if (res?.error) {
        setCheckoutError(res.error);
        toast.error(res.error);
        setLoading(false);
        return;
      }
      if (res?.url && /^https:\/\//.test(res.url)) {
        redirecting = true;
        window.location.assign(res.url);
        return;
      }
      const message = "Could not start checkout. Stripe did not return a valid redirect URL.";
      setCheckoutError(message);
      toast.error(message);
    } catch (e) {
      logProtectedActionError("predicted checkout", e);
      redirecting = false;
      const message = (e as Error).message || "Checkout failed.";
      setCheckoutError(message);
      toast.error(message);
    } finally {
      if (!redirecting) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-muted-foreground mb-3">
            <Sparkles className="h-3.5 w-3.5 text-accent" /> Premium
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Revizo Predicted Papers</h1>
          <p className="mt-2 text-muted-foreground">
            Custom Revizo papers written to match official AQA, Edexcel, OCR, WJEC, Eduqas and CCEA paper structure,
            assessment objectives and mark allocation. Not copied from official exam board papers.
          </p>
        </div>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {predictedPapers.map((p) => (
            <div key={p.id} className="relative glass rounded-2xl p-5 overflow-hidden flex flex-col">
              <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full bg-brand-gradient opacity-25 blur-2xl" />
              <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-accent">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="mt-3 font-semibold">{p.qualification} {p.subject}</h3>
              <p className="text-sm text-muted-foreground">{p.board}</p>
              <p className="text-xs text-muted-foreground mt-2 line-clamp-3 flex-1">{p.description}</p>
              <div className="mt-4 text-2xl font-semibold text-gradient">£{(p.pricePence / 100).toFixed(2)}</div>
              <Button
                onClick={() => { setSelected(p); setAgreed(false); setCheckoutError(null); }}
                size="sm"
                className="mt-3 w-full bg-brand-gradient border-0 glow-blue"
              >
                Unlock Securely
              </Button>
              <p className="mt-2 text-[10px] text-muted-foreground text-center">Digital download — non-refundable.</p>
            </div>
          ))}
        </div>

        <div className="mt-8 glass rounded-2xl p-5 flex items-start gap-3 max-w-3xl">
          <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
          <div className="text-sm text-muted-foreground">
            <p><strong className="text-foreground">Authenticity & ethics.</strong> Revizo predicted papers are written by our team using the official board specification, mark schemes and past examiner reports as structural references only. They are never copied from real exam papers, and Revizo does not distribute leaked or unauthorised exam material.</p>
            <p className="mt-2"><strong className="text-foreground">Digital download — non-refundable.</strong> Because these are instantly-accessed digital products, all purchases are final.</p>
          </div>
        </div>
      </main>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="glass-strong border-border/60">
          <DialogHeader>
            <DialogTitle>Confirm your purchase</DialogTitle>
            <DialogDescription>
              {selected && <>{selected.qualification} {selected.subject} ({selected.board}) — £{(selected.pricePence / 100).toFixed(2)}</>}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-sm">
            <div className="glass rounded-xl p-3">
              <p className="text-muted-foreground">
                You're buying a Custom Revizo Predicted Paper. It will be linked to your account and delivered via email
                shortly before your exam date, with permanent re-download access from your dashboard.
              </p>
            </div>

            <div className="flex items-start gap-2 glass rounded-xl p-3">
              <Checkbox
                id="agree-nonrefund"
                checked={agreed}
                onCheckedChange={(v) => setAgreed(Boolean(v))}
                className="mt-0.5"
              />
              <Label htmlFor="agree-nonrefund" className="text-xs leading-snug font-normal cursor-pointer">
                I understand that predicted papers are digital products and are non-refundable.
              </Label>
            </div>

            {!user && !authLoading && (
              <p className="text-xs text-muted-foreground">You'll be asked to sign in to complete checkout.</p>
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
              {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Redirecting…</> : "Continue to secure checkout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
      <SupportWidget />
    </div>
  );
}
