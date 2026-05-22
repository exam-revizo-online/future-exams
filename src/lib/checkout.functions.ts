import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import Stripe from "stripe";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({
  priceId: z.string().min(1).max(128),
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
    const { supabase, userId } = context;
    const stripeKey = process.env.STRIPE_SANDBOX_API_KEY || process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      throw new Error("Payments are not yet configured. Please contact support.");
    }
    const siteOrigin = process.env.SITE_URL
      || process.env.VITE_SITE_URL
      || "https://future-exams.lovable.app";

    // Record pending purchase first so the webhook can match it back.
    const { data: purchase, error: insErr } = await supabase
      .from("purchases")
      .insert({
        user_id: userId,
        amount_pence: data.pricePence,
        status: "pending",
        paper_label: data.paperLabel,
        notes: `${data.qualification} · ${data.subject} · ${data.board}`,
      })
      .select("id")
      .single();
    if (insErr || !purchase) throw new Error(insErr?.message ?? "Could not create purchase record");

    const stripe = new Stripe(stripeKey, { apiVersion: "2024-06-20" as Stripe.LatestApiVersion });
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: data.priceId, quantity: 1 }],
      success_url: `${siteOrigin}/thank-you?purchase=${purchase.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteOrigin}/predicted?cancelled=1`,
      client_reference_id: purchase.id,
      metadata: {
        purchase_id: purchase.id,
        user_id: userId,
        subject: data.subject,
        qualification: data.qualification,
        board: data.board,
        paper_label: data.paperLabel,
      },
      payment_intent_data: {
        metadata: {
          purchase_id: purchase.id,
          user_id: userId,
        },
      },
    });

    // Save session id so webhook can verify
    await supabase
      .from("purchases")
      .update({ stripe_session_id: session.id })
      .eq("id", purchase.id);

    return { url: session.url, purchaseId: purchase.id };
  });
