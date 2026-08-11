/**
 * Revizo Pass — £4.99/month subscription.
 *
 * Access is granted by Stripe webhooks writing to `public.subscriptions`, never
 * by the browser. Permanent purchases are untouched by anything in this file.
 */
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { createStripeClient, getStripeErrorMessage, resolveCheckoutEnv } from "@/lib/stripe.server";
import { REVIZO_PASS_PRICE_ID } from "@/lib/pass-plan";

function siteOrigin(): string {
  const referer = getRequest()?.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).origin;
    } catch {
      /* fall through */
    }
  }
  return process.env.SITE_URL || process.env.VITE_SITE_URL || "https://examrevizo.online";
}

/** Reuse a Stripe customer keyed by our user id so portal lookups always work. */
async function resolveCustomer(
  stripe: ReturnType<typeof createStripeClient>,
  opts: { userId: string; email?: string | null },
): Promise<string> {
  if (!/^[a-zA-Z0-9_-]+$/.test(opts.userId)) throw new Error("Invalid user id");
  const found = await stripe.customers.search({
    query: `metadata['userId']:'${opts.userId}'`,
    limit: 1,
  });
  if (found.data.length) return found.data[0].id;

  if (opts.email) {
    const existing = await stripe.customers.list({ email: opts.email, limit: 1 });
    if (existing.data.length) {
      const customer = existing.data[0];
      if (customer.metadata?.userId !== opts.userId) {
        await stripe.customers.update(customer.id, {
          metadata: { ...customer.metadata, userId: opts.userId },
        });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(opts.email ? { email: opts.email } : {}),
    metadata: { userId: opts.userId },
  });
  return created.id;
}

export type PassCheckoutResult = { url: string } | { error: string };

export const createPassCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PassCheckoutResult> => {
    const userId = context.userId as string;
    const { resolveEntitlements } = await import("@/lib/entitlements.server");
    const state = await resolveEntitlements(userId);
    if (state.isAdmin) return { error: "Admins already have full access, no subscription needed." };
    if (state.pass.active) return { error: "Your Revizo Pass is already active." };

    const env = resolveCheckoutEnv();
    try {
      const stripe = createStripeClient(env);
      const prices = await stripe.prices.list({ lookup_keys: [REVIZO_PASS_PRICE_ID], limit: 1 });
      if (!prices.data.length) return { error: "Revizo Pass isn't configured for this environment yet." };
      const price = prices.data[0];

      const email = (context.claims as { email?: string | null } | undefined)?.email ?? null;
      const customer = await resolveCustomer(stripe, { userId, email });
      const origin = siteOrigin();

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer,
        line_items: [{ price: price.id, quantity: 1 }],
        success_url: `${origin}/dashboard?pass=active`,
        cancel_url: `${origin}/predicted?pass=cancelled`,
        client_reference_id: userId,
        metadata: { userId, plan_key: "revizo_pass" },
        subscription_data: { metadata: { userId, plan_key: "revizo_pass" } },
      });

      if (!session.url) return { error: "Stripe did not return a checkout URL." };
      return { url: session.url };
    } catch (error) {
      const message = getStripeErrorMessage(error);
      console.error("[createPassCheckout] stripe_error", message);
      return { error: message };
    }
  });

export type PassPortalResult = { url: string } | { error: string };

/** Opens Stripe's billing portal so members can update or cancel the Pass. */
export const createPassPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PassPortalResult> => {
    const userId = context.userId as string;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const env = resolveCheckoutEnv();
    try {
      const stripe = createStripeClient(env);
      const customer =
        (row as { stripe_customer_id: string | null } | null)?.stripe_customer_id ??
        (await resolveCustomer(stripe, {
          userId,
          email: (context.claims as { email?: string | null } | undefined)?.email ?? null,
        }));
      const portal = await stripe.billingPortal.sessions.create({
        customer,
        return_url: `${siteOrigin()}/dashboard`,
      });
      return { url: portal.url };
    } catch (error) {
      const message = getStripeErrorMessage(error);
      console.error("[createPassPortalSession] stripe_error", message);
      return { error: message };
    }
  });
