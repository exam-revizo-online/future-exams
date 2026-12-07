import { trustedSiteOrigin } from "@/lib/site-origin";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { createStripeClient, getStripeErrorMessage, resolveCheckoutEnv, type StripeEnv } from "@/lib/stripe.server";
import { PRODUCT_PRICE_MAP } from "@/lib/checkout.functions";
import { canStartRevizoPaperCheckout, REVIZO_PAPERS_COMING_SOON_MESSAGE } from "@/lib/paper-availability";

export const GUEST_PURCHASE_LIMIT = 3;

const guestIdSchema = z.string().min(8).max(64).regex(/^[a-zA-Z0-9_-]+$/);

const createSchema = z.object({
  productKey: z.string().min(1).max(64).regex(/^[a-z0-9_]+$/),
  paperLabel: z.string().min(1).max(200),
  guestId: guestIdSchema,
  email: z.string().email().max(200).optional(),
  variant: z
    .object({
      boardStyle: z.string().min(2).max(40).optional(),
      tier: z.string().min(4).max(20).optional(),
      paperId: z.string().min(1).max(40).optional(),
    })
    .optional(),
});


function getSiteOrigin(requestReferer: string | null) {
  return trustedSiteOrigin(requestReferer);
}

export const getGuestPurchaseCount = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ guestId: guestIdSchema }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count, error } = await supabaseAdmin
      .from("purchases")
      .select("id", { count: "exact", head: true })
      .eq("guest_id", data.guestId)
      .eq("status", "paid");
    if (error) return { count: 0, limit: GUEST_PURCHASE_LIMIT };
    return { count: count ?? 0, limit: GUEST_PURCHASE_LIMIT };
  });

export const createGuestPredictedPaperCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => createSchema.parse(input))
  .handler(async ({ data }) => {
    if (!canStartRevizoPaperCheckout()) return { error: REVIZO_PAPERS_COMING_SOON_MESSAGE };
    // Same guard as the signed-in path: never charge for an undeliverable paper.
    const { isPePaper, PE_UNAVAILABLE_MESSAGE } = await import("@/lib/pe-availability");
    if (isPePaper(data.productKey) || isPePaper(data.paperLabel)) {
      return { error: PE_UNAVAILABLE_MESSAGE };
    }

    // Guests get the same server-side variant validation as signed-in buyers.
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



    // Enforce guest limit
    const { count } = await supabaseAdmin
      .from("purchases")
      .select("id", { count: "exact", head: true })
      .eq("guest_id", data.guestId)
      .eq("status", "paid");
    if ((count ?? 0) >= GUEST_PURCHASE_LIMIT) {
      return {
        error: `You've reached the guest purchase limit (${GUEST_PURCHASE_LIMIT} practice papers). Create a free account to keep buying and save all your downloads.`,
        limitReached: true as const,
      };
    }

    const stripeMode = resolveCheckoutEnv();
    const priceId = PRODUCT_PRICE_MAP[stripeMode][data.productKey];
    if (!priceId) {
      return { error: `Checkout is not configured for ${data.paperLabel}.` };
    }

    try {
      const stripe = createStripeClient(stripeMode);
      const stripePrice = priceId.startsWith("price_")
        ? await stripe.prices.retrieve(priceId)
        : (await stripe.prices.list({ lookup_keys: [priceId], limit: 1 })).data[0];
      if (!stripePrice) throw new Error(`No Stripe price found for ${priceId}`);
      if (!stripePrice.active) return { error: "This product is currently unavailable." };

      const productId = typeof stripePrice.product === "string" ? stripePrice.product : stripePrice.product.id;
      const product = await stripe.products.retrieve(productId);

      const { data: purchase, error: purchaseError } = await supabaseAdmin
        .from("purchases")
        .insert({
          user_id: null,
          guest_id: data.guestId,
          guest_email: data.email ?? null,
          amount_pence: stripePrice.unit_amount ?? 0,
          status: "pending",
          paper_label: paperLabel,
          notes: data.productKey,
        })
        .select("id")
        .single();
      if (purchaseError || !purchase) {
        return { error: purchaseError?.message ?? "Could not create purchase record" };
      }

      const request = getRequest();
      const siteOrigin = getSiteOrigin(request?.headers.get("referer") ?? null);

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
        success_url: `${siteOrigin}/thank-you?session_id={CHECKOUT_SESSION_ID}&g=${encodeURIComponent(data.guestId)}`,
        cancel_url: `${siteOrigin}/predicted?cancelled=1`,
        client_reference_id: purchase.id,
        ...(data.email && { customer_email: data.email }),
        metadata: {
          purchase_id: purchase.id,
          guest_id: data.guestId,
          product_key: data.productKey,
          paper_label: paperLabel,
          ...variantMeta,
        },
        payment_intent_data: {
          description: product.name || paperLabel,
          metadata: { purchase_id: purchase.id, guest_id: data.guestId },
        },
      });


      if (!session.url || !session.url.startsWith("https://checkout.stripe.com/")) {
        return { error: "Stripe did not return a valid checkout URL." };
      }

      await supabaseAdmin
        .from("purchases")
        .update({ stripe_session_id: session.id })
        .eq("id", purchase.id);

      return { purchaseId: purchase.id, url: session.url };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

const verifySchema = z.object({
  sessionId: z.string().min(8).max(200).regex(/^cs_(test|live)_[A-Za-z0-9]+$/),
  guestId: guestIdSchema,
});

export const verifyGuestCheckoutSession = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => verifySchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const stripeEnv: StripeEnv = data.sessionId.startsWith("cs_live_") ? "live" : "sandbox";

    let session;
    try {
      const stripe = createStripeClient(stripeEnv);
      session = await stripe.checkout.sessions.retrieve(data.sessionId);
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }

    const meta = (session.metadata ?? {}) as Record<string, string>;
    if (meta.guest_id !== data.guestId) {
      return { error: "This checkout does not belong to your guest session." };
    }
    const purchaseId = meta.purchase_id || session.client_reference_id;
    if (!purchaseId) return { error: "Purchase not found for this session." };

    const { data: row, error } = await supabaseAdmin
      .from("purchases")
      .select("id, status, paper_label, guest_id, guest_email")
      .eq("id", purchaseId)
      .maybeSingle();
    if (error) return { error: error.message };
    if (!row || row.guest_id !== data.guestId) return { error: "Purchase not found." };

    if (row.status !== "paid" && session.payment_status === "paid") {
      const nowISO = new Date().toISOString();
      await supabaseAdmin
        .from("purchases")
        .update({
          status: "paid",
          stripe_session_id: session.id,
          unlock_status: "unlocked",
          access_granted_at: nowISO,
          updated_at: nowISO,
        })
        .eq("id", row.id);


      // Record which version the guest bought (metadata is ours, but still
      // re-validated) so generation and the email describe the right paper.
      let guestVariant: { boardStyle: string; tier: string | null; paperLabel: string } | null = null;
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
              guestId: data.guestId,
              purchaseId: row.id,
              source: "purchase",
            });
            guestVariant = { boardStyle: sel.boardStyle, tier: sel.tier, paperLabel: sel.paperLabel };
          }
        } catch (e) {
          console.error("[guest checkout] variant_record_failed", (e as Error).message);
        }
      }

      // Email the guest their paper + mark scheme download link.
      const guestEmail =
        session.customer_details?.email ||
        (session.customer_email as string | null) ||
        null;
      if (guestEmail) {
        try {
          await supabaseAdmin.from("purchases").update({ guest_email: guestEmail }).eq("id", row.id);
          const { ensurePdfForPurchase, createSignedDownloadUrl } = await import("@/lib/pdf-ensure.server");
          const path = await ensurePdfForPurchase({ purchaseId: row.id, folder: `guest/${data.guestId}` });
          const downloadUrl = await createSignedDownloadUrl(path);
          const { sendAppEmail } = await import("@/lib/email/sender.server");
          await sendAppEmail({
            templateName: "purchase_confirmation",
            recipientEmail: guestEmail,
            idempotencyKey: `guest-purchase-${row.id}`,
            templateData: {
              recipient: guestEmail,
              paperLabel: row.paper_label ?? "Revizo Practice Paper",
              downloadUrl,
              boardStyle: guestVariant?.boardStyle ?? null,
              tier: guestVariant?.tier ?? null,
              paperName: guestVariant?.paperLabel ?? null,
              accessType: "Permanent — yours to keep",
            },
          });

          await supabaseAdmin.from("purchases").update({ confirmation_email_sent: true }).eq("id", row.id);
        } catch (e) {
          console.error("[guest checkout] confirmation email failed", e);
        }
      }

      return { status: "paid" as const, purchaseId: row.id, paperLabel: row.paper_label, emailedTo: guestEmail };
    }

    if (row.status === "paid") {
      return { status: "paid" as const, purchaseId: row.id, paperLabel: row.paper_label };
    }

    return { status: "pending" as const, purchaseId: row.id, paperLabel: row.paper_label };
  });

export const getGuestPredictedPaperDownloadUrl = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ purchaseId: z.string().uuid(), guestId: guestIdSchema }).parse(input)
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { ensurePdfForPurchase, createSignedDownloadUrl } = await import("@/lib/pdf-ensure.server");
    const { data: row, error } = await supabaseAdmin
      .from("purchases")
      .select("id, status, guest_id")
      .eq("id", data.purchaseId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Purchase not found");
    if (row.guest_id !== data.guestId) throw new Error("Not your purchase");
    if (row.status !== "paid") throw new Error("Payment not yet confirmed");
    const path = await ensurePdfForPurchase({
      purchaseId: data.purchaseId,
      folder: `guest/${data.guestId}`,
    });
    const url = await createSignedDownloadUrl(path);
    return { url, expiresIn: 300 };
  });
