# Revizo: the connected revision loop

Goal: turn today's feature set into one loop — DIAGNOSE → REVISE → PRACTISE → MARK → ANALYSE MISTAKES → RECOMMEND NEXT → REPEAT — without rebuilding what already works.

What already exists and gets reused (not replaced): Clerk auth, `study_sessions` + `StudyLogSheet`, `readiness.ts` scoring, `use-progress-summary` (single source of truth), `use-upcoming-exams` (real timetable + results-day fallback), streaks/ranks, Atlas widget + `/api/atlas/chat`, practice papers, bundles, flashcards, past papers, timetable.

What's genuinely missing today: per-topic mastery, question-level attempt data, a mistakes store, an exam-proximity-aware recommendation engine, and a guided session flow. Those are the new pieces; everything else is wiring.

---

## Phase 1 — Data foundations

New tables (Lovable Cloud, RLS scoped to the signed-in user, GRANTs included):

- `topic_catalogue` — curated `subject`, `qualification`, `topic`, `sort_order`. Seeded in the migration for the subjects Revizo already covers (Maths, Biology, Chemistry, Physics, Combined Science, English Lit, Geography, History, Business, CS, Sociology, RS, French, Spanish).
- `question_attempts` — `subject`, `topic`, `question_text`, `question_hash`, `concept`, `chosen`, `correct` (bool), `marks_awarded`, `marks_total`, `session_id`, `created_at`. This is the raw truth for mastery, mistakes and predicted grades.
- `mistakes` — one row per (subject, topic, concept): `misses`, `last_missed_at`, `resolved_at`, `review_count`. Upserted from attempts.
- `achievements` — `key`, `earned_at`, `meta`. Awarded server-side from real data only.

`profiles.target_grades` already exists and is used for targets — no new column.

## Phase 2 — Mastery + recommendation engine

`src/lib/mastery.ts` (pure, unit-testable): given attempts + study sessions + topic catalogue, returns per-topic
`{ subject, topic, mastery 0-100, band: strong | developing | weak | critical, attempted, correct, recentAccuracy, lastPractisedISO, confidencePenalty, whyLines[] }`.

Rules:
- Mastery weights recent attempts above old ones, blends accuracy with logged confidence and past-paper %.
- Below a minimum evidence threshold (default 6 attempts or 20 minutes) a topic is `Not enough data` — never a fake percentage.

`src/lib/recommend.ts`: exam-proximity phases driven by `use-upcoming-exams`.

```text
> 42 days   FOUNDATION   learn + understand, breadth first
15-42 days  CONSOLIDATE  weak topics + exam questions
4-14 days   EXAM MODE    high-impact weak areas, timed papers, mistakes
<= 3 days   TAPER        mistake review, exam technique, short sessions
```

Output: today's priority topic, the reason in plain English, a 20-minute plan split (learn / practice / exam question) whose ratio shifts with the phase, plus the 3 topics for this week.

`src/hooks/use-revision-intel.ts` extends the existing progress hook with attempts, mastery, mistakes and today's recommendation, so Dashboard / Progress / Atlas can never disagree.

## Phase 3 — The TODAY dashboard

Rework `src/routes/_authenticated/dashboard.tsx` so the first screen is Today's Revision, above everything else:

- Qualification + year, streak, weekly goal progress, days to next exam.
- Target vs current estimated grade per subject (estimated grade only shown when evidence exists; otherwise "Keep practising to unlock your estimated grade").
- Today's priority topic with **Why?**, the 20-minute breakdown, and one primary `START TODAY'S REVISION` button.
- Below: weakest topics, My Mistakes preview, upcoming exams, overall progress.
- Existing cards (practice papers, bundle unlocks, priority access, tools) stay but move under the new hero.

Zero-data state: a diagnostic prompt instead of invented numbers.

## Phase 4 — The session flow

New route `/revise/session` (subject + topic from search params):

```text
Learn (Atlas explainer)  ->  Practice (Atlas questions, marked)  ->  Exam question  ->  Session complete
```

- Questions come from a new server function that asks Atlas for board-accurate items with mark schemes, and records every answer into `question_attempts`.
- Marking is per-question with worked feedback; misses upsert into `mistakes` and tag a concept.
- Completion screen: questions, correct, score, mastery delta, any new weak area, Atlas's next-step recommendation, `CONTINUE`.
- A `study_sessions` row is still written, so streaks, the tracker and readiness keep working unchanged.
- Question selection avoids repeating a recent `question_hash`; it re-tests the concept instead.

## Phase 5 — Progress, topics and My Mistakes

- `/progress` (rework of `revision-tracker`): mastery %, week-on-week delta, strongest and weakest topic, estimated vs target grade, and "what to do next". Keeps the existing log-session flow.
- Topic drill-down sheet: attempted, correct, recent performance, last practised, recent mistakes, recommended next action — the WHY behind the score.
- `/progress/mistakes` — My Mistakes, grouped by topic with miss counts, `Review` launching a concept-targeted session, and resolve-on-mastery.

## Phase 6 — Atlas as the intelligence layer

- Extend `eduowl-core.server.ts` context building (name stays internal; all user-facing copy is **Atlas**) so every Atlas turn receives a compact real-data brief: attempts, topic mastery, mistakes, exam dates, targets, estimated grades, time spent, recent activity.
- Prompt rule: Atlas may only cite data present in the brief; with thin data it must say so and offer a diagnostic session.
- Proactive card on Today and Progress showing 1-2 Atlas insights derived from the same engine (no separate model call needed for the deterministic ones).
- Sweep for any remaining "EduOwl" in user-visible copy and rename to Atlas.

## Phase 7 — Gamification, navigation, mobile

- Achievements: 7-day streak, 100 questions, first topic mastered, improved predicted grade, weekly goal, 25 mistakes reviewed. Awarded server-side; understated cards, no confetti spam.
- Navigation regrouped into TODAY / REVISE / PRACTICE / PROGRESS / EXAMS / ATLAS, with existing pages nested under them. No routes deleted; old paths keep working.
- Mobile: sticky Start-session action, 44px+ tap targets, primary actions within two taps, existing desktop/tablet layouts preserved.

## Phase 8 — Homepage messaging

Same branding and visuals. Sharper headline around "Stop wasting time deciding what to revise", the six-step Revizo loop, and a Traditional revision vs Revizo comparison block. Hero, stats, FAQ, practice papers and footer stay.

---

## Technical notes

- All new reads/writes go through `createServerFn` in `src/lib/*.functions.ts` with `requireSupabaseAuth`; no client-side admin access.
- Atlas question generation and marking run server-side through the existing Lovable AI gateway path; no new keys.
- Mastery and recommendations are computed in pure TS from database rows, so the same numbers render on Today, Progress and inside Atlas.
- Data integrity guard: a shared `hasEnoughEvidence()` helper gates every predicted grade, mastery % and "Atlas found a weakness" claim.
- Existing hooks keep their contracts, so current pages continue working while the new surfaces layer on top.
