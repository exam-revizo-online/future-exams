// Order reconciliation: pending checkouts must never sit on "Confirming
// payment" forever. Stripe checkout sessions expire after ~24h; if we missed
// the webhook (or it was never delivered) we resolve the truth from Stripe
// itself and write a final status.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

export const reconcileMyPendingPurchases = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { createStripeClient, resolveCheckoutEnv } = await import("@/lib/stripe.server");

    const { data: pending, error } = await supabaseAdmin
      .from("purchases")
      .select("id, stripe_session_id, created_at")
      .eq("user_id", context.userId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    if (!pending?.length) return { checked: 0, paid: 0, expired: 0 };

    let stripe: ReturnType<typeof createStripeClient> | null = null;
    try { stripe = createStripeClient(resolveCheckoutEnv()); } catch { stripe = null; }

    let paid = 0, expired = 0;
    for (const p of pending) {
      const ageMs = Date.now() - new Date(p.created_at as string).getTime();
      let nextStatus: "paid" | "expired" | null = null;

      if (stripe && p.stripe_session_id) {
        try {
          const session = await stripe.checkout.sessions.retrieve(p.stripe_session_id as string);
          if (session.payment_status && session.payment_status !== "unpaid") nextStatus = "paid";
          else if (session.status === "expired") nextStatus = "expired";
        } catch {
          // Unknown session (e.g. created in the other Stripe environment).
          if (ageMs > 24 * 3_600_000) nextStatus = "expired";
        }
      } else if (ageMs > 24 * 3_600_000) {
        nextStatus = "expired";
      }

      if (!nextStatus) continue;
      const patch: Record<string, unknown> = {
        status: nextStatus,
        updated_at: new Date().toISOString(),
      };
      if (nextStatus === "paid") {
        patch.unlock_status = "unlocked";
        patch.access_granted_at = new Date().toISOString();
      } else {
        patch.unlock_status = "expired";
      }
      await supabaseAdmin.from("purchases").update(patch).eq("id", p.id);
      if (nextStatus === "paid") paid++; else expired++;
    }

    return { checked: pending.length, paid, expired };
  });
