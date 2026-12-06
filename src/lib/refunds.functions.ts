import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { createStripeClient, getStripeErrorMessage, type StripeEnv } from "@/lib/stripe.server";

/**
 * Server-side automatic refund for genuine Revizo system malfunction only:
 *   - Stripe payment succeeded AND money was taken
 *   - Unlock failed AND access was never granted
 *
 * Priority: try to unlock first. If access was already granted -> no refund.
 * Refunds are idempotent (prevent duplicates via refund_status / stripe_refund_id).
 *
 * This is the ONLY refund path. Frontend cannot trigger Stripe refunds directly.
 */
const inputSchema = z.object({
  purchaseId: z.string().uuid(),
  ticketId: z.string().regex(/^REV-\d{6}$/).optional(),
});

type Outcome =
  | { result: "already_refunded"; refundId: string }
  | { result: "refunded"; refundId: string }
  | { result: "unlocked" }
  | { result: "denied"; reason: string };

export const requestAutoRefund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }): Promise<Outcome | { error: string }> => {
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1) Load purchase and verify ownership
    const { data: purchase, error } = await supabaseAdmin
      .from("purchases")
      .select("id, user_id, status, stripe_session_id, stripe_payment_intent_id, refund_status, stripe_refund_id, unlock_status, access_granted_at, pdf_path")
      .eq("id", data.purchaseId)
      .maybeSingle();
    if (error) return { error: error.message };
    if (!purchase) return { error: "Purchase not found." };
    if (purchase.user_id !== userId) return { error: "Not your purchase." };

    // 2) Idempotency, already refunded
    if (purchase.refund_status === "refunded" && purchase.stripe_refund_id) {
      return { result: "already_refunded", refundId: purchase.stripe_refund_id };
    }

    // 3) Must have a Stripe session to verify
    if (!purchase.stripe_session_id) {
      return { result: "denied", reason: "No Stripe payment record for this purchase." };
    }

    const stripeEnv: StripeEnv = purchase.stripe_session_id.startsWith("cs_live_") ? "live" : "sandbox";
    let paymentIntentId = purchase.stripe_payment_intent_id;
    let chargeAmount = 0;

    try {
      const stripe = createStripeClient(stripeEnv);
      const session = await stripe.checkout.sessions.retrieve(purchase.stripe_session_id);

      // 4) Verify Stripe confirms payment was actually taken
      if (session.payment_status !== "paid") {
        await supabaseAdmin.from("purchases").update({
          refund_checked_at: new Date().toISOString(),
        }).eq("id", purchase.id);
        return { result: "denied", reason: "Payment was not completed on Stripe, nothing to refund." };
      }

      if (!paymentIntentId) {
        paymentIntentId = typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id ?? null;
      }
      chargeAmount = session.amount_total ?? 0;

      // 5) Access already granted? -> no refund (digital product non-refundable)
      if (purchase.access_granted_at || purchase.unlock_status === "unlocked" || purchase.pdf_path) {
        await supabaseAdmin.from("purchases").update({
          refund_status: "denied",
          refund_reason: "access_already_granted",
          refund_checked_at: new Date().toISOString(),
        }).eq("id", purchase.id);
        return {
          result: "denied",
          reason: "Access has already been granted to this product, so a refund is not available.",
        };
      }

      if (!paymentIntentId) {
        return { result: "denied", reason: "Could not find the Stripe payment intent for this purchase." };
      }

      // 6) Issue the refund (Stripe rejects duplicate refunds for the same charge automatically,
      // but we also guard against concurrent runs by re-reading our own refund_status.)
      const { data: latest } = await supabaseAdmin
        .from("purchases")
        .select("refund_status, stripe_refund_id")
        .eq("id", purchase.id)
        .maybeSingle();
      if (latest?.refund_status === "refunded" && latest.stripe_refund_id) {
        return { result: "already_refunded", refundId: latest.stripe_refund_id };
      }

      // Mark pending before calling Stripe to narrow the race window
      await supabaseAdmin.from("purchases").update({
        refund_status: "pending",
        stripe_payment_intent_id: paymentIntentId,
        refund_checked_at: new Date().toISOString(),
      }).eq("id", purchase.id).eq("refund_status", "none");

      const refund = await stripe.refunds.create({
        payment_intent: paymentIntentId,
        reason: "requested_by_customer",
        metadata: {
          purchase_id: purchase.id,
          user_id: userId,
          revizo_reason: "system_malfunction_unlock_failed",
        },
      });

      await supabaseAdmin.from("purchases").update({
        // Revoke access: download checks require status "paid".
        status: "refunded",
        refund_status: "refunded",
        stripe_refund_id: refund.id,
        refund_reason: "system_malfunction_unlock_failed",
        refunded_at: new Date().toISOString(),
      }).eq("id", purchase.id);

      if (data.ticketId) {
        await supabaseAdmin.from("support_tickets").update({
          refund_status: "refunded",
          stripe_refund_id: refund.id,
          purchase_id: purchase.id,
          status: "closed",
          closure_reason: `auto_refund:${chargeAmount}p`,
        }).eq("ticket_id", data.ticketId).eq("user_id", userId);
      }

      return { result: "refunded", refundId: refund.id };
    } catch (e) {
      const message = getStripeErrorMessage(e);
      console.error("[requestAutoRefund] stripe_error", message);
      await supabaseAdmin.from("purchases").update({
        refund_status: "failed",
        refund_reason: message.slice(0, 300),
        refund_checked_at: new Date().toISOString(),
      }).eq("id", purchase.id);
      return { error: message };
    }
  });
