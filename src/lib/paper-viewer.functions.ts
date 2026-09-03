/**
 * Ownership-checked link issuing for the secure PDF viewer.
 *
 * The client only ever receives short-lived signed links, never storage paths,
 * and every call re-verifies entitlement server-side.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import type { ViewerResult, BundleLibraryEntry } from "@/lib/paper-viewer.server";

const guestIdSchema = z.string().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/);
const resourceSchema = z.enum(["question", "markscheme", "both", "single"]).default("question");
const itemSlugSchema = z.string().min(1).max(64).regex(/^[a-z0-9_-]+$/);

export type { ViewerResult, BundleLibraryEntry };

export const getPaperViewerLinks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) =>
    z.object({ purchaseId: z.string().uuid(), resource: resourceSchema.optional() }).parse(i),
  )
  .handler(async ({ data, context }): Promise<ViewerResult> => {
    const { purchaseViewerLinks } = await import("@/lib/paper-viewer.server");
    return purchaseViewerLinks({
      purchaseId: data.purchaseId,
      userId: context.userId as string,
      resource: data.resource ?? "question",
    });
  });

export const getGuestPaperViewerLinks = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) =>
    z
      .object({ purchaseId: z.string().uuid(), guestId: guestIdSchema, resource: resourceSchema.optional() })
      .parse(i),
  )
  .handler(async ({ data }): Promise<ViewerResult> => {
    const { purchaseViewerLinks } = await import("@/lib/paper-viewer.server");
    return purchaseViewerLinks({
      purchaseId: data.purchaseId,
      guestId: data.guestId,
      resource: data.resource ?? "question",
    });
  });

export const advancePaperForViewer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ purchaseId: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { advancePurchasePaper } = await import("@/lib/paper-viewer.server");
    return advancePurchasePaper({ purchaseId: data.purchaseId, userId: context.userId as string });
  });

export const advanceGuestPaperForViewer = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ purchaseId: z.string().uuid(), guestId: guestIdSchema }).parse(i))
  .handler(async ({ data }) => {
    const { advancePurchasePaper } = await import("@/lib/paper-viewer.server");
    return advancePurchasePaper({ purchaseId: data.purchaseId, guestId: data.guestId });
  });

export const getBundleItemViewerLinks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) =>
    z
      .object({ purchaseId: z.string().uuid(), itemSlug: itemSlugSchema, resource: resourceSchema.optional() })
      .parse(i),
  )
  .handler(async ({ data, context }): Promise<ViewerResult> => {
    const { bundleItemViewerLinks } = await import("@/lib/paper-viewer.server");
    return bundleItemViewerLinks({
      purchaseId: data.purchaseId,
      itemSlug: data.itemSlug,
      userId: context.userId as string,
      resource: data.resource ?? "question",
    });
  });

export const getBundleLibrary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ purchaseId: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { bundleLibrary } = await import("@/lib/paper-viewer.server");
    return bundleLibrary({ purchaseId: data.purchaseId, userId: context.userId as string });
  });

export const advanceBundleItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ purchaseId: z.string().uuid(), itemSlug: itemSlugSchema }).parse(i))
  .handler(async ({ data, context }) => {
    const { advanceBundleItemPaper } = await import("@/lib/paper-viewer.server");
    return advanceBundleItemPaper({
      purchaseId: data.purchaseId,
      itemSlug: data.itemSlug,
      userId: context.userId as string,
    });
  });
