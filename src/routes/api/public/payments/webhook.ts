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

          if (event.type.startsWith("customer.subscription.")) {
            // Revizo Pass lifecycle. Subscription events NEVER touch one-time
            // purchases, so permanent ownership survives any cancellation.
            const sub = event.data.object;
            const userId = sub?.metadata?.userId;
            const item = sub?.items?.data?.[0];
            const priceId = item?.price?.lookup_key || item?.price?.metadata?.lovable_external_id || item?.price?.id;
            const periodStart = item?.current_period_start ?? sub?.current_period_start;
            const periodEnd = item?.current_period_end ?? sub?.current_period_end;
            const deleted = event.type === "customer.subscription.deleted";

            if (!userId) {
              console.error("[webhook] subscription without userId metadata:", sub?.id);
            } else {
              await supabase.from("subscriptions").upsert(
                {
                  user_id: userId,
                  plan_key: "revizo_pass",
                  stripe_subscription_id: sub.id,
                  stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer?.id,
                  price_id: priceId ?? null,
                  status: deleted ? "canceled" : sub.status,
                  current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
                  current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
                  cancel_at_period_end: deleted ? true : !!sub.cancel_at_period_end,
                  environment: env,
                  updated_at: new Date().toISOString(),
                },
                { onConflict: "stripe_subscription_id" },
              );
            }
          } else if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
            // Renewal / dunning: keep status and period end in sync.
            const invoice = event.data.object;
            const subscriptionId =
              typeof invoice?.subscription === "string" ? invoice.subscription : invoice?.subscription?.id;
            const line = invoice?.lines?.data?.[0];
            const periodEnd = line?.period?.end;
            if (subscriptionId) {
              await supabase
                .from("subscriptions")
                .update({
                  status: event.type === "invoice.paid" ? "active" : "past_due",
                  ...(periodEnd ? { current_period_end: new Date(periodEnd * 1000).toISOString() } : {}),
                  updated_at: new Date().toISOString(),
                })
                .eq("stripe_subscription_id", subscriptionId);
            }
          } else if (
            event.type === "checkout.session.completed" ||
            event.type === "checkout.session.async_payment_succeeded"
          ) {
            const session = event.data.object;
            // Subscription checkouts are handled by customer.subscription.*.
            if (session?.mode !== "subscription") {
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
            }
          } else if (
            event.type === "checkout.session.expired" ||
            event.type === "checkout.session.async_payment_failed"
          ) {
            const session = event.data.object;
            if (session?.mode !== "subscription") {
              const purchaseId = session?.metadata?.purchase_id || session?.client_reference_id;
              if (purchaseId) {
                await supabase.from("purchases").update({ status: "failed" }).eq("id", purchaseId);
              }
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
