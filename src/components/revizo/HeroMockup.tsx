import { Flame, Sparkles, TrendingUp, GraduationCap } from "lucide-react";
import { AtlasIcon } from "@/components/atlas/AtlasIcon";

export function HeroMockup() {
  return (
    <div className="relative w-full max-w-md mx-auto">
      {/* PRIMARY: countdown to next exam */}
      <div className="relative rounded-2xl border border-primary/45 bg-[oklch(0.2_0.06_270/0.65)] backdrop-blur-xl p-5 shadow-[0_30px_80px_-30px_oklch(0.6_0.24_272/0.75)]">
        <div className="absolute -inset-2 -z-10 rounded-3xl bg-brand-gradient opacity-25 blur-2xl" aria-hidden />
        <div className="flex items-center justify-between">
          <div className="text-[10px] tracking-widest text-primary uppercase font-semibold">
            Next exam
          </div>
          <span className="rounded-full bg-brand-gradient px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-primary-foreground">
            Live
          </span>
        </div>
        <div className="mt-1.5 font-semibold text-base">AQA GCSE Biology · Paper 1</div>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {[["12", "Days"], ["04", "Hrs"], ["37", "Min"], ["21", "Sec"]].map(([v, l]) => (
            <div
              key={l}
              className="rounded-xl border border-primary/25 bg-background/50 py-2.5 text-center"
            >
              <div className="font-mono text-2xl font-semibold text-gradient leading-none">{v}</div>
              <div className="mt-1 text-[9px] uppercase tracking-wide text-muted-foreground">{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* SECONDARY row: streak + progress */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="glass rounded-2xl p-3.5">
          <div className="flex items-center justify-between">
            <div className="text-[10px] tracking-widest text-muted-foreground uppercase">Streak</div>
            <Flame className="h-3.5 w-3.5 text-orange-400" />
          </div>
          <div className="mt-1 text-xl font-semibold text-foreground">27 days</div>
          <div className="text-[10px] text-muted-foreground">Revision Warrior</div>
          <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-[54%] bg-brand-gradient" />
          </div>
        </div>

        <div className="glass rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-primary" />
            <div className="text-[10px] tracking-widest text-muted-foreground uppercase">Progress</div>
          </div>
          <div className="mt-1 text-xl font-semibold text-foreground">68%</div>
          <div className="text-[10px] text-muted-foreground">on target for grade 8</div>
        </div>
      </div>

      {/* SECONDARY row: results day + practice paper */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="glass rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5">
            <GraduationCap className="h-3.5 w-3.5 text-primary" />
            <div className="text-[10px] tracking-widest text-muted-foreground uppercase">Results Day</div>
          </div>
          <div className="mt-1 text-base font-semibold">GCSE · 20 Aug</div>
          <div className="text-[10px] text-muted-foreground">78 days to go</div>
        </div>

        <div className="glass rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-[10px] text-warning">
            <Sparkles className="h-3 w-3" /> PRACTICE PAPERS
          </div>
          <div className="mt-1 font-semibold text-sm leading-tight">Edexcel A-Level Maths</div>
          <div className="text-[10px] text-muted-foreground">Paper 1 · Pure</div>
        </div>
      </div>

      {/* Atlas bubble */}
      <div className="mt-3 glass rounded-2xl p-3">
        <div className="flex items-start gap-2">
          <div className="h-7 w-7 rounded-xl bg-gradient-to-br from-[hsl(220_90%_35%)] via-[hsl(265_85%_45%)] to-[hsl(295_85%_45%)] flex items-center justify-center shrink-0">
            <AtlasIcon size={16} />
          </div>
          <div className="text-[11px] leading-snug">
            <span className="font-medium">Atlas:</span> Want to revise photosynthesis with a quick 5-card set?
          </div>
        </div>
      </div>

      {/* Ambient glow */}
      <div className="absolute inset-0 -z-10 rounded-3xl bg-brand-gradient opacity-20 blur-3xl" />
    </div>
  );
}
