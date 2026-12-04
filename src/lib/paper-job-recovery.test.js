import { test, expect } from "bun:test";
import { isPaperClaimStale, canRecoverHistoricalFailure, mustPausePaperPreparation } from "./paper-job-recovery";

test("does not steal an active paper writer's three-minute claim", () => {
  const now = Date.parse("2026-12-04T18:40:00Z");
  expect(isPaperClaimStale("2026-12-04T18:39:00Z", now)).toBe(false);
  expect(isPaperClaimStale("2026-12-04T18:37:00Z", now)).toBe(false);
  expect(isPaperClaimStale("2026-12-04T18:36:59Z", now)).toBe(true);
});
test("does not repeatedly bill after credit or uncertain writer failures", () => {
  expect(mustPausePaperPreparation("Paper preparation is paused: the site owner needs to restore AI credits.")).toBe(true);
  expect(mustPausePaperPreparation("Paper preparation stopped safely. Please try again later or contact Revizo support.")).toBe(true);
  expect(mustPausePaperPreparation("The paper writer is busy. Please try again later.")).toBe(false);
});
test("recovers only historical availability failures, not rejected paper pairs", () => {
  expect(canRecoverHistoricalFailure("Paper generation is temporarily unavailable. Our team has been notified.")).toBe(true);
  expect(canRecoverHistoricalFailure("Paper failed its question/mark-scheme checks 3 times")).toBe(false);
  expect(canRecoverHistoricalFailure("Paper preparation is paused: the site owner needs to restore AI credits.")).toBe(false);
});