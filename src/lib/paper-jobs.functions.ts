/**
 * Paper download orchestration.
 *
 * The client calls `startPaperDownload` once, then `advancePaperDownload`
 * repeatedly. Each call performs one short generation stage, so no request
 * outlives the platform's timeout and the user always sees real progress.
 */
import { createServerFn } from "@tanstack/react-start";
// Auth is Clerk-backed: the client attaches a Clerk session token, so this
// must be the Clerk verifier. Using the Supabase-generated middleware here
// rejected every signed-in download as "Unauthorized".
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

import { z } from "zod";

const guestIdSchema = z.string().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/);
const resourceSchema = z.enum(["question", "markscheme", "both"]).default("question");

export type PaperResourceKind = "question" | "markscheme" | "both";

export type DownloadStep =
  | { ready: true; url: string; resource: PaperResourceKind; fileName: string; legacy?: boolean }
  | { ready: false; jobId: string; stage: number; totalStages: number; message: string; failed?: boolean };


async function ownedPurchase(purchaseId: string, opts: { userId?: string; guestId?: string }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row, error } = await supabaseAdmin
    .from("purchases")
    .select("id, user_id, guest_id, status, paper_label, notes, pdf_path")
    .eq("id", purchaseId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) throw new Error("Purchase not found");
  if (opts.guestId) {
    if (row.guest_id !== opts.guestId) throw new Error("Not your purchase");
  } else if (row.user_id !== opts.userId) {
    const { hasAdminEntitlement } = await import("@/lib/admin/guard.server");
    if (!(await hasAdminEntitlement(opts.userId as string))) throw new Error("Not your purchase");
  }
  if (row.status !== "paid") throw new Error("Payment not yet confirmed");
  return row;
}

async function stepFor(
  purchase: { id: string; paper_label: string | null; notes: string | null; pdf_path: string | null },
  advance: boolean,
  resource: PaperResourceKind = "question",
): Promise<DownloadStep> {
  const gen = await import("@/lib/paper-generation.server");
  const label = purchase.paper_label ?? "Revizo Practice Paper";
  // GCSE PE isn't written yet, so never attempt generation for it.
  const { isPePaper, PE_UNAVAILABLE_MESSAGE } = await import("@/lib/pe-availability");
  if (isPePaper(label) || isPePaper(purchase.notes)) throw new Error(PE_UNAVAILABLE_MESSAGE);
  const names = gen.pairFileNames(label);

  /** Sign the requested file for a library key that already holds the pair. */
  const linkFor = async (libraryKey: string): Promise<DownloadStep | null> => {
    const paths = gen.resourcePaths(libraryKey);
    const avail = await gen.resourceAvailability(libraryKey);
    if (avail.question && avail.markscheme) {
      if (resource === "both" && avail.zip) {
        return { ready: true, resource, fileName: names.zip, url: await gen.createSignedUrl(paths.zip, names.zip) };
      }
      if (resource === "markscheme") {
        return {
          ready: true, resource, fileName: names.markscheme,
          url: await gen.createSignedUrl(paths.markscheme, names.markscheme),
        };
      }
      if (resource === "question") {
        return {
          ready: true, resource, fileName: names.question,
          url: await gen.createSignedUrl(paths.question, names.question),
        };
      }
    }
    // Older purchases only have a single combined booklet. It is still a valid
    // download, but it is never offered as a separated pair.
    if (avail.legacyCombined && resource === "question") {
      const fileName = names.question.replace("-Question-Paper", "");
      return { ready: true, resource, fileName, legacy: true, url: await gen.createSignedUrl(paths.combined, fileName) };
    }
    return null;
  };

  const existingKey = purchase.pdf_path?.startsWith("library/") ? gen.libraryKeyFromPath(purchase.pdf_path) : null;
  if (existingKey) {
    const ready = await linkFor(existingKey);
    if (ready) return ready;
  }

  const spec = await gen.specForPurchase(purchase);
  let job = await gen.ensurePaperJob(spec);
  if (job.status !== "completed" && advance) job = await gen.advancePaperJob(job.jobId);

  if (job.status === "completed" && job.pdfPath) {
    await gen.linkPurchasePdf(purchase.id, job.pdfPath);
    const ready = await linkFor(spec.libraryKey);
    if (ready) return ready;
    throw new Error("Your paper finished generating but the files could not be verified. Tap download again.");
  }
  return {
    ready: false,
    jobId: job.jobId,
    stage: job.stage,
    totalStages: job.totalStages,
    message: job.message,
    ...(job.status === "failed" ? { failed: true } : {}),
  };
}

export const startPaperDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ purchaseId: z.string().uuid(), resource: resourceSchema.optional() }).parse(i))
  .handler(async ({ data, context }): Promise<DownloadStep> => {
    const row = await ownedPurchase(data.purchaseId, { userId: context.userId as string });
    return stepFor(row, false, data.resource ?? "question");
  });

export const advancePaperDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ purchaseId: z.string().uuid(), resource: resourceSchema.optional() }).parse(i))
  .handler(async ({ data, context }): Promise<DownloadStep> => {
    const row = await ownedPurchase(data.purchaseId, { userId: context.userId as string });
    return stepFor(row, true, data.resource ?? "question");
  });

export const startGuestPaperDownload = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) =>
    z.object({ purchaseId: z.string().uuid(), guestId: guestIdSchema, resource: resourceSchema.optional() }).parse(i),
  )
  .handler(async ({ data }): Promise<DownloadStep> => {
    const row = await ownedPurchase(data.purchaseId, { guestId: data.guestId });
    return stepFor(row, false, data.resource ?? "question");
  });

export const advanceGuestPaperDownload = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) =>
    z.object({ purchaseId: z.string().uuid(), guestId: guestIdSchema, resource: resourceSchema.optional() }).parse(i),
  )
  .handler(async ({ data }): Promise<DownloadStep> => {
    const row = await ownedPurchase(data.purchaseId, { guestId: data.guestId });
    return stepFor(row, true, data.resource ?? "question");
  });

/** What a buyer can actually download right now, so no button lies. */
export type PaperResourceState = {
  /** Real question paper + matching mark scheme (+ ZIP) are stored. */
  pair: boolean;
  /** Only an older combined booklet exists; never presented as a pair. */
  legacyOnly: boolean;
  /** Nothing stored yet — the pair is produced on first download. */
  notGenerated: boolean;
};

async function resourceState(purchase: {
  id: string;
  paper_label: string | null;
  notes: string | null;
  pdf_path: string | null;
}): Promise<PaperResourceState> {
  const gen = await import("@/lib/paper-generation.server");
  const key =
    (purchase.pdf_path?.startsWith("library/") ? gen.libraryKeyFromPath(purchase.pdf_path) : null) ??
    (await gen.specForPurchase(purchase)).libraryKey;
  const avail = await gen.resourceAvailability(key);
  const pair = avail.question && avail.markscheme;
  return { pair, legacyOnly: !pair && avail.legacyCombined, notGenerated: !pair && !avail.legacyCombined };
}

export const getPaperResourceState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ purchaseId: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }): Promise<PaperResourceState> => {
    const row = await ownedPurchase(data.purchaseId, { userId: context.userId as string });
    return resourceState(row);
  });

export const getGuestPaperResourceState = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ purchaseId: z.string().uuid(), guestId: guestIdSchema }).parse(i))
  .handler(async ({ data }): Promise<PaperResourceState> => {
    const row = await ownedPurchase(data.purchaseId, { guestId: data.guestId });
    return resourceState(row);
  });


