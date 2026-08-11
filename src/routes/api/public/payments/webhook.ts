import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { verifyWebhook, type StripeEnv } from "@/lib/stripe.server";

let _supabase: any = null;
function getSupabase(): any {
  if (!_supabase) {
    _supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );
  }
  return _supabase;
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        const env: StripeEnv = rawEnv === "live" ? "live" : "sandbox";

        let event: { type: string; data: { object: any } };
        try {
          event = await verifyWebhook(request, env);
        } catch (e) {
          console.error("Webhook signature error:", (e as Error).message);
          return new Response(`Bad signature: ${(e as Error).message}`, { status: 400 });
        }

        try {
          const supabase = getSupabase();

          if (
            event.type === "checkout.session.completed" ||
            event.type === "checkout.session.async_payment_succeeded"
          ) {
            const session = event.data.object;
            const purchaseId = session?.metadata?.purchase_id || session?.client_reference_id;
            if (purchaseId) {
              // Grant access in the same write as the status, so a purchase
              // confirmed by webhook is never left locked.
              const nowISO = new Date().toISOString();
              await supabase
                .from("purchases")
                .update({
                  status: "paid",
                  stripe_session_id: session.id,
                  unlock_status: "unlocked",
                  access_granted_at: nowISO,
                  updated_at: nowISO,
                })
                .eq("id", purchaseId);
            }

          } else if (
            event.type === "checkout.session.expired" ||
            event.type === "checkout.session.async_payment_failed"
          ) {
            const session = event.data.object;
            const purchaseId = session?.metadata?.purchase_id || session?.client_reference_id;
            if (purchaseId) {
              await supabase.from("purchases").update({ status: "failed" }).eq("id", purchaseId);
            }
          } else {
            console.log("Unhandled payments event:", event.type);
          }

          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook handler error:", e);
          return new Response("Webhook handler error", { status: 500 });
        }
      },
    },
  },
});
