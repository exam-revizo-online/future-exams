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
import { PASS_PLANS, getPassPlan, isPassPlanKey } from "@/lib/pass-plan";
import { canStartRetiredPassCheckout } from "@/lib/membership-plans";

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
  .inputValidator((data: { planKey?: string; subjects?: string[] } | undefined) => {
    if (!canStartRetiredPassCheckout(data?.planKey)) {
      throw new Error("Choose Revizo Basic or Revizo Premium. The other subscription plans are no longer available.");
    }
    return data ?? {};
  })
  .handler(async ({ data, context }): Promise<PassCheckoutResult> => {
    const userId = context.userId as string;
    const { resolveEntitlements } = await import("@/lib/entitlements.server");

    // Default to the base tier so older call sites keep working.
    const planKey = isPassPlanKey(data.planKey) ? data.planKey : "revizo_pass";
    const plan = PASS_PLANS[planKey];

    // Diamond is announced but not on sale. Refuse it server-side too, so a
    // crafted request can't reach Stripe.
    if (plan.comingSoon || !plan.priceLookupKey) {
      return { error: `${plan.label} isn't available yet. Join the waitlist and we'll email you at launch.` };
    }

    const state = await resolveEntitlements(userId);
    if (state.isAdmin) return { error: "Admins already have full access, no subscription needed." };
    if (state.pass.active) {
      if (state.pass.planKey === planKey) return { error: `Your ${plan.label} is already active.` };
      return {
        error: `You're already on ${getPassPlan(state.pass.planKey).label}. Use "Manage subscription" to switch tiers so you're not charged twice.`,
      };
    }

    // Validate any pre-chosen subjects against the tier cap before paying.
    const chosen = Array.from(new Set(data.subjects ?? []));
    if (plan.subjectCap !== null && chosen.length > plan.subjectCap) {
      return { error: `${plan.label} covers ${plan.subjectCap} subjects. Please choose ${plan.subjectCap}.` };
    }
    const { ALL_GCSE_PRODUCT_KEYS } = await import("@/lib/entitlements.server");
    if (chosen.some((k) => !ALL_GCSE_PRODUCT_KEYS.includes(k))) {
      return { error: "One of those subjects isn't available." };
    }

    const env = resolveCheckoutEnv();
    try {
      const stripe = createStripeClient(env);
      const prices = await stripe.prices.list({ lookup_keys: [plan.priceLookupKey], limit: 1 });
      if (!prices.data.length) return { error: `${plan.label} isn't configured for this environment yet.` };
      const price = prices.data[0];

      const email = (context.claims as { email?: string | null } | undefined)?.email ?? null;
      const customer = await resolveCustomer(stripe, { userId, email });
      const origin = siteOrigin();

      // Subjects ride along on metadata so the webhook can apply them the
      // moment the subscription becomes active.
      const meta: Record<string, string> = { userId, plan_key: planKey };
      if (chosen.length) meta.pass_subjects = chosen.join(",");

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer,
        line_items: [{ price: price.id, quantity: 1 }],
        success_url: `${origin}/dashboard?pass=active&plan=${planKey}`,
        cancel_url: `${origin}/predicted?pass=cancelled`,
        client_reference_id: userId,
        metadata: meta,
        subscription_data: { metadata: meta },
      });

      if (!session.url) return { error: "Stripe did not return a checkout URL." };
      return { url: session.url };
    } catch (error) {
      const message = getStripeErrorMessage(error);
      console.error("[createPassCheckout] stripe_error", message);
      return { error: message };
    }
  });

export type PassSubjectsResult = { selectedKeys: string[] } | { error: string };

/** Adds one subject to a capped member's Pass. */
export const addPassSubject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { productKey: string }) => {
    if (!data?.productKey || typeof data.productKey !== "string") {
      throw new Error("A subject is required.");
    }
    return data;
  })
  .handler(async ({ data, context }): Promise<PassSubjectsResult> => {
    const { claimPassSubject } = await import("@/lib/entitlements.server");
    const res = await claimPassSubject(context.userId as string, data.productKey);
    return res.ok ? { selectedKeys: res.selectedKeys } : { error: res.error };
  });

/** Replaces a capped member's whole subject list, e.g. on downgrade. */
export const setPassSubjectSelection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { productKeys: string[] }) => {
    if (!Array.isArray(data?.productKeys)) throw new Error("Subjects are required.");
    return data;
  })
  .handler(async ({ data, context }): Promise<PassSubjectsResult> => {
    const { setPassSubjects } = await import("@/lib/entitlements.server");
    const res = await setPassSubjects(context.userId as string, data.productKeys);
    return res.ok ? { selectedKeys: res.selectedKeys } : { error: res.error };
  });

export type WaitlistResult = { ok: true; alreadyJoined: boolean } | { error: string };

/**
 * Diamond launch waitlist. Public on purpose: people who aren't signed in
 * should still be able to ask to be told when it lands.
 */
export const joinPassWaitlist = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string; planKey?: string; source?: string }) => {
    const email = (data?.email ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(email) || email.length > 254) {
      throw new Error("Please enter a valid email address.");
    }
    return { ...data, email };
  })
  .handler(async ({ data }): Promise<WaitlistResult> => {
    const planKey = isPassPlanKey(data.planKey) ? data.planKey : "revizo_pass_diamond";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("pass_waitlist").insert({
      email: data.email,
      plan_key: planKey,
      source: data.source ?? null,
    });
    // Unique violation just means they already signed up.
    if (error) {
      if (error.code === "23505") return { ok: true, alreadyJoined: true };
      console.error("[joinPassWaitlist] insert_failed", error.message);
      return { error: "Could not join the waitlist. Please try again." };
    }
    return { ok: true, alreadyJoined: false };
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
