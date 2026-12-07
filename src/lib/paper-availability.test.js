import { expect, test } from "bun:test";
import { canStartRevizoPaperCheckout } from "./paper-availability";

test("new Revizo paper and bundle checkouts stay closed while papers are coming soon", () => {
  expect(canStartRevizoPaperCheckout()).toBe(false);
});
