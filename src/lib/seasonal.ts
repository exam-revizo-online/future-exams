/**
 * Season-aware promo switching for the UK academic calendar.
 *
 * Results Day promos run 20 July → 21 August. From 22 August (so from
 * 22 August 2026 onwards for the current cycle) everything flips
 * automatically to Back to School until mid-October. Outside both windows
 * no seasonal promo is shown, so nothing needs to be turned off by hand.
 */

export type SeasonKind = "results_day" | "back_to_school" | "none";

export interface SeasonWindow {
  kind: SeasonKind;
  /** Campaign key, matches `promo_campaigns.key` and is used for email dedupe. */
  key: string;
  title: string;
  blurb: string;
  ctaLabel: string;
  ctaHref: string;
  endsAt: string;
}

const RESULTS_START = { month: 6, day: 20 }; // 20 July
const RESULTS_END = { month: 7, day: 21 };   // 21 August
const BTS_START = { month: 7, day: 22 };     // 22 August
const BTS_END = { month: 9, day: 15 };       // 15 October

function utc(year: number, month: number, day: number, hour = 0) {
  return new Date(Date.UTC(year, month, day, hour, 0, 0));
}

/** A-Level/AS/T-Level results: the Thursday between 13–19 August, 08:00 UK. */
export function aLevelResultsDay(year: number): Date {
  for (let day = 13; day <= 19; day++) {
    const d = utc(year, 7, day, 7);
    if (d.getUTCDay() === 4) return d;
  }
  return utc(year, 7, 15, 7);
}

/** GCSE results: one week after A-Level results day. */
export function gcseResultsDay(year: number): Date {
  return new Date(aLevelResultsDay(year).getTime() + 7 * 86_400_000);
}

export function currentSeason(now: Date = new Date()): SeasonWindow {
  const y = now.getUTCFullYear();
  const t = now.getTime();

  const resultsFrom = utc(y, RESULTS_START.month, RESULTS_START.day).getTime();
  const resultsTo = utc(y, RESULTS_END.month, RESULTS_END.day, 23).getTime();
  const btsFrom = utc(y, BTS_START.month, BTS_START.day).getTime();
  const btsTo = utc(y, BTS_END.month, BTS_END.day, 23).getTime();

  if (t >= resultsFrom && t <= resultsTo) {
    const gcse = gcseResultsDay(y);
    return {
      kind: "results_day",
      key: `results-day-${y}`,
      title: `Results Day ${y}`,
      blurb: `A-Level, AS and T-Level results land on ${fmt(aLevelResultsDay(y))}, GCSE results on ${fmt(gcse)}. Know exactly what happens and what your options are.`,
      ctaLabel: "Read the Results Day guide",
      ctaHref: "/guides/gcse-results-day",
      endsAt: new Date(resultsTo).toISOString(),
    };
  }

  if (t >= btsFrom && t <= btsTo) {
    return {
      kind: "back_to_school",
      key: `back-to-school-${y}`,
      title: `Back to School ${y}`,
      blurb:
        "New year, clean start. Set your subjects, pick target grades and build a weekly revision routine before term gets busy.",
      ctaLabel: "Start your plan",
      ctaHref: "/guides/back-to-school",
      endsAt: new Date(btsTo).toISOString(),
    };
  }

  return {
    kind: "none",
    key: `none-${y}`,
    title: "",
    blurb: "",
    ctaLabel: "",
    ctaHref: "/",
    endsAt: new Date(t).toISOString(),
  };
}

function fmt(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Europe/London" });
}

/** True while Results Day content should still be visible anywhere on the site. */
export function isResultsSeason(now: Date = new Date()): boolean {
  return currentSeason(now).kind === "results_day";
}
