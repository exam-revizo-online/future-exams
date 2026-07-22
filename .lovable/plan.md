# Atlas — Unified Assistant

Replace the two separate floating widgets (EduOwl + Revizo Support) with **one** widget branded **Atlas — Your all-in-one assistant**, with two tabs inside: **Atlas AI** and **Support**. Reuse all existing backend (EduOwl streaming AI, support-ticket escalation) — only the UI, branding, and guest gating change.

## 1. New Atlas widget

New component `src/components/revizo/AtlasWidget.tsx` (replaces `EduOwlBubble` + `SupportWidget`):

- Single floating launcher, bottom-right, pill label "Atlas". Compass-style gradient icon (blue → purple) matching the reference design and Revizo tokens.
- Opens a large panel (mobile: full-screen sheet; desktop: ~420×640) with:
  - Header: "Atlas — Your all-in-one assistant for Revizo".
  - Tab switcher pill: **Atlas AI** ↔ **Support**.
  - Persistent composer at the bottom of both tabs.
  - Close / minimise controls.

## 2. Atlas AI tab

- Reuses the existing streaming endpoint `/api/eduowl/stream` (kept as an internal name; user never sees "EduOwl").
- Signed-in: personalised via existing profile + purchases context already wired in `eduowl-core.server.ts`.
- Guest users:
  - Cap: **5 free AI messages per browser** (localStorage `atlas.guest.aiCount`).
  - After the cap, the input is disabled and a friendly card prompts sign-up with links to `/sign-up` and `/sign-in`. Existing messages remain readable.
- Empty state matches the reference: greeting bubble + 4 quick-action cards (Recommend a practice paper, Explain a GCSE topic, Help me navigate, Ask anything).
- Retains the existing markdown rendering + TTS button (still auth-gated as previously secured).
- Small FAQ accordion under the empty state ("How do I buy a paper?", "Where's my download?", "How do refunds work?", "Which board do you cover?").
- Footer note: *"Looking for EduOwl? We've simplified things. EduOwl has retired, and everything has moved to Atlas, your new all-in-one assistant for Revizo."*

## 3. Support tab

- Reuses `createSupportTicket`, `escalateSupportTicket`, `getSupportTicketStatus`, `submitSupportRating` from `src/lib/support-tickets.functions.ts` — no backend rewrite.
- Guest users: **unlimited** messages; name + email requested only at the escalation step.
- Signed-in: name/email pre-filled from profile/Clerk.
- Escalation payload sent to the existing endpoint automatically includes:
  - Full Atlas conversation history (AI + Support transcript).
  - Clerk user id + email (if signed in).
  - Recent purchases (via existing `listMyPurchases`) attached to `pageUrl`-adjacent metadata.
  - Page URL + user agent.
- Confirmation copy: *"Your support request has been submitted successfully. Atlas has forwarded your issue to our support team."*
- Admin notification email subject/body updated to **"Atlas Support Request — REV-XXXXXX"** (only display strings; ticket schema unchanged).

## 4. Auth pages

Add the Atlas launcher to `sign-in.$.tsx` and `sign-up.$.tsx` so signed-out users can reach Support from auth screens.

## 5. Legacy removal

Delete / rewire:
- `src/components/revizo/EduOwlBubble.tsx`, `EduOwl3D.tsx`, `EduOwlBubble` mounts, `EduOwlEmpty.tsx`, `EduOwlStrip.tsx`, `SupportWidget.tsx`, `TypewriterHelper.tsx` if only used by EduOwl.
- All imports/mounts of the above in `__root.tsx`, `dashboard.tsx`, `index.tsx`, footer, etc.
- Any remaining "EduOwl" / "Revizo Support" user-facing strings → "Atlas". Internal file/table names (`educudo_*`, `/api/eduowl/*`) stay for DB continuity.
- Sound effects / mascot assets kept only if reused by Atlas idle animation.

## 6. Final checks (per user's checklist)

- Confirm `bundles.tsx` shows only **Revizo GCSE Full Pack** (already the case since the last bundles refactor; verify no stale cards).
- Confirm the admin (`Revizzo_admin`) bypass in `my-purchases.functions.ts` marks every paper "Owned" (already implemented; smoke-check).
- Widget tested at mobile (<640px), tablet, desktop.
- Build passes, no dead imports.

## Technical details

- New files:
  - `src/components/atlas/AtlasWidget.tsx` — launcher + panel shell + tab state.
  - `src/components/atlas/AtlasAI.tsx` — AI tab (reads `useAtlasAI` hook wrapping existing `/api/eduowl/stream` fetch).
  - `src/components/atlas/AtlasSupport.tsx` — Support tab (wraps existing support-ticket functions).
  - `src/components/atlas/AtlasIcon.tsx` — compass gradient SVG.
  - `src/lib/atlas/guest-limit.ts` — localStorage counter (`atlas.guest.aiCount`, cap 5).
- Reuses: `/api/eduowl/stream` (rename display copy only), `/api/eduowl/tts`, `src/lib/support-tickets.functions.ts`, `src/lib/eduowl.functions.ts` for history.
- Escalation transcript: merge AI messages + support messages into the existing `transcript` array param on `escalateSupportTicket`.
- Admin email template `support_notification` updated to say "Atlas Support Request"; no schema change.
- Zero DB migrations required.
- Styling: `bg-gradient-to-br from-[hsl(230_90%_65%)] via-[hsl(265_85%_65%)] to-[hsl(285_85%_60%)]` for the Atlas mark, using existing token vars; panel uses `bg-card/95 backdrop-blur-xl border-border/60`.

## Out of scope

- Renaming DB tables, endpoints, or Stripe products.
- Changing the ticket ID scheme (still `REV-XXXXXX`).
- New admin dashboard views (existing support-tickets admin page just gets a "Atlas" label header).
