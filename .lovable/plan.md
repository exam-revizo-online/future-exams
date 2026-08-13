# GCSE Mathematics: full Paper 1–3, both tiers, four styles, paired mark schemes

## What exists today

- The selector (`VariantConfigurator` + `PaperCarousel`) already shows "Choose your paper", "Exam board style — Written in the style of your board", tier and paper. Maths already lists Paper 1, 2 and 3.
- WJEC/Eduqas-style is currently marked **coming soon** for Maths, so that quarter of the grid is locked.
- Papers are **generated per variant by the Revizo AI pipeline** and cached as a PDF in project storage (`predicted-papers` bucket, keyed by variant). They are not 48 hand-authored files.
- Today one single PDF contains the questions **and** the mark scheme **and** extra study sections — this is exactly the fault in the uploaded reference PDF.

## What this plan changes

### 1. Split question paper and mark scheme into two documents
- Generation stages produce two separate renders from the *same* draft: a question-only PDF and a mark-scheme-only PDF. The mark scheme is written against the generated questions, so numbering and the 80-mark total match by construction.
- Question PDFs lose every answer, study section, "most likely topics" page and drafting note. Mark-scheme PDFs carry the marking guidance (M/A/B marks, alternative methods, follow-through, units, tolerances, graph instructions).
- Both files share one pair identifier, e.g. `maths-aqa-style-higher-paper-2-v1`, stored on the paper record along with subject, style, tier, paper number, calculator status, duration, total marks, academic year, version, resource type, filename, storage path, publication and QA status.

### 2. Complete the Maths grid: 4 styles x 2 tiers x 3 papers = 24 pairs
- WJEC/Eduqas-style Maths becomes available, so every style/tier/paper combination resolves.
- Paper 1 stays Non-calculator, Papers 2 and 3 Calculator, for all four styles (no OCR renumbering to 4/5/6).
- Style-specific writing guidance (AQA concise progression, Edexcel structured multi-stage, OCR reasoning/justification, WJEC structured practical contexts) and genuine Foundation vs Higher content rules are enforced in the generator prompt, plus a per-variant seed so no two variants share questions.

### 3. PDF quality and branding
- Keep the dark navy cover, blue accents, glowing info boxes, clean white internal pages, question-number and mark styling, working boxes, footers and sequential page numbers.
- Fix the font/kerning and maths-symbol rendering faults from the uploaded PDF, and add the required disclaimer inside every PDF: "Independent Revizo practice material written in a familiar exam-board style. This is not an official examination paper and is not endorsed by any exam board."
- No official logos, codes, candidate sections, barcodes or official wording anywhere.

### 4. Download options
- After a paper is selected: **Download Question Paper**, **Download Mark Scheme**, **Download Both** (a clearly named ZIP of the correct pair).
- Real signed URLs from permanent storage, correct PDF content type, clear filenames such as `Revizo-GCSE-Mathematics-AQA-Style-Higher-Paper-2-Question-Paper-2026-2027.pdf`, single loading state, click-locking against duplicate requests, error + retry, and an "Open PDF" fallback.
- Entitlement rules unchanged in spirit: admins get everything, customers get what they bought or their bundle covers, single-subject Maths may show a sample preview, bundles do not. Storage paths are never exposed.

### 5. Selector and responsiveness
- Keep the existing design from the screenshot; only content changes (WJEC unlocked, calculator status shown on each paper, download trio under the selection). Verified at mobile and desktop widths.

### 6. Changelog
- New `/updates` entry describing the completed Maths grid, separated mark schemes and the new download options.

## Honest limits I need you to know

- **Generation model, not 48 hand-written files.** Each of the 24 pairs is produced by the Revizo generator and then cached permanently, so the first request for a variant builds it and every later request serves the stored PDF. I will pre-warm and visually inspect a sample across all four styles and both tiers rather than hand-check all 48 documents in one pass.
- **Mathematical accuracy** is enforced by having the mark scheme derived from the generated questions plus an automated 80-mark and numbering check; I cannot personally re-derive every answer in 48 papers in a single turn. I will flag any variant that fails validation instead of publishing it.
- **Device/browser matrix testing** (iPhone, iPad, Android, Chromebook, Safari/Edge/Firefox) cannot be run from here. I will verify headless Chromium plus responsive widths and report exactly what was covered.

## Technical notes

- `src/lib/variants/catalogue.ts`: move WJEC/Eduqas-style into `boards` for Mathematics; add calculator flag to paper options.
- `src/lib/variants/blueprint.ts`: per-style writing guidance and Foundation/Higher content rules for Maths Papers 1–3.
- `src/lib/ai-paper.server.ts` / `paper-generation.server.ts`: emit `questions` and `markscheme` as two documents; add `resourceType` to the job stages.
- `src/lib/pdf-render.server.ts`: question-only and mark-scheme-only render modes, disclaimer block, font/kerning fix.
- New: `src/lib/paper-assets.server.ts` for pair identifiers, filenames, storage paths, and ZIP assembly; `paper-jobs.functions.ts` gains a `resource: "question" | "markscheme" | "both"` input.
- Migration: pair identifier, resource type, calculator status, version and QA/publication columns on `paper_variants`.
- UI: download trio in `PaperPurchaseFlow` / `predicted.$productKey.tsx`, driven through `use-paper-download.ts`.
