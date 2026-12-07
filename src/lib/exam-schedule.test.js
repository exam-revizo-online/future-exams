import { describe, expect, it } from "bun:test";
import {
  completedReminderMilestones,
  daysUntilExam,
  reminderMilestoneForDays,
  revisionReminderForDays,
} from "./exam-schedule";

describe("personal exam reminders", () => {
  it("uses the 14, 7, 3, 1 and exam-day milestones", () => {
    expect(reminderMilestoneForDays(14)).toBe(14);
    expect(reminderMilestoneForDays(7)).toBe(7);
    expect(reminderMilestoneForDays(3)).toBe(3);
    expect(reminderMilestoneForDays(1)).toBe(1);
    expect(reminderMilestoneForDays(0)).toBe(0);
  });

  it("uses only the nearest reminder when an exam is added between milestones", () => {
    expect(reminderMilestoneForDays(13)).toBe(14);
    expect(reminderMilestoneForDays(6)).toBe(7);
    expect(reminderMilestoneForDays(2)).toBe(3);
    expect(completedReminderMilestones([], 3)).toEqual([14, 7, 3]);
  });

  it("does not remind before the two-week window or after the exam", () => {
    expect(reminderMilestoneForDays(15)).toBeNull();
    expect(reminderMilestoneForDays(-1)).toBeNull();
  });

  it("counts UK calendar days across a daylight-saving change", () => {
    expect(daysUntilExam("2027-03-29T08:00:00Z", "2027-03-27T12:00:00Z")).toBe(2);
  });

  it("gives a concrete revision prompt for an exam tomorrow", () => {
    expect(revisionReminderForDays(1, "Maths")).toContain("Maths is tomorrow");
  });
});
