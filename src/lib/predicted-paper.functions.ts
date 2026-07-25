import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

const FULL_PACK_SLUG = "full-gcse-pack";
// All GCSE product keys included in the Full Pack. Kept in sync with
// `gcseStorefront` in `src/lib/exam-data.ts`.
const FULL_PACK_PRODUCT_KEYS = [
  "predicted_gcse_maths_aqa",
  "predicted_gcse_english_lang_aqa",
  "predicted_gcse_biology_aqa",
  "predicted_gcse_chem_ocr",
  "predicted_gcse_physics_aqa",
  "predicted_gcse_geography_aqa",
  "predicted_gcse_cs_ocr",
  "predicted_gcse_history_aqa",
];

export type OwnedPapers = {
  isAdmin: boolean;
  bundleOwned: boolean;
  /** productKey -> purchaseId that unlocks it (individual purchase). */
  ownedProductKeys: Record<string, string>;
  /** Bundle purchase id for the full pack, when owned via bundle. */
  bundlePurchaseId: string | null;
  /** IDs of GCSE keys included in the Full Pack (for "Included in bundle" UI). */
  fullPackKeys: string[];
};

/**
 * Single source of truth for ownership on the Practice Papers experience.
 * - Admins (via `hasAdminEntitlement`) implicitly own every GCSE product key.
 * - A paid Full Pack purchase unlocks every GCSE product key in `FULL_PACK_PRODUCT_KEYS`.
 * - Individual paid purchases contribute to `ownedProductKeys` by `notes` column.
 */
export const getMyOwnedPapers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<OwnedPapers> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { hasAdminEntitlement } = await import("@/lib/admin/guard.server");
    const isAdmin = await hasAdminEntitlement(context.userId as string);

    if (isAdmin) {
      const owned: Record<string, string> = {};
      for (const k of FULL_PACK_PRODUCT_KEYS) owned[k] = "admin";
      return {
        isAdmin: true,
        bundleOwned: true,
        ownedProductKeys: owned,
        bundlePurchaseId: "admin",
        fullPackKeys: FULL_PACK_PRODUCT_KEYS,
      };
    }

    const { data: purchases, error } = await supabaseAdmin
      .from("purchases")
      .select("id, status, notes, bundle_id, bundles(slug)")
      .eq("user_id", context.userId)
      .eq("status", "paid");
    if (error) throw new Error(error.message);

    let bundleOwned = false;
    let bundlePurchaseId: string | null = null;
    const ownedProductKeys: Record<string, string> = {};

    for (const p of (purchases ?? []) as any[]) {
      const bundleSlug = p.bundles?.slug;
      if (p.bundle_id && bundleSlug === FULL_PACK_SLUG) {
        bundleOwned = true;
        bundlePurchaseId = p.id;
        continue;
      }
      if (!p.bundle_id && typeof p.notes === "string" && p.notes && !p.notes.startsWith("bundle:")) {
        ownedProductKeys[p.notes] = p.id;
      }
    }

    return {
      isAdmin: false,
      bundleOwned,
      ownedProductKeys,
      bundlePurchaseId,
      fullPackKeys: FULL_PACK_PRODUCT_KEYS,
    };
  });

export const getPredictedPaperDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ purchaseId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { ensurePdfForPurchase, createSignedDownloadUrl } = await import("@/lib/pdf-ensure.server");
    const { data: row, error } = await supabaseAdmin
      .from("purchases")
      .select("id, user_id, status")
      .eq("id", data.purchaseId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Purchase not found");
    if (row.user_id !== context.userId) {
      // Admin complimentary access: admins can open any purchase for testing.
      const { hasAdminEntitlement } = await import("@/lib/admin/guard.server");
      if (!(await hasAdminEntitlement(context.userId as string))) {
        throw new Error("Not your purchase");
      }
    }
    const path = await ensurePdfForPurchase({ purchaseId: data.purchaseId, folder: row.user_id ?? (context.userId as string) });
    const url = await createSignedDownloadUrl(path);
    return { url, expiresIn: 300 };
  });

/**
 * Admin-only fresh download by productKey. Used when an admin browses the
 * storefront and every paper displays as "Owned", giving them the same
 * download UX as a genuine customer without seeding fake purchases.
 */
export const getAdminPaperDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) =>
    z.object({ productKey: z.string().min(1).max(64).regex(/^[a-z0-9_]+$/) }).parse(i)
  )
  .handler(async ({ data, context }) => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { predictedPapers } = await import("@/lib/exam-data");
    const product = predictedPapers.find((p) => p.id === data.productKey);
    if (!product) throw new Error("Unknown product");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { renderRevizoPaperPdf } = await import("@/lib/pdf-render.server");
    const { generatePaperSections } = await import("@/lib/ai-paper.server");

    const BUCKET = "predicted-papers";
    const VERSION = "practice-papers-v3";
    const label = `${product.qualification} ${product.subject} (${product.board}), Revizo Practice Paper`;
    const storagePath = `admin/${VERSION}/${data.productKey}.pdf`;

    const folder = storagePath.substring(0, storagePath.lastIndexOf("/"));
    const { data: existing } = await supabaseAdmin.storage.from(BUCKET).list(folder);
    const found = existing?.find((f) => f.name === `${data.productKey}.pdf`);
    if (!found) {
      const sections = await generatePaperSections({
        paperLabel: label,
        subject: product.subject,
        examBoardStyle: product.board,
        tier: "Higher",
      });
      const pdf = await renderRevizoPaperPdf({
        title: label,
        subject: product.subject,
        examBoardStyle: `${product.board}-style`,
        tier: "Higher",
        timeAllowed: "1 hour 30 minutes",
        totalMarks: 80,
        sections,
      });
      const { error: upErr } = await supabaseAdmin.storage
        .from(BUCKET)
        .upload(storagePath, pdf, { contentType: "application/pdf", upsert: true });
      if (upErr) throw new Error(`Upload failed: ${upErr.message}`);
    }

    const fileName = `${label.replace(/[^A-Za-z0-9 _-]/g, "").trim() || "revizo"}.pdf`;
    const { data: signed, error: sErr } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUrl(storagePath, 300, { download: fileName });
    if (sErr || !signed) throw new Error(sErr?.message ?? "Could not create download link");
    return { url: signed.signedUrl, expiresIn: 300 };
  });
