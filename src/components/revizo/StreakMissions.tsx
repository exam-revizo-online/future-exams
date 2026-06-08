import { useEffect, useState } from "react";
import { Flame, Trophy, Target, CheckCircle2, Circle } from "lucide-react";

const STREAK_KEY = "revizo:streak:v1";
const MISSIONS_KEY = "revizo:missions:v1";

type StreakState = { count: number; lastISO: string };
type MissionState = Record<string, boolean>;

const todayISO = () => new Date().toISOString().slice(0, 10);
const yesterdayISO = () => {
  const d = new Date(); d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
};

const MISSIONS = [
  { id: "open", label: "Open Revizo today", xp: 10 },
  { id: "paper", label: "Practice a past paper", xp: 25 },
  { id: "flash", label: "Study a flashcard deck", xp: 20 },
  { id: "predict", label: "Try a predicted paper", xp: 30 },
];

export function StreakMissions() {
  const [streak, setStreak] = useState<StreakState>({ count: 0, lastISO: "" });
  const [missions, setMissions] = useState<MissionState>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STREAK_KEY);
      const prev: StreakState = raw ? JSON.parse(raw) : { count: 0, lastISO: "" };
      const today = todayISO();
      let next = prev;
      if (prev.lastISO !== today) {
        const continued = prev.lastISO === yesterdayISO();
        next = { count: continued ? prev.count + 1 : 1, lastISO: today };
        localStorage.setItem(STREAK_KEY, JSON.stringify(next));
      }
      setStreak(next);

      const mraw = localStorage.getItem(MISSIONS_KEY);
      const mparsed: { date: string; state: MissionState } = mraw
        ? JSON.parse(mraw)
        : { date: "", state: {} };
      const state = mparsed.date === today ? mparsed.state : { open: true };
      if (mparsed.date !== today) {
        localStorage.setItem(MISSIONS_KEY, JSON.stringify({ date: today, state }));
      }
      setMissions(state);
    } catch { /* ignore */ }
  }, []);

  const toggle = (id: string) => {
    setMissions((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(MISSIONS_KEY, JSON.stringify({ date: todayISO(), state: next }));
      } catch { /* ignore */ }
      return next;
    });
  };

  const completed = MISSIONS.filter((m) => missions[m.id]).length;
  const xpToday = MISSIONS.filter((m) => missions[m.id]).reduce((a, m) => a + m.xp, 0);
  const xpMax = MISSIONS.reduce((a, m) => a + m.xp, 0);
  const pct = Math.round((xpToday / xpMax) * 100);

  return (
    <div className="grid lg:grid-cols-3 gap-4 animate-fade-in">
      {/* Streak */}
      <div className="relative glass rounded-3xl p-6 overflow-hidden group">
        <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-gradient-to-br from-orange-400/30 to-rose-500/20 blur-2xl group-hover:scale-110 transition-transform" />
        <div className="relative flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center shadow-lg animate-[pulse_2.5s_ease-in-out_infinite]">
            <Flame className="h-7 w-7 text-white" />
          </div>
          <div>
            <div className="text-3xl font-semibold tabular-nums">{streak.count}</div>
            <div className="text-xs text-muted-foreground">day streak · keep it alive!</div>
          </div>
        </div>
        <div className="mt-4 flex gap-1.5">
          {Array.from({ length: 7 }).map((_, i) => {
            const filled = i < Math.min(streak.count, 7);
            return (
              <div
                key={i}
                className={`flex-1 h-2 rounded-full ${filled ? "bg-gradient-to-r from-orange-400 to-rose-500" : "bg-white/[0.06]"}`}
              />
            );
          })}
        </div>
        <div className="mt-2 text-[11px] text-muted-foreground">This week</div>
      </div>

      {/* XP / Level */}
      <div className="relative glass rounded-3xl p-6 overflow-hidden">
        <div className="absolute -top-10 -left-10 h-40 w-40 rounded-full bg-gradient-to-br from-primary/30 to-purple-500/20 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-brand-gradient flex items-center justify-center shadow-lg glow-blue">
            <Trophy className="h-7 w-7 text-primary-foreground" />
          </div>
          <div>
            <div className="text-3xl font-semibold tabular-nums">{xpToday} <span className="text-sm text-muted-foreground font-normal">XP</span></div>
            <div className="text-xs text-muted-foreground">earned today</div>
          </div>
        </div>
        <div className="mt-4 h-2 rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full bg-brand-gradient transition-all duration-700 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
          <span>{completed}/{MISSIONS.length} missions</span>
          <span>{pct}%</span>
        </div>
      </div>

      {/* Missions */}
      <div className="glass rounded-3xl p-6">
        <div className="font-semibold flex items-center gap-2 mb-3">
          <Target className="h-4 w-4 text-primary" /> Daily missions
        </div>
        <ul className="space-y-2">
          {MISSIONS.map((m) => {
            const done = !!missions[m.id];
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => toggle(m.id)}
                  className={`w-full flex items-center gap-3 text-left rounded-xl px-3 py-2 transition-all ${done ? "bg-primary/10" : "hover:bg-white/[0.04]"}`}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <span className={`flex-1 text-sm ${done ? "line-through text-muted-foreground" : ""}`}>{m.label}</span>
                  <span className="text-[10px] text-muted-foreground">+{m.xp}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
