import { Link } from "@tanstack/react-router";
import { Lock, ShieldCheck, Sparkles, ArrowRight } from "lucide-react";
import { predictedPapers } from "@/lib/exam-data";
import { Button } from "@/components/ui/button";
import { ProtectedLink } from "@/components/revizo/ProtectedLink";

export function PredictedPapers() {
  return (
    <section id="premium" className="relative mx-auto max-w-7xl px-6 py-20">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-muted-foreground mb-3">
          <Sparkles className="h-3.5 w-3.5 text-accent" /> Optional add-on
        </div>
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Predicted papers, if you want extra practice</h2>
        <p className="mt-2 text-muted-foreground">
          Everything else on Revizo is free. Predicted papers are an optional extra for students who want more exam-style practice, 
          written to match official board structure, mark allocation and assessment objectives.
        </p>
      </div>


      <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {predictedPapers.slice(0, 4).map((p) => (
          <div key={p.id} className="relative glass rounded-2xl p-5 overflow-hidden">
            <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full bg-brand-gradient opacity-25 blur-2xl" />
            <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-accent">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="mt-3 font-semibold">{p.qualification} {p.subject}</h3>
            <p className="text-sm text-muted-foreground">{p.board}</p>
            <div className="mt-4 text-2xl font-semibold text-gradient">£{(p.pricePence / 100).toFixed(2)}</div>
            <Button asChild size="sm" variant="outline" className="mt-3 w-full glass border-border/60">
              <ProtectedLink to="/predicted">View paper</ProtectedLink>
            </Button>
            <p className="mt-2 text-[10px] text-muted-foreground text-center">Optional · digital download</p>

          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        <Button asChild variant="outline" className="glass border-border/60">
          <ProtectedLink to="/predicted">Browse all predicted papers <ArrowRight className="h-4 w-4 ml-2" /></ProtectedLink>
        </Button>
      </div>

      <div className="mt-8 glass rounded-2xl p-5 flex items-start gap-3 max-w-3xl">
        <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
        <p className="text-sm text-muted-foreground">
          Custom Revizo Predicted Paper, not an official exam board paper. Written using the official spec and mark schemes as structural references only.
        </p>
      </div>
    </section>
  );
}
