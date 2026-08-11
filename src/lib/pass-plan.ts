/** Client-safe Revizo Pass plan constants. */
export const REVIZO_PASS_PRICE_ID = "revizo_pass_monthly";
export const REVIZO_PASS_PENCE = 499;
export const REVIZO_PASS_LABEL = "Revizo Pass";

/** What Revizo Pass unlocks while the subscription is active. */
export const REVIZO_PASS_INCLUDES = [
  "Every current GCSE subject",
  "Every practice paper and mark scheme",
  "Formula sheets and topic lists",
  "Revision checklists",
  "English quote banks",
  "Science required practicals",
  "New papers and new subjects as they launch",
];

/** Lifecycle of a Revizo Pass subscription, as far as access is concerned. */
export type PassStatus = "none" | "active" | "cancelling" | "past_due" | "expired";

export interface PassState {
  status: PassStatus;
  /** True while the member should receive subscription content. */
  active: boolean;
  /** End of the paid period: next billing date, or the date access stops. */
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  /** True when there is a Stripe subscription that can be managed in the portal. */
  manageable: boolean;
}
