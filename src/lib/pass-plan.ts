/**
 * Client-safe Revizo Pass plan catalogue.
 *
 * Four tiers, one ladder. The subject cap is the ONLY thing that separates the
 * first three; Diamond widens the qualification range and is not yet on sale.
 *
 * Caps are enforced server-side in `entitlements.server.ts`. Nothing in this
 * file grants access on its own.
 */

export type PassPlanKey =
  | "revizo_pass"
  | "revizo_pass_silver"
  | "revizo_pass_gold"
  | "revizo_pass_diamond";

export interface PassPlan {
  key: PassPlanKey;
  /** Stripe price lookup key. Null for tiers that cannot be bought yet. */
  priceLookupKey: string | null;
  label: string;
  /** Short name for badges and tight spaces. */
  shortLabel: string;
  pricePence: number;
  /** How many GCSE subjects the member may unlock. `null` means every subject. */
  subjectCap: number | null;
  /** Official tier icon. Do not substitute these. */
  icon: string;
  tagline: string;
  /** Qualifications the tier covers. */
  qualifications: Array<"GCSE" | "A-Level">;
  comingSoon: boolean;
  /** Tailwind classes for the tier's accent treatment. */
  accent: {
    ring: string;
    text: string;
    chip: string;
    glow: string;
  };
}

export const PASS_PLANS: Record<PassPlanKey, PassPlan> = {
  revizo_pass: {
    key: "revizo_pass",
    priceLookupKey: "revizo_pass_monthly",
    label: "Revizo Pass",
    shortLabel: "Pass",
    pricePence: 499,
    subjectCap: 3,
    icon: "/revizo-pass/pass.webp",
    tagline: "Pick any 3 GCSE subjects.",
    qualifications: ["GCSE"],
    comingSoon: false,
    accent: {
      ring: "border-primary/40",
      text: "text-primary",
      chip: "bg-primary/10 text-primary border-primary/25",
      glow: "shadow-[0_0_40px_-12px_hsl(var(--primary)/0.55)]",
    },
  },
  revizo_pass_silver: {
    key: "revizo_pass_silver",
    priceLookupKey: "revizo_pass_silver_monthly",
    label: "Revizo Silver Pass",
    shortLabel: "Silver",
    pricePence: 599,
    subjectCap: 8,
    icon: "/revizo-pass/silver.webp",
    tagline: "Pick any 8 GCSE subjects.",
    qualifications: ["GCSE"],
    comingSoon: false,
    accent: {
      ring: "border-slate-300/40",
      text: "text-slate-200",
      chip: "bg-slate-300/10 text-slate-200 border-slate-300/25",
      glow: "shadow-[0_0_40px_-12px_rgba(203,213,225,0.5)]",
    },
  },
  revizo_pass_gold: {
    key: "revizo_pass_gold",
    priceLookupKey: "revizo_pass_gold_monthly",
    label: "Revizo Golden Pass",
    shortLabel: "Golden",
    pricePence: 899,
    subjectCap: null,
    icon: "/revizo-pass/gold.webp",
    tagline: "Every GCSE subject, no limits.",
    qualifications: ["GCSE"],
    comingSoon: false,
    accent: {
      ring: "border-amber-400/45",
      text: "text-amber-300",
      chip: "bg-amber-400/10 text-amber-300 border-amber-400/25",
      glow: "shadow-[0_0_44px_-12px_rgba(251,191,36,0.55)]",
    },
  },
  revizo_pass_diamond: {
    key: "revizo_pass_diamond",
    priceLookupKey: null,
    label: "Revizo Diamond Pass",
    shortLabel: "Diamond",
    pricePence: 0,
    subjectCap: null,
    icon: "/revizo-pass/diamond.webp",
    tagline: "Everything on Revizo, GCSE and A-Level.",
    qualifications: ["GCSE", "A-Level"],
    comingSoon: true,
    accent: {
      ring: "border-sky-300/45",
      text: "text-sky-200",
      chip: "bg-sky-300/10 text-sky-200 border-sky-300/25",
      glow: "shadow-[0_0_46px_-12px_rgba(125,211,252,0.6)]",
    },
  },
};

/** Ladder order, lowest tier first. */
export const PASS_PLAN_ORDER: PassPlanKey[] = [
  "revizo_pass",
  "revizo_pass_silver",
  "revizo_pass_gold",
  "revizo_pass_diamond",
];

/** Tiers that can actually be checked out today. */
export const PURCHASABLE_PASS_PLANS: PassPlanKey[] = PASS_PLAN_ORDER.filter(
  (k) => !PASS_PLANS[k].comingSoon,
);

export function isPassPlanKey(value: unknown): value is PassPlanKey {
  return typeof value === "string" && value in PASS_PLANS;
}

/**
 * Resolves an unknown `plan_key` from the database to a plan. Rows written
 * before the ladder existed only ever said "revizo_pass", so that is the
 * fallback.
 */
export function getPassPlan(planKey: string | null | undefined): PassPlan {
  return isPassPlanKey(planKey) ? PASS_PLANS[planKey] : PASS_PLANS.revizo_pass;
}

export function formatPassPrice(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}

/** Rank in the ladder, used to detect upgrades vs downgrades. */
export function passPlanRank(planKey: string | null | undefined): number {
  const idx = PASS_PLAN_ORDER.indexOf(getPassPlan(planKey).key);
  return idx < 0 ? 0 : idx;
}

// ---------------------------------------------------------------------------
// Legacy exports. Existing call sites and emails still import these.
// ---------------------------------------------------------------------------

export const REVIZO_PASS_PRICE_ID = PASS_PLANS.revizo_pass.priceLookupKey as string;
export const REVIZO_PASS_PENCE = PASS_PLANS.revizo_pass.pricePence;
export const REVIZO_PASS_LABEL = PASS_PLANS.revizo_pass.label;

/** What every Pass tier includes, regardless of how many subjects are chosen. */
export const REVIZO_PASS_INCLUDES = [
  "Every practice paper and mark scheme for your subjects",
  "Formula sheets and topic lists",
  "Revision checklists",
  "English quote banks",
  "Science required practicals",
  "New papers added to your subjects as they launch",
];

/** Extra lines shown only on Golden and Diamond. */
export const REVIZO_PASS_UNLIMITED_INCLUDES = [
  "Every current GCSE subject",
  "New subjects the moment they launch",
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
  /** Which tier the member is on. */
  planKey: PassPlanKey;
  /** How many subjects this tier allows. `null` means unlimited. */
  subjectCap: number | null;
  /** Subjects the member has chosen. Empty on unlimited tiers. */
  selectedKeys: string[];
  /**
   * True for members who subscribed before the ladder existed. They keep
   * unlimited GCSE access at the price they already pay.
   */
  legacyAllAccess: boolean;
}

/** True when the member still has subject slots to fill. */
export function passSlotsRemaining(pass: PassState): number {
  if (pass.subjectCap === null) return 0;
  return Math.max(0, pass.subjectCap - pass.selectedKeys.length);
}

/** True when a capped member must choose subjects before they can revise. */
export function passNeedsSelection(pass: PassState): boolean {
  return (
    pass.active &&
    !pass.legacyAllAccess &&
    pass.subjectCap !== null &&
    pass.selectedKeys.length < pass.subjectCap
  );
}
