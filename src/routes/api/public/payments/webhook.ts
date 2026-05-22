import { createFileRoute } from "@tanstack/react-router";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const stripeKey = process.env.STRIPE_SANDBOX_API_KEY || process.env.STRIPE_SECRET_KEY;
        const whSecret = process.env.PAYMENTS_SANDBOX_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
        if (!stripeKey || !whSecret) {
          return new Response("Webhook not configured", { status: 500 });
        }

        const sig = request.headers.get("stripe-signature");
        const body = await request.text();
        if (!sig) return new Response("Missing signature", { status: 400 });

        const stripe = new Stripe(stripeKey, { apiVersion: "2024-06-20" as Stripe.LatestApiVersion });
        let event: Stripe.Event;
        try {
          event = stripe.webhooks.constructEvent(body, sig, whSecret);
        } catch (err) {
          return new Response(`Bad signature: ${(err as Error).message}`, { status: 400 });
        }

        const supabase = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!,
        );

        if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
          const session = event.data.object as Stripe.Checkout.Session;
          const purchaseId = session.metadata?.purchase_id || session.client_reference_id;
          if (purchaseId) {
            await supabase.from("purchases").update({
              status: "paid",
              stripe_session_id: session.id,
            }).eq("id", purchaseId);
          }
        } else if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
          const session = event.data.object as Stripe.Checkout.Session;
          const purchaseId = session.metadata?.purchase_id || session.client_reference_id;
          if (purchaseId) {
            await supabase.from("purchases").update({ status: "failed" }).eq("id", purchaseId);
          }
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});
