/** Preserve billing identifiers so existing subscriptions continue working. */
export const MEMBERSHIP_PLANS = [
  { key: "revizo_pass", label: "Revizo Basic" },
  { key: "revizo_pass_gold", label: "Revizo Premium" },
] as const;

/** Only Basic and Premium can start new subscriptions. */
export function canStartRetiredPassCheckout(planKey: unknown): boolean {
  return planKey === undefined || MEMBERSHIP_PLANS.some((plan) => plan.key === planKey);
}
