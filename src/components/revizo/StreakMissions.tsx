import { useEffect, useState } from "react";
import { Flame, Trophy, Sparkles } from "lucide-react";
import {
  getCurrentRank,
  getNextRank,
  getRankProgress,
  MILESTONE_DAYS,
} from "@/lib/streak-ranks";
import { useProgressSummary, type ProgressSummary } from "@/hooks/use-progress-summary";

const SEEN_MILESTONE_KEY = "revizo:streak:lastSeenMilestone";

/**
 * Streak + rank cards. Values come from the shared progress summary (the same
 * server-side streak the Revision Tracker shows). There is deliberately no
 * local/offline streak: previously an unauthenticated render incremented a
 * localStorage counter, which is how the dashboard ended up displaying a rank
 * the account had never earned.
 */
export function StreakMissions({ summary }: { summary?: ProgressSummary } = {}) {
  const own = useProgressSummary();
  const s = summary ?? own;
  const current = s.streak.current;
  const longest = s.streak.longest;
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (s.loading || !MILESTONE_DAYS.has(current)) return;
    try {
      const seen = Number(localStorage.getItem(SEEN_MILESTONE_KEY) || 0);
      if (seen >= current) return;
      localStorage.setItem(SEEN_MILESTONE_KEY, String(current));
    } catch { /* ignore */ }
    setCelebrate(true);
    const id = setTimeout(() => setCelebrate(false), 2200);
    return () => clearTimeout(id);
  }, [current, s.loading]);

  const rank = getCurrentRank(current);
  const next = getNextRank(current);
  const prog = getRankProgress(current);

  return (
    <div className="grid lg:grid-cols-3 gap-4 animate-fade-in">
      {/* Streak number */}
      <div className="relative glass rounded-3xl p-6 overflow-hidden group">
        <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-gradient-to-br from-orange-400/30 to-rose-500/20 blur-2xl group-hover:scale-110 transition-transform" />
        <div className="relative flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center shadow-lg">
            <Flame className="h-7 w-7 text-white" />
          </div>
          <div>
            <div className="text-3xl font-semibold tabular-nums">{s.loading ? "–" : current}</div>
            <div className="text-xs text-muted-foreground">
              {current > 0 ? "day streak · keep it alive!" : "day streak · log a session to start it"}
            </div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {Array.from({ length: 7 }).map((_, i) => {
            const filled = i < Math.min(current, 7);
            return (
              <div
                key={i}
                className={`h-2 rounded-full ${filled ? "bg-gradient-to-r from-orange-400 to-rose-500" : "bg-foreground/10"}`}
              />
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
          <span>This week</span>
          <span>Longest: <span className="text-foreground/80 tabular-nums">{longest}</span></span>
        </div>
      </div>

      {/* Rank */}
      <div className={`relative glass rounded-3xl p-6 overflow-hidden ${celebrate ? "animate-rank-celebrate" : ""}`}>
        <div className="absolute -top-10 -left-10 h-40 w-40 rounded-full bg-gradient-to-br from-primary/30 to-purple-500/20 blur-2xl" />
        {celebrate && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i / 12) * Math.PI * 2;
              const dist = 80 + Math.random() * 30;
              return (
                <span
                  key={i}
                  className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-brand-gradient animate-spark-burst"
                  style={{
                    ["--dx" as never]: `${Math.cos(angle) * dist}px`,
                    ["--dy" as never]: `${Math.sin(angle) * dist}px`,
                    animationDelay: `${i * 30}ms`,
                  }}
                />
              );
            })}
          </div>
        )}
        <div className="relative flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-brand-gradient flex items-center justify-center shadow-lg glow-blue">
            <Trophy className="h-7 w-7 text-primary-foreground" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Current rank</div>
            <div className="text-lg font-semibold truncate">{s.loading ? "…" : rank.name}</div>
          </div>
        </div>
        <div className="mt-4">
          <div className="flex justify-between text-[11px] text-muted-foreground mb-1.5">
            {next ? (
              <>
                <span>Next: <span className="text-foreground/80">{next.name}</span></span>
                <span className="tabular-nums">{current} / {next.days}</span>
              </>
            ) : (
              <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /> Max rank reached, Revizo Legend</span>
            )}
          </div>
          <div className="h-2 rounded-full bg-foreground/10 overflow-hidden">
            <div
              className="h-full bg-brand-gradient transition-all duration-700 ease-out"
              style={{ width: `${prog.pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Motivational tip */}
      <div className="glass rounded-3xl p-6">
        <div className="font-semibold flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-primary" /> Keep your streak alive
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Any meaningful revision counts: open flashcards, try a past paper, attempt a practice
          paper, or finish a quiz. Miss a day and your current streak resets, but your longest
          streak is saved forever.
        </p>
        {next && (
          <div className="mt-3 text-xs text-foreground/70">
            <span className="text-muted-foreground">You need</span>{" "}
            <span className="font-semibold tabular-nums">{Math.max(0, next.days - current)} more day{next.days - current === 1 ? "" : "s"}</span>{" "}
            <span className="text-muted-foreground">to unlock</span>{" "}
            <span className="text-gradient font-semibold">{next.name}</span>.
          </div>
        )}
      </div>
    </div>
  );
}
