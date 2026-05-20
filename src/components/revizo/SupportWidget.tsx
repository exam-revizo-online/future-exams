import { useState } from "react";
import { Heart, X, Sparkles } from "lucide-react";
import { quotes } from "@/lib/exam-data";

const prompts = [
  "I'm scared I'm going to fail",
  "Help me make a revision plan",
  "I feel behind",
  "Motivate me",
  "Show me what to revise next",
  "Emergency exam mode",
];

export function SupportWidget() {
  const [open, setOpen] = useState(false);
  const quote = quotes[new Date().getDate() % quotes.length];

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 h-14 w-14 rounded-full bg-brand-gradient text-primary-foreground shadow-[0_8px_40px_oklch(0.6_0.27_295/0.5)] animate-pulse-glow flex items-center justify-center hover:scale-105 transition-transform"
        aria-label="Open Revizo Support"
      >
        <Heart className="h-6 w-6" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center md:justify-end p-4 bg-background/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div
            className="glass-strong rounded-3xl p-6 w-full md:w-[420px] md:mr-6 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-brand-gradient flex items-center justify-center">
                  <Sparkles className="h-4 w-4 text-primary-foreground" />
                </div>
                <div>
                  <div className="font-semibold">Revizo Support</div>
                  <div className="text-xs text-muted-foreground">Calm, practical, judgement-free.</div>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="h-8 w-8 rounded-lg glass flex items-center justify-center" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 glass rounded-2xl p-4">
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Quote of the day</div>
              <p className="mt-2 text-sm text-foreground italic leading-relaxed">"{quote.q}"</p>
              <p className="mt-2 text-xs text-muted-foreground">— {quote.a}</p>
            </div>

            <div className="mt-5 space-y-2">
              {prompts.map((p) => (
                <button
                  key={p}
                  className="w-full text-left text-sm px-4 py-3 rounded-xl glass hover:bg-secondary/70 transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="mt-5 flex gap-2">
              <button className="flex-1 text-sm px-4 py-3 rounded-xl bg-brand-gradient text-primary-foreground font-medium">
                Start with 10 minutes
              </button>
              <button className="flex-1 text-sm px-4 py-3 rounded-xl glass border border-destructive/40 text-destructive font-medium">
                Panic mode
              </button>
            </div>

            <p className="mt-4 text-[11px] text-muted-foreground leading-relaxed">
              Revizo is not a crisis or medical service. If you feel unsafe or overwhelmed, speak to a trusted
              adult, teacher, parent, GP or emergency support service.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
