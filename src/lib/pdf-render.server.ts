// Server-only, premium Revizo PDF renderer used by predicted papers and bundle items.
// .server.ts extension guarantees this never bundles into client code.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { getCoverBytes } from "@/assets/paper-covers";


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

// A4 dimensions in PDF points (1pt = 1/72"). 595 x 842 = 210 x 297 mm.
const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 64;                       // ~22.6mm, generous exam-booklet margin
const MAX_W = PAGE_W - MARGIN * 2;
const LINE_H = 16;                       // more breathing room between lines
const FONT_SIZE = 11;                    // body copy
const PARA_GAP = 10;                     // gap between paragraphs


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
  // Every major section starts on its own page for a professional exam-paper feel.
  newPage(ctx);
  const accent = rgb(...meta.accent);
  ctx.page.drawRectangle({ x: MARGIN, y: ctx.y - 30, width: MAX_W, height: 30, color: rgb(0.96, 0.97, 1) });
  ctx.page.drawRectangle({ x: MARGIN, y: ctx.y - 30, width: 4, height: 30, color: accent });
  ctx.page.drawText(sanitize(title), { x: MARGIN + 14, y: ctx.y - 20, size: 13, font: ctx.bold, color: rgb(0.10, 0.10, 0.20) });
  ctx.y -= 46;
}

function drawWorkspace(ctx: PaintCtx, height: number) {
  const h = Math.max(28, Math.min(400, height));
  if (ctx.y - h < MARGIN + 50) newPage(ctx);
  const top = ctx.y;
  // Ruled lines every 22pt
  for (let y = top - 22; y >= top - h; y -= 22) {
    ctx.page.drawLine({
      start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y },
      thickness: 0.4, color: rgb(0.82, 0.83, 0.90),
    });
  }
  ctx.y -= h + PARA_GAP;
}

function drawFigurePlaceholder(ctx: PaintCtx, desc: string) {
  const boxH = 120;
  if (ctx.y - boxH < MARGIN + 50) newPage(ctx);
  const top = ctx.y;
  ctx.page.drawRectangle({
    x: MARGIN, y: top - boxH, width: MAX_W, height: boxH,
    borderColor: rgb(0.55, 0.60, 0.75), borderWidth: 0.8,
    color: rgb(0.98, 0.98, 1),
  });
  ctx.page.drawText("Figure", { x: MARGIN + 12, y: top - 18, size: 9, font: ctx.bold, color: rgb(0.35, 0.40, 0.55) });
  const capLines = wrap(desc, ctx.font, 9, MAX_W - 24);
  let cy = top - 36;
  for (const line of capLines.slice(0, 6)) {
    ctx.page.drawText(line, { x: MARGIN + 12, y: cy, size: 9, font: ctx.font, color: rgb(0.35, 0.40, 0.55) });
    cy -= 12;
  }
  ctx.y -= boxH + PARA_GAP;
}

function drawTable(ctx: PaintCtx, rows: string[][]) {
  if (!rows.length) return;
  const cols = Math.max(...rows.map(r => r.length));
  const colW = MAX_W / cols;
  const rowH = 22;
  for (let i = 0; i < rows.length; i++) {
    if (ctx.y - rowH < MARGIN + 50) newPage(ctx);
    const top = ctx.y;
    const isHead = i === 0;
    if (isHead) {
      ctx.page.drawRectangle({ x: MARGIN, y: top - rowH, width: MAX_W, height: rowH, color: rgb(0.94, 0.96, 1) });
    }
    for (let c = 0; c < cols; c++) {
      const x = MARGIN + c * colW;
      ctx.page.drawRectangle({
        x, y: top - rowH, width: colW, height: rowH,
        borderColor: rgb(0.75, 0.78, 0.88), borderWidth: 0.5,
      });
      const cell = sanitize(rows[i][c] ?? "").slice(0, 80);
      ctx.page.drawText(cell, {
        x: x + 6, y: top - 15, size: 9.5,
        font: isHead ? ctx.bold : ctx.font, color: rgb(0.12, 0.14, 0.22),
      });
    }
    ctx.y -= rowH;
  }
  ctx.y -= PARA_GAP;
}

function paintBody(ctx: PaintCtx, body: string) {
  const rawLines = body.split(/\r?\n/);
  let i = 0;
  while (i < rawLines.length) {
    const raw = rawLines[i];
    const trimmed = raw.trim();

    // Explicit page break
    if (/^\[NEWPAGE\]$/i.test(trimmed)) { if (ctx.y < PAGE_H - MARGIN - 60) newPage(ctx); i++; continue; }

    // Figure placeholder
    const figMatch = trimmed.match(/^\[FIGURE:\s*(.+?)\]$/i);
    if (figMatch) { drawFigurePlaceholder(ctx, figMatch[1]); i++; continue; }

    // Workspace ruled area
    const wsMatch = trimmed.match(/^\[WORKSPACE(?:\s+h=(\d+))?\]$/i);
    if (wsMatch) { drawWorkspace(ctx, wsMatch[1] ? parseInt(wsMatch[1], 10) : 80); i++; continue; }

    // Table block
    if (/^\[TABLE\]$/i.test(trimmed)) {
      const rows: string[][] = [];
      i++;
      while (i < rawLines.length && !/^\[\/TABLE\]$/i.test(rawLines[i].trim())) {
        const cells = rawLines[i].split("|").map(c => c.trim());
        if (cells.some(c => c.length > 0)) rows.push(cells);
        i++;
      }
      drawTable(ctx, rows);
      i++;
      continue;
    }

    // Blank line, small paragraph gap
    if (!trimmed) { ctx.y -= PARA_GAP; i++; continue; }

    const isHeading =
      /^Question\s+\d+\b/i.test(trimmed) ||
      /^Section\s+[A-Z]\b/i.test(trimmed) ||
      /^Part\s+\d+/i.test(trimmed);
    const isSub = /^[a-z]\)\s/i.test(trimmed) || /^\([a-z]\)/i.test(trimmed);
    const isBullet = /^[-•]\s/.test(trimmed);

    if (isHeading) {
      // Keep the question heading with the first few lines that follow it.
      if (ctx.y < MARGIN + 180) newPage(ctx);
      ctx.y -= 6; // extra top space before a new question
    }

    const wrapped = wrap(raw, isHeading ? ctx.bold : ctx.font, isHeading ? 12.5 : FONT_SIZE, MAX_W - (isSub ? 22 : 0));
    for (const line of wrapped) {
      if (ctx.y < MARGIN + 60) newPage(ctx);
      ctx.page.drawText(line, {
        x: MARGIN + (isSub ? 22 : 0),
        y: ctx.y,
        size: isHeading ? 12.5 : FONT_SIZE,
        font: isHeading ? ctx.bold : ctx.font,
        color: rgb(0.10, 0.10, 0.18),
      });
      ctx.y -= isHeading ? LINE_H + 4 : LINE_H;
    }
    if (isBullet) ctx.y -= 2;
    i++;
  }

  ctx.y -= PARA_GAP;
}

/**
 * Embed the official Revizo subject cover as a full-bleed A4 page. Falls back
 * to the generative cover when no subject match exists.
 */
async function paintOfficialCover(
  pdf: PDFDocument,
  subject: string,
  bandLabel?: string,   // e.g. "MARK SCHEME" - overlay band at the bottom
  boldFont?: PDFFont,
): Promise<PDFPage | null> {
  const bytes = getCoverBytes(subject);
  if (!bytes) return null;
  const img = await pdf.embedJpg(bytes);
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  // Cover artwork is 3:4-ish portrait; scale to fit the A4 page, preserving aspect.
  const scale = Math.max(PAGE_W / img.width, PAGE_H / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  page.drawImage(img, { x: (PAGE_W - w) / 2, y: (PAGE_H - h) / 2, width: w, height: h });
  if (bandLabel && boldFont) {
    // Subtle branded band overlay (used for mark scheme cover)
    const bandH = 54;
    const bandY = 96;
    page.drawRectangle({ x: 0, y: bandY, width: PAGE_W, height: bandH, color: rgb(0, 0, 0), opacity: 0.72 });
    const size = 22;
    const tw = boldFont.widthOfTextAtSize(bandLabel, size);
    page.drawText(bandLabel, {
      x: (PAGE_W - tw) / 2, y: bandY + (bandH - size) / 2 + 4,
      size, font: boldFont, color: rgb(1, 1, 1),
    });
  }
  return page;
}

export async function renderRevizoPaperPdf(opts: RenderPaperOptions): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  // Page 1: official Revizo subject cover (falls back to generative cover).
  const official = await paintOfficialCover(pdf, opts.subject, undefined, bold);
  let coverPage: PDFPage;
  if (official) {
    coverPage = official;
  } else {
    coverPage = pdf.addPage([PAGE_W, PAGE_H]);
  }
  const ctx: PaintCtx = {
    pdf, font, bold,
    page: coverPage,
    pages: [coverPage],
    y: PAGE_H - MARGIN,
    title: opts.title,
  };
  if (!official) paintCover(ctx, opts);

  // Question paper + supporting sections. Each section starts on its own page.
  for (const section of opts.sections) {
    // Insert a matching cover before the mark scheme so it feels like a
    // companion booklet rather than a continuation of the question paper.
    if (section.kind === "markscheme") {
      const msCover = await paintOfficialCover(pdf, opts.subject, "MARK SCHEME", bold);
      if (msCover) ctx.pages.push(msCover);
    }
    const title = section.kind === "free_text" ? section.title : undefined;
    paintSectionHeader(ctx, section.kind, title);
    paintBody(ctx, section.body);
  }

  // Footer on every content page (skip both cover pages when present).
  const coverPages = new Set<PDFPage>([coverPage]);
  for (let i = 0; i < ctx.pages.length; i++) {
    if (coverPages.has(ctx.pages[i])) continue;
    drawFooter(ctx.pages[i], font, i, ctx.pages.length - coverPages.size, opts.title);
  }

  return pdf.save();
}

