import { expect, test } from "bun:test";
import { signupPlanTarget } from "./signup-plan-choice";

test("first signup offers plans but preserves a destination for skipping", () => {
  const target = new URL(signupPlanTarget("/dashboard"), "https://examrevizo.online");
  expect(target.pathname).toBe("/pass");
  expect(target.searchParams.get("welcome")).toBe("true");
  expect(target.searchParams.get("redirect_url")).toBe("/dashboard");
});