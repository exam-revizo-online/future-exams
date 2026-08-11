/**
 * ONE central entitlement resolver for every paid Revizo resource.
 *
 * Priority (highest first):
 *   admin  >  active Revizo Pass  >  Ultimate GCSE Bundle  >  bundle  >  individual purchase  >  none
 *
 * Server-only: uses the service-role client. Never import from a component.
 * Every download / unlock path MUST go through `resolveEntitlements` or
 * `assertPaperEntitlement` so access rules live in exactly one place.
 */
import { gcseStorefront } from "@/lib/exam-data";
import { ULTIMATE_BUNDLE_SLUG } from "@/lib/bundle-covers";

export { REVIZO_PASS_PRICE_ID, REVIZO_PASS_PENCE } from "@/lib/pass-plan";
export { PASS_PLANS, PASS_PLAN_ORDER } from "@/lib/pass-plan";

/** Where a user's access to a product key comes from. */
export type EntitlementSource = "admin" | "pass" | "ultimate" | "bundle" | "purchase";

export type { PassStatus, PassState, PassPlanKey } from "@/lib/pass-plan";
import { PASS_PLANS, getPassPlan } from "@/lib/pass-plan";
import type { PassState } from "@/lib/pass-plan";


export interface EntitlementState {
  isAdmin: boolean;
  pass: PassState;
  /** Permanent Ultimate GCSE Bundle ownership. */
  ultimateOwned: boolean;
  /** Owns at least one bundle that unlocks subjects. */
  bundleOwned: boolean;
  bundlePurchaseId: string | null;
  /** productKey -> where access comes from. Only entitled keys are present. */
  sources: Record<string, EntitlementSource>;
  /** productKey -> purchase id, for PERMANENT ownership only (never Pass). */
  purchaseIds: Record<string, string>;
  /** Every published GCSE product key. */
  allKeys: string[];
}

export const ALL_GCSE_PRODUCT_KEYS: string[] = gcseStorefront.map((c) => c.productKey);

const EMPTY_PASS: PassState = {
  status: "none",
  active: false,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  manageable: false,
  planKey: "revizo_pass",
  subjectCap: PASS_PLANS.revizo_pass.subjectCap,
  selectedKeys: [],
  legacyAllAccess: false,
};

/** Subjects a capped member has chosen, filtered to keys that still exist. */
async function readSubjectSelections(userId: string): Promise<string[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("pass_subject_selections")
    .select("product_key")
    .eq("user_id", userId)
    .order("selected_at", { ascending: true });
  const valid = new Set(ALL_GCSE_PRODUCT_KEYS);
  return ((data ?? []) as Array<{ product_key: string }>)
    .map((r) => r.product_key)
    .filter((k) => valid.has(k));
}

/**
 * Reads the member's Revizo Pass row and derives access.
 * Cancelling keeps access until the paid period ends; after that it expires.
 * Permanent purchases are never affected by this.
 */
export async function resolvePassState(userId: string): Promise<PassState> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("subscriptions")
    .select(
      "status, current_period_end, cancel_at_period_end, stripe_subscription_id, plan_key, legacy_all_access",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return EMPTY_PASS;

  const row = data as {
    status: string;
    current_period_end: string | null;
    cancel_at_period_end: boolean | null;
    stripe_subscription_id: string | null;
    plan_key: string | null;
    legacy_all_access: boolean | null;
  };
  const periodEnd = row.current_period_end;
  const periodLive = !periodEnd || Date.parse(periodEnd) > Date.now();
  const cancelling = row.cancel_at_period_end === true;
  const manageable = !!row.stripe_subscription_id;

  const plan = getPassPlan(row.plan_key);
  const legacyAllAccess = row.legacy_all_access === true;
  // Legacy members keep the unlimited access they were sold, whatever their
  // plan_key says. Unlimited tiers never need a subject selection.
  const subjectCap = legacyAllAccess ? null : plan.subjectCap;
  const selectedKeys = subjectCap === null ? [] : await readSubjectSelections(userId);

  const shared = {
    currentPeriodEnd: periodEnd,
    manageable,
    planKey: plan.key,
    subjectCap,
    selectedKeys,
    legacyAllAccess,
  };

  // `past_due` keeps access while Stripe retries; Stripe moves it to
  // canceled/unpaid once retries are exhausted.
  const payingStatus = ["active", "trialing", "past_due"].includes(row.status);
  if (payingStatus && periodLive) {
    return {
      ...shared,
      status: row.status === "past_due" ? "past_due" : cancelling ? "cancelling" : "active",
      active: true,
      cancelAtPeriodEnd: cancelling,
    };
  }
  // Cancelled but still inside the paid window: keep access.
  if (row.status === "canceled" && periodEnd && Date.parse(periodEnd) > Date.now()) {
    return { ...shared, status: "cancelling", active: true, cancelAtPeriodEnd: true };
  }
  return { ...shared, status: "expired", active: false, cancelAtPeriodEnd: cancelling };
}


/**
 * Full entitlement picture for one member. Reads admin role, Revizo Pass and
 * every paid purchase (individual, bundle, Ultimate), then applies priority.
 */
export async function resolveEntitlements(userId: string | null | undefined): Promise<EntitlementState> {
  const base: EntitlementState = {
    isAdmin: false,
    pass: EMPTY_PASS,
    ultimateOwned: false,
    bundleOwned: false,
    bundlePurchaseId: null,
    sources: {},
    purchaseIds: {},
    allKeys: ALL_GCSE_PRODUCT_KEYS,
  };
  if (!userId) return base;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { hasAdminEntitlement } = await import("@/lib/admin/guard.server");

  const [isAdmin, pass, purchasesRes] = await Promise.all([
    hasAdminEntitlement(userId),
    resolvePassState(userId),
    supabaseAdmin
      .from("purchases")
      .select("id, status, notes, bundle_id, created_at, bundles(slug)")
      .eq("user_id", userId)
      .eq("status", "paid")
      .order("created_at", { ascending: false }),
  ]);

  base.isAdmin = isAdmin;
  base.pass = pass;

  // ---- permanent ownership first (it must survive Pass cancellation) ----
  const bundleRefs: Array<{ bundleId: string; purchaseId: string; slug: string | null }> = [];
  for (const p of (purchasesRes.data ?? []) as any[]) {
    if (p.bundle_id) {
      bundleRefs.push({ bundleId: p.bundle_id, purchaseId: p.id, slug: p.bundles?.slug ?? null });
      continue;
    }
    // Legacy + current individual purchases record their product key in `notes`.
    if (typeof p.notes === "string" && p.notes && !p.notes.startsWith("bundle:")) {
      if (!base.purchaseIds[p.notes]) {
        base.purchaseIds[p.notes] = p.id;
        base.sources[p.notes] = "purchase";
      }
    }
  }

  if (bundleRefs.length) {
    const { data: items } = await supabaseAdmin
      .from("bundle_items")
      .select("bundle_id, product_key")
      .in("bundle_id", bundleRefs.map((b) => b.bundleId))
      .not("product_key", "is", null);

    for (const ref of bundleRefs) {
      const keys = (items ?? [])
        .filter((i: any) => i.bundle_id === ref.bundleId)
        .map((i: any) => i.product_key as string);
      // The Ultimate bundle (and the legacy "full pack" it replaced) covers
      // every current AND future subject, so treat it as an all-access grant.
      const isUltimate =
        ref.slug === ULTIMATE_BUNDLE_SLUG ||
        (ref.slug ? /full-?pack|ultimate/.test(ref.slug) : false);
      if (isUltimate) {
        base.ultimateOwned = true;
        base.bundleOwned = true;
        base.bundlePurchaseId = base.bundlePurchaseId ?? ref.purchaseId;
        for (const k of ALL_GCSE_PRODUCT_KEYS) {
          if (!base.sources[k]) {
            base.sources[k] = "ultimate";
            base.purchaseIds[k] = ref.purchaseId;
          }
        }
        continue;
      }
      if (keys.length) {
        base.bundleOwned = true;
        base.bundlePurchaseId = base.bundlePurchaseId ?? ref.purchaseId;
        for (const k of keys) {
          if (!base.sources[k]) {
            base.sources[k] = "bundle";
            base.purchaseIds[k] = ref.purchaseId;
          }
        }
      }
    }
  }

  // ---- subscription access (never recorded as permanent ownership) ----
  // Unlimited tiers (Golden, Diamond, and grandfathered members) cover every
  // subject. Capped tiers only cover the subjects the member actually chose,
  // so the cap is enforced here rather than trusted from the browser.
  if (pass.active) {
    const covered = pass.subjectCap === null ? ALL_GCSE_PRODUCT_KEYS : pass.selectedKeys;
    for (const k of covered) if (!base.sources[k]) base.sources[k] = "pass";
  }

  // ---- admin wins outright, and covers future subjects too ----
  if (isAdmin) {
    for (const k of ALL_GCSE_PRODUCT_KEYS) if (!base.sources[k]) base.sources[k] = "admin";
  }

  return base;
}

/** True when the member may open the master file for `productKey`. */
export function hasPaperAccess(state: EntitlementState, productKey: string): boolean {
  if (state.isAdmin) return true;
  // An active Pass is NOT a blanket yes: capped tiers only cover chosen
  // subjects, and `sources` already reflects that.
  return !!state.sources[productKey];
}


/**
 * Adds a subject to a capped member's Pass, refusing to exceed the tier cap.
 * Idempotent: re-selecting an already-chosen subject is a no-op success.
 *
 * This is the only place a Pass subject slot may be filled.
 */
export async function claimPassSubject(
  userId: string,
  productKey: string,
): Promise<{ ok: true; selectedKeys: string[] } | { ok: false; error: string }> {
  if (!ALL_GCSE_PRODUCT_KEYS.includes(productKey)) {
    return { ok: false, error: "That subject isn't available." };
  }
  const pass = await resolvePassState(userId);
  if (!pass.active) {
    return { ok: false, error: "Your Revizo Pass isn't active." };
  }
  const plan = getPassPlan(pass.planKey);
  if (pass.subjectCap === null) {
    return { ok: true, selectedKeys: ALL_GCSE_PRODUCT_KEYS };
  }
  if (pass.selectedKeys.includes(productKey)) {
    return { ok: true, selectedKeys: pass.selectedKeys };
  }
  if (pass.selectedKeys.length >= pass.subjectCap) {
    return {
      ok: false,
      error: `${plan.label} covers ${pass.subjectCap} subjects and you've used all of them. Change one of your subjects, or upgrade for more.`,
    };
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("pass_subject_selections").insert({
    user_id: userId,
    product_key: productKey,
    plan_key: pass.planKey,
  });
  // A unique-violation means a concurrent request already claimed it, which is
  // the outcome we wanted anyway.
  if (error && error.code !== "23505") {
    return { ok: false, error: "Could not save that subject. Please try again." };
  }
  return { ok: true, selectedKeys: [...pass.selectedKeys, productKey] };
}

/**
 * Replaces a capped member's whole subject selection in one atomic swap. Used
 * by the picker and by the Silver -> Pass downgrade flow, where the member must
 * cut back to the smaller cap.
 */
export async function setPassSubjects(
  userId: string,
  productKeys: string[],
): Promise<{ ok: true; selectedKeys: string[] } | { ok: false; error: string }> {
  const pass = await resolvePassState(userId);
  if (!pass.active) return { ok: false, error: "Your Revizo Pass isn't active." };
  const plan = getPassPlan(pass.planKey);
  if (pass.subjectCap === null) {
    return { ok: true, selectedKeys: ALL_GCSE_PRODUCT_KEYS };
  }

  const unique = Array.from(new Set(productKeys));
  if (unique.some((k) => !ALL_GCSE_PRODUCT_KEYS.includes(k))) {
    return { ok: false, error: "One of those subjects isn't available." };
  }
  if (unique.length > pass.subjectCap) {
    return {
      ok: false,
      error: `${plan.label} covers ${pass.subjectCap} subjects. Please choose ${pass.subjectCap}.`,
    };
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("pass_subject_selections").delete().eq("user_id", userId);
  if (unique.length) {
    const { error } = await supabaseAdmin.from("pass_subject_selections").insert(
      unique.map((product_key) => ({ user_id: userId, product_key, plan_key: pass.planKey })),
    );
    if (error) return { ok: false, error: "Could not save your subjects. Please try again." };
  }
  return { ok: true, selectedKeys: unique };
}

/**
 * Throws unless the member is entitled to `productKey`. Use before signing any
 * private download URL. Returns the entitlement source for logging/UI.
 */
export async function assertPaperEntitlement(
  userId: string | null | undefined,
  productKey: string,
): Promise<EntitlementSource> {
  const state = await resolveEntitlements(userId);
  if (state.isAdmin) return "admin";
  const source = state.sources[productKey];
  if (!source) {
    // A capped member with slots left gets a more useful message than "buy it".
    const { pass } = state;
    if (pass.active && pass.subjectCap !== null) {
      const remaining = pass.subjectCap - pass.selectedKeys.length;
      const plan = getPassPlan(pass.planKey);
      throw new Error(
        remaining > 0
          ? `This subject isn't one of your ${plan.label} subjects yet. You have ${remaining} subject ${remaining === 1 ? "slot" : "slots"} left, so you can add it.`
          : `${plan.label} covers ${pass.subjectCap} subjects and you've used all of them. Upgrade, or swap one of your subjects to include this one.`,
      );
    }
    throw new Error(
      "You don't have access to this paper yet. Buy the subject, a bundle, or subscribe to Revizo Pass.",
    );
  }
  return source;

}
