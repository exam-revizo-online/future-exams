// Server-only, premium Revizo PDF renderer used by predicted papers and bundle items.
// .server.ts extension guarantees this never bundles into client code.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

export type RevizoSection =
  | { kind: "instructions"; body: string }
  | { kind: "formulae"; body: string }
  | { kind: "questions"; body: string }
  | { kind: "markscheme"; body: string }
  | { kind: "common_mistakes"; body: string }
  | { kind: "grade_booster"; body: string }
  | { kind: "topic_checklist"; body: string }
  | { kind: "most_likely_topics"; body: string }
  | { kind: "if_wrong_revise"; body: string }
  | { kind: "model_answers"; body: string }
  | { kind: "free_text"; title: string; body: string };

const SECTION_META: Record<RevizoSection["kind"], { title: string; accent: [number, number, number] }> = {
  instructions:        { title: "Instructions to Candidates",       accent: [0.13, 0.40, 0.95] },
  formulae:            { title: "Key Formulae & Information",       accent: [0.10, 0.55, 0.45] },
  questions:           { title: "Question Paper",                   accent: [0.13, 0.40, 0.95] },
  markscheme:          { title: "Mark Scheme",                      accent: [0.65, 0.27, 0.50] },
  common_mistakes:     { title: "Common Mistakes to Avoid",         accent: [0.85, 0.45, 0.10] },
  grade_booster:       { title: "Grade Booster Tips",               accent: [0.10, 0.55, 0.45] },
  topic_checklist:     { title: "Topic Checklist",                  accent: [0.30, 0.35, 0.85] },
  most_likely_topics:  { title: "Most Likely Topics This Year",     accent: [0.30, 0.35, 0.85] },
  if_wrong_revise:     { title: "If You Got This Wrong, Revise…",   accent: [0.85, 0.45, 0.10] },
  model_answers:       { title: "Model Answers",                    accent: [0.10, 0.55, 0.45] },
  free_text:           { title: "",                                 accent: [0.13, 0.40, 0.95] },
};

export interface RenderPaperOptions {
  // Cover
  title: string;             // e.g. "GCSE Mathematics, Predicted Paper 1"
  subject: string;
  examBoardStyle: string;    // e.g. "AQA-style"
  paperNumber?: string;      // e.g. "Paper 1 (Non-Calculator)"
  tier?: string;             // e.g. "Higher" | "Foundation"
  timeAllowed?: string;      // e.g. "1 hour 30 minutes"
  totalMarks?: number;       // e.g. 80
  sections: RevizoSection[];
}

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 56;
const MAX_W = PAGE_W - MARGIN * 2;
const LINE_H = 14.5;
const FONT_SIZE = 10.5;
const PARA_GAP = 6;

function sanitize(s: string) {
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x09\x0A\x20-\x7E]/g, "");
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = sanitize(raw);
    if (!line) { out.push(""); continue; }
    const words = line.split(" ");
    let cur = "";
    for (const w of words) {
      const test = cur ? cur + " " + w : w;
      if (font.widthOfTextAtSize(test, size) > width && cur) {
        out.push(cur);
        cur = w;
      } else cur = test;
    }
    if (cur) out.push(cur);
  }
  return out;
}

function drawFooter(page: PDFPage, font: PDFFont, pageNum: number, totalPages: number, title: string) {
  page.drawLine({
    start: { x: MARGIN, y: 38 }, end: { x: PAGE_W - MARGIN, y: 38 },
    thickness: 0.3, color: rgb(0.82, 0.82, 0.86),
  });
  page.drawText(sanitize(title), { x: MARGIN, y: 24, size: 8, font, color: rgb(0.5, 0.5, 0.55) });
  const right = `Revizo  ·  Page ${pageNum} of ${totalPages}`;
  const w = font.widthOfTextAtSize(right, 8);
  page.drawText(right, { x: PAGE_W - MARGIN - w, y: 24, size: 8, font, color: rgb(0.5, 0.5, 0.55) });
}

interface PaintCtx {
  pdf: PDFDocument;
  font: PDFFont;
  bold: PDFFont;
  page: PDFPage;
  y: number;
  pages: PDFPage[];
  title: string;
}

function newPage(ctx: PaintCtx) {
  ctx.page = ctx.pdf.addPage([PAGE_W, PAGE_H]);
  ctx.pages.push(ctx.page);
  ctx.y = PAGE_H - MARGIN;
}

function ensureSpace(ctx: PaintCtx, needed: number) {
  if (ctx.y - needed < MARGIN + 30) newPage(ctx);
}

function paintCover(ctx: PaintCtx, opts: RenderPaperOptions) {
  const p = ctx.page;
  // Top brand strip
  p.drawRectangle({ x: 0, y: PAGE_H - 90, width: PAGE_W, height: 90, color: rgb(0.13, 0.40, 0.95) });
  p.drawRectangle({ x: 0, y: PAGE_H - 96, width: PAGE_W, height: 6, color: rgb(0.65, 0.27, 0.85) });
  p.drawText("REVIZO", { x: MARGIN, y: PAGE_H - 50, size: 28, font: ctx.bold, color: rgb(1, 1, 1) });
  p.drawText("Premium Predicted Paper", { x: MARGIN, y: PAGE_H - 72, size: 11, font: ctx.font, color: rgb(0.93, 0.95, 1) });

  // Card
  const cardTop = PAGE_H - 140;
  const cardH = 280;
  p.drawRectangle({ x: MARGIN, y: cardTop - cardH, width: MAX_W, height: cardH,
    color: rgb(0.98, 0.98, 1), borderColor: rgb(0.85, 0.87, 0.95), borderWidth: 0.6 });

  let y = cardTop - 32;
  p.drawText(sanitize(opts.subject.toUpperCase()), { x: MARGIN + 24, y, size: 10, font: ctx.bold, color: rgb(0.45, 0.45, 0.55) });
  y -= 24;
  // Title wrap
  const titleLines = wrap(opts.title, ctx.bold, 22, MAX_W - 48);
  for (const line of titleLines.slice(0, 3)) {
    p.drawText(line, { x: MARGIN + 24, y, size: 22, font: ctx.bold, color: rgb(0.08, 0.10, 0.20) });
    y -= 26;
  }
  y -= 6;
  p.drawText(sanitize(`${opts.examBoardStyle}  ·  Written by Revizo`), { x: MARGIN + 24, y, size: 11, font: ctx.font, color: rgb(0.40, 0.40, 0.50) });

  // Meta rows
  y -= 26;
  const meta: Array<[string, string]> = [];
  if (opts.paperNumber) meta.push(["Paper", opts.paperNumber]);
  if (opts.tier) meta.push(["Tier", opts.tier]);
  if (opts.timeAllowed) meta.push(["Time allowed", opts.timeAllowed]);
  if (opts.totalMarks != null) meta.push(["Total marks", String(opts.totalMarks)]);

  for (const [label, value] of meta) {
    p.drawText(sanitize(label.toUpperCase()), { x: MARGIN + 24, y, size: 8, font: ctx.bold, color: rgb(0.55, 0.55, 0.65) });
    p.drawText(sanitize(value), { x: MARGIN + 130, y, size: 11, font: ctx.font, color: rgb(0.10, 0.10, 0.18) });
    y -= 18;
  }

  // Disclaimer band near the bottom of the cover
  const bandY = 110;
  p.drawRectangle({ x: MARGIN, y: bandY, width: MAX_W, height: 70,
    color: rgb(1, 0.98, 0.93), borderColor: rgb(0.95, 0.85, 0.65), borderWidth: 0.6 });
  const disclaimerLines = wrap(
    `Revizo predicted papers are independent revision resources written in the style of ${opts.examBoardStyle.replace(/-style$/i, "")}. They are not produced or endorsed by any exam board. Real questions, mark schemes and grade boundaries are set by official boards.`,
    ctx.font, 9, MAX_W - 28,
  );
  let dy = bandY + 56;
  p.drawText("Important", { x: MARGIN + 14, y: dy, size: 9, font: ctx.bold, color: rgb(0.65, 0.45, 0.05) });
  dy -= 13;
  for (const line of disclaimerLines.slice(0, 4)) {
    p.drawText(line, { x: MARGIN + 14, y: dy, size: 9, font: ctx.font, color: rgb(0.45, 0.35, 0.10) });
    dy -= 11;
  }
}

function paintSectionHeader(ctx: PaintCtx, kind: RevizoSection["kind"], titleOverride?: string) {
  const meta = SECTION_META[kind];
  const title = titleOverride || meta.title;
  ensureSpace(ctx, 60);
  const accent = rgb(...meta.accent);
  // Header bar
  ctx.page.drawRectangle({ x: MARGIN, y: ctx.y - 26, width: MAX_W, height: 26, color: rgb(0.96, 0.97, 1) });
  ctx.page.drawRectangle({ x: MARGIN, y: ctx.y - 26, width: 4, height: 26, color: accent });
  ctx.page.drawText(sanitize(title), { x: MARGIN + 14, y: ctx.y - 18, size: 12, font: ctx.bold, color: rgb(0.10, 0.10, 0.20) });
  ctx.y -= 36;
}

function paintBody(ctx: PaintCtx, body: string) {
  const lines = wrap(body, ctx.font, FONT_SIZE, MAX_W);
  for (const line of lines) {
    if (ctx.y < MARGIN + 50) newPage(ctx);
    const stripped = line.trim();
    const isHeading =
      /^Question\s+\d+\b/i.test(stripped) ||
      /^Section\s+[A-Z]\b/i.test(stripped) ||
      /^Part\s+\d+/i.test(stripped);
    const isSub = /^[a-z]\)\s/i.test(stripped) || /^\([a-z]\)/i.test(stripped);
    const isBullet = /^[-•]\s/.test(stripped);

    ctx.page.drawText(line, {
      x: MARGIN + (isSub ? 14 : 0),
      y: ctx.y,
      size: isHeading ? 12 : FONT_SIZE,
      font: isHeading ? ctx.bold : ctx.font,
      color: rgb(0.10, 0.10, 0.18),
    });
    ctx.y -= isHeading ? LINE_H + 4 : LINE_H;
    if (isBullet) ctx.y -= 1;
  }
  ctx.y -= 6;
}

export async function renderRevizoPaperPdf(opts: RenderPaperOptions): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const cover = pdf.addPage([PAGE_W, PAGE_H]);
  const ctx: PaintCtx = {
    pdf, font, bold,
    page: cover,
    pages: [cover],
    y: PAGE_H - MARGIN,
    title: opts.title,
  };
  paintCover(ctx, opts);

  // New page for sections
  newPage(ctx);

  for (const section of opts.sections) {
    const title = section.kind === "free_text" ? section.title : undefined;
    paintSectionHeader(ctx, section.kind, title);
    paintBody(ctx, section.body);
  }

  // Footer on every page (skip cover)
  for (let i = 1; i < ctx.pages.length; i++) {
    drawFooter(ctx.pages[i], font, i, ctx.pages.length - 1, opts.title);
  }

  return pdf.save();
}
