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

/** Where a user's access to a product key comes from. */
export type EntitlementSource = "admin" | "pass" | "ultimate" | "bundle" | "purchase";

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
};

/**
 * Reads the member's Revizo Pass row and derives access.
 * Cancelling keeps access until the paid period ends; after that it expires.
 * Permanent purchases are never affected by this.
 */
export async function resolvePassState(userId: string): Promise<PassState> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("subscriptions")
    .select("status, current_period_end, cancel_at_period_end, stripe_subscription_id")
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
  };
  const periodEnd = row.current_period_end;
  const periodLive = !periodEnd || Date.parse(periodEnd) > Date.now();
  const cancelling = row.cancel_at_period_end === true;
  const manageable = !!row.stripe_subscription_id;

  // `past_due` keeps access while Stripe retries; Stripe moves it to
  // canceled/unpaid once retries are exhausted.
  const payingStatus = ["active", "trialing", "past_due"].includes(row.status);
  if (payingStatus && periodLive) {
    return {
      status: row.status === "past_due" ? "past_due" : cancelling ? "cancelling" : "active",
      active: true,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: cancelling,
      manageable,
    };
  }
  // Cancelled but still inside the paid window: keep access.
  if (row.status === "canceled" && periodEnd && Date.parse(periodEnd) > Date.now()) {
    return {
      status: "cancelling",
      active: true,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: true,
      manageable,
    };
  }
  return {
    status: "expired",
    active: false,
    currentPeriodEnd: periodEnd,
    cancelAtPeriodEnd: cancelling,
    manageable,
  };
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
  if (pass.active) {
    for (const k of ALL_GCSE_PRODUCT_KEYS) if (!base.sources[k]) base.sources[k] = "pass";
  }

  // ---- admin wins outright, and covers future subjects too ----
  if (isAdmin) {
    for (const k of ALL_GCSE_PRODUCT_KEYS) if (!base.sources[k]) base.sources[k] = "admin";
  }

  return base;
}

/** True when the member may open the master file for `productKey`. */
export function hasPaperAccess(state: EntitlementState, productKey: string): boolean {
  if (state.isAdmin || state.pass.active) return true;
  return !!state.sources[productKey];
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
    throw new Error(
      "You don't have access to this paper yet. Buy the subject, a bundle, or subscribe to Revizo Pass.",
    );
  }
  return source;
}
