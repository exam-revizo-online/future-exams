# Revizo Focus Pass — "Intelligence over feature-count"

Scope: the 5 problems + 4 priorities you listed. I'll ship this as one cohesive pass so the site tells a single story: *"Revizo tells you what to revise, when, and how close you are to your target grade."*

---

## 1. Homepage — shorter, sharper, less "toolbox"

Rewrite `src/routes/index.tsx` to a tighter order and cut noise:

```text
Hero  (new headline + one CTA)
 ↓
Personalised dashboard preview  (live if signed-in, sample if guest)
 ↓
How Revizo helps you improve grades  (3 steps: Tell us → Track → Improve)
 ↓
EduOwl  (mascot-led "ask anything" strip)
 ↓
Free tools  (Past papers · Flashcards · Grade boundaries)
 ↓
Premium  (Predicted papers as an *upgrade*, not the pitch)
 ↓
FAQ + Footer
```

- New `Hero.tsx` copy: **"Know exactly what to revise next."** Sub: *"Revizo tracks your topics, predicts your grade, and tells you the next best thing to study."* Single primary CTA ("Start free").
- Remove `Qualifications`, `UpcomingExams`, `ContinueRevising`, `SocialProof`, and one of the two `FeatureShowcase` blocks from the guest homepage — they're great inside the dashboard, wrong on a cold landing page.
- Delete/replace the inflated `Stats` component (1.2M+, 250K+, 100K+). Replace with an honest one-liner strip: *"Built by UK students, in beta — join the early cohort."* No fake numbers.
- Move `PredictedPapers` **below** free tools and reframe the section header to "Optional premium upgrade".

## 2. Dashboard — the killer feature

Rework `src/routes/_authenticated/dashboard.tsx` around a single hero insight card powered by the existing `computeReadiness()`:

- **Grade Verdict card** (top, full-width). Reads readiness + user's target grade and renders:

  > *"You're currently on track for **Grade {current}**. To secure **Grade {target}**, focus on **{weakSubject}** — start with **{weakTopic}** and complete **{n}** more past papers."*

  Uses `result.grade`, `weakSubjects[0]`, `weakTopics[0]`, and a small heuristic for "papers to go".
- Secondary row: **Next best action** (deep-links to log a session on that topic), **Days to next exam**, **Streak**.
- Demote the bento grid of tools below the fold. Tools stay reachable but stop competing with the verdict.
- Replace bare "Progress: 68%" style numbers everywhere with the verdict phrasing.

## 3. Onboarding — instant "your plan"

New `src/routes/_authenticated/onboarding.tsx` flow (multi-step, reuses `StudyLogSheet` styling):

1. Year group
2. Qualification (GCSE / A-Level / BTEC / T-Level)
3. Exam board
4. Subjects (multi-select from `subjects-data`)
5. **Target grades per subject** (new)
6. Exam dates (prefilled from `exam-data` where possible, editable)

On finish: write to `profiles` (fields already exist — target grades go into a new `target_grades jsonb` column, migration below) and route to `/dashboard` with a one-time "Your Revizo plan is ready" toast + auto-scroll to the Grade Verdict card.

Gate: if `profile.onboarding_completed_at` is null, `_authenticated.tsx` redirects to `/onboarding` (already partly wired via `SetupPopup` — replace popup with the real flow).

**Migration** (single call, separate turn):
- `alter table public.profiles add column target_grades jsonb not null default '{}'::jsonb;`

## 4. Premium rebalance

- `Navbar`: keep "Predicted papers" but move it to the end of the tools group and drop any "New" / accent styling.
- Homepage: predicted section becomes a calm single card ("Optional: exam-style predicted papers — £x") not a full showcase.
- Dashboard: the "Buy bundle" CTA becomes a small secondary link inside a "Recommended" card, not a hero button.
- Copy pass: remove "premium", "unlock", "exclusive" language from free-tool descriptions so nothing free *feels* paywalled.

## 5. Trust pass

- New `src/routes/about.tsx`: founder story ("Why Revizo was created"), what it is / isn't, how predicted papers actually work (honest: pattern-based practice, not leaked). Add link from footer + navbar.
- New `src/routes/security.tsx`: plain-English data & privacy summary (what we store, Clerk auth, encrypted DB, deletion flow). Links to existing `/privacy-policy`.
- Footer: add About, Security, Contact, Privacy in a single trust column.
- Replace the `Stats` fake-metrics component wherever it's used with the honest strip from §1.
- `FAQ`: add three trust Qs — "Who built Revizo?", "Is my data safe?", "Are predicted papers leaked?".

## 6. EduOwl visibility

- Homepage section: replace one of the removed blocks with an **EduOwl strip** ("Meet EduOwl — your revision buddy") with mascot + one-line + "Try a question" that opens the existing `EduOwlBubble`.
- Dashboard Grade Verdict card: small owl avatar next to the verdict, so the intelligence has a face.
- No new pages — reuse existing `EduOwl3D` + `EduOwlBubble`.

---

## Technical notes (safe to skim)

- Files touched: `Hero.tsx`, `index.tsx`, `dashboard.tsx`, `Navbar.tsx`, `Footer.tsx`, `FAQ.tsx`, `SetupPopup.tsx` (remove), `_authenticated.tsx` (onboarding gate), `PredictedPapers.tsx` (tone), plus new `routes/about.tsx`, `routes/security.tsx`, `routes/_authenticated/onboarding.tsx`, and a new `components/revizo/GradeVerdict.tsx`.
- Reuses existing engines: `computeReadiness()`, `subjectBreakdowns()`, `use-next-exam`, `streak-ranks` — no new business logic beyond target-grade storage.
- One DB migration: `profiles.target_grades jsonb`.
- No pricing or Stripe changes.

---

## Out of scope (call out if you want them next)

- Real-time "topic mastery" quizzing to auto-fill readiness (currently comes from logged sessions).
- Parent-facing dashboard.
- Public marketing pages beyond About + Security.

Say **go** and I'll ship §1–§6 in order (migration first so onboarding can save target grades).