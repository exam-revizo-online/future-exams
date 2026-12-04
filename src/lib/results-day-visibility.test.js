import { describe, expect, test } from "bun:test";
import { isResultsDaySeason } from "./results-day-visibility";

describe("Results Day visibility", () => {
  test("shows throughout June to September inclusive", () => {
    for (const month of [6, 7, 8, 9]) {
      expect(isResultsDaySeason(new Date(`2026-${String(month).padStart(2, "0")}-15T12:00:00Z`))).toBe(true);
    }
  });
  test("hides throughout October to May", () => {
    for (const month of [1, 2, 3, 4, 5, 10, 11, 12]) {
      expect(isResultsDaySeason(new Date(`2026-${String(month).padStart(2, "0")}-15T12:00:00Z`))).toBe(false);
    }
  });
  test("switches at midnight UK time on June 1 and October 1", () => {
    expect(isResultsDaySeason(new Date("2026-05-31T22:59:59Z"))).toBe(false);
    expect(isResultsDaySeason(new Date("2026-05-31T23:00:00Z"))).toBe(true);
    expect(isResultsDaySeason(new Date("2026-09-30T22:59:59Z"))).toBe(true);
    expect(isResultsDaySeason(new Date("2026-09-30T23:00:00Z"))).toBe(false);
  });
});