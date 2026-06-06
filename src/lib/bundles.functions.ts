import * as React from "react";
import { render } from "@react-email/components";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createStripeClient, getStripeErrorMessage, resolveCheckoutEnv, type StripeEnv } from "@/lib/stripe.server";
import { PurchaseConfirmationEmail } from "@/lib/email-templates/purchase-confirmation";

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
};

export const listBundles = createServerFn({ method: "GET" }).handler(async (): Promise<BundleRow[]> => {
  const { data, error } = await supabaseAdmin
    .from("bundles")
    .select("id, slug, title, short_description, long_description, who_for, price_pence, stripe_price_id, included_items, badge, sort_order")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as BundleRow[];
});

const slugSchema = z.object({ slug: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/) });

export const getBundleBySlug = createServerFn({ method: "GET" })
  .inputValidator((i: unknown) => slugSchema.parse(i))
  .handler(async ({ data }): Promise<BundleRow | null> => {
    const { data: row, error } = await supabaseAdmin
      .from("bundles")
      .select("id, slug, title, short_description, long_description, who_for, price_pence, stripe_price_id, included_items, badge, sort_order")
      .eq("slug", data.slug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (row as BundleRow | null) ?? null;
  });

const checkoutSchema = z.object({
  slug: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/),
  checkoutEnv: z.enum(["sandbox", "live"]),
});

function isRealStripePriceId(id: string) {
  return /^price_[A-Za-z0-9]{14,}$/.test(id);
}

function getSiteOrigin(referer: string | null) {
  if (referer) {
    try { return new URL(referer).origin; } catch { /* ignore */ }
  }
  return process.env.SITE_URL || process.env.VITE_SITE_URL || `https://${ROOT_DOMAIN}`;
}

export const createBundleCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => checkoutSchema.parse(i))
  .handler(async ({ data, context }) => {
    const { data: bundle, error: bErr } = await supabaseAdmin
      .from("bundles")
      .select("id, slug, title, price_pence, stripe_price_id")
      .eq("slug", data.slug)
      .maybeSingle();
    if (bErr) return { error: bErr.message };
    if (!bundle) return { error: "Bundle not found." };

    // Placeholder price IDs (e.g. "price_gcse_maths_bundle") aren't real Stripe IDs yet.
    if (!isRealStripePriceId(bundle.stripe_price_id)) {
      return {
        error: "This bundle's checkout is being finalised. Stripe price IDs will be wired up shortly — please check back soon.",
      };
    }

    try {
      const stripe = createStripeClient(data.checkoutEnv);
      const price = await stripe.prices.retrieve(bundle.stripe_price_id);
      if (!price.active) return { error: "This bundle is currently unavailable." };

      const { data: purchase, error: pErr } = await supabaseAdmin
        .from("purchases")
        .insert({
          user_id: context.userId,
          bundle_id: bundle.id,
          amount_pence: price.unit_amount ?? bundle.price_pence,
          status: "pending",
          paper_label: bundle.title,
          notes: `bundle:${bundle.slug}`,
        })
        .select("id")
        .single();
      if (pErr || !purchase) return { error: pErr?.message ?? "Could not create purchase record" };

      const request = getRequest();
      const origin = getSiteOrigin(request?.headers.get("referer") ?? null);

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{ price: price.id, quantity: 1 }],
        success_url: `${origin}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/bundles/${bundle.slug}?cancelled=1`,
        client_reference_id: purchase.id,
        metadata: {
          purchase_id: purchase.id,
          userId: context.userId,
          bundle_slug: bundle.slug,
          paper_label: bundle.title,
        },
        payment_intent_data: {
          description: bundle.title,
          metadata: { purchase_id: purchase.id, userId: context.userId },
        },
      });

      if (!session.url || !session.url.startsWith("https://checkout.stripe.com/")) {
        return { error: "Stripe did not return a valid checkout URL." };
      }

      await supabaseAdmin.from("purchases").update({ stripe_session_id: session.id }).eq("id", purchase.id);

      return { url: session.url, purchaseId: purchase.id };
    } catch (e) {
      const msg = getStripeErrorMessage(e);
      console.error("[createBundleCheckout] stripe_error", msg);
      return { error: msg };
    }
  });
