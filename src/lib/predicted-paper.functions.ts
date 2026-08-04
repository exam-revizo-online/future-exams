import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

// All GCSE product keys currently published. Kept in sync with
// `gcseStorefront` in `src/lib/exam-data.ts`.
const ALL_GCSE_PRODUCT_KEYS = [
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
  /** True when the user owns any bundle that unlocks at least one paper. */
  bundleOwned: boolean;
  /** productKey -> purchaseId that unlocks it (individual purchase or bundle). */
  ownedProductKeys: Record<string, string>;
  /** Most recent bundle purchase id, when owned via bundle. */
  bundlePurchaseId: string | null;
  /** IDs of GCSE keys included in the Ultimate bundle (for "Included in bundle" UI). */
  fullPackKeys: string[];
};

/**
 * Single source of truth for ownership on the Practice Papers experience.
 * - Admins (via `hasAdminEntitlement`) implicitly own every GCSE product key.
 * - Any paid bundle purchase unlocks the product keys mapped on its `bundle_items`.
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
      for (const k of ALL_GCSE_PRODUCT_KEYS) owned[k] = "admin";
      return {
        isAdmin: true,
        bundleOwned: true,
        ownedProductKeys: owned,
        bundlePurchaseId: "admin",
        fullPackKeys: ALL_GCSE_PRODUCT_KEYS,
      };
    }

    const { data: purchases, error } = await supabaseAdmin
      .from("purchases")
      .select("id, status, notes, bundle_id, created_at, bundles(slug)")
      .eq("user_id", context.userId)
      .eq("status", "paid")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    let bundleOwned = false;
    let bundlePurchaseId: string | null = null;
    const ownedProductKeys: Record<string, string> = {};
    const bundleIds: Array<{ id: string; purchaseId: string }> = [];

    for (const p of (purchases ?? []) as any[]) {
      if (p.bundle_id) {
        bundleIds.push({ id: p.bundle_id, purchaseId: p.id });
        continue;
      }
      if (typeof p.notes === "string" && p.notes && !p.notes.startsWith("bundle:")) {
        ownedProductKeys[p.notes] = p.id;
      }
    }

    if (bundleIds.length) {
      const { data: items } = await supabaseAdmin
        .from("bundle_items")
        .select("bundle_id, product_key")
        .in("bundle_id", bundleIds.map((b) => b.id))
        .not("product_key", "is", null);
      for (const { id, purchaseId } of bundleIds) {
        const keys = (items ?? []).filter((i: any) => i.bundle_id === id).map((i: any) => i.product_key as string);
        if (keys.length) {
          bundleOwned = true;
          bundlePurchaseId = bundlePurchaseId ?? purchaseId;
          for (const k of keys) if (!ownedProductKeys[k]) ownedProductKeys[k] = purchaseId;
        }
      }
    }

    return {
      isAdmin: false,
      bundleOwned,
      ownedProductKeys,
      bundlePurchaseId,
      fullPackKeys: ALL_GCSE_PRODUCT_KEYS,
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
