export type StreakRank = { days: number; name: string };

export const STREAK_RANKS: StreakRank[] = [
  { days: 1, name: "Starter" },
  { days: 3, name: "Getting Warmed Up" },
  { days: 7, name: "Consistent Learner" },
  { days: 14, name: "Focused Student" },
  { days: 30, name: "Revision Warrior" },
  { days: 50, name: "Academic Grinder" },
  { days: 75, name: "Locked In" },
  { days: 100, name: "Exam Machine" },
  { days: 150, name: "Elite Reviser" },
  { days: 200, name: "Master Student" },
  { days: 250, name: "Top 1% Mindset" },
  { days: 300, name: "Unstoppable" },
  { days: 365, name: "Revizo Legend" },
];

export const MILESTONE_DAYS = new Set([7, 30, 100, 365]);

export function getCurrentRank(days: number): StreakRank {
  let current = STREAK_RANKS[0];
  for (const r of STREAK_RANKS) {
    if (days >= r.days) current = r;
    else break;
  }
  // Below day 1 still return Starter as a goal, but with 0 progress.
  return days < 1 ? { days: 0, name: "Not started" } : current;
}

export function getNextRank(days: number): StreakRank | null {
  for (const r of STREAK_RANKS) if (r.days > days) return r;
  return null;
}

export function getRankProgress(days: number): { from: number; to: number; pct: number } {
  if (days < 1) {
    const next = STREAK_RANKS[0];
    return { from: 0, to: next.days, pct: 0 };
  }
  const current = getCurrentRank(days);
  const next = getNextRank(days);
  if (!next) return { from: current.days, to: current.days, pct: 100 };
  const span = Math.max(1, next.days - current.days);
  const done = Math.max(0, Math.min(span, days - current.days));
  return { from: current.days, to: next.days, pct: Math.round((done / span) * 100) };
}
