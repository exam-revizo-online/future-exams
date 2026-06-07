import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const BUCKET = "predicted-papers";

async function generateQuestions(label: string, notes: string): Promise<string> {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("LOVABLE_API_KEY missing");
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        {
          role: "system",
          content:
            "You are a senior UK exam paper author. Write original predicted exam questions in the style of the named UK exam board (AQA, Edexcel, OCR etc.) without copying any real past paper. Match official spec, mark allocation, assessment objectives and difficulty. Output clean plain text only. Use 'Question 1.' headings, 'a)', 'b)' sub-parts and '[X marks]' tags. No markdown, no emojis, no preamble.",
        },
        {
          role: "user",
          content: `Write a full Revizo Predicted Paper for: ${label}.\nContext: ${notes}.\nInclude 8-12 questions totalling roughly 80 marks, mixing short-answer, structured and extended-response. End with a brief mark scheme summary section titled 'Indicative Mark Scheme'.`,
        },
      ],
    }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`AI generation failed (${res.status}): ${t.slice(0, 200)}`);
  }
  const j: any = await res.json();
  const text = j?.choices?.[0]?.message?.content;
  if (!text || typeof text !== "string") throw new Error("AI returned empty content");
  return text;
}

async function renderPdf(label: string, body: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const margin = 56;
  const pageWidth = 595;
  const pageHeight = 842;
  const maxWidth = pageWidth - margin * 2;
  const lineHeight = 14;
  const fontSize = 11;

  // Sanitise to WinAnsi-printable characters (pdf-lib StandardFonts limitation).
  const sanitize = (s: string) =>
    s
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/\u2026/g, "...")
      .replace(/[^\x09\x0A\x20-\x7E]/g, "");

  const wrap = (text: string, f: typeof font, size: number) => {
    const out: string[] = [];
    for (const rawLine of text.split(/\r?\n/)) {
      const line = sanitize(rawLine);
      if (!line) { out.push(""); continue; }
      const words = line.split(" ");
      let cur = "";
      for (const w of words) {
        const test = cur ? cur + " " + w : w;
        if (f.widthOfTextAtSize(test, size) > maxWidth && cur) {
          out.push(cur);
          cur = w;
        } else cur = test;
      }
      if (cur) out.push(cur);
    }
    return out;
  };

  let page = pdf.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  // Header
  page.drawText("Revizo Predicted Paper", { x: margin, y, size: 18, font: bold, color: rgb(0.13, 0.4, 0.95) });
  y -= 22;
  page.drawText(sanitize(label), { x: margin, y, size: 12, font: bold, color: rgb(0.1, 0.1, 0.15) });
  y -= 16;
  page.drawText("Custom Revizo paper — not an official exam board paper.", {
    x: margin, y, size: 9, font, color: rgb(0.45, 0.45, 0.5),
  });
  y -= 22;
  page.drawLine({
    start: { x: margin, y }, end: { x: pageWidth - margin, y },
    thickness: 0.5, color: rgb(0.8, 0.8, 0.85),
  });
  y -= 18;

  const lines = wrap(body, font, fontSize);
  for (const line of lines) {
    if (y < margin + lineHeight) {
      page = pdf.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
    const isHeading = /^Question\s+\d+\.|^Indicative Mark Scheme/i.test(line);
    page.drawText(line, {
      x: margin, y,
      size: isHeading ? 12 : fontSize,
      font: isHeading ? bold : font,
      color: rgb(0.1, 0.1, 0.15),
    });
    y -= lineHeight;
  }

  return pdf.save();
}

async function ensurePdfForPurchase(purchaseId: string, userId: string): Promise<string> {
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
  const notes = row.notes ?? "";
  const body = await generateQuestions(label, notes);
  const pdf = await renderPdf(label, body);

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
  .inputValidator((input) =>
    z.object({ purchaseId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const path = await ensurePdfForPurchase(data.purchaseId, userId);
    const { data: signed, error } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUrl(path, 300, { download: `${path.split("/").pop()}` });
    if (error || !signed) throw new Error(error?.message ?? "Could not create download link");
    return { url: signed.signedUrl, expiresIn: 300 };
  });
