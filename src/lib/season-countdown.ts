// Season-aware countdown that cycles through the UK exam calendar:
// Mocks (March) → Real Exams (May/June) → Results Day (August)
// → Resits (November) → Mocks (next March) → loop.

export type SeasonEvent = {
  id: "mocks" | "real" | "results" | "resits";
  label: string;
  note: string;
  date: string; // ISO
};

function makeEvents(year: number): SeasonEvent[] {
  return [
    {
      id: "mocks",
      label: "Mock Exam Countdown",
      note: "Mock exam season begins",
      // 1 March — typical UK mock season kickoff
      date: new Date(Date.UTC(year, 2, 1, 9, 0)).toISOString(),
    },
    {
      id: "real",
      label: "Real Exam Countdown",
      note: "GCSE, A-Level, T-Level & BTEC exams begin",
      // First UK exams typically begin in mid-May; use 12 May
      date: new Date(Date.UTC(year, 4, 12, 9, 0)).toISOString(),
    },
    {
      id: "results",
      label: "Results Day Countdown",
      note: "A-Level, T-Level, BTEC & GCSE results",
      // A-Level results: 3rd Thursday of August — use 14 Aug as anchor
      date: new Date(Date.UTC(year, 7, 14, 8, 0)).toISOString(),
    },
    {
      id: "resits",
      label: "Resit Exam Countdown",
      note: "November resit exams begin",
      // November resits typically start early Nov
      date: new Date(Date.UTC(year, 10, 2, 9, 0)).toISOString(),
    },
  ];
}

export function getNextSeasonEvent(now: Date = new Date()): SeasonEvent {
  const y = now.getFullYear();
  const all = [...makeEvents(y - 1), ...makeEvents(y), ...makeEvents(y + 1)];
  const future = all
    .filter((e) => new Date(e.date).getTime() > now.getTime())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return future[0];
}
