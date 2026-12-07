import * as React from "react";
import { render } from "@react-email/components";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { createStripeClient, getStripeErrorMessage, resolveCheckoutEnv } from "@/lib/stripe.server";
import { canStartRevizoPaperCheckout, REVIZO_PAPERS_COMING_SOON_MESSAGE } from "@/lib/paper-availability";
import { PurchaseConfirmationEmail } from "@/lib/email-templates/purchase-confirmation";
import { trustedSiteOrigin } from "@/lib/site-origin";

const SITE_NAME = "Revizo";
const ROOT_DOMAIN = "examrevizo.online";
const SENDER_DOMAIN = "notify.examrevizo.online";
const FROM_ADDRESS = `${SITE_NAME} <noreply@${ROOT_DOMAIN}>`;

export type BundleRow = {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  long_description: string;
  who_for: string;
  price_pence: number;
  stripe_price_id: string;
  included_items: string[];
  badge: string | null;
  sort_order: number;
  cover_url: string | null;
  visible: boolean;
  coming_soon: boolean;
  list_price_pence: number | null;
  sale_ends_at: string | null;
};

export type BundleItemRow = {
  id: string;
  bundle_id: string;
  slug: string;
  kind: "paper" | "mark_scheme" | "checklist" | "model_answers" | "extra" | "timetable";
  title: string;
  subject: string | null;
  exam_board: string | null;
  paper_label: string | null;
  notes: string | null;
  sort_order: number;
  product_key: string | null;
  coming_soon: boolean;
};

export const listBundles = createServerFn({ method: "GET" }).handler(
  async (): Promise<BundleRow[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("bundles")
      .select(
        "id, slug, title, short_description, long_description, who_for, price_pence, stripe_price_id, included_items, badge, sort_order, cover_url, visible, coming_soon, list_price_pence, sale_ends_at",
      )
      .eq("visible", true)
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as BundleRow[];
  },
);

const slugSchema = z.object({
  slug: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
});

export const getBundleBySlug = createServerFn({ method: "GET" })
  .inputValidator((i: unknown) => slugSchema.parse(i))
  .handler(async ({ data }): Promise<BundleRow | null> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("bundles")
      .select(
        "id, slug, title, short_description, long_description, who_for, price_pence, stripe_price_id, included_items, badge, sort_order, cover_url, visible, coming_soon, list_price_pence, sale_ends_at",
      )
      .eq("slug", data.slug)
      .eq("visible", true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (row as BundleRow | null) ?? null;
  });

export const listBundleItems = createServerFn({ method: "GET" })
  .inputValidator((i: unknown) => slugSchema.parse(i))
  .handler(async ({ data }): Promise<BundleItemRow[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("bundle_items")
      .select(
        "id, bundle_id, slug, kind, title, subject, exam_board, paper_label, notes, sort_order, product_key, coming_soon, bundles!inner(slug, visible)",
      )
      .eq("bundles.slug", data.slug)
      .eq("bundles.visible", true)
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (rows ?? []).map((r: any) => ({
      id: r.id,
      bundle_id: r.bundle_id,
      slug: r.slug,
      kind: r.kind,
      title: r.title,
      subject: r.subject,
      exam_board: r.exam_board,
      paper_label: r.paper_label,
      notes: r.notes,
      sort_order: r.sort_order,
      product_key: r.product_key,
      coming_soon: r.coming_soon,
    })) as BundleItemRow[];
  });

/** One configured subject inside a bundle. */
const bundleVariantSchema = z.object({
  productKey: z.string().min(1).max(120),
  boardStyle: z.string().min(1).max(64),
  tier: z.enum(["Foundation", "Higher"]).nullable().optional(),
  paperId: z.string().min(1).max(64),
});

const checkoutSchema = z.object({
  slug: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
  /** Buyer's per-subject board / tier / paper configuration. */
  variants: z.array(bundleVariantSchema).max(40).optional(),
});

function getSiteOrigin(referer: string | null) {
  return trustedSiteOrigin(referer);
}

/**
 * Admin complimentary access: grants a paid purchase row for a bundle without
 * charging. `assertAdmin` re-checks the role server-side, so this can never be
 * triggered by a normal signed-in user.
 */
export const claimBundleFree = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => checkoutSchema.parse(i))
  .handler(async ({ data, context }) => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: bundle, error: bErr } = await supabaseAdmin
      .from("bundles")
      .select("id, slug, title")
      .eq("slug", data.slug)
      .maybeSingle();
    if (bErr) return { error: bErr.message };
    if (!bundle) return { error: "Bundle not found." };

    const { data: existing } = await supabaseAdmin
      .from("purchases")
      .select("id")
      .eq("user_id", context.userId)
      .eq("bundle_id", bundle.id)
      .eq("status", "paid")
      .maybeSingle();
    if (existing) return { ok: true, purchaseId: existing.id, alreadyOwned: true };

    const { data: purchase, error: pErr } = await supabaseAdmin
      .from("purchases")
      .insert({
        user_id: context.userId,
        bundle_id: bundle.id,
        amount_pence: 0,
        status: "paid",
        paper_label: bundle.title,
        notes: `bundle:${bundle.slug} admin-complimentary`,
      })
      .select("id")
      .single();
    if (pErr || !purchase) return { error: pErr?.message ?? "Could not unlock bundle" };
    return { ok: true, purchaseId: purchase.id, alreadyOwned: false };
  });

export const createBundleCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => checkoutSchema.parse(i))
  .handler(async ({ data, context }) => {
    if (!canStartRevizoPaperCheckout()) return { error: REVIZO_PAPERS_COMING_SOON_MESSAGE };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: bundle, error: bErr } = await supabaseAdmin
      .from("bundles")
      .select(
        "id, slug, title, price_pence, stripe_price_id, coming_soon, visible, list_price_pence, sale_ends_at",
      )
      .eq("slug", data.slug)
      .maybeSingle();
    if (bErr) return { error: bErr.message };
    if (!bundle) return { error: "Bundle not found." };
    if ((bundle as any).coming_soon || (bundle as any).visible === false) {
      return { error: "This bundle is coming soon and can't be purchased yet." };
    }

    // Re-validate every configured subject server-side. The client's picker is
    // convenience only; an unavailable board/tier/paper combination must never
    // reach Stripe.
    const { validateSelection } = await import("@/lib/variants/variants.server");
    const validated: Array<{
      productKey: string;
      selection: ReturnType<typeof validateSelection>;
    }> = [];
    for (const v of data.variants ?? []) {
      const selection = validateSelection(v.productKey, {
        boardStyle: v.boardStyle,
        tier: v.tier ?? null,
        paperId: v.paperId,
      });
      if (!selection) {
        return {
          error: `That combination isn't available yet for ${v.productKey}. Please pick another paper.`,
        };
      }
      validated.push({ productKey: v.productKey, selection });
    }

    try {
      const stripeMode = resolveCheckoutEnv();
      const stripe = createStripeClient(stripeMode);

      // Resolve real price via lookup_key (stable across sandbox/live).
      const prices = await stripe.prices.list({ lookup_keys: [bundle.stripe_price_id], limit: 1 });
      const price = prices.data[0];
      if (!price || !price.active) {
        return { error: "This bundle is currently unavailable." };
      }

      // New Student Offer — 10% off a first bundle. Bundles already on a
      // limited sale are excluded server-side so discounts never stack.
      const { prepareWelcomeDiscount } = await import("@/lib/welcome-offer.server");
      const welcome = await prepareWelcomeDiscount({
        userId: context.userId as string,
        kind: "bundle",
        amountPence: price.unit_amount ?? bundle.price_pence,
        stripe,
        bundle: bundle as any,
      });

      const { data: purchase, error: pErr } = await supabaseAdmin
        .from("purchases")
        .insert({
          user_id: context.userId,
          bundle_id: bundle.id,
          amount_pence: welcome ? welcome.totalPence : (price.unit_amount ?? bundle.price_pence),
          status: "pending",
          paper_label: bundle.title,
          notes: `bundle:${bundle.slug}`,
        })
        .select("id")
        .single();
      if (pErr || !purchase) return { error: pErr?.message ?? "Could not create purchase record" };

      // Persist the exact configured version for every subject in the bundle so
      // downloads and generation later use the version that was bought.
      if (validated.length) {
        const { recordEntitlementVariant } = await import("@/lib/variants/variants.server");
        for (const v of validated) {
          await recordEntitlementVariant({
            selection: v.selection!,
            userId: context.userId as string,
            purchaseId: purchase.id,
            source: "bundle",
          });
        }
      }

      const request = getRequest();
      const origin = getSiteOrigin(request?.headers.get("referer") ?? null);

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{ price: price.id, quantity: 1 }],
        ...(welcome ? { discounts: [{ coupon: welcome.couponId }] } : {}),
        success_url: `${origin}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/bundles/${bundle.slug}?cancelled=1`,
        client_reference_id: purchase.id,
        metadata: {
          purchase_id: purchase.id,
          userId: context.userId,
          bundle_id: bundle.id,
          bundle_slug: bundle.slug,
          bundle_name: bundle.title,
          paper_label: bundle.title,
          // Stripe metadata values cap at 500 chars, so store a compact summary.
          bundle_variants: validated
            .map(
              (v) =>
                `${v.productKey}:${v.selection!.boardStyle}${v.selection!.tier ? `/${v.selection!.tier}` : ""}/${v.selection!.paperId}`,
            )
            .join(",")
            .slice(0, 480),
          ...(welcome
            ? {
                welcome_offer: welcome.kind,
                welcome_percent_off: String(welcome.percentOff),
                welcome_discount_pence: String(welcome.discountPence),
                welcome_subtotal_pence: String(price.unit_amount ?? bundle.price_pence),
              }
            : {}),
        },
        payment_intent_data: {
          description: bundle.title,
          metadata: { purchase_id: purchase.id, userId: context.userId, bundle_id: bundle.id },
        },
      });

      if (!session.url || !session.url.startsWith("https://checkout.stripe.com/")) {
        return { error: "Stripe did not return a valid checkout URL." };
      }

      await supabaseAdmin
        .from("purchases")
        .update({ stripe_session_id: session.id })
        .eq("id", purchase.id);

      return { url: session.url, purchaseId: purchase.id };
    } catch (e) {
      const msg = getStripeErrorMessage(e);
      console.error("[createBundleCheckout] stripe_error", msg);
      return { error: msg };
    }
  });
