import { test, expect } from "bun:test";
import { validatePaperPair } from "./paper-pair-validator";

test("matching marks cannot publish a scheme with unfinished drafting", () => {
  const result = validatePaperPair("1. Calculate the area. [80 marks]", "1. Accepted answer. [80 marks]\nGetting closer to the answer, but still not it.", 80);
  expect(result.ok).toBe(false);
  expect(result.problems.some((p) => p.includes("unfinished drafting"))).toBe(true);
});
test("legitimate mathematical assumptions do not count as drafting", () => {
  expect(validatePaperPair("1. Prove the result. [80 marks]", "1. Assume x is positive; valid proof follows. [80 marks]", 80).ok).toBe(true);
});