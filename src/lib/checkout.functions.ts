import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createStripeClient, getStripeErrorMessage, type StripeEnv } from "@/lib/stripe.server";

const PRODUCT_PRICE_MAP = {
  predicted_gcse_maths_aqa: "price_1TaDR071sGl4pt6BnCzspDWy",
  predicted_gcse_chem_ocr: "price_1TaDQz71sGl4pt6BGGUASSKR",
  predicted_gcse_engli_aqa: "price_1TaDQz71sGl4pt6BwG3oqgE9",
  predicted_gcse_combsci_edx: "price_1TaDQy71sGl4pt6BHaTfU5zY",
  predicted_alevel_bio_edx: "price_1TaDQx71sGl4pt6Bg0wtqnUQ",
  predicted_alevel_phys_aqa: "price_1TaDQx71sGl4pt6B4DEuDmtk",
  predicted_alevel_psych_aqa: "price_1TaDQw71sGl4pt6BGJgw2u20",
  predicted_alevel_econ_edx: "price_1TaDQv71sGl4pt6B38AYOfKk",
};

const inputSchema = z.object({
  productKey: z.string().min(1).max(64).regex(/^[a-z0-9_]+$/),
  paperLabel: z.string().min(1).max(200),
});

function getTokenStatus(token: string | undefined) {
  if (!token) return "missing";
  if (token.startsWith("pk_test_")) return "pk_test";
  if (token.startsWith("pk_live_")) return "pk_live";
  return "invalid";
}

function getStripeEnvironment(token: string): StripeEnv {
  if (token.startsWith("pk_test_")) return "sandbox";
  if (token.startsWith("pk_live_")) return "live";
  throw new Error("Payments client token is invalid for this environment.");
}

function getSiteOrigin() {
  return process.env.SITE_URL || process.env.VITE_SITE_URL || "https://future-exams.lovable.app";
}

export const createPredictedPaperCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const priceId = (PRODUCT_PRICE_MAP as Record<string, string>)[data.productKey];
    const clientToken = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;
    const tokenStatus = getTokenStatus(clientToken);

    console.log("[createPredictedPaperCheckout] selected_product_name", data.paperLabel);
    console.log("[createPredictedPaperCheckout] selected_price_id", priceId ?? "missing");
    console.log("[createPredictedPaperCheckout] payment_client_token_status", tokenStatus);

    if (!priceId) {
      return { error: "Unknown product. Please contact support." };
    }

    if (!clientToken) {
      return { error: "Payments client token is not configured for this environment." };
    }

    try {
      const stripeMode = getStripeEnvironment(clientToken);
      console.log("[createPredictedPaperCheckout] stripe_mode", stripeMode);

      const stripe = createStripeClient(stripeMode);
      const stripePrice = await stripe.prices.retrieve(priceId);

      if (!stripePrice.active) {
        return { error: "This product is currently unavailable." };
      }

      const productId = typeof stripePrice.product === "string" ? stripePrice.product : stripePrice.product.id;
      const product = await stripe.products.retrieve(productId);

      const { data: purchase, error: purchaseError } = await supabaseAdmin
        .from("purchases")
        .insert({
          user_id: context.userId,
          amount_pence: stripePrice.unit_amount ?? 0,
          status: "pending",
          paper_label: data.paperLabel,
          notes: data.productKey,
        })
        .select("id")
        .single();

      if (purchaseError || !purchase) {
        return { error: purchaseError?.message ?? "Could not create purchase record" };
      }

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{ price: stripePrice.id, quantity: 1 }],
        success_url: `${getSiteOrigin()}/thank-you?purchase=${purchase.id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${getSiteOrigin()}/predicted?cancelled=1`,
        client_reference_id: purchase.id,
        metadata: {
          purchase_id: purchase.id,
          userId: context.userId,
          product_key: data.productKey,
          paper_label: data.paperLabel,
        },
        payment_intent_data: {
          description: product.name || data.paperLabel,
          metadata: { purchase_id: purchase.id, userId: context.userId },
        },
      });

      console.log("[createPredictedPaperCheckout] returned_session_url", session.url ?? "missing");

      if (!session.url || !session.url.startsWith("https://checkout.stripe.com/")) {
        return { error: "Stripe did not return a valid checkout URL." };
      }

      const { error: updateError } = await supabaseAdmin
        .from("purchases")
        .update({ stripe_session_id: session.id })
        .eq("id", purchase.id);

      if (updateError) {
        return { error: updateError.message };
      }

      return {
        env: stripeMode,
        priceId,
        tokenStatus,
        purchaseId: purchase.id,
        url: session.url,
      };
    } catch (error) {
      const message = getStripeErrorMessage(error);
      console.error("[createPredictedPaperCheckout] stripe_error", message);
      return { error: message };
    }
  });
