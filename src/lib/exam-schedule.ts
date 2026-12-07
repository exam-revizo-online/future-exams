export const EXAM_REMINDER_MILESTONES = [14, 7, 3, 1, 0] as const;

function ukDayNumber(value: Date | string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(typeof value === "string" ? new Date(value) : value);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day")) / 86_400_000;
}

/** Whole UK calendar days until an exam, rather than a misleading 24-hour diff. */
export function daysUntilExam(examDate: string, now: Date | string = new Date()): number {
  return ukDayNumber(examDate) - ukDayNumber(now);
}

/**
 * Pick one useful email milestone. If an exam is added between milestones,
 * choose the nearest upcoming one (for example, two days away uses the
 * three-day reminder) instead of sending every missed reminder at once.
 */
export function reminderMilestoneForDays(days: number): number | null {
  if (!Number.isInteger(days) || days < 0 || days > 14) return null;
  return [...EXAM_REMINDER_MILESTONES].reverse().find((milestone) => milestone >= days) ?? null;
}

/** Mark skipped earlier milestones as handled so catch-up emails never pile up. */
export function completedReminderMilestones(sent: number[], selected: number): number[] {
  return Array.from(
    new Set([...sent, ...EXAM_REMINDER_MILESTONES.filter((milestone) => milestone >= selected)]),
  ).sort((a, b) => b - a);
}

export function revisionReminderForDays(days: number, subject: string): string {
  if (days < 0) return `${subject} has taken place.`;
  if (days === 0) return `${subject} is today. Keep your final review light and get everything ready.`;
  if (days === 1) return `${subject} is tomorrow. Do one short confidence-building review today.`;
  if (days <= 3) return `${subject} is in ${days} days. Focus on your weakest topics and one timed question.`;
  if (days <= 7) return `${subject} is in ${days} days. Plan a focused revision session this week.`;
  return `${subject} is in ${days} days. Start with a short flashcard set to find your gaps.`;
}

export function notifyExamsChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("revizo:exams-changed"));
}
