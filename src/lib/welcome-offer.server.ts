/**
 * New Student Offer — server-only rules.
 *
 * Everything that decides money lives here: who is eligible, which products
 * qualify, which Stripe coupon is attached and when the offer is spent. The
 * browser only ever *displays* what this module returns, so clearing storage,
 * editing JS or typing WELCOME15 cannot create a discount.
 */
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  INELIGIBLE_STATE,
  WELCOME_OFFER_DAYS,
  WELCOME_RATES,
  type WelcomeDiscountType,
  type WelcomeOfferState,
} from "@/lib/welcome-offer";
import type { createStripeClient } from "@/lib/stripe.server";

const DAY_MS = 86400000;

interface OfferRow {
  user_id: string;
  eligible: boolean;
  started_at: string;
  expires_at: string;
  redeemed_at: string | null;
  purchase_id: string | null;
  discount_type: string | null;
  welcome_email_sent_at: string | null;
}

const SELECT =
  "user_id, eligible, started_at, expires_at, redeemed_at, purchase_id, discount_type, welcome_email_sent_at";

/** Has this customer ever completed a purchase? One welcome offer per customer. */
async function hasCompletedPurchase(userId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("purchases")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "paid")
    .limit(1);
  return !!data?.length;
}

/**
 * Creates the welcome-offer record for a genuinely new account, or returns the
 * existing one. Existing customers (account older than the window with no
 * record) never get one retro-actively.
 */
async function loadOrCreateOffer(userId: string): Promise<OfferRow | null> {
  const { data: existing } = await supabaseAdmin
    .from("welcome_offers")
    .select(SELECT)
    .eq("user_id", userId)
    .maybeSingle();
  if (existing) return existing as OfferRow;

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("created_at")
    .eq("id", userId)
    .maybeSingle();
  if (!profile?.created_at) return null;

  const startedAt = new Date(profile.created_at as string);
  const expiresAt = new Date(startedAt.getTime() + WELCOME_OFFER_DAYS * DAY_MS);
  // Account is already older than the welcome window: not a new student.
  if (expiresAt.getTime() <= Date.now()) return null;
  // Already bought something before the record existed: no welcome offer.
  if (await hasCompletedPurchase(userId)) return null;

  const { data: created } = await supabaseAdmin
    .from("welcome_offers")
    .upsert(
      {
        user_id: userId,
        started_at: startedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
      },
      { onConflict: "user_id" },
    )
    .select(SELECT)
    .maybeSingle();
  return (created as OfferRow | null) ?? null;
}

/** The authoritative offer state for a signed-in user. */
export async function resolveWelcomeOffer(
  userId: string | null | undefined,
): Promise<WelcomeOfferState> {
  if (!userId) return INELIGIBLE_STATE;

  // Admins get everything free and must never consume a customer offer.
  const { hasAdminEntitlement } = await import("@/lib/admin/guard.server");
  if (await hasAdminEntitlement(userId)) return INELIGIBLE_STATE;

  const row = await loadOrCreateOffer(userId);
  if (!row) return INELIGIBLE_STATE;

  const base: WelcomeOfferState = {
    status: "available",
    expiresAt: row.expires_at,
    startedAt: row.started_at,
    redeemedAt: row.redeemed_at,
    discountType: (row.discount_type as WelcomeDiscountType | null) ?? null,
    redeemedOn: null,
    paperPercent: WELCOME_RATES.paper,
    bundlePercent: WELCOME_RATES.bundle,
  };

  if (row.redeemed_at) {
    let redeemedOn: string | null = null;
    if (row.purchase_id) {
      const { data: purchase } = await supabaseAdmin
        .from("purchases")
        .select("paper_label")
        .eq("id", row.purchase_id)
        .maybeSingle();
      redeemedOn = (purchase?.paper_label as string | null) ?? null;
    }
    return { ...base, status: "used", redeemedOn };
  }

  if (!row.eligible) return { ...base, status: "ineligible" };
  if (new Date(row.expires_at).getTime() <= Date.now()) return { ...base, status: "expired" };

  // A completed purchase outside this flow (guest link-up, admin gift, older
  // order) also ends eligibility — one welcome offer per customer.
  if (await hasCompletedPurchase(userId)) {
    await supabaseAdmin.from("welcome_offers").update({ eligible: false }).eq("user_id", userId);
    return { ...base, status: "ineligible" };
  }

  return base;
}

export interface BundleOfferInput {
  slug: string;
  list_price_pence: number | null;
  sale_ends_at: string | null;
}

/**
 * Bundles already on a limited sale (the Ultimate GCSE Bundle) are excluded so
 * discounts never stack. Revizo Pass tiers never reach this code path at all.
 */
export function bundleQualifies(bundle: BundleOfferInput): boolean {
  if (bundle.slug.includes("ultimate")) return false;
  const onSale =
    bundle.list_price_pence !== null &&
    (!bundle.sale_ends_at || new Date(bundle.sale_ends_at).getTime() > Date.now());
  return !onSale;
}

/** Stripe coupon ids are stable per rate so they are reused, never duplicated. */
export function welcomeCouponId(kind: WelcomeDiscountType): string {
  return `revizo_welcome_${kind}_${WELCOME_RATES[kind]}`;
}

/** Fetches (or creates once) the percent-off coupon for this rate. */
export async function ensureWelcomeCoupon(
  stripe: ReturnType<typeof createStripeClient>,
  kind: WelcomeDiscountType,
): Promise<string> {
  const id = welcomeCouponId(kind);
  try {
    const existing = await stripe.coupons.retrieve(id);
    if (existing && !existing.deleted) return existing.id;
  } catch {
    /* not created in this environment yet */
  }
  const created = await stripe.coupons.create({
    id,
    percent_off: WELCOME_RATES[kind],
    duration: "once",
    name:
      kind === "paper"
        ? "New Student Offer — 15% off first Practice Paper"
        : "New Student Offer — 10% off first Bundle",
    metadata: { revizo_offer: "new_student", kind },
  });
  return created.id;
}

export interface AppliedWelcomeOffer {
  kind: WelcomeDiscountType;
  percentOff: number;
  couponId: string;
  discountPence: number;
  totalPence: number;
}

/**
 * Decides whether this exact checkout gets the welcome discount and returns the
 * Stripe coupon to attach. Returns null whenever it must not apply.
 */
export async function prepareWelcomeDiscount(opts: {
  userId: string | null | undefined;
  kind: WelcomeDiscountType;
  amountPence: number;
  stripe: ReturnType<typeof createStripeClient>;
  bundle?: BundleOfferInput;
}): Promise<AppliedWelcomeOffer | null> {
  if (!opts.userId) return null;
  if (opts.kind === "bundle" && (!opts.bundle || !bundleQualifies(opts.bundle))) return null;

  const state = await resolveWelcomeOffer(opts.userId);
  if (state.status !== "available") return null;

  const { welcomeDiscountPence, welcomeTotalPence } = await import("@/lib/welcome-offer");
  try {
    const couponId = await ensureWelcomeCoupon(opts.stripe, opts.kind);
    return {
      kind: opts.kind,
      percentOff: WELCOME_RATES[opts.kind],
      couponId,
      discountPence: welcomeDiscountPence(opts.amountPence, opts.kind),
      totalPence: welcomeTotalPence(opts.amountPence, opts.kind),
    };
  } catch (e) {
    // Never block a sale because a coupon could not be created.
    console.error("[welcome-offer] coupon_error", (e as Error).message);
    return null;
  }
}

/** topic_catalogue uses shorter subject names than the storefront. */
const CHECKLIST_SUBJECT_ALIASES: Record<string, string> = {
  Mathematics: "Maths",
  Maths: "Maths",
  "Business Studies": "Business",
  Business: "Business",
  "Combined Science (Trilogy)": "Combined Science",
  "Combined Science": "Combined Science",
  English: "English Language",
};

function checklistSubject(subject: string): string {
  return CHECKLIST_SUBJECT_ALIASES[subject] ?? subject;
}

/**
 * Unlocks the real subject revision checklists that back the bonus. Only
 * subjects that genuinely have topics in `topic_catalogue` are granted, so the
 * bonus is never advertised for a resource that doesn't exist.
 */
export async function grantRevisionChecklists(
  userId: string,
  subjects: string[],
): Promise<string[]> {
  const wanted = Array.from(new Set(subjects.map(checklistSubject).filter(Boolean)));
  if (!wanted.length) return [];

  const { data: available } = await supabaseAdmin
    .from("topic_catalogue")
    .select("subject")
    .in("subject", wanted);
  const granted = Array.from(new Set((available ?? []).map((r: { subject: string }) => r.subject)));
  if (!granted.length) return [];

  await supabaseAdmin.from("saved_items").upsert(
    granted.map((subject) => ({
      user_id: userId,
      item_type: "revision_checklist",
      item_key: subject,
      label: `${subject} Revision Checklist`,
      metadata: { source: "new_student_offer" },
    })),
    { onConflict: "user_id,item_type,item_key" },
  );
  return granted;
}

/** Subjects covered by a purchase, used for the checklist bonus. */
export async function subjectsForPurchase(opts: {
  productKey?: string | null;
  bundleId?: string | null;
}): Promise<string[]> {
  if (opts.productKey) {
    const { predictedPapers } = await import("@/lib/exam-data");
    const product = predictedPapers.find((p) => p.id === opts.productKey);
    return product ? [product.subject] : [];
  }
  if (opts.bundleId) {
    const { data } = await supabaseAdmin
      .from("bundle_items")
      .select("subject")
      .eq("bundle_id", opts.bundleId);
    return (data ?? [])
      .map((r: { subject: string | null }) => r.subject)
      .filter((s): s is string => !!s && s !== "All Subjects");
  }
  return [];
}

/**
 * Marks the offer spent — only ever called after a genuinely confirmed payment.
 * Idempotent: the `redeemed_at is null` filter means a webhook and the
 * thank-you page racing each other cannot double-redeem or overwrite.
 */
export async function redeemWelcomeOffer(opts: {
  userId: string;
  purchaseId: string;
  discountType: WelcomeDiscountType;
  productKey?: string | null;
  bundleId?: string | null;
}): Promise<{ redeemed: boolean; checklists: string[] }> {
  const { data } = await supabaseAdmin
    .from("welcome_offers")
    .update({
      redeemed_at: new Date().toISOString(),
      purchase_id: opts.purchaseId,
      discount_type: opts.discountType,
      eligible: false,
    })
    .eq("user_id", opts.userId)
    .is("redeemed_at", null)
    .select("user_id");

  const redeemed = !!data?.length;
  const subjects = await subjectsForPurchase({
    productKey: opts.productKey ?? null,
    bundleId: opts.bundleId ?? null,
  });
  const checklists = subjects.length ? await grantRevisionChecklists(opts.userId, subjects) : [];
  return { redeemed, checklists };
}
