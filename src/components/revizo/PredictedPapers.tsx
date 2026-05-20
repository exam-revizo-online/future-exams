import { Lock, ShieldCheck, Sparkles } from "lucide-react";
import { predictedPapers } from "@/lib/exam-data";
import { Button } from "@/components/ui/button";

export function PredictedPapers() {
  return (
    <section id="premium" className="relative mx-auto max-w-7xl px-6 py-20">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-muted-foreground mb-3">
          <Sparkles className="h-3.5 w-3.5 text-accent" /> Premium
        </div>
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Predicted Papers</h2>
        <p className="mt-2 text-muted-foreground">
          Authentic, official or approved-provider papers. Verify your account and unlock with secure checkout.
        </p>
      </div>

      <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {predictedPapers.map((p, i) => (
          <div key={i} className="relative glass rounded-2xl p-5 overflow-hidden">
            <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full bg-brand-gradient opacity-25 blur-2xl" />
            <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-accent">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="mt-3 font-semibold">{p.subject}</h3>
            <p className="text-sm text-muted-foreground">{p.board} · {p.provider}</p>
            <div className="mt-4 flex items-end justify-between">
              <div className="text-2xl font-semibold text-gradient">{p.price}</div>
            </div>
            <Button size="sm" className="mt-3 w-full bg-brand-gradient border-0 glow-blue">
              Unlock Securely
            </Button>
          </div>
        ))}
      </div>

      <div className="mt-8 glass rounded-2xl p-5 flex items-start gap-3 max-w-3xl">
        <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
        <p className="text-sm text-muted-foreground">
          Revizo does not provide leaked or unauthorised exam materials. Premium predicted papers
          are only available through official or approved providers.
        </p>
      </div>
    </section>
  );
}
