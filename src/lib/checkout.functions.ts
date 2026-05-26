import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createStripeClient, type StripeEnv } from "@/lib/stripe.server";

const Input = z.object({
  priceId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  subject: z.string().min(1).max(160),
  qualification: z.string().min(1).max(64),
  board: z.string().min(1).max(64),
  pricePence: z.number().int().positive().max(100000),
  paperLabel: z.string().min(1).max(200),
});

export const createPredictedPaperCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => Input.parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    // Server-decided environment: ignore any client-provided env flag.
    const env: StripeEnv = process.env.STRIPE_LIVE_API_KEY ? "live" : "sandbox";
    const stripe = createStripeClient(env);

    const siteOrigin =
      process.env.SITE_URL ||
      process.env.VITE_SITE_URL ||
      "https://future-exams.lovable.app";

    // Resolve human-readable lookup_key → real Stripe price.
    const prices = await stripe.prices.list({ lookup_keys: [data.priceId], limit: 1 });
    if (!prices.data.length) {
      throw new Error(`Predicted paper price not found (lookup_key: ${data.priceId}). Please contact support.`);
    }
    const stripePrice = prices.data[0];

    // Get product name for dashboard description.
    const productId = typeof stripePrice.product === "string" ? stripePrice.product : stripePrice.product.id;
    const product = await stripe.products.retrieve(productId);
    const productDescription = product.name || data.paperLabel;

    // SECURITY: use Stripe-authoritative unit_amount, never trust client `pricePence`.
    const authoritativePence = stripePrice.unit_amount ?? data.pricePence;

    // Record pending purchase first.
    const { data: purchase, error: insErr } = await supabaseAdmin
      .from("purchases")
      .insert({
        user_id: userId,
        amount_pence: authoritativePence,
        status: "pending",
        paper_label: data.paperLabel,
        notes: `${data.qualification} · ${data.subject} · ${data.board}`,
      })
      .select("id")
      .single();
    if (insErr || !purchase) throw new Error(insErr?.message ?? "Could not create purchase record");

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: stripePrice.id, quantity: 1 }],
      success_url: `${siteOrigin}/thank-you?purchase=${purchase.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteOrigin}/predicted?cancelled=1`,
      client_reference_id: purchase.id,
      metadata: {
        purchase_id: purchase.id,
        userId,
        subject: data.subject,
        qualification: data.qualification,
        board: data.board,
        paper_label: data.paperLabel,
      },
      payment_intent_data: {
        description: productDescription,
        metadata: { purchase_id: purchase.id, userId },
      },
    });

    await supabaseAdmin
      .from("purchases")
      .update({ stripe_session_id: session.id })
      .eq("id", purchase.id);

    return { url: session.url, purchaseId: purchase.id };
  });
