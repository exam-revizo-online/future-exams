import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

const BUCKET = "predicted-papers";

async function ensurePdfForPurchase(purchaseId: string, userId: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { renderRevizoPaperPdf } = await import("@/lib/pdf-render.server");
  const { generatePaperSections } = await import("@/lib/ai-paper.server");

  const { data: row, error } = await supabaseAdmin
    .from("purchases")
    .select("id, user_id, status, paper_label, notes, pdf_path")
    .eq("id", purchaseId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) throw new Error("Purchase not found");
  if (row.user_id !== userId) throw new Error("Not your purchase");
  if (row.status !== "paid") throw new Error("Payment not yet confirmed");
  if (row.pdf_path) return row.pdf_path;

  const label = row.paper_label ?? "Revizo Predicted Paper";
  // Guess board + subject from the label, e.g. "GCSE Mathematics (AQA) — Revizo Predicted Paper"
  const boardMatch = label.match(/\(([^)]+)\)/);
  const board = boardMatch?.[1]?.split(",")[0].trim() || "AQA";
  const subjectMatch = label.match(/^(?:GCSE|A-Level|AS-Level)\s+([^()—-]+)/i);
  const subject = subjectMatch?.[1].trim() || "Revision";
  const tier = /foundation/i.test(label) ? "Foundation" : "Higher";

  const sections = await generatePaperSections({
    paperLabel: label, subject,
    examBoardStyle: board, tier,
    notes: row.notes ?? undefined,
  });

  const pdf = await renderRevizoPaperPdf({
    title: label,
    subject,
    examBoardStyle: `${board}-style`,
    tier,
    timeAllowed: /a-level/i.test(label) ? "2 hours" : "1 hour 30 minutes",
    totalMarks: /a-level/i.test(label) ? 100 : 80,
    sections,
  });

  const path = `${userId}/${purchaseId}.pdf`;
  const { error: upErr } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(path, pdf, { contentType: "application/pdf", upsert: true });
  if (upErr) throw new Error(`Upload failed: ${upErr.message}`);

  await supabaseAdmin.from("purchases").update({ pdf_path: path }).eq("id", purchaseId);
  return path;
}

export const getPredictedPaperDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ purchaseId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = await ensurePdfForPurchase(data.purchaseId, context.userId);
    const fileName = path.split("/").pop() ?? "revizo-paper.pdf";
    const { data: signed, error } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUrl(path, 300, { download: fileName });
    if (error || !signed) throw new Error(error?.message ?? "Could not create download link");
    return { url: signed.signedUrl, expiresIn: 300 };
  });
