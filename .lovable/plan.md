# Revizo Paper Design System

Give every Revizo paper (past papers, predicted, future qualifications) a single, premium, exam-board-grade layout — inspired by Edexcel/Eduqas readability, expressed in an original Revizo visual language.

## Scope

In scope:
- New reusable paper component library under `src/components/paper/`.
- Cover page, instructions panel, section headers, question cards, marks, sources, tables, diagrams, MCQ, extended response, sticky question nav.
- Design tokens (typography scale, spacing, borders, blue/teal accents) added to `src/styles.css`.
- Print stylesheet so the same components export cleanly to PDF via the browser.
- Apply the system to: `routes/past-papers.tsx` preview flow (`PaperPreviewModal`), `routes/predicted.tsx`, and a new `/paper-demo` route that renders a sample maths + English paper so the design is reviewable end-to-end.

Out of scope (call out, don't build now):
- Auto-marking / answer grading logic.
- Server-side PDF rendering (browser print-to-PDF covers the requirement).
- Rewriting existing PDF viewer for uploaded board papers — that stays as-is; the new system governs Revizo-authored papers.

## Design language

- Type: Instrument Serif (already loaded) for paper titles and section headings; Inter for body, question text, marks. Establish a 6-step scale: `paper-title`, `section`, `q-number`, `q-body`, `instruction`, `mark`.
- Colour: neutral cream/white page surface with `--paper-ink` near-black text. Revizo accent = deep blue (`--paper-accent`) + teal secondary (`--paper-accent-2`), used only for hairlines, section rules, mark chips.
- Structure: 1-column, max ~72ch, generous 32–48px vertical rhythm between questions, hairline dividers instead of heavy boxes, 8px radius on cards, no shadows on the page body.
- Print: `@media print` swaps to pure white, removes nav/chrome, forces `color-adjust: exact` for the accent rules, page-breaks avoided inside question cards.

## Components

Each is a small, presentational React component in `src/components/paper/`:

- `PaperShell` — page frame, print styles, sticky nav slot.
- `PaperCover` — logo, subject, title, paper code, level, time allowed, total marks, candidate name field, accent bar.
- `InstructionsPanel` — bullet list inside a soft panel with accent left-border.
- `SectionHeader` — "Section A" + subtitle + total marks for the section.
- `QuestionCard` — bold large question number, body slot, `Marks` chip top-right, supports nested `QuestionPart` for (a)(b)(c) with indentation.
- `Marks` — right-aligned "[6]" chip with dotted leader helper for print.
- `SourceBox` — quoted extract with attribution, used by English/History.
- `DataTable` — clean bordered table, zebra optional, mobile-scroll wrapper.
- `Figure` — centred diagram with caption + fixed aspect ratio.
- `MCQ` — vertical options, large radio targets (≥44px), keyboard nav.
- `ExtendedResponse` — writing space (print) / textarea (screen) + optional guidance callout.
- `QuestionNav` — sticky sidebar on desktop, bottom sheet on mobile, shows answered/unanswered state and jumps by anchor.
- `MathBlock` — thin wrapper over KaTeX for equations (add `katex` dep).

All components consume tokens, no ad-hoc colours.

## Integration

1. `PaperPreviewModal` — replace the current preview body with `PaperShell` + cover + first questions, so students see the new layout when opening any past paper.
2. `routes/predicted.tsx` — render predicted-paper metadata through `PaperCover` and switch downloadable HTML preview to the new components.
3. New `routes/paper-demo.tsx` — full sample paper (maths section with MCQ + working, English section with source + extended response) for QA + marketing.
4. Autosave for `MCQ` / `ExtendedResponse` progress via `localStorage` keyed by paper id.

## Accessibility

- WCAG AA contrast on cream surface, tested against `--paper-ink` and accent.
- Semantic `<main>`, `<section>`, `<ol>` for question lists, `<fieldset>/<legend>` for MCQ.
- Focus rings on all interactive elements; skip-link to first question.
- `prefers-reduced-motion` honoured; no auto-animations on question cards.

## Files

New:
- `src/components/paper/{PaperShell,PaperCover,InstructionsPanel,SectionHeader,QuestionCard,QuestionPart,Marks,SourceBox,DataTable,Figure,MCQ,ExtendedResponse,QuestionNav,MathBlock,index}.tsx`
- `src/styles/paper.css` (imported from `src/styles.css`) — tokens + print rules.
- `src/routes/paper-demo.tsx` — sample paper.
- `src/lib/paper-progress.ts` — localStorage helpers.

Edited:
- `src/styles.css` — import paper tokens.
- `src/components/revizo/PaperPreviewModal.tsx` — render with new shell.
- `src/routes/predicted.tsx` — cover + section header for the predicted preview.
- `src/components/revizo/Navbar.tsx` — link the demo from the resources area (small, optional).

Dependencies:
- Add `katex` + `react-katex` for `MathBlock`.

## Deliverable

After this, opening any past paper preview, the predicted page, or `/paper-demo` shows the same premium Revizo paper layout: cover → instructions → sections → questions → marks, printable to a clean PDF, consistent across every subject.
