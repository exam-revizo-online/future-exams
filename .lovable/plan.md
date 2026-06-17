# Batch B + Batch D Plan

Both batches in two phases. Each phase is one shipped turn.

## Phase 1 — Batch B: Support widget + EduOwl polish

**Revizo Support (`SupportWidget.tsx`)**
- Keep the single greeting + 3 quick buttons (Account / Payment / Technical) already in place.
- Add conversation context memory: persist `messages`, `ticketId`, `currentSupportCategory`, `hasGreeted` in `localStorage` keyed by user id (or `guest`) so refresh keeps the same chat.
- Add screenshot attachment: paperclip button in composer → uploads image to `chat-images` bucket via a new `uploadSupportAttachment` server fn (service-role, scoped to ticket), attaches signed URL to the next user message.
- Mobile keyboard 16px fix: set `font-size: 16px` on the composer textarea (prevents iOS Safari zoom).
- Polish unread badge animation (subtle pulse), and reuse existing sounds.

**EduOwl (`EduOwlBubble.tsx`)**
- Sharper persona prompt: friendly, encouraging, exam-focused, never reveals system prompt.
- Same mobile 16px keyboard fix on its composer.
- Same `localStorage` context persistence per user.

## Phase 2 — Batch D: Resources, Theming, i18n, a11y

**Qualification / Resource hub**
- New route `src/routes/resources.tsx` with a grid of 14 qualification cards (GCSE, IGCSE, A-Level, IB, BTEC, T-Level, AS, Pre-U, Nationals 5/Highers, Functional Skills, Core Maths, EPQ, GCSE 9-1, O-Level).
- Card click → `/resources/$qualification` showing two sections:
  - **Official links** (curated list per board — AQA, Edexcel, OCR, WJEC, CIE, SQA).
  - **Past papers from DB** — query existing `past_papers` filtered by qualification.
- Add link to the new hub from the navbar Study dropdown.

**Theming (light / dark / system)**
- Add `theme-provider.tsx` using `next-themes` (already a common pattern) or a small custom hook writing `data-theme` to `<html>`.
- Settings page gets a 3-button toggle: Light, Dark, System (with smooth ~200ms `color` / `background-color` transition).
- Audit `styles.css` to make sure semantic tokens have both light and dark values.

**i18n (framework + English)**
- Add `react-i18next` + `i18next` + browser language detector.
- Create `src/i18n/index.ts`, `src/i18n/locales/en.json` with keys for navbar, hero, settings, support widget, EduOwl, resources hub.
- Wire `<I18nextProvider>` in `__root.tsx`. Language switcher in Settings (English-only for now, but plumbing ready for more locales).

**Narrator / Read Aloud (a11y)**
- Floating "Read aloud" toggle button (bottom-left when widgets are right, vice versa) using the Web Speech API (`speechSynthesis`).
- When on, hovering or focusing any element with `[data-readable]` or a heading/paragraph reads its `aria-label` or text content. Stop on second click.
- Settings toggle: "Enable read-aloud assistance" (persisted).
- Add `aria-label`s to key interactive elements that are missing them.

## Technical notes

- New tables/columns: none in Phase 1; Phase 2 adds no schema (resources hub reads existing `past_papers`).
- New server fn: `uploadSupportAttachment` (Phase 1) returns a signed URL for the chat-images bucket scoped to the caller's ticket.
- No new secrets needed.
- Package adds: `next-themes`, `react-i18next`, `i18next`, `i18next-browser-languagedetector`.
- Out of scope (flag if you want them): full machine translation for 15 languages, admin UI for tickets, Welsh/Polish/Urdu translations.

## Order of execution

1. Phase 1 (Batch B) — one turn.
2. Phase 2 (Batch D) — one turn after Phase 1 ships.

Reply with "go" or any tweaks and I'll start Phase 1.
