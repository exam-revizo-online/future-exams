// Server-only, premium Revizo PDF renderer used by practice papers and bundle items.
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

/** Which document is being produced from one generated draft. */
export type PaperResource = "question" | "markscheme" | "combined";

/**
 * Mandatory independence notice. Printed inside every resource we produce so a
 * loose page can never be mistaken for official exam-board material.
 */
export const INDEPENDENCE_DISCLAIMER =
  "Independent Revizo practice material written in a familiar exam-board style. This is not an official examination paper and is not endorsed by any exam board.";

/** Sections allowed in a question-paper-only document (no answers of any kind). */
const QUESTION_ONLY_KINDS = new Set<RevizoSection["kind"]>(["instructions", "formulae", "questions"]);

export interface RenderPaperOptions {
  // Cover
  title: string;             // e.g. "GCSE Mathematics, Practice Paper 1"
  subject: string;
  examBoardStyle: string;    // e.g. "AQA-style"
  paperNumber?: string;      // e.g. "Paper 1 (Non-Calculator)"
  tier?: string;             // e.g. "Higher" | "Foundation"
  timeAllowed?: string;      // e.g. "1 hour 30 minutes"
  totalMarks?: number;       // e.g. 80
  sections: RevizoSection[];
  /**
   * "question"   – questions only: no answers, mark scheme or study pages.
   * "markscheme" – the matching mark scheme on its own, same numbering.
   * "combined"   – legacy single booklet with everything (default).
   */
  resource?: PaperResource;
}


// A4 dimensions in PDF points (1pt = 1/72"). 595 x 842 = 210 x 297 mm.
const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 70;                       // ~24.7mm, proper print margin
const MAX_W = PAGE_W - MARGIN * 2;
const LINE_H = 18;                       // generous exam-booklet line height
const FONT_SIZE = 11;                    // body copy
const PARA_GAP = 14;                     // gap between paragraphs
const MARKS_COL_W = 70;                  // reserved right-hand marks column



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

function estimateWrappedHeight(text: string, font: PDFFont, size: number, width = MAX_W) {
  const lines = wrap(text, font, size, width).filter((line) => line.trim().length > 0);
  return Math.max(LINE_H, lines.length * LINE_H) + PARA_GAP;
}

function ensureSpace(ctx: PaintCtx, needed: number) {
  if (ctx.y - needed < MARGIN + 44) newPage(ctx);
}

function paintSectionHeader(ctx: PaintCtx, kind: RevizoSection["kind"], titleOverride?: string, startNewPage = true) {
  const meta = SECTION_META[kind];
  const title = titleOverride || meta.title;
  // Every major section starts on its own page for a professional exam-paper feel.
  if (startNewPage) newPage(ctx);
  const accent = rgb(...meta.accent);
  ctx.page.drawText("REVIZO PRACTICE PAPER", { x: MARGIN, y: ctx.y, size: 8, font: ctx.bold, color: rgb(0.46, 0.48, 0.56) });
  ctx.y -= 20;
  ctx.page.drawRectangle({ x: MARGIN, y: ctx.y - 40, width: MAX_W, height: 40, color: rgb(0.965, 0.975, 1) });
  ctx.page.drawRectangle({ x: MARGIN, y: ctx.y - 40, width: 5, height: 40, color: accent });
  ctx.page.drawText(sanitize(title), { x: MARGIN + 18, y: ctx.y - 25, size: 15, font: ctx.bold, color: rgb(0.08, 0.10, 0.18) });
  ctx.y -= 66;
}

/** Prints the independence notice in a bordered band, clearly readable. */
function paintDisclaimerBlock(ctx: PaintCtx) {
  const lines = wrap(INDEPENDENCE_DISCLAIMER, ctx.font, 9, MAX_W - 28);
  const h = lines.length * 12 + 20;
  ensureSpace(ctx, h + 18);
  const top = ctx.y;
  ctx.page.drawRectangle({
    x: MARGIN, y: top - h, width: MAX_W, height: h,
    color: rgb(1, 0.98, 0.94), borderColor: rgb(0.90, 0.78, 0.55), borderWidth: 0.6,
  });
  let ly = top - 16;
  for (const line of lines) {
    ctx.page.drawText(line, { x: MARGIN + 14, y: ly, size: 9, font: ctx.font, color: rgb(0.35, 0.28, 0.14) });
    ly -= 12;
  }
  ctx.y -= h + 16;
}


function paintInlineInfoBlock(ctx: PaintCtx, kind: RevizoSection["kind"], body: string) {
  const meta = SECTION_META[kind];
  ensureSpace(ctx, 86);
  const accent = rgb(...meta.accent);
  const top = ctx.y;
  ctx.page.drawRectangle({
    x: MARGIN, y: top - 30, width: MAX_W, height: 30,
    color: rgb(0.985, 0.99, 1), borderColor: rgb(0.86, 0.88, 0.94), borderWidth: 0.4,
  });
  ctx.page.drawRectangle({ x: MARGIN, y: top - 30, width: 4, height: 30, color: accent });
  ctx.page.drawText(meta.title, { x: MARGIN + 14, y: top - 20, size: 11, font: ctx.bold, color: rgb(0.12, 0.14, 0.22) });
  ctx.y -= 44;
  paintBody(ctx, body);
  ctx.y -= 8;
}

function drawWorkspace(ctx: PaintCtx, height: number) {
  const h = Math.max(88, Math.min(460, height));
  ensureSpace(ctx, h + 28);
  const top = ctx.y;
  ctx.page.drawRectangle({
    x: MARGIN, y: top - h, width: MAX_W, height: h,
    borderColor: rgb(0.80, 0.82, 0.88), borderWidth: 0.5,
  });
  // Ruled lines every 22pt
  for (let y = top - 24; y >= top - h + 12; y -= 24) {
    ctx.page.drawLine({
      start: { x: MARGIN + 10, y }, end: { x: PAGE_W - MARGIN - 10, y },
      thickness: 0.35, color: rgb(0.84, 0.85, 0.90),
    });
  }
  ctx.y -= h + PARA_GAP + 8;
}

function drawFigurePlaceholder(ctx: PaintCtx, desc: string) {
  const boxH = /graph|map|circuit|apparatus|diagram|structure|molecule/i.test(desc) ? 190 : 150;
  ensureSpace(ctx, boxH + 34);
  const top = ctx.y;
  ctx.page.drawRectangle({
    x: MARGIN, y: top - boxH, width: MAX_W, height: boxH,
    borderColor: rgb(0.55, 0.60, 0.75), borderWidth: 0.8,
    color: rgb(0.99, 0.995, 1),
  });
  ctx.page.drawText("Figure", { x: MARGIN + 12, y: top - 18, size: 9, font: ctx.bold, color: rgb(0.35, 0.40, 0.55) });
  const capLines = wrap(desc, ctx.font, 9, MAX_W - 24);
  let cy = top - 36;
  for (const line of capLines.slice(0, 6)) {
    ctx.page.drawText(line, { x: MARGIN + 12, y: cy, size: 9, font: ctx.font, color: rgb(0.35, 0.40, 0.55) });
    cy -= 12;
  }
  ctx.y -= boxH + PARA_GAP + 8;
}

function drawTable(ctx: PaintCtx, rows: string[][]) {
  if (!rows.length) return;
  const cols = Math.max(...rows.map(r => r.length));
  const colW = MAX_W / cols;
  const rowH = 30;
  for (let i = 0; i < rows.length; i++) {
    ensureSpace(ctx, rowH + 12);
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
        x: x + 7, y: top - 19, size: 9.5,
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
      ensureSpace(ctx, 220);
      ctx.y -= 10; // extra top space before a new question
    }

    // Real exam papers print marks in a dedicated right-hand column. Pull any
    // trailing "[3 marks]" out of the sentence and reserve space for it so the
    // question text can never wrap into / collide with the mark allocation.
    const marksMatch = trimmed.match(/\[\s*(\d+)\s*marks?\s*\]\s*$/i);
    const marksLabel = marksMatch ? `[${marksMatch[1]} mark${marksMatch[1] === "1" ? "" : "s"}]` : null;
    const lineText = marksLabel ? raw.replace(/\s*\[\s*\d+\s*marks?\s*\]\s*$/i, "") : raw;
    const indent = isSub ? 22 : 0;
    const textWidth = MAX_W - indent - (marksLabel ? MARKS_COL_W : 0);

    const wrapped = wrap(lineText, isHeading ? ctx.bold : ctx.font, isHeading ? 12.5 : FONT_SIZE, textWidth);
    if (!isHeading) ensureSpace(ctx, estimateWrappedHeight(lineText, ctx.font, FONT_SIZE, textWidth));
    let marksDrawn = !marksLabel;
    for (const line of wrapped) {
      ensureSpace(ctx, LINE_H + 8);
      ctx.page.drawText(line, {
        x: MARGIN + indent,
        y: ctx.y,
        size: isHeading ? 12.5 : FONT_SIZE,
        font: isHeading ? ctx.bold : ctx.font,
        color: rgb(0.10, 0.10, 0.18),
      });
      if (!marksDrawn && marksLabel) {
        const mw = ctx.bold.widthOfTextAtSize(marksLabel, 9.5);
        ctx.page.drawText(marksLabel, {
          x: PAGE_W - MARGIN - mw,
          y: ctx.y,
          size: 9.5,
          font: ctx.bold,
          color: rgb(0.35, 0.40, 0.55),
        });
        marksDrawn = true;
      }
      ctx.y -= isHeading ? LINE_H + 6 : LINE_H;
    }
    if (marksLabel && !marksDrawn) {
      // Text was empty; still show the allocation.
      const mw = ctx.bold.widthOfTextAtSize(marksLabel, 9.5);
      ensureSpace(ctx, LINE_H + 8);
      ctx.page.drawText(marksLabel, { x: PAGE_W - MARGIN - mw, y: ctx.y, size: 9.5, font: ctx.bold, color: rgb(0.35, 0.40, 0.55) });
      ctx.y -= LINE_H;
    }
    if (isHeading) ctx.y -= 10;
    else if (isSub) ctx.y -= 6;
    else if (isBullet) ctx.y -= 4;
    i++;
  }


  ctx.y -= PARA_GAP;
}

/**
 * Embed the official Revizo subject cover as a full-bleed A4 page.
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
  const resource: PaperResource = opts.resource ?? "combined";
  // A question paper must never carry answers, mark schemes or study pages, and
  // a mark scheme is only the scheme itself — same questions, same numbering.
  const sections =
    resource === "question"
      ? opts.sections.filter((s) => QUESTION_ONLY_KINDS.has(s.kind))
      : resource === "markscheme"
        ? opts.sections.filter((s) => s.kind === "markscheme")
        : opts.sections;

  if (resource === "markscheme" && sections.length === 0) {
    throw new Error("No mark scheme content available for this paper");
  }
  if (resource === "question" && !sections.some((s) => s.kind === "questions")) {
    throw new Error("No question content available for this paper");
  }

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  // Page 1: the official uploaded Revizo subject cover. No generated fallback.
  const coverLookup = `${opts.subject} ${opts.title}`;
  const coverPage = await paintOfficialCover(
    pdf,
    coverLookup,
    resource === "markscheme" ? "MARK SCHEME" : undefined,
    bold,
  );
  if (!coverPage) {
    throw new Error(`No official Revizo front cover found for subject: ${opts.subject}`);
  }
  const ctx: PaintCtx = {
    pdf, font, bold,
    page: coverPage,
    pages: [coverPage],
    y: PAGE_H - MARGIN,
    title: opts.title,
  };

  // Question paper + supporting sections. Instructions and formulae are folded
  // into the first Question Paper page so the paper begins immediately on page 2.
  const coverPages = new Set<PDFPage>([coverPage]);
  const leadInSections: RevizoSection[] = [];
  let disclaimerPrinted = false;
  for (const section of sections) {
    if (section.kind === "instructions" || section.kind === "formulae") {
      leadInSections.push(section);
      continue;
    }

    // In the combined booklet, insert a matching cover before the mark scheme so
    // it reads as a companion booklet rather than a continuation.
    if (section.kind === "markscheme" && resource === "combined") {
      const msCover = await paintOfficialCover(pdf, coverLookup, "MARK SCHEME", bold);
      if (msCover) {
        ctx.pages.push(msCover);
        coverPages.add(msCover);
      }
    }
    const title = section.kind === "free_text" ? section.title : undefined;
    paintSectionHeader(ctx, section.kind, title);
    if (!disclaimerPrinted) {
      paintDisclaimerBlock(ctx);
      disclaimerPrinted = true;
    }
    if (section.kind === "questions") {
      for (const leadIn of leadInSections) {
        paintInlineInfoBlock(ctx, leadIn.kind, leadIn.body);
      }
      leadInSections.length = 0;
    }
    paintBody(ctx, section.body);
  }

  for (const leadIn of leadInSections) {
    paintSectionHeader(ctx, leadIn.kind);
    if (!disclaimerPrinted) {
      paintDisclaimerBlock(ctx);
      disclaimerPrinted = true;
    }
    paintBody(ctx, leadIn.body);
  }

  // Footer on every content page (skip both cover pages when present).
  let contentPageNum = 1;
  const totalContentPages = ctx.pages.length - coverPages.size;
  for (const page of ctx.pages) {
    if (coverPages.has(page)) continue;
    drawFooter(page, font, contentPageNum, totalContentPages, opts.title);
    contentPageNum++;
  }

  return pdf.save();
}


