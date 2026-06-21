import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Flame, Trophy, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { getMyStreak } from "@/lib/streak.functions";
import {
  getCurrentRank,
  getNextRank,
  getRankProgress,
  MILESTONE_DAYS,
} from "@/lib/streak-ranks";

const LOCAL_KEY = "revizo:streak:local:v2";
const SEEN_MILESTONE_KEY = "revizo:streak:lastSeenMilestone";

type LocalStreak = { current: number; longest: number; lastISO: string };

function todayISO() { return new Date().toISOString().slice(0, 10); }
function yesterdayISO() {
  const d = new Date(); d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function readLocal(): LocalStreak {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return { current: 0, longest: 0, lastISO: "" };
    const p = JSON.parse(raw) as LocalStreak;
    return { current: p.current ?? 0, longest: p.longest ?? 0, lastISO: p.lastISO ?? "" };
  } catch { return { current: 0, longest: 0, lastISO: "" }; }
}

function bumpLocal(): LocalStreak {
  const prev = readLocal();
  const today = todayISO();
  if (prev.lastISO === today) return prev;
  const continued = prev.lastISO === yesterdayISO();
  const current = continued ? prev.current + 1 : 1;
  const next: LocalStreak = {
    current,
    longest: Math.max(prev.longest, current),
    lastISO: today,
  };
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

export function StreakMissions() {
  const { user } = useAuth();
  const fetchStreak = useServerFn(getMyStreak);
  const [current, setCurrent] = useState(0);
  const [longest, setLongest] = useState(0);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    // For signed-out users: bump local on open as a meaningful action.
    if (!user) {
      const next = bumpLocal();
      setCurrent(next.current);
      setLongest(next.longest);
      maybeCelebrate(next.current);
      return;
    }
    let cancel = false;
    fetchStreak()
      .then((s) => {
        if (cancel) return;
        setCurrent(s.current);
        setLongest(s.longest);
        maybeCelebrate(s.current);
      })
      .catch(() => undefined);
    return () => { cancel = true; };
  }, [user, fetchStreak]);

  function maybeCelebrate(days: number) {
    if (!MILESTONE_DAYS.has(days)) return;
    try {
      const seen = Number(localStorage.getItem(SEEN_MILESTONE_KEY) || 0);
      if (seen >= days) return;
      localStorage.setItem(SEEN_MILESTONE_KEY, String(days));
    } catch { /* ignore */ }
    setCelebrate(true);
    setTimeout(() => setCelebrate(false), 2200);
  }

  const rank = getCurrentRank(current);
  const next = getNextRank(current);
  const prog = getRankProgress(current);

  return (
    <div className="grid lg:grid-cols-3 gap-4 animate-fade-in">
      {/* Streak number */}
      <div className="relative glass rounded-3xl p-6 overflow-hidden group">
        <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-gradient-to-br from-orange-400/30 to-rose-500/20 blur-2xl group-hover:scale-110 transition-transform" />
        <div className="relative flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center shadow-lg animate-[pulse_2.5s_ease-in-out_infinite]">
            <Flame className="h-7 w-7 text-white" />
          </div>
          <div>
            <div className="text-3xl font-semibold tabular-nums">{current}</div>
            <div className="text-xs text-muted-foreground">day streak · keep it alive!</div>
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
            <div className="text-lg font-semibold truncate">{rank.name}</div>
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
              <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /> Max rank reached — Revizo Legend</span>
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
          Any meaningful revision counts: open flashcards, try a past paper, attempt a predicted
          paper, or finish a quiz. Miss a day and your current streak resets — but your longest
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
