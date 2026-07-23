import { Flame, Sparkles, FileText, TrendingUp, GraduationCap } from "lucide-react";
import { AtlasIcon } from "@/components/atlas/AtlasIcon";

export function HeroMockup() {
  return (
    <div className="relative w-full aspect-[5/6] max-w-md mx-auto">
      {/* Countdown card - back */}
      <div className="absolute top-0 left-4 right-4 glass rounded-2xl p-4 rotate-[-3deg] glow-soft">
        <div className="text-[10px] tracking-widest text-muted-foreground uppercase">Next exam</div>
        <div className="mt-1 font-semibold text-sm">AQA GCSE Biology · Paper 1</div>
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {[["12","D"],["04","H"],["37","M"],["21","S"]].map(([v,l]) => (
            <div key={l} className="glass-strong rounded-lg py-2 text-center">
              <div className="font-mono text-lg font-semibold text-gradient">{v}</div>
              <div className="text-[9px] text-muted-foreground">{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Streak card - middle left */}
      <div className="absolute top-[38%] left-0 w-[55%] glass rounded-2xl p-4 rotate-[-1deg] glow-soft">
        <div className="flex items-center justify-between">
          <div className="text-[10px] tracking-widest text-muted-foreground uppercase">Streak</div>
          <Flame className="h-4 w-4 text-orange-400" />
        </div>
        <div className="mt-1 text-2xl font-semibold text-gradient">27 days</div>
        <div className="text-[10px] text-muted-foreground">Revision Warrior</div>
        <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-[54%] bg-brand-gradient" />
        </div>
      </div>

      {/* Practice paper card - middle right */}
      <div className="absolute top-[36%] right-0 w-[52%] glass rounded-2xl p-4 rotate-[2deg] glow-soft">
        <div className="flex items-center gap-1.5 text-[10px] text-warning">
          <Sparkles className="h-3 w-3" /> PREDICTED 2026
        </div>
        <div className="mt-1 font-semibold text-sm leading-tight">Edexcel A-Level Maths</div>
        <div className="text-[10px] text-muted-foreground">Paper 1 · Pure</div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs font-semibold">£4.99</span>
          <span className="rounded-full glass-strong px-2 py-0.5 text-[9px]">Unlock</span>
        </div>
      </div>

      {/* Progress card - bottom left */}
      <div className="absolute bottom-[8%] left-2 w-[48%] glass rounded-2xl p-4 rotate-[1deg] glow-soft">
        <div className="flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-primary" />
          <div className="text-[10px] tracking-widest text-muted-foreground uppercase">Progress</div>
        </div>
        <div className="mt-1 text-2xl font-semibold text-gradient">68%</div>
        <div className="text-[10px] text-muted-foreground">on target for grade 8</div>
      </div>

      {/* Results countdown - bottom right */}
      <div className="absolute bottom-[10%] right-2 w-[46%] glass rounded-2xl p-4 rotate-[-2deg] glow-soft">
        <div className="flex items-center gap-1.5">
          <GraduationCap className="h-3.5 w-3.5 text-primary" />
          <div className="text-[10px] tracking-widest text-muted-foreground uppercase">Results Day</div>
        </div>
        <div className="mt-1 text-xl font-semibold">Aug 21</div>
        <div className="text-[10px] text-muted-foreground">78 days to go</div>
      </div>

      {/* Atlas bubble */}
      <div className="absolute top-[62%] left-1/2 -translate-x-1/2 glass rounded-2xl p-3 rotate-[1deg] max-w-[70%] glow-soft">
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
