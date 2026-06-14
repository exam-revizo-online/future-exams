# Revizo Final Updates Plan

This is a large multi-part change. I'll split it into 5 phases and ship them in order. Please confirm before I start (or tell me to skip/reorder phases).

## Phase 1 — Floating button branding
- **Revizo Support button**: pill-shaped, glass background, shows Revizo logo + "Support" text. Removes heart icon. Position stays (right when logged out, left when logged in).
- **EduOwl button**: pill-shaped, shows owl mascot + "EduOwl" text. Removes the large circular owl-only bubble.

## Phase 2 — Chat behaviour, sounds, typing, tickets

### Both widgets
- Auto-greeting on open (EduOwl: "Hi, I'm EduOwl 👋…"; Support: warning + "Hello, welcome to Revizo Support…").
- Send sound (soft pop) + different response chime (soft chime). Mute toggle in widget header, persisted in `localStorage`. Default volume 25%. Failed-send rejection sound.
- Typing indicator + 2.5–3.5s delay before reply appears. Response sound plays only when message renders. Send button disabled while waiting; duplicate-message guard.
- Sounds generated client-side via WebAudio (no asset files needed) — keeps it lightweight and respects autoplay.

### Revizo Support only
- Auto-close on solved keywords ("thanks", "sorted", "fixed", "done", "that worked", "problem solved", "okay thanks", "cheers") with goodbye message → rating prompt.
- Auto-close after 5 min inactivity with notice → rating prompt.
- Spam detection: 3 repeated/low-quality messages → warning + 30s cooldown. **No** rating after spam.
- Rating prompt: 1–5 stars + optional feedback box → stored in `support_ratings`.

### EduOwl
- No auto-close, no rating, no ticket creation. Stays open until user closes.

### Support tickets
- New table `support_tickets` with auto-generated ID `REV-000001` format (sequence).
- Created on first user message in a Support conversation. Stores: ticket_id, user_email, user_id (nullable), message, page_url, user_agent, logged_in flag, status (`open` | `pending_admin_response` | `responded` | `closed`), quick_check_passed, timestamps, rating, feedback, closure_reason.
- Email to `kadominique11@gmail.com` via Resend with subject `[REV-000123] New Revizo Support Message` (or `[…] Revizo Login Support Request` if "login" detected). Body includes all ticket fields.
- After submit, chat confirms: "Thanks — Revizo Support has received your message. Your ticket ID is REV-000123."
- Admin reply mechanism is out of scope for this phase (status flips manual via DB / future admin UI) — tickets remain `open`/`pending_admin_response` until manually flipped.

## Phase 3 — Premium glassmorphism navbar dropdowns
- Restructure `Navbar.tsx` into dropdowns: **Study** (Past Papers, Flashcards, Timetable, Tutors), **Shop** (Predicted Papers, Bundles), **Progress** (Grade Boundaries, Revision Tracker, Exam Progress), **Dashboard** link, **Profile** dropdown (Settings, Sign out).
- Built on Radix `NavigationMenu` for hover+click+keyboard support.
- Styling: dark translucent panels, strong `backdrop-blur-xl`, soft white/blue/purple border, glow shadow, rounded-2xl, hover items slide right 2px + glass highlight, 180ms cubic-bezier fade+slide+scale animation.
- Active route gets subtle pill highlight.

> Note: "Revision Tracker" and "Exam Progress" routes don't exist yet. I'll add them as dropdown items that link to `/dashboard` (or `/dashboard#tracker` anchors) for now and flag this — let me know if you want full new pages built (separate task).

## Phase 4 — Clean navbar in every state
- Signed-in: logo • Study • Shop • Progress • Dashboard • Profile dropdown. Hide Sign in / Get Started.
- Signed-out: logo • Study • Shop • Progress • Sign in • Get Started. Hide Profile / Settings / Sign out.
- Mobile: animated hamburger → full-width glass sheet with collapsible Study/Shop/Progress groups, smooth expand/collapse. Sign in/Get Started or Profile/Sign out at bottom depending on auth state. Single source of truth — no duplicated buttons.

## Phase 5 — Verification
- Visit preview at `/`, `/dashboard`, `/sign-in` on desktop + mobile viewports.
- Confirm: buttons labelled correctly, greetings fire, sounds play after interaction, tickets create + email sends, dropdowns animate, no duplicate nav items, signed-in/out states clean.

## Technical notes
- **DB migration** for `support_tickets` + `support_ratings` + sequence for ticket IDs (requires your approval — I'll surface it via the migration tool).
- **Email**: Resend already configured (`RESEND_API_KEY` present). New server fn `createSupportTicket` sends mail + inserts row.
- **Sounds**: WebAudio API generated tones — zero new assets, no autoplay issues.
- **No reCAPTCHA** added (per earlier instruction).

## Scope confirmations needed
1. OK to add `support_tickets` / `support_ratings` tables via migration?
2. OK that "Revision Tracker" and "Exam Progress" dropdown items link to `/dashboard` for now (full pages are a separate task)?
3. OK that admin-reply UI is out of scope here (you'd flip ticket status manually for now)?

Reply "go" (or with answers) and I'll start with Phase 1.