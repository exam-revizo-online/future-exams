import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

// Every published GCSE product key, derived from the storefront so admins,
// Pass members and bundle owners pick up new subjects with no code change.
import { gcseStorefront } from "@/lib/exam-data";
import type { EntitlementSource } from "@/lib/entitlements.server";
import type { PassState } from "@/lib/pass-plan";

const ALL_GCSE_PRODUCT_KEYS = gcseStorefront.map((c) => c.productKey);


export type OwnedPapers = {
  isAdmin: boolean;
  /** True when the user owns any bundle that unlocks at least one paper. */
  bundleOwned: boolean;
  /** True when the user owns the Ultimate GCSE Bundle permanently. */
  ultimateOwned: boolean;
  /** productKey -> purchaseId that unlocks it, or "admin" / "pass". */
  ownedProductKeys: Record<string, string>;
  /** productKey -> where the access comes from. */
  sources: Record<string, EntitlementSource>;
  /** Most recent bundle purchase id, when owned via bundle. */
  bundlePurchaseId: string | null;
  /** Revizo Pass subscription state. */
  pass: PassState;
  /** IDs of GCSE keys included in the Ultimate bundle (for "Included in bundle" UI). */
  fullPackKeys: string[];
};

/**
 * Single source of truth for access on the Practice Papers experience: a thin
 * wrapper over the central entitlement resolver.
 * admin > active Revizo Pass > Ultimate > bundle > individual purchase > none.
 */
export const getMyOwnedPapers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<OwnedPapers> => {
    const { resolveEntitlements } = await import("@/lib/entitlements.server");
    const state = await resolveEntitlements(context.userId as string);

    const ownedProductKeys: Record<string, string> = {};
    for (const [key, source] of Object.entries(state.sources)) {
      ownedProductKeys[key] = state.purchaseIds[key] ?? source;
    }

    return {
      isAdmin: state.isAdmin,
      bundleOwned: state.bundleOwned || state.isAdmin,
      ultimateOwned: state.ultimateOwned,
      ownedProductKeys,
      sources: state.sources,
      bundlePurchaseId: state.bundlePurchaseId ?? (state.isAdmin ? "admin" : null),
      pass: state.pass,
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
 * Entitlement-gated download of a subject's MASTER paper by productKey.
 *
 * One master pair per subject (question paper, matching mark scheme and a ZIP of
 * both), served to whoever is entitled: admin, an active Revizo Pass, Ultimate,
 * a bundle, or an individual purchase. Only the permission check differs, never
 * the files. Entitlement is verified server-side before any URL is signed, and
 * private storage paths are never returned.
 */
export const getAdminPaperDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) =>
    z
      .object({
        productKey: z.string().min(1).max(64).regex(/^[a-z0-9_]+$/),
        resource: z.enum(["question", "markscheme", "both"]).optional(),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    const { assertPaperEntitlement } = await import("@/lib/entitlements.server");
    await assertPaperEntitlement(context.userId as string, data.productKey);
    const { predictedPapers } = await import("@/lib/exam-data");
    const product = predictedPapers.find((p) => p.id === data.productKey);
    if (!product) throw new Error("Unknown product");

    const { isPePaper, PE_UNAVAILABLE_MESSAGE } = await import("@/lib/pe-availability");
    if (isPePaper(product.subject)) throw new Error(PE_UNAVAILABLE_MESSAGE);

    const gen = await import("@/lib/paper-generation.server");
    const resource = data.resource ?? "question";
    const label = `${product.qualification} ${product.subject} (${product.board}), Revizo Practice Paper`;
    // Single shared master key per subject — never duplicated per product.
    const libraryKey = `master-${data.productKey}`;
    const paths = gen.resourcePaths(libraryKey);
    const names = gen.pairFileNames(label);

    let avail = await gen.resourceAvailability(libraryKey);
    if (!avail.question || !avail.markscheme || (resource === "both" && !avail.zip)) {
      const { generatePaperSections } = await import("@/lib/ai-paper.server");
      const sections = await generatePaperSections({
        paperLabel: label,
        subject: product.subject,
        examBoardStyle: product.board,
        tier: "Higher",
      });
      await gen.renderAndStorePair(
        {
          libraryKey,
          paperLabel: label,
          subject: product.subject,
          examBoardStyle: product.board,
          tier: "Higher",
          timeAllowed: "1 hour 30 minutes",
          totalMarks: 80,
        },
        sections,
      );
      avail = await gen.resourceAvailability(libraryKey);
    }

    if (!avail.question || !avail.markscheme) {
      throw new Error("This paper isn't ready yet. Please try again in a moment.");
    }

    if (resource === "both") {
      if (!avail.zip) throw new Error("The paired download isn't ready yet. Please try again in a moment.");
      return { url: await gen.createSignedUrl(paths.zip, names.zip), fileName: names.zip, resource, expiresIn: 600 };
    }
    if (resource === "markscheme") {
      return {
        url: await gen.createSignedUrl(paths.markscheme, names.markscheme),
        fileName: names.markscheme,
        resource,
        expiresIn: 600,
      };
    }
    return {
      url: await gen.createSignedUrl(paths.question, names.question),
      fileName: names.question,
      resource,
      expiresIn: 600,
    };
  });

