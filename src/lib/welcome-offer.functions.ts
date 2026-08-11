/**
 * New Student Offer — client-callable server functions.
 *
 * These only *report* what the server already decided. The discount itself is
 * attached to the Stripe session inside the checkout functions, so nothing here
 * can be used to obtain a cheaper price.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import {
  INELIGIBLE_STATE,
  isWelcomeCode,
  welcomeDiscountPence,
  welcomeTotalPence,
  type WelcomeDiscountType,
  type WelcomeOfferState,
} from "@/lib/welcome-offer";

/** Authoritative offer state for the signed-in student. */
export const getMyWelcomeOffer = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<WelcomeOfferState> => {
    const { resolveWelcomeOffer } = await import("@/lib/welcome-offer.server");
    try {
      return await resolveWelcomeOffer(context.userId as string);
    } catch (e) {
      console.error("[getMyWelcomeOffer]", (e as Error).message);
      return INELIGIBLE_STATE;
    }
  });

const quoteSchema = z.object({
  kind: z.enum(["paper", "bundle"]),
  amountPence: z.number().int().min(0).max(1_000_000),
  /** Bundle slug, required when kind is "bundle". */
  slug: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/).optional(),
  /** Optional promo code the student typed. Never grants eligibility on its own. */
  code: z.string().max(40).optional(),
});

export interface WelcomeQuote {
  applies: boolean;
  status: WelcomeOfferState["status"];
  kind: WelcomeDiscountType;
  percentOff: number;
  subtotalPence: number;
  discountPence: number;
  totalPence: number;
  expiresAt: string | null;
  /** Why the offer isn't applied, when it isn't. */
  reason: string | null;
}

/**
 * Server-priced quote for a product the student is looking at. The checkout
 * function recomputes this independently, so the shown total and the Stripe
 * charge always match.
 */
export const quoteWelcomeOffer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => quoteSchema.parse(i))
  .handler(async ({ data, context }): Promise<WelcomeQuote> => {
    const { resolveWelcomeOffer, bundleQualifies } = await import("@/lib/welcome-offer.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const base: WelcomeQuote = {
      applies: false,
      status: "ineligible",
      kind: data.kind,
      percentOff: 0,
      subtotalPence: data.amountPence,
      discountPence: 0,
      totalPence: data.amountPence,
      expiresAt: null,
      reason: null,
    };

    if (data.code && !isWelcomeCode(data.code)) {
      return { ...base, reason: "That code isn't recognised." };
    }

    const state = await resolveWelcomeOffer(context.userId as string);
    base.status = state.status;
    base.expiresAt = state.expiresAt;

    if (state.status === "used") {
      return { ...base, reason: "Your welcome offer has already been used." };
    }
    if (state.status === "expired") {
      return { ...base, reason: "WELCOME OFFER EXPIRED" };
    }
    if (state.status !== "available") {
      return {
        ...base,
        reason: "The New Student Offer is for new Revizo accounts on their first purchase.",
      };
    }

    if (data.kind === "bundle") {
      if (!data.slug) return { ...base, reason: "Bundle not specified." };
      const { data: bundle } = await supabaseAdmin
        .from("bundles")
        .select("slug, list_price_pence, sale_ends_at")
        .eq("slug", data.slug)
        .maybeSingle();
      if (!bundle) return { ...base, reason: "Bundle not found." };
      if (!bundleQualifies(bundle as any)) {
        return {
          ...base,
          reason: "This bundle is already on a limited sale price, so offers don't stack.",
        };
      }
    }

    const percentOff = data.kind === "paper" ? state.paperPercent : state.bundlePercent;
    return {
      ...base,
      applies: true,
      percentOff,
      discountPence: welcomeDiscountPence(data.amountPence, data.kind),
      totalPence: welcomeTotalPence(data.amountPence, data.kind),
      reason: null,
    };
  });

/** Unlocked subject revision checklists (the welcome bonus) with real topics. */
export const listMyRevisionChecklists = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({
      context,
    }): Promise<Array<{ subject: string; topics: string[] }>> => {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: items } = await supabaseAdmin
        .from("saved_items")
        .select("item_key")
        .eq("user_id", context.userId)
        .eq("item_type", "revision_checklist");
      const subjects = Array.from(
        new Set((items ?? []).map((r: { item_key: string }) => r.item_key)),
      );
      if (!subjects.length) return [];

      const { data: topics } = await supabaseAdmin
        .from("topic_catalogue")
        .select("subject, topic, sort_order")
        .in("subject", subjects)
        .order("sort_order", { ascending: true });

      const grouped = new Map<string, string[]>();
      for (const row of (topics ?? []) as Array<{ subject: string; topic: string }>) {
        const list = grouped.get(row.subject) ?? [];
        list.push(row.topic);
        grouped.set(row.subject, list);
      }
      return subjects
        .filter((s) => (grouped.get(s) ?? []).length > 0)
        .map((subject) => ({ subject, topics: grouped.get(subject) ?? [] }));
    },
  );
