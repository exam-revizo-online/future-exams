# Revizo Dashboard & Tracker Upgrade

Keep all branding, colours, glassmorphism, typography, spacing, and animations exactly as-is. This is a functionality + data pass, not a redesign.

## 1. Fix the "Loading your Revizo account…" flash

**Problem:** `src/routes/_authenticated.tsx` runs `ensureClerkSupabaseToken` → `ensureProfile` → `getMyProfile` on every mount, so navigating back to `/dashboard` re-triggers the full loader every time.

**Fix:** Cache the auth-guard "ready" state per Clerk session ID in module scope + `sessionStorage`. On subsequent mounts in the same tab, render `<Outlet />` immediately and re-verify in the background. Only show `PremiumLoader` when:
- no cached ready flag for the current `user.id`, or
- `sessionStorage` was cleared (hard refresh / new tab), or
- background verification throws (session expired → clear cache, re-show loader).

Move `getMyProfile` status check into TanStack Query with `staleTime: 5 min` so revisits don't refetch.

## 2. Guided study-log data model

New table `public.study_sessions` (migration + GRANTs + RLS on `user_id = auth.uid()::text`):

```
id uuid pk, user_id text, subject text, topic text,
minutes int, confidence int (1-5),
did_questions bool, questions_total int, questions_correct int,
did_past_paper bool, past_paper_percent int,
used_flashcards bool, remind_later bool,
created_at timestamptz default now()
```

Server fns in `src/lib/study-log.functions.ts`:
- `logStudySession(input)` — insert + call `recordRevisionActivity` internally
- `listMyStudySessions({ sinceDays? })` — for readiness calc
- `getTopicMastery()` — aggregate per subject/topic
- `getReadiness({ subject })` — computed score + breakdown

## 3. Revision Tracker rebuild

Replace the "Log 25/45/60m" bar in `src/routes/revision-tracker.tsx` with a **guided multi-step sheet** (uses existing shadcn Dialog + Button styles, no new design tokens):

Step 1 Subject (from user's `profiles.subjects`) → Step 2 Topic (free text with recent suggestions) → Step 3 Minutes slider → Step 4 Confidence 1–5 → Step 5 Questions (toggle + 2 numeric) → Step 6 Past paper (toggle + %) → Step 7 Flashcards toggle + Remind-later toggle → Save.

Keep the streak stats, heatmap, and rank ladder cards intact — they just read from the new table instead of localStorage (with localStorage fallback for guests).

## 4. Readiness engine

`src/lib/readiness.ts` — pure fn `computeReadiness(sessions, examDateISO?)` → `{ score, grade, confidence, strongTopics, weakTopics, reasons[] }`.

Weighted score (0–100):
- consistency 20% (active days / 14)
- volume 15% (min(totalMinutes, 600)/600)
- confidence 20% (avg / 5)
- accuracy 20% (correct/total questions)
- past papers 15% (avg %)
- coverage 10% (unique topics vs subject baseline of 10)

Grade mapping: 90→8–9, 75→6–7, 60→5–6, 45→4–5, else 3–4. Reasons array records last change ("Practice accuracy improved from 62% → 78%") by comparing this-week vs last-week aggregates.

## 5. Topic mastery

In `readiness.ts`: `topicStatus(topicSessions)` →
- 0 sessions → **Not Started**
- <15 min or confidence≤2 → **Learning**
- 15–60 min, conf 3 → **Improving**
- ≥60 min, conf≥4, accuracy≥70% → **Secure**
- ≥120 min, conf 5, accuracy≥85%, past paper ≥70% → **Mastered**

## 6. Recommendations

`getRecommendations(sessions, subjects, exams)` returns up to 5 strings using rules:
- weakest subject by score
- subject not touched in >7 days
- topic flagged `remind_later` >3 days ago
- nearest exam <14 days + score<70
- strongest subject (positive framing)

## 7. Dashboard rewiring

Update `src/routes/_authenticated/dashboard.tsx` Today's Focus / bento cards to render readiness score, estimated grade with delta reason, weekly minutes, streak (already there), strong subjects, weak subjects, recent masteries, and recommended session. Reuse existing card components and tokens — no visual redesign.

## 8. Bundle CTA copy

In dashboard Recommended bundle card: change button label `View Bundle` → `Buy Bundle`, and point `to` at `/bundles/$slug` (which already handles checkout) with `search: { checkout: 1 }` so the bundle page can auto-open Stripe. Keep all classes/animations.

## Files touched

- migration: `study_sessions` table + grants + RLS
- new: `src/lib/study-log.functions.ts`, `src/lib/readiness.ts`, `src/components/revizo/StudyLogSheet.tsx`
- edit: `src/routes/_authenticated.tsx` (cached guard), `src/routes/revision-tracker.tsx` (guided log + DB reads), `src/routes/_authenticated/dashboard.tsx` (readiness widgets + button copy), `src/routes/exam-progress.tsx` (use readiness per subject)
- keep: all styles, tokens, Navbar, Footer, mascot, colours

Approve and I'll ship it in one pass.
