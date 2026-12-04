import { describe, expect, test } from "bun:test";
import { MEMBERSHIP_PLANS, canStartRetiredPassCheckout } from "./membership-plans";
import { PASS_PLANS, PASS_PLAN_ORDER, PURCHASABLE_PASS_PLANS } from "./pass-plan";

describe("Revizo membership plans", () => {
  test("offers exactly Basic and Premium using their original billing identifiers", () => {
    expect(MEMBERSHIP_PLANS.map((plan) => plan.key)).toEqual(["revizo_pass", "revizo_pass_gold"]);
    expect(PASS_PLAN_ORDER).toEqual(["revizo_pass", "revizo_pass_gold"]);
    expect(PURCHASABLE_PASS_PLANS).toHaveLength(2);
  });
  test("Basic keeps the base Pass price and three-subject limit", () => {
    expect(PASS_PLANS.revizo_pass.pricePence).toBe(499);
    expect(PASS_PLANS.revizo_pass.subjectCap).toBe(3);
    expect(PASS_PLANS.revizo_pass.priceLookupKey).toBe("revizo_pass_monthly");
    expect(canStartRetiredPassCheckout("revizo_pass")).toBe(true);
  });
  test("Premium keeps the Gold price and unlimited GCSE subjects", () => {
    expect(PASS_PLANS.revizo_pass_gold.pricePence).toBe(899);
    expect(PASS_PLANS.revizo_pass_gold.subjectCap).toBe(null);
    expect(PASS_PLANS.revizo_pass_gold.priceLookupKey).toBe("revizo_pass_gold_monthly");
    expect(canStartRetiredPassCheckout("revizo_pass_gold")).toBe(true);
  });
  test("does not sell retired tiers or accept unknown plans", () => {
    for (const key of ["revizo_pass_silver", "revizo_pass_diamond", "unknown", null]) {
      expect(canStartRetiredPassCheckout(key)).toBe(false);
    }
  });
});
