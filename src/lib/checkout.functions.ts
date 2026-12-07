import { trustedSiteOrigin } from "@/lib/site-origin";
import * as React from "react";
import { render } from "@react-email/components";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { createStripeClient, getStripeErrorMessage, resolveCheckoutEnv, type StripeEnv } from "@/lib/stripe.server";
import { canStartRevizoPaperCheckout, REVIZO_PAPERS_COMING_SOON_MESSAGE } from "@/lib/paper-availability";
import { PurchaseConfirmationEmail } from "@/lib/email-templates/purchase-confirmation";

const SITE_NAME = "Revizo";
const ROOT_DOMAIN = "examrevizo.online";
const SENDER_DOMAIN = "notify.examrevizo.online";
const FROM_ADDRESS = `${SITE_NAME} <noreply@${ROOT_DOMAIN}>`;

async function sendPurchaseConfirmationEmail(opts: {
  recipient: string;
  paperLabel: string;
  variant?: { boardStyle: string; tier: string | null; paperLabel: string } | null;
  accessType?: string;
  welcome?: { percentOff: number; discountPence: number; subtotalPence: number } | null;
  bonusChecklists?: string[];
}): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  try {
    const dashboardUrl = `https://${ROOT_DOMAIN}/dashboard`;
    const element = React.createElement(PurchaseConfirmationEmail, {
      recipient: opts.recipient,
      paperLabel: opts.paperLabel,
      downloadUrl: dashboardUrl,
      dashboardUrl,
      boardStyle: opts.variant?.boardStyle ?? null,
      tier: opts.variant?.tier ?? null,
      paperName: opts.variant?.paperLabel ?? null,
      accessType: opts.accessType ?? "Permanent — yours to keep",
      welcome: opts.welcome ?? null,
      bonusChecklists: opts.bonusChecklists ?? [],
    });

    const html = await render(element);
    const text = await render(element, { plainText: true });
    const messageId = crypto.randomUUID();

    await supabaseAdmin.from("email_send_log").insert({
      message_id: messageId,
      template_name: "purchase_confirmation",
      recipient_email: opts.recipient,
      status: "pending",
    });

    const { error } = await supabaseAdmin.rpc("enqueue_email", {
      queue_name: "transactional_emails",
      payload: {
        message_id: messageId,
        to: opts.recipient,
        from: FROM_ADDRESS,
        sender_domain: SENDER_DOMAIN,
        subject: "Revizo purchase confirmation",
        html,
        text,
        purpose: "transactional",
        label: "purchase_confirmation",
        queued_at: new Date().toISOString(),
      },
    });
    if (error) {
      console.error("[purchase_confirmation] enqueue_error", error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.error("[purchase_confirmation] render_error", (e as Error).message);
    return false;
  }
}

// Values may be either a concrete Stripe price id (starts with `price_`) or a
// `lookup_key` for the price. The checkout handler resolves lookup keys via
// `stripe.prices.list({ lookup_keys })` so newly-added products don't need a
// manual code change once their price id syncs from sandbox to live.
export const PRODUCT_PRICE_MAP: Record<StripeEnv, Partial<Record<string, string>>> = {
  sandbox: {
    predicted_gcse_maths_aqa: "price_1TaDR071sGl4pt6BnCzspDWy",
    predicted_gcse_chem_ocr: "price_1TaDQz71sGl4pt6BGGUASSKR",
    predicted_gcse_engli_aqa: "price_1TaDQz71sGl4pt6BwG3oqgE9",
    predicted_gcse_combsci_edx: "price_1TaDQy71sGl4pt6BHaTfU5zY",
    predicted_alevel_bio_edx: "price_1TaDQx71sGl4pt6Bg0wtqnUQ",
    predicted_alevel_phys_aqa: "price_1TaDQx71sGl4pt6B4DEuDmtk",
    predicted_alevel_psych_aqa: "price_1TaDQw71sGl4pt6BGJgw2u20",
    predicted_alevel_econ_edx: "price_1TaDQv71sGl4pt6B38AYOfKk",
    // New GCSE products (resolved via lookup_key).
    predicted_gcse_english_lang_aqa: "predicted_gcse_english_lang_aqa_price",
    predicted_gcse_biology_aqa: "predicted_gcse_biology_aqa_price",
    predicted_gcse_physics_aqa: "predicted_gcse_physics_aqa_price",
    predicted_gcse_geography_aqa: "predicted_gcse_geography_aqa_price",
    predicted_gcse_cs_ocr: "predicted_gcse_cs_ocr_price",
    predicted_gcse_history_aqa: "predicted_gcse_history_aqa_price",
    predicted_gcse_english_lit_aqa: "predicted_gcse_english_lit_aqa_price",
    predicted_gcse_rs_aqa: "predicted_gcse_rs_aqa_price",
    predicted_gcse_french_aqa: "predicted_gcse_french_aqa_price",
    predicted_gcse_spanish_aqa: "predicted_gcse_spanish_aqa_price",
    predicted_gcse_comb_sci_aqa: "predicted_gcse_comb_sci_aqa_price",
    predicted_gcse_business_aqa: "predicted_gcse_business_aqa_price",
    predicted_gcse_sociology_aqa: "predicted_gcse_sociology_aqa_price",
  },

  live: {
    predicted_gcse_maths_aqa: "price_1TZiPXGAumWtyUPNNaxTq9pK",
    predicted_gcse_chem_ocr: "price_1TZiPYGAumWtyUPNFfQW7PqQ",
    predicted_gcse_engli_aqa: "price_1TZiPZGAumWtyUPNsJDryMjF",
    predicted_gcse_combsci_edx: "price_1TZiPaGAumWtyUPNOH5KNvED",
    predicted_alevel_bio_edx: "price_1TZiPWGAumWtyUPNlqLzo42y",
    predicted_alevel_phys_aqa: "price_1TZiPWGAumWtyUPNxTPuBKdB",
    predicted_alevel_psych_aqa: "price_1TZiPXGAumWtyUPNy97dbnKk",
    predicted_alevel_econ_edx: "price_1TZiPaGAumWtyUPN44r7V0eT",
    // New GCSE products (resolved via lookup_key at checkout time).
    predicted_gcse_english_lang_aqa: "predicted_gcse_english_lang_aqa_price",
    predicted_gcse_biology_aqa: "predicted_gcse_biology_aqa_price",
    predicted_gcse_physics_aqa: "predicted_gcse_physics_aqa_price",
    predicted_gcse_geography_aqa: "predicted_gcse_geography_aqa_price",
    predicted_gcse_cs_ocr: "predicted_gcse_cs_ocr_price",
    predicted_gcse_history_aqa: "predicted_gcse_history_aqa_price",
    predicted_gcse_english_lit_aqa: "predicted_gcse_english_lit_aqa_price",
    predicted_gcse_rs_aqa: "predicted_gcse_rs_aqa_price",
    predicted_gcse_french_aqa: "predicted_gcse_french_aqa_price",
    predicted_gcse_spanish_aqa: "predicted_gcse_spanish_aqa_price",
    predicted_gcse_comb_sci_aqa: "predicted_gcse_comb_sci_aqa_price",
    predicted_gcse_business_aqa: "predicted_gcse_business_aqa_price",
    predicted_gcse_sociology_aqa: "predicted_gcse_sociology_aqa_price",
  },

};

async function resolvePrice(stripe: ReturnType<typeof createStripeClient>, keyOrId: string) {
  if (keyOrId.startsWith("price_")) {
    return await stripe.prices.retrieve(keyOrId);
  }
  const list = await stripe.prices.list({ lookup_keys: [keyOrId], limit: 1 });
  if (!list.data.length) throw new Error(`No Stripe price found for lookup key "${keyOrId}".`);
  return list.data[0];
}

const variantSchema = z
  .object({
    boardStyle: z.string().min(2).max(40).optional(),
    tier: z.string().min(4).max(20).optional(),
    paperId: z.string().min(1).max(40).optional(),
  })
  .optional();

const inputSchema = z.object({
  productKey: z.string().min(1).max(64).regex(/^[a-z0-9_]+$/),
  paperLabel: z.string().min(1).max(200),
  variant: variantSchema,
});


function getTokenStatus(token: string | undefined) {
  if (!token) return "missing";
  if (token.startsWith("pk_test_")) return "pk_test";
  if (token.startsWith("pk_live_")) return "pk_live";
  return "invalid";
}

function getConfiguredClientToken() {
  return process.env.VITE_PAYMENTS_CLIENT_TOKEN || process.env.STRIPE_PUBLISHABLE_KEY;
}

function getConfiguredClientTokenSource() {
  if (process.env.VITE_PAYMENTS_CLIENT_TOKEN) return "VITE_PAYMENTS_CLIENT_TOKEN";
  if (process.env.STRIPE_PUBLISHABLE_KEY) return "STRIPE_PUBLISHABLE_KEY";
  return "missing";
}

function describeTokenStatus(token: string | undefined, expectedEnv: StripeEnv) {
  const tokenStatus = getTokenStatus(token);
  const tokenEnv = tokenStatus === "pk_test" ? "sandbox" : tokenStatus === "pk_live" ? "live" : null;

  if (!tokenEnv) {
    return tokenStatus;
  }

  return tokenEnv === expectedEnv ? tokenStatus : `${tokenStatus}_mismatch_expected_${expectedEnv}`;
}

function getSiteOrigin(requestReferer: string | null) {
  return trustedSiteOrigin(requestReferer);
}

export const createPredictedPaperCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    if (!canStartRevizoPaperCheckout()) return { error: REVIZO_PAPERS_COMING_SOON_MESSAGE };
    // Never take money for a paper we can't deliver. The UI hides PE, but the
    // endpoint is callable directly, so the guard belongs here too.
    const { isPePaper, PE_UNAVAILABLE_MESSAGE } = await import("@/lib/pe-availability");
    if (isPePaper(data.productKey) || isPePaper(data.paperLabel)) {
      return { error: PE_UNAVAILABLE_MESSAGE };
    }

    // Re-validate the chosen version server-side. The client can send anything,
    // so board/tier/paper are resolved against the catalogue here and a
    // coming-soon or impossible combination never reaches Stripe.
    const { validateSelection } = await import("@/lib/variants/variants.server");
    const { variantLabel, variantId } = await import("@/lib/variants/catalogue");
    let selection: Awaited<ReturnType<typeof validateSelection>> = null;
    try {
      selection = validateSelection(data.productKey, data.variant ?? null);
    } catch (e) {
      return { error: (e as Error).message };
    }
    const paperLabel = selection ? variantLabel(selection) : data.paperLabel;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const stripeMode = resolveCheckoutEnv();


    const priceId = PRODUCT_PRICE_MAP[stripeMode][data.productKey];
    const clientToken = getConfiguredClientToken();
    const tokenStatus = describeTokenStatus(clientToken, stripeMode);
    const tokenSource = getConfiguredClientTokenSource();
    const request = getRequest();
    const requestUrl = request?.url ?? "unknown";
    const requestReferer = request?.headers.get("referer") ?? "missing";

    console.log("[createPredictedPaperCheckout] selected_product_name", data.paperLabel);
    console.log("[createPredictedPaperCheckout] selected_price_id", priceId ?? "missing");
    console.log("[createPredictedPaperCheckout] stripe_mode", stripeMode);
    console.log("[createPredictedPaperCheckout] payment_client_token_status", `${tokenStatus} (source=${tokenSource})`);
    console.log("[createPredictedPaperCheckout] request_url", requestUrl);
    console.log("[createPredictedPaperCheckout] request_referer", requestReferer);

    if (!priceId) {
      return {
        error:
          stripeMode === "live"
            ? `Live checkout is not configured for ${data.paperLabel}. Missing live Price ID for ${data.productKey}.`
            : `Preview checkout is not configured for ${data.paperLabel}. Missing sandbox Price ID for ${data.productKey}.`,
      };
    }

    try {
      const stripe = createStripeClient(stripeMode);
      const stripePrice = await resolvePrice(stripe, priceId);

      if (!stripePrice.active) {
        return { error: "This product is currently unavailable." };
      }

      const productId = typeof stripePrice.product === "string" ? stripePrice.product : stripePrice.product.id;
      const product = await stripe.products.retrieve(productId);

      // New Student Offer: the server decides eligibility and the rate, then
      // attaches a real Stripe coupon so the charge matches what we showed.
      const { prepareWelcomeDiscount } = await import("@/lib/welcome-offer.server");
      const welcome = await prepareWelcomeDiscount({
        userId: context.userId as string,
        kind: "paper",
        amountPence: stripePrice.unit_amount ?? 0,
        stripe,
      });

      const { data: purchase, error: purchaseError } = await supabaseAdmin
        .from("purchases")
        .insert({
          user_id: context.userId,
          amount_pence: welcome ? welcome.totalPence : (stripePrice.unit_amount ?? 0),
          status: "pending",
          paper_label: paperLabel,
          notes: data.productKey,
        })
        .select("id")
        .single();

      if (purchaseError || !purchase) {
        return { error: purchaseError?.message ?? "Could not create purchase record" };
      }

      const siteOrigin = getSiteOrigin(requestReferer);

      // Variant fields ride along in session metadata so the confirmation path
      // can record exactly which version was bought, even if the browser never
      // comes back and only the webhook completes the order.
      const variantMeta: Record<string, string> = selection
        ? {
            variant_id: variantId(selection),
            board_style: selection.boardStyle,
            paper_id: selection.paperId,
            paper_variant_label: selection.paperLabel,
            ...(selection.tier ? { tier: selection.tier } : {}),
          }
        : {};

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{ price: stripePrice.id, quantity: 1 }],
        ...(welcome ? { discounts: [{ coupon: welcome.couponId }] } : {}),
        success_url: `${siteOrigin}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteOrigin}/predicted?cancelled=1`,
        client_reference_id: purchase.id,
        metadata: {
          purchase_id: purchase.id,
          userId: context.userId,
          product_key: data.productKey,
          paper_label: paperLabel,
          ...variantMeta,
          ...(welcome
            ? {
                welcome_offer: welcome.kind,
                welcome_percent_off: String(welcome.percentOff),
                welcome_discount_pence: String(welcome.discountPence),
                welcome_subtotal_pence: String(stripePrice.unit_amount ?? 0),
              }
            : {}),
        },
        payment_intent_data: {
          description: product.name || paperLabel,

          metadata: { purchase_id: purchase.id, userId: context.userId },
        },
      });

      console.log("[createPredictedPaperCheckout] session_created", Boolean(session.url));

      if (!session.url || !session.url.startsWith("https://checkout.stripe.com/")) {
        return { error: "Stripe did not return a valid checkout URL." };
      }

      const { error: updateError } = await supabaseAdmin
        .from("purchases")
        .update({ stripe_session_id: session.id })
        .eq("id", purchase.id);

      if (updateError) {
        return { error: updateError.message };
      }

      return {
        env: stripeMode,
        priceId,
        tokenStatus,
        tokenSource,
        purchaseId: purchase.id,
        url: session.url,
        welcome: welcome
          ? {
              percentOff: welcome.percentOff,
              discountPence: welcome.discountPence,
              totalPence: welcome.totalPence,
            }
          : null,
      };
    } catch (error) {
      const message = getStripeErrorMessage(error);
      console.error("[createPredictedPaperCheckout] stripe_error", message);
      return { error: message };
    }
  });

const verifySchema = z.object({
  purchaseId: z.string().uuid().optional(),
  sessionId: z.string().min(8).max(200).regex(/^cs_(test|live)_[A-Za-z0-9]+$/),
});

type VerifyOk = {
  status: "paid" | "pending";
  purchaseId: string;
  paperLabel: string | null;
  emailStatus: "sent" | "failed" | "unavailable";
};

export const verifyCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => verifySchema.parse(input))
  .handler(async ({ data, context }): Promise<VerifyOk | { error: string }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { userId, claims } = context;
    const userEmail = (claims as { email?: string } | null)?.email ?? null;

    // 1) Resolve purchase by purchaseId OR by stripe_session_id (so the
    //    thank-you flow works with only ?session_id=... in the URL).
    let purchase: {
      id: string;
      user_id: string | null;
      status: string;
      paper_label: string | null;
      stripe_session_id: string | null;
      confirmation_email_sent: boolean;
    } | null = null;

    if (data.purchaseId) {
      const { data: row, error } = await supabaseAdmin
        .from("purchases")
        .select("id, user_id, status, paper_label, stripe_session_id, confirmation_email_sent")
        .eq("id", data.purchaseId)
        .maybeSingle();
      if (error) return { error: error.message };
      purchase = row;
    }

    if (!purchase) {
      const { data: row, error } = await supabaseAdmin
        .from("purchases")
        .select("id, user_id, status, paper_label, stripe_session_id, confirmation_email_sent")
        .eq("stripe_session_id", data.sessionId)
        .maybeSingle();
      if (error) return { error: error.message };
      purchase = row;
    }

    // 2) Always retrieve the Stripe session up front so we can (a) verify
    //    payment status and (b) recover the purchase via metadata if the
    //    local row hasn't been linked yet.
    const stripeEnv: StripeEnv = data.sessionId.startsWith("cs_live_") ? "live" : "sandbox";
    let session: Awaited<ReturnType<ReturnType<typeof createStripeClient>["checkout"]["sessions"]["retrieve"]>>;
    try {
      const stripe = createStripeClient(stripeEnv);
      session = await stripe.checkout.sessions.retrieve(data.sessionId);
    } catch (error) {
      const message = getStripeErrorMessage(error);
      console.error("[verifyCheckoutSession] stripe_error", message);
      return { error: message };
    }

    // Recover purchase by metadata.purchase_id / client_reference_id if needed
    const metaPurchaseId =
      (session.metadata && (session.metadata as Record<string, string>).purchase_id) ||
      session.client_reference_id ||
      null;
    if (!purchase && metaPurchaseId) {
      const { data: row } = await supabaseAdmin
        .from("purchases")
        .select("id, user_id, status, paper_label, stripe_session_id, confirmation_email_sent")
        .eq("id", metaPurchaseId)
        .maybeSingle();
      purchase = row;
    }

    if (!purchase) return { error: "Purchase not found for this checkout session." };
    if (purchase.user_id !== userId) {
      const { hasAdminEntitlement } = await import("@/lib/admin/guard.server");
      if (!(await hasAdminEntitlement(userId))) return { error: "Not your purchase" };
    }


    // Defence-in-depth: if both ids are present, they must match
    if (metaPurchaseId && metaPurchaseId !== purchase.id) {
      return { error: "Checkout session does not match this purchase." };
    }

    // 3) Idempotent: already confirmed
    if (purchase.status === "paid") {
      return {
        status: "paid",
        purchaseId: purchase.id,
        paperLabel: purchase.paper_label,
        emailStatus: purchase.confirmation_email_sent ? "sent" : "unavailable",
      };
    }

    if (session.payment_status !== "paid") {
      return {
        status: "pending",
        purchaseId: purchase.id,
        paperLabel: purchase.paper_label,
        emailStatus: "unavailable",
      };
    }

    // 4) Mark paid AND grant access (idempotent, webhook may have raced us).
    //    Ownership was already checked above, so the update must not re-filter
    //    on user_id: for an admin verifying another student's session that
    //    filter matched 0 rows and the purchase silently stayed "pending".
    //    Writing unlock_status/access_granted_at here keeps this path
    //    consistent with the webhook and order reconciliation.
    const nowISO = new Date().toISOString();
    const { error: updErr } = await supabaseAdmin
      .from("purchases")
      .update({
        status: "paid",
        stripe_session_id: session.id,
        unlock_status: "unlocked",
        access_granted_at: nowISO,
        updated_at: nowISO,
      })
      .eq("id", purchase.id);

    if (updErr) return { error: updErr.message };

    // 4b) Record the exact version bought. Metadata was written by us at
    //     checkout creation, so it is trusted, but it is still re-validated
    //     against the catalogue before being stored.
    const meta = (session.metadata ?? {}) as Record<string, string>;
    let purchasedVariant: { boardStyle: string; tier: string | null; paperLabel: string } | null = null;
    if (meta['product_key'] && meta['board_style'] && meta['paper_id']) {
      try {
        const { validateSelection, recordEntitlementVariant } = await import("@/lib/variants/variants.server");
        const sel = validateSelection(meta['product_key'], {
          boardStyle: meta['board_style'],
          tier: meta['tier'] ?? null,
          paperId: meta['paper_id'],
        });
        if (sel) {
          await recordEntitlementVariant({
            selection: sel,
            userId: purchase.user_id,
            purchaseId: purchase.id,
            source: "purchase",
          });
          purchasedVariant = { boardStyle: sel.boardStyle, tier: sel.tier, paperLabel: sel.paperLabel };
        }
      } catch (e) {
        // Never block an unlock on variant bookkeeping.
        console.error("[verifyCheckoutSession] variant_record_failed", (e as Error).message);
      }
    }




    // 4c) Payment is genuinely confirmed, so now — and only now — the welcome
    //     offer is spent, and the free subject checklist bonus is unlocked.
    let welcomeUsed: { percentOff: number; discountPence: number; subtotalPence: number } | null =
      null;
    let bonusChecklists: string[] = [];
    if (meta['welcome_offer'] === "paper" || meta['welcome_offer'] === "bundle") {
      try {
        const { redeemWelcomeOffer } = await import("@/lib/welcome-offer.server");
        const res = await redeemWelcomeOffer({
          userId: purchase.user_id as string,
          purchaseId: purchase.id,
          discountType: meta['welcome_offer'] as "paper" | "bundle",
          productKey: meta['product_key'] ?? null,
          bundleId: meta['bundle_id'] ?? null,
        });
        bonusChecklists = res.checklists;
        welcomeUsed = {
          percentOff: Number(meta['welcome_percent_off'] ?? 0),
          discountPence: Number(meta['welcome_discount_pence'] ?? 0),
          subtotalPence: Number(meta['welcome_subtotal_pence'] ?? 0),
        };
      } catch (e) {
        console.error("[verifyCheckoutSession] welcome_offer_failed", (e as Error).message);
      }
    }

    // 5) Send branded confirmation email (best-effort, never blocks unlock)
    let emailStatus: "sent" | "failed" | "unavailable" = "unavailable";
    if (userEmail && !purchase.confirmation_email_sent) {
      const ok = await sendPurchaseConfirmationEmail({
        recipient: userEmail,
        paperLabel: purchase.paper_label ?? "Revizo Practice Paper",
        variant: purchasedVariant,
        welcome: welcomeUsed,
        bonusChecklists,
      });

      emailStatus = ok ? "sent" : "failed";
      if (ok) {
        await supabaseAdmin
          .from("purchases")
          .update({ confirmation_email_sent: true })
          .eq("id", purchase.id);
      }
    }

    return {
      status: "paid",
      purchaseId: purchase.id,
      paperLabel: purchase.paper_label,
      emailStatus,
    };
  });
