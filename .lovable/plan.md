
## Scope

Clerk keeps owning auth emails (sign-in, sign-up, verification, password reset, security). Everything else moves to Lovable App Emails from `noreply@examrevizo.online`, with a shared premium glassmorphism design system, rotation, preferences, and safe server-only sending.

## 1. Email infrastructure

- Configure the email domain `examrevizo.online` (sender `noreply@examrevizo.online`) and run the email infrastructure setup so we get the queue, send route, suppression list, unsubscribe tokens, logs, and cron processing.
- Scaffold the app email templates module so we have the registry, send route (`/lovable/email/transactional/send`), preview route, public unsubscribe API, and a branded unsubscribe page.
- Do NOT scaffold auth email templates — Clerk continues to handle those.

## 2. Shared design system (reusable components)

New file `src/lib/email-templates/_shared/RevizoLayout.tsx` providing:

- `RevizoEmailShell` — white outer body, soft gradient backdrop band, centered glass card (rounded, soft border, subtle shadow, faint glow), Revizo wordmark header matching the navbar (gradient text logo, no random emojis), footer with address, preferences link, and conditional unsubscribe link.
- `RevizoButton` — gradient CTA matching dashboard buttons.
- `RevizoBadge`, `RevizoDivider`, `RevizoInfoBox`, `RevizoMutedNote` — small reusable bits.
- Mobile-first inline styles, system font stack, max-width 560px.

Every template imports from this shell so styling stays consistent.

## 3. Templates (all branded, all using shared shell)

Transactional (no marketing consent needed):
- `welcome.tsx` — first sign-up welcome
- `purchase-confirmation.tsx` — already exists, rewrap in shared shell
- `account-deletion.tsx` — already exists, rewrap in shared shell
- `exam-reminder.tsx` — upcoming exam countdown nudge
- `streak-reminder.tsx` — daily streak/"you vs you" reminder (10 rotating variants from your brief)
- `daily-revision.tsx` — 3 rotating variants from your brief

Marketing (require consent + include unsubscribe link):
- `predicted-paper-promo.tsx` — 6 rotating variants
- `bundle-promo.tsx` — 6 rotating variants (incl. subject-personalised)

Each rotating template accepts a `variant` prop. Copy lifted verbatim from your brief, with `{firstName}`, `{streak}`, `{subject}`, `{examBoard}`, `{lastSubject}`, `{daysUntilExam}`, `{recommendedPaper}`, `{recommendedBundle}` interpolation where relevant. No guaranteed-grades wording, no fake discounts.

## 4. User preferences

New `email_preferences` table (one row per user):

- `marketing_opt_in` (bool, default false)
- `streak_reminders` (bool, default true)
- `daily_revision_reminders` (bool, default true)
- `exam_reminders` (bool, default true)
- `predicted_paper_promos` (bool, default false — requires marketing consent)
- `bundle_promos` (bool, default false — requires marketing consent)
- `last_streak_variant`, `last_predicted_variant`, `last_bundle_variant`, `last_daily_variant` (smallint, for "don't send same variant twice in a row")
- `last_sent_at_*` per category, for frequency capping
- RLS: user can read/update own row; service_role full access.

UI: new `src/components/revizo/EmailPreferences.tsx` panel added to `/dashboard/settings` (or the existing settings route) with toggles + an explanation that marketing toggles control promo emails. The public unsubscribe page also updates the marketing toggle.

## 5. Rotation + frequency rules

Server helper `src/lib/email/rotation.ts`:

- `pickNextVariant(userId, kind, totalVariants)` — reads `last_*_variant`, returns next index that isn't the previous one, updates the row after send.
- `canSend(userId, kind)` — returns false if `last_sent_at_*` is within the per-kind cooldown:
  - streak: max 1/day
  - daily revision: max 1/day, and not same day as streak
  - exam reminders: 7-day, 3-day, 1-day before each exam (idempotency key per exam+window)
  - predicted promo: max 1/week
  - bundle promo: max 1/week, and at least 3 days after a predicted promo
- All sends require the user's preference flag to be on, plus marketing consent for promo kinds.

## 6. Triggers

- Welcome: send from server fn called by the existing first-login flow (replace localStorage-only welcome overlay's email side, the overlay stays as UI).
- Purchase confirmation: already triggered from Stripe webhook — keep working even if email fails (wrap in try/catch, log to `email_send_log`, never throw back to webhook handler so unlock still succeeds).
- Account deletion confirmation: from existing deletion server fn.
- Exam reminders / streak / daily revision / promos: new server route `/api/public/cron/send-scheduled-emails` (apikey-protected), invoked by a new `pg_cron` job hourly. The route:
  1. queries users with relevant preferences enabled,
  2. picks personalisation data + variant,
  3. enqueues via the standard app email sender,
  4. logs failures and continues — never throws.

## 7. Pricing copy (honest, premium)

- Update `src/routes/predicted.tsx`, `src/routes/bundles.tsx`, `src/routes/bundles.$slug.tsx`, and the predicted/bundle promo emails:
  - Replace any "X% off" / fake-discount wording with badges: `Launch Price`, `Early Access`, `Best Value`, `Most Popular`, `Bundle Deal`, `Save with Bundle`.
  - For bundles, compute savings only from real sum-of-individual-paper prices vs bundle price; only show "save £X vs buying separately" when that math is genuinely positive.
  - Glassmorphism pricing cards + CTAs `Get Predicted Paper`, `Start Practising`, `View Bundle`, `Get the Bundle`.
  - No guaranteed grades / guaranteed questions wording anywhere.

## 8. Safety + observability

- All sends go through server functions / server routes — no API keys in client bundles.
- Every send wrapped: failures are caught, logged to `email_send_log` (`status: 'failed'` with truncated error), and never propagate to user-facing flows.
- Suppression list is respected by the standard send route — no extra work needed.
- Unsubscribe link in every promo email; transactional emails get a "manage preferences" link instead.

## Technical notes

- Email domain status check first; if domain isn't set up I'll open the setup dialog before continuing.
- TanStack server fns + `/api/public/*` route for cron. No Supabase Edge Functions.
- New migration: `email_preferences` table + RLS + GRANTs + trigger to auto-insert on new profile.
- New `pg_cron` job calling the public cron route with the anon key.
- Will register `attachSupabaseAuth` if not already wired (check first).

## Out of scope (confirm if you want these too)

- Re-engagement / win-back emails (you didn't list these and they edge into marketing).
- A separate "weekly digest" — current plan only does the daily/streak/exam/promo cadence you described.
- Localisation — emails will be English only for now.

Want me to proceed with this exact plan? If anything (cooldown windows, which page hosts the preferences UI, whether welcome email replaces the overlay or runs alongside it) should change, tell me and I'll revise before building.
