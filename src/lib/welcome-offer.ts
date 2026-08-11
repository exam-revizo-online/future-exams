/**
 * New Student Offer — shared, framework-free rules.
 *
 * The database and server are authoritative for eligibility; this module only
 * holds the numbers and the formatting so the UI, the emails and the Stripe
 * coupons can never drift apart.
 */

export const WELCOME_OFFER_DAYS = 7;

/** One welcome offer per customer, applied at the rate the product qualifies for. */
export const WELCOME_RATES = {
  paper: 15,
  bundle: 10,
} as const;

export type WelcomeDiscountType = keyof typeof WELCOME_RATES;

export type WelcomeOfferStatus = "available" | "used" | "expired" | "ineligible";

export interface WelcomeOfferState {
  status: WelcomeOfferStatus;
  /** ISO timestamp the offer stops working. Null when there is no offer. */
  expiresAt: string | null;
  startedAt: string | null;
  redeemedAt: string | null;
  discountType: WelcomeDiscountType | null;
  /** Human label of what the offer was spent on, e.g. "GCSE Science Bundle". */
  redeemedOn: string | null;
  paperPercent: number;
  bundlePercent: number;
}

export const INELIGIBLE_STATE: WelcomeOfferState = {
  status: "ineligible",
  expiresAt: null,
  startedAt: null,
  redeemedAt: null,
  discountType: null,
  redeemedOn: null,
  paperPercent: WELCOME_RATES.paper,
  bundlePercent: WELCOME_RATES.bundle,
};

/** The optional marketing code. It never bypasses server-side eligibility. */
export const WELCOME_CODE = "WELCOME15";

export function isWelcomeCode(input: string): boolean {
  return input.trim().toUpperCase() === WELCOME_CODE;
}

/** Discount in pence, rounded the same way Stripe rounds a percent-off coupon. */
export function welcomeDiscountPence(amountPence: number, kind: WelcomeDiscountType): number {
  return Math.round((amountPence * WELCOME_RATES[kind]) / 100);
}

export function welcomeTotalPence(amountPence: number, kind: WelcomeDiscountType): number {
  return Math.max(0, amountPence - welcomeDiscountPence(amountPence, kind));
}

export function gbp(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}

/** "6 days 14 hours" / "14 hours 20 minutes" / "Less than a minute". */
export function formatRemaining(expiresAt: string | Date, now: Date = new Date()): string {
  const end = typeof expiresAt === "string" ? new Date(expiresAt) : expiresAt;
  const ms = end.getTime() - now.getTime();
  if (!Number.isFinite(ms) || ms <= 0) return "Expired";
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days} day${days === 1 ? "" : "s"} ${hours} hour${hours === 1 ? "" : "s"}`;
  if (hours > 0)
    return `${hours} hour${hours === 1 ? "" : "s"} ${minutes} minute${minutes === 1 ? "" : "s"}`;
  if (minutes > 0) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  return "Less than a minute";
}

/** Short form for compact places like a navbar pill or a mobile banner. */
export function formatRemainingShort(expiresAt: string | Date, now: Date = new Date()): string {
  const end = typeof expiresAt === "string" ? new Date(expiresAt) : expiresAt;
  const ms = end.getTime() - now.getTime();
  if (!Number.isFinite(ms) || ms <= 0) return "Expired";
  const days = Math.floor(ms / 86400000);
  if (days >= 1) return `${days} day${days === 1 ? "" : "s"} left`;
  const hours = Math.floor(ms / 3600000);
  if (hours >= 1) return `${hours} hour${hours === 1 ? "" : "s"} left`;
  return "Ends within the hour";
}

export function formatOfferDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
