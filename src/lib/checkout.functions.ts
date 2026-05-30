import * as React from "react";
import { render } from "@react-email/components";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createStripeClient, getStripeErrorMessage, type StripeEnv } from "@/lib/stripe.server";
import { PurchaseConfirmationEmail } from "@/lib/email-templates/purchase-confirmation";

const SITE_NAME = "Revizo";
const ROOT_DOMAIN = "examrevizo.online";
const SENDER_DOMAIN = "notify.examrevizo.online";
const FROM_ADDRESS = `${SITE_NAME} <noreply@${ROOT_DOMAIN}>`;

async function sendPurchaseConfirmationEmail(opts: {
  recipient: string;
  paperLabel: string;
}): Promise<boolean> {
  try {
    const dashboardUrl = `https://${ROOT_DOMAIN}/dashboard`;
    const element = React.createElement(PurchaseConfirmationEmail, {
      recipient: opts.recipient,
      paperLabel: opts.paperLabel,
      downloadUrl: dashboardUrl,
      dashboardUrl,
      siteName: SITE_NAME,
      siteUrl: `https://${ROOT_DOMAIN}`,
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

const PRODUCT_PRICE_MAP: Record<StripeEnv, Partial<Record<string, string>>> = {
  sandbox: {
    predicted_gcse_maths_aqa: "price_1TaDR071sGl4pt6BnCzspDWy",
    predicted_gcse_chem_ocr: "price_1TaDQz71sGl4pt6BGGUASSKR",
    predicted_gcse_engli_aqa: "price_1TaDQz71sGl4pt6BwG3oqgE9",
    predicted_gcse_combsci_edx: "price_1TaDQy71sGl4pt6BHaTfU5zY",
    predicted_alevel_bio_edx: "price_1TaDQx71sGl4pt6Bg0wtqnUQ",
    predicted_alevel_phys_aqa: "price_1TaDQx71sGl4pt6B4DEuDmtk",
    predicted_alevel_psych_aqa: "price_1TaDQw71sGl4pt6BGJgw2u20",
    predicted_alevel_econ_edx: "price_1TaDQv71sGl4pt6B38AYOfKk",
  },
  live: {},
};

const inputSchema = z.object({
  productKey: z.string().min(1).max(64).regex(/^[a-z0-9_]+$/),
  paperLabel: z.string().min(1).max(200),
  checkoutEnv: z.enum(["sandbox", "live"]),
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
  if (requestReferer) {
    try {
      return new URL(requestReferer).origin;
    } catch {
      // Fall through to configured origins.
    }
  }

  return process.env.SITE_URL || process.env.VITE_SITE_URL || "https://future-exams.lovable.app";
}

export const createPredictedPaperCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const stripeMode = data.checkoutEnv;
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
      const stripePrice = await stripe.prices.retrieve(priceId);

      if (!stripePrice.active) {
        return { error: "This product is currently unavailable." };
      }

      const productId = typeof stripePrice.product === "string" ? stripePrice.product : stripePrice.product.id;
      const product = await stripe.products.retrieve(productId);

      const { data: purchase, error: purchaseError } = await supabaseAdmin
        .from("purchases")
        .insert({
          user_id: context.userId,
          amount_pence: stripePrice.unit_amount ?? 0,
          status: "pending",
          paper_label: data.paperLabel,
          notes: data.productKey,
        })
        .select("id")
        .single();

      if (purchaseError || !purchase) {
        return { error: purchaseError?.message ?? "Could not create purchase record" };
      }

      const siteOrigin = getSiteOrigin(requestReferer);

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{ price: stripePrice.id, quantity: 1 }],
        success_url: `${siteOrigin}/thank-you?purchase=${purchase.id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteOrigin}/predicted?cancelled=1`,
        client_reference_id: purchase.id,
        metadata: {
          purchase_id: purchase.id,
          userId: context.userId,
          product_key: data.productKey,
          paper_label: data.paperLabel,
        },
        payment_intent_data: {
          description: product.name || data.paperLabel,
          metadata: { purchase_id: purchase.id, userId: context.userId },
        },
      });

      console.log("[createPredictedPaperCheckout] returned_session_url", session.url ?? "missing");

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
      };
    } catch (error) {
      const message = getStripeErrorMessage(error);
      console.error("[createPredictedPaperCheckout] stripe_error", message);
      return { error: message };
    }
  });

const verifySchema = z.object({
  purchaseId: z.string().uuid(),
  sessionId: z.string().min(1).max(200),
});

export const verifyCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => verifySchema.parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;

    // Look up purchase, ensure ownership
    const { data: purchase, error: pErr } = await supabaseAdmin
      .from("purchases")
      .select("id, user_id, status, paper_label, stripe_session_id, confirmation_email_sent")
      .eq("id", data.purchaseId)
      .maybeSingle();

    if (pErr) return { error: pErr.message };
    if (!purchase) return { error: "Purchase not found" };
    if (purchase.user_id !== userId) return { error: "Not your purchase" };

    // Already confirmed — return immediately (idempotent)
    if (purchase.status === "paid") {
      return {
        status: "paid" as const,
        purchaseId: purchase.id,
        paperLabel: purchase.paper_label,
        emailStatus: purchase.confirmation_email_sent ? ("sent" as const) : ("unavailable" as const),
      };
    }

    // Infer Stripe env from session id prefix
    const stripeEnv: StripeEnv = data.sessionId.startsWith("cs_live_") ? "live" : "sandbox";

    try {
      const stripe = createStripeClient(stripeEnv);
      const session = await stripe.checkout.sessions.retrieve(data.sessionId);

      // Cross-check the session belongs to this purchase
      const sessionPurchaseId =
        (session.metadata && session.metadata.purchase_id) || session.client_reference_id;
      if (sessionPurchaseId && sessionPurchaseId !== purchase.id) {
        return { error: "Checkout session does not match this purchase." };
      }

      if (session.payment_status !== "paid") {
        return {
          status: "pending" as const,
          purchaseId: purchase.id,
          paperLabel: purchase.paper_label,
          emailStatus: "unavailable" as const,
        };
      }

      // Mark paid (idempotent — webhook may have already done this)
      const { error: updErr } = await supabaseAdmin
        .from("purchases")
        .update({ status: "paid", stripe_session_id: session.id })
        .eq("id", purchase.id)
        .eq("user_id", userId);

      if (updErr) return { error: updErr.message };

      return {
        status: "paid" as const,
        purchaseId: purchase.id,
        paperLabel: purchase.paper_label,
        emailStatus: "unavailable" as const,
      };
    } catch (error) {
      const message = getStripeErrorMessage(error);
      console.error("[verifyCheckoutSession] stripe_error", message);
      return { error: message };
    }
  });
