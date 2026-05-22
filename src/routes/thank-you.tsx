import { useEffect, useState } from "react";
import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { CheckCircle2, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/thank-you")({
  validateSearch: (s: Record<string, unknown>) => ({
    purchase: typeof s.purchase === "string" ? s.purchase : undefined,
    session_id: typeof s.session_id === "string" ? s.session_id : undefined,
  }),
  head: () => ({ meta: [{ title: "Thank you — Revizo" }] }),
  component: ThankYouPage,
});

function ThankYouPage() {
  const { purchase } = useSearch({ from: "/thank-you" });
  const [status, setStatus] = useState<"checking" | "paid" | "pending" | "missing">("checking");
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!purchase) { setStatus("missing"); return; }
    let attempts = 0;
    const tick = async () => {
      const { data } = await supabase.from("purchases")
        .select("status, paper_label").eq("id", purchase).maybeSingle();
      if (data?.status === "paid") { setStatus("paid"); setLabel(data.paper_label); return; }
      if (++attempts < 10) setTimeout(tick, 1500);
      else setStatus("pending");
    };
    tick();
  }, [purchase]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-3xl px-4 md:px-6">
        <div className="glass rounded-3xl p-8 md:p-10 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-gradient opacity-20 blur-3xl" />
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl glass-strong text-success flex items-center justify-center"><CheckCircle2 className="h-6 w-6" /></div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold">Thank you for your purchase</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Your predicted paper is now linked to your Revizo account.</p>
            </div>
          </div>

          {status === "checking" && <p className="mt-6 text-sm text-muted-foreground">Confirming your payment…</p>}
          {status === "missing" && <p className="mt-6 text-sm text-muted-foreground">We couldn't find this order. Please open your dashboard or contact support.</p>}
          {status === "pending" && (
            <p className="mt-6 text-sm text-muted-foreground">
              Payment received but still syncing. Refresh your dashboard in a minute — your purchase will appear there.
            </p>
          )}
          {status === "paid" && (
            <div className="mt-6 space-y-4">
              {label && (
                <div className="glass-strong rounded-2xl p-4 flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-accent" />
                  <div><div className="font-semibold">{label}</div><div className="text-xs text-muted-foreground">Custom Revizo Predicted Paper — not an official exam board paper.</div></div>
                </div>
              )}
              <div className="glass-strong rounded-2xl p-4 flex items-start gap-3">
                <Mail className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  Your predicted paper will be emailed to your registered address shortly before your exam date,
                  with a secure download link inside your dashboard. You can re-download anytime from
                  <strong className="text-foreground"> My Purchased Papers</strong>.
                </p>
              </div>
              <div className="glass-strong rounded-2xl p-4 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  <strong className="text-foreground">Digital download — non-refundable.</strong> Predicted papers are
                  digital products and cannot be refunded once your purchase is confirmed.
                </p>
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-2">
            <Button asChild className="bg-brand-gradient border-0 glow-blue"><Link to="/dashboard">Open dashboard</Link></Button>
            <Button asChild variant="outline" className="glass border-border/60"><Link to="/predicted">Browse more predicted papers</Link></Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
