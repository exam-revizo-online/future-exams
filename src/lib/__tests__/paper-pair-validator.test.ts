import { describe, expect, it } from "vitest";
import { parsePaperBody, validatePaperPair } from "@/lib/paper-pair-validator";

const QP = `1.
1.1 Work out 3 x 4. [1 mark]

1.2 Solve 2x + 5 = 11. [3 marks]

2. Find the area of the circle. [6 marks]
`;

const MS = `1.
1.1 12 [1 mark]

1.2 2x = 6 M1, x = 3 A1, correct method B1 [3 marks]

2. pi r^2 used M1, 78.5 A1 [6 marks]
`;

describe("paper pair validator", () => {
  it("accepts a matching pair with the exact target total", () => {
    const v = validatePaperPair(QP, MS, 10);
    expect(v.problems).toEqual([]);
    expect(v.ok).toBe(true);
    expect(v.questionTotal).toBe(10);
    expect(v.markschemeTotal).toBe(10);
    expect(Object.keys(v.perLabel).sort()).toEqual(["1.1", "1.2", "2"]);
  });

  it("ignores M1/A1/B1 method codes when reading allocations", () => {
    const parsed = parsePaperBody(MS, "Mark scheme");
    expect(parsed.marksByLabel["1.2"]).toBe(3);
  });

  it("rejects a per-label mark mismatch", () => {
    const v = validatePaperPair(QP, MS.replace("[3 marks]", "[4 marks]"), 10);
    expect(v.ok).toBe(false);
    expect(v.problems.some((p) => p.startsWith("1.2:"))).toBe(true);
  });

  it("rejects a missing mark scheme label", () => {
    const v = validatePaperPair(QP, MS.split("2. pi")[0]!, 10);
    expect(v.ok).toBe(false);
    expect(v.problems.some((p) => p.includes("missing"))).toBe(true);
  });

  it("rejects a wrong target total", () => {
    const v = validatePaperPair(QP, MS, 80);
    expect(v.ok).toBe(false);
    expect(v.problems.some((p) => p.includes("target is 80"))).toBe(true);
  });

  it("rejects duplicate labels", () => {
    const v = validatePaperPair(`${QP}\n1.1 Repeat. [1 mark]\n`, MS, 11);
    expect(v.ok).toBe(false);
    expect(v.problems.some((p) => p.includes("appears 2 times"))).toBe(true);
  });

  it("rejects a stem that carries marks while having sub-parts", () => {
    const v = validatePaperPair(QP.replace("1.\n", "1. Warm up. [2 marks]\n"), MS, 10);
    expect(v.ok).toBe(false);
    expect(v.problems.some((p) => p.includes("stem 1"))).toBe(true);
  });

  it("rejects a leaf with no allocation", () => {
    const v = validatePaperPair(QP.replace(" [1 mark]", ""), MS, 10);
    expect(v.ok).toBe(false);
    expect(v.problems.some((p) => p.includes("no trailing mark allocation"))).toBe(true);
  });
});
