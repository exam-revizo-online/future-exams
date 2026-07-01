import { Trophy, Flame } from "lucide-react";

const LEAGUES = [
  { name: "Bronze", color: "from-amber-700 to-amber-500" },
  { name: "Silver", color: "from-slate-400 to-slate-200" },
  { name: "Gold", color: "from-yellow-500 to-amber-300" },
  { name: "Platinum", color: "from-cyan-400 to-sky-200" },
  { name: "Diamond", color: "from-sky-400 to-indigo-300" },
  { name: "Obsidian", color: "from-purple-700 to-fuchsia-500" },
];

const LEADERBOARD = [
  { rank: 1, name: "Aisha K.", xp: 4820, streak: 84 },
  { rank: 2, name: "Tom R.", xp: 4610, streak: 71 },
  { rank: 3, name: "Priya S.", xp: 4390, streak: 63 },
  { rank: 12, name: "You", xp: 3240, streak: 27, me: true },
];

export function WeeklyLeague() {
  return (
    <section className="relative mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Weekly Revision League</h2>
        <p className="mt-2 text-muted-foreground text-sm sm:text-base">
          Earn XP for every session. Climb from Bronze to Obsidian.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 glass rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] tracking-widest text-muted-foreground uppercase">Your league</div>
              <div className="text-2xl font-semibold">Gold · Week 24</div>
            </div>
            <Trophy className="h-6 w-6 text-warning" />
          </div>

          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>3,240 / 4,500 XP to Platinum</span>
              <span>72%</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-[72%] bg-brand-gradient" />
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2">
            {LEAGUES.map((l, i) => (
              <div key={l.name} className={`text-center ${i === 2 ? "opacity-100" : "opacity-60"}`}>
                <div className={`mx-auto h-9 w-9 rounded-full bg-gradient-to-br ${l.color} shadow-md ${i === 2 ? "ring-2 ring-primary/60" : ""}`} />
                <div className="mt-1.5 text-[10px] font-medium">{l.name}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm font-semibold">This week's top</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-orange-400" /> Resets Sunday
            </div>
          </div>
          <ul className="space-y-2">
            {LEADERBOARD.map((r) => (
              <li key={r.rank} className={`flex items-center justify-between rounded-lg p-2.5 text-sm ${r.me ? "glass-strong ring-1 ring-primary/40" : "glass-strong"}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 text-center font-mono text-xs text-muted-foreground">#{r.rank}</span>
                  <span className="truncate font-medium">{r.name}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
                  <span className="tabular-nums">{r.xp} XP</span>
                  <span className="tabular-nums flex items-center gap-0.5"><Flame className="h-3 w-3 text-orange-400" />{r.streak}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
