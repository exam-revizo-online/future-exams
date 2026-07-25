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
