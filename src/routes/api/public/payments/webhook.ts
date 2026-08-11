import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { verifyWebhook, type StripeEnv } from "@/lib/stripe.server";
import { PASS_PLANS, isPassPlanKey, type PassPlanKey } from "@/lib/pass-plan";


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

/** Stripe price lookup key -> Revizo Pass tier. */
const PRICE_TO_PLAN: Record<string, PassPlanKey> = {
  revizo_pass_monthly: "revizo_pass",
  revizo_pass_silver_monthly: "revizo_pass_silver",
  revizo_pass_gold_monthly: "revizo_pass_gold",
};

/** Decides the tier from checkout metadata, falling back to the price. */
function resolvePlanKey(metaPlanKey: unknown, priceId: unknown): PassPlanKey {
  if (isPassPlanKey(metaPlanKey)) return metaPlanKey;
  if (typeof priceId === "string" && PRICE_TO_PLAN[priceId]) return PRICE_TO_PLAN[priceId];
  return "revizo_pass";
}

/**
 * Keeps `pass_subject_selections` consistent with the tier that was just paid
 * for.
 *
 * - Unlimited tiers (Golden) need no selection, so stored rows are cleared.
 * - Subjects chosen during checkout are written on first activation.
 * - On a downgrade the member may hold more subjects than the new cap allows,
 *   so the excess is trimmed here. We keep the OLDEST choices, which are the
 *   ones they've been revising longest, and the picker lets them swap after.
 */
async function syncPassSubjects(
  supabase: any,
  userId: string,
  planKey: PassPlanKey,
  metaSubjects: unknown,
): Promise<void> {
  const cap = PASS_PLANS[planKey].subjectCap;

  // Never trim a grandfathered member: they were sold unlimited access.
  const { data: subRow } = await supabase
    .from("subscriptions")
    .select("legacy_all_access")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (subRow?.legacy_all_access === true) return;

  if (cap === null) {
    await supabase.from("pass_subject_selections").delete().eq("user_id", userId);
    return;
  }

  const { data: existing } = await supabase
    .from("pass_subject_selections")
    .select("product_key")
    .eq("user_id", userId)
    .order("selected_at", { ascending: true });
  const held: string[] = (existing ?? []).map((r: any) => r.product_key);

  // First activation: apply what they picked at checkout.
  if (!held.length && typeof metaSubjects === "string" && metaSubjects) {
    const chosen = metaSubjects.split(",").map((s) => s.trim()).filter(Boolean).slice(0, cap);
    if (chosen.length) {
      await supabase.from("pass_subject_selections").upsert(
        chosen.map((product_key) => ({ user_id: userId, product_key, plan_key: planKey })),
        { onConflict: "user_id,product_key" },
      );
    }
    return;
  }

  // Downgrade: drop the newest choices beyond the new cap.
  if (held.length > cap) {
    const excess = held.slice(cap);
    await supabase
      .from("pass_subject_selections")
      .delete()
      .eq("user_id", userId)
      .in("product_key", excess);
  }

  // Keep plan_key on the surviving rows accurate for support/reporting.
  await supabase
    .from("pass_subject_selections")
    .update({ plan_key: planKey })
    .eq("user_id", userId);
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

            // Which tier was bought. Trust our own checkout metadata first, then
            // fall back to the price lookup key so subscriptions created outside
            // our flow still land on the right tier.
            const planKey = resolvePlanKey(sub?.metadata?.plan_key, priceId);

            if (!userId) {
              console.error("[webhook] subscription without userId metadata:", sub?.id);
            } else {
              // NOTE: `legacy_all_access` is deliberately absent. Including it
              // would reset grandfathered members to the capped ladder on every
              // renewal. New rows pick up the column default (false).
              await supabase.from("subscriptions").upsert(
                {
                  user_id: userId,
                  plan_key: planKey,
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

              // Apply the subjects chosen at checkout, and enforce the cap when
              // a member moves down the ladder (e.g. Silver -> Pass).
              if (!deleted) {
                await syncPassSubjects(supabase, userId, planKey, sub?.metadata?.pass_subjects);
              }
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
