import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createStripeClient, getStripeErrorMessage, type StripeEnv } from "@/lib/stripe.server";

/**
 * SECURITY: server-controlled product → Stripe Price ID map.
 * The frontend only sends a safe `productKey` slug. Amounts, currency
 * and the actual Stripe Price ID are decided server-side — the browser
 * cannot pick an arbitrary price or amount.
 */
const PRODUCT_PRICE_MAP: Record<string, string> = {
  predicted_gcse_maths_aqa: "price_1TZiPXGAumWtyUPNNaxTq9pK",
  predicted_gcse_chem_ocr: "price_1TZiPYGAumWtyUPNFfQW7PqQ",
  predicted_gcse_engli_aqa: "price_1TZiPZGAumWtyUPNsJDryMjF",
  predicted_gcse_combsci_edx: "price_1TZiPaGAumWtyUPNOH5KNvED",
  predicted_alevel_bio_edx: "price_1TZiPWGAumWtyUPNlqLzo42y",
  predicted_alevel_phys_aqa: "price_1TZiPWGAumWtyUPNxTPuBKdB",
  predicted_alevel_psych_aqa: "price_1TZiPXGAumWtyUPNy97dbnKk",
  predicted_alevel_econ_edx: "price_1TZiPaGAumWtyUPN44r7V0eT",
};

const Input = z.object({
  productKey: z.string().min(1).max(64).regex(/^[a-z0-9_]+$/),
  paperLabel: z.string().min(1).max(200),
});

export const createPredictedPaperCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => Input.parse(input))
  .handler(async ({ data, context }) => {
    try {
      const { userId } = context;

      const priceId = PRODUCT_PRICE_MAP[data.productKey];
      if (!priceId) {
        return { error: "Unknown product. Please contact support." };
      }

      const clientToken = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;
      if (!clientToken) {
        return { error: "Payments client token is not configured for this environment." };
      }

      const env: StripeEnv = clientToken.startsWith("pk_live_") ? "live" : "sandbox";
      const stripe = createStripeClient(env);

      const siteOrigin =
        process.env.SITE_URL ||
        process.env.VITE_SITE_URL ||
        "https://future-exams.lovable.app";

      const stripePrice = await stripe.prices.retrieve(priceId);
      if (!stripePrice.active) {
        return { error: "This product is currently unavailable." };
      }

      const productId =
        typeof stripePrice.product === "string" ? stripePrice.product : stripePrice.product.id;
      const product = await stripe.products.retrieve(productId);
      const productDescription = product.name || data.paperLabel;

      const authoritativePence = stripePrice.unit_amount ?? 0;

      const { data: purchase, error: insErr } = await supabaseAdmin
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
      if (insErr || !purchase) {
        return { error: insErr?.message ?? "Could not create purchase record" };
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

      if (!session.url) {
        return { error: "Stripe did not return a checkout URL." };
      }

      const updateResult = await supabaseAdmin
        .from("purchases")
        .update({ stripe_session_id: session.id })
        .eq("id", purchase.id);

      if (updateResult.error) {
        return { error: updateResult.error.message };
      }

      return { url: session.url, purchaseId: purchase.id };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });
