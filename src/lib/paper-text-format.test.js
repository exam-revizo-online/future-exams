import { test, expect } from "bun:test";
import { normalizePaperFormatting } from "./paper-text-format";
import { validatePaperPair } from "./paper-pair-validator";

test("presentation markup does not hide matching eighty-mark allocations", () => {
  const questions = normalizePaperFormatting("**1. Calculate the area. [40 marks]**\n## 2. Explain the method. [40 marks]");
  const scheme = normalizePaperFormatting("- **1. Accepted area and method. [40 marks]**\n**2. Accepted explanation. [40 marks]**");
  const result = validatePaperPair(questions, scheme, 80);
  expect(result.ok).toBe(true);
  expect(result.questionTotal).toBe(80);
  expect(result.markschemeTotal).toBe(80);
});
test("format cleanup does not invent missing marks", () => {
  const result = validatePaperPair(normalizePaperFormatting("**1. Calculate the area.**"), "1. Accepted answer. [80 marks]", 80);
  expect(result.ok).toBe(false);
  expect(result.questionTotal).toBe(0);
});