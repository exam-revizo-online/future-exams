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

const Input = z.object({
  productKey: z.string().min(1).max(64).regex(/^[a-z0-9_]+$/),
  paperLabel: z.string().min(1).max(200),
});

function describeClientToken(token?: string): string {
  if (!token) return "missing";
  if (token.startsWith("pk_test_")) return "pk_test";
  if (token.startsWith("pk_live_")) return "pk_live";
  return "invalid";
}

function resolveStripeEnv(token: string): StripeEnv {
  if (token.startsWith("pk_test_")) return "sandbox";
  if (token.startsWith("pk_live_")) return "live";
  throw new Error(
    "Payments client token is invalid for this build. Expected a sandbox token in preview or a live token in production.",
  );
}

function isStripeCheckoutUrl(url: string): boolean {
  return /^https:\/\/checkout\.stripe\.com\//.test(url);
}

export const createPredictedPaperCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => Input.parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const priceId = PRODUCT_PRICE_MAP[data.productKey as keyof typeof PRODUCT_PRICE_MAP];
    const clientToken = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;
    const tokenStatus = describeClientToken(clientToken);

    console.log("[createPredictedPaperCheckout] selected_product=", data.paperLabel);
    console.log("[createPredictedPaperCheckout] selected_price_id=", priceId ?? "missing");
    console.log("[createPredictedPaperCheckout] payment_client_token_status=", tokenStatus);

    if (!priceId) {
      return { error: "Unknown product. Please contact support." };
    }

    if (!clientToken) {
      return { error: "Payments client token is not configured for this environment." };
    }

    try {
      const env = resolveStripeEnv(clientToken);
      console.log("[createPredictedPaperCheckout] stripe_mode=", env);

      const stripe = createStripeClient(env);
      const siteOrigin = process.env.SITE_URL || process.env.VITE_SITE_URL || "https://future-exams.lovable.app";

      const stripePrice = await stripe.prices.retrieve(priceId);
      if (!stripePrice.active) {
        return { error: "This product is currently unavailable." };
      }

      const productId = typeof stripePrice.product === "string" ? stripePrice.product : stripePrice.product.id;
      const product = await stripe.products.retrieve(productId);
      const productDescription = product.name || data.paperLabel;
      const authoritativePence = stripePrice.unit_amount ?? 0;

      const { data: purchase, error: insertError } = await supabaseAdmin
        .from("purchases")
        .insert({
          user_id: userId,
          amount_pence: authoritativePence,
          status: "pending",
          paper_label: data.paperLabel,
          notes: data.productKey,
        })
        .select("id")
        .single();

      if (insertError || !purchase) {
        return { error: insertError?.message ?? "Could not create purchase record" };
      }

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{ price: stripePrice.id, quantity: 1 }],
        success_url: `${siteOrigin}/thank-you?purchase=${purchase.id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteOrigin}/predicted?cancelled=1`,
        client_reference_id: purchase.id,
        metadata: {
          purchase_id: purchase.id,
          userId,
          product_key: data.productKey,
          paper_label: data.paperLabel,
        },
        payment_intent_data: {
          description: productDescription,
          metadata: { purchase_id: purchase.id, userId },
        },
      });

      console.log("[createPredictedPaperCheckout] returned_session_url=", session.url ?? "missing");

      if (!session.url || !isStripeCheckoutUrl(session.url)) {
        return { error: "Stripe did not return a valid checkout URL." };
      }

      const updateResult = await supabaseAdmin
        .from("purchases")
        .update({ stripe_session_id: session.id })
        .eq("id", purchase.id);

      if (updateResult.error) {
        return { error: updateResult.error.message };
      }

      return { url: session.url, purchaseId: purchase.id, env, priceId, tokenStatus };
    } catch (error) {
      const message = getStripeErrorMessage(error);
      console.error("[createPredictedPaperCheckout] stripe_error=", message);
      return { error: message };
    }
  });
