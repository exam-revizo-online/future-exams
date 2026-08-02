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
      // 1 March, typical UK mock season kickoff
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
      // A-Level results: 3rd Thursday of August, use 14 Aug as anchor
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

// ---------------------------------------------------------------------------
// Results Day timetable entries
//
// Between exam series the timetable has no future papers. Rather than showing a
// stale/passed exam (or nothing), every "upcoming exams" surface falls back to
// the next UK results days, which is the next date that actually matters.
// A Level/AS/T Level results fall on the Thursday between 13–19 August, 08:00
// Europe/London (BST = UTC+1); GCSE results are the Thursday after.
// ---------------------------------------------------------------------------
import type { Exam } from "@/lib/exam-data";

function aLevelResultsDate(year: number): Date {
  for (let day = 13; day <= 19; day++) {
    const d = new Date(Date.UTC(year, 7, day, 7, 0, 0));
    if (d.getUTCDay() === 4) return d;
  }
  return new Date(Date.UTC(year, 7, 15, 7, 0, 0));
}

function resultsDayExamsFor(year: number): Exam[] {
  const aLevel = aLevelResultsDate(year);
  const gcse = new Date(aLevel.getTime() + 7 * 86_400_000);
  const base = {
    board: "JCQ",
    paperCode: "RESULTS",
    durationMins: 0,
    source: "jcq.org.uk",
    lastUpdated: new Date(Date.UTC(year, 0, 1)).toISOString(),
    status: "live" as const,
  };
  return [
    {
      ...base,
      id: `results-alevel-${year}`,
      qualification: "A Level",
      subject: "A Level, AS & T Level Results Day",
      paperName: "Results released from 8:00am UK time",
      date: aLevel.toISOString(),
    },
    {
      ...base,
      id: `results-gcse-${year}`,
      qualification: "GCSE",
      subject: "GCSE Results Day",
      paperName: "Results released from 8:00am UK time",
      date: gcse.toISOString(),
    },
  ];
}

/** Future results-day entries, rolling into next year once this cycle passes. */
export function getResultsDayExams(now: Date = new Date()): Exam[] {
  const nowMs = now.getTime();
  const year = now.getUTCFullYear();
  const candidates = [...resultsDayExamsFor(year), ...resultsDayExamsFor(year + 1)];
  return candidates
    .filter((e) => new Date(e.date).getTime() > nowMs)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 2);
}
