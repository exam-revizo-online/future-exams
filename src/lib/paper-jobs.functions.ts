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

async function stepFor(purchase: { id: string; paper_label: string | null; notes: string | null; pdf_path: string | null }, advance: boolean): Promise<DownloadStep> {
  const gen = await import("@/lib/paper-generation.server");
  const label = purchase.paper_label ?? "Revizo Practice Paper";
  // GCSE PE isn't written yet, so never attempt generation for it.
  const { isPePaper, PE_UNAVAILABLE_MESSAGE } = await import("@/lib/pe-availability");
  if (isPePaper(label) || isPePaper(purchase.notes)) throw new Error(PE_UNAVAILABLE_MESSAGE);
  const fileName = `${label.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "")}.pdf`;


  if (purchase.pdf_path?.startsWith("library/")) {
    return { ready: true, url: await gen.createSignedUrl(purchase.pdf_path, fileName) };
  }

  const spec = await gen.specForPurchase(purchase);
  let job = await gen.ensurePaperJob(spec);
  if (job.status !== "completed" && advance) job = await gen.advancePaperJob(job.jobId);

  if (job.status === "completed" && job.pdfPath) {
    await gen.linkPurchasePdf(purchase.id, job.pdfPath);
    return { ready: true, url: await gen.createSignedUrl(job.pdfPath, fileName) };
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
  .inputValidator((i) => z.object({ purchaseId: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }): Promise<DownloadStep> => {
    const row = await ownedPurchase(data.purchaseId, { userId: context.userId as string });
    return stepFor(row, false);
  });

export const advancePaperDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ purchaseId: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }): Promise<DownloadStep> => {
    const row = await ownedPurchase(data.purchaseId, { userId: context.userId as string });
    return stepFor(row, true);
  });

export const startGuestPaperDownload = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ purchaseId: z.string().uuid(), guestId: guestIdSchema }).parse(i))
  .handler(async ({ data }): Promise<DownloadStep> => {
    const row = await ownedPurchase(data.purchaseId, { guestId: data.guestId });
    return stepFor(row, false);
  });

export const advanceGuestPaperDownload = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ purchaseId: z.string().uuid(), guestId: guestIdSchema }).parse(i))
  .handler(async ({ data }): Promise<DownloadStep> => {
    const row = await ownedPurchase(data.purchaseId, { guestId: data.guestId });
    return stepFor(row, true);
  });
