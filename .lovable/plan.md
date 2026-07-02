# Revizo Premium Platform Upgrade

This is a large multi-phase upgrade. Rather than attempt everything in one turn (which would produce shallow, half-working changes across 40+ files), I'll break it into approved phases. Each phase ships working, verified UI/logic before moving on.

## Scope reality check

Your request spans ~15 major surfaces (homepage, subjects, dashboard, EduOwl, flashcards, quizzes, past papers, predicted papers, grade boundaries, planner, gamification, onboarding, pricing, theme/a11y, trust). A lot of the foundations already exist in the codebase (SupportWidget, EduOwlBubble, streak ranks, ThemeProvider, refunds, support tickets, past papers, predicted papers, updates page, FAQ, WeeklyLeague, HeroMockup, TypewriterHelper). The right move is **polish + fill gaps**, not rebuild.

I'll do this in 4 phases. You approve, I ship phase 1, we review, then phase 2, etc.

---

## Phase 1 — Homepage & subject system polish (visual, no schema)

Goal: homepage feels premium end-to-end; subject cards exist as a real section.

- **Hero**: tighten copy, wire CTAs to your exact wording — "Start Revising" / "View Past Papers" / "Explore Predicted Papers". Add exam countdown chip using existing `use-next-exam` hook. Owl mascot art already exists — surface it in hero mockup stack.
- **Feature grid**: rebuild `FeatureShowcase` to show the 8 cards you listed (Past Papers, Predicted, AI Flashcards, Timetables, Grade Boundaries, Dashboard, EduOwl, Progress Tracker) with icon + short blurb + link. Glow-on-hover, glass surface.
- **Built for UK students** section: 3-column band (GCSE / BTEC / A-Level) with what each includes.
- **Exam board carousel**: audit existing `ExamBoardCarousel` — fix any stretched logos, ensure AQA/Edexcel/OCR/WJEC/Eduqas/Pearson BTEC all present, aligned, greyscale-to-color on hover.
- **New `/subjects` route + Subjects section on homepage**: 12 subject cards (Maths, English Lang, English Lit, Bio, Chem, Phys, Combined Sci, CompSci, Business, Geo, History, BTEC IT). Each card links to `/past-papers?subject=X` and shows: exam boards available, quick links (Past papers / Predicted / Flashcards / Quizzes / Tutors). Progress % only if logged in AND real data exists; otherwise omit.
- **Footer disclaimer**: append the full exam-board non-affiliation line you specified.

## Phase 2 — Dashboard as a real control centre (uses real data only)

- Rebuild `/dashboard` widgets: Selected subjects, Exam countdowns (from `exam_timetables`), Revision streak (existing), Weekly goal, Flashcards completed, Quiz accuracy, Purchased predicted papers (from `purchases`), Recent activity, Weak topics, Recommended next task.
- Per-subject progress bars driven by real activity records only.
- "Continue where you left off" card — reads last activity.
- "You vs You" weekly delta card.
- Daily revision checklist (persisted per user per day).
- **Empty states everywhere** — if no data, show a friendly prompt to start, never fake numbers.
- Minor schema: add `daily_checklist` table + `weekly_goals` table (migration with GRANTs + RLS).

## Phase 3 — EduOwl + Flashcards + Quizzes

- **EduOwl**: rotate greetings (array, pick by hash of date+user), quick-action buttons (Explain / Make flashcards / Quiz me / Mark my answer / Build revision plan / Help with past papers) that pre-fill the prompt, unread badge when closed, existing send/receive sounds retained, typing indicator already present.
- **Flashcards**: generator by subject/board/topic, flip animation, Easy/Medium/Hard rating after each card, simple SM-2-lite spaced repetition (interval doubling on Easy, reset on Hard), timer mode, per-set completion tracking. Extend existing `flashcards` tables where present; migration if needed.
- **Quizzes** (new surface): Quick / Timed / Exam Practice / Weak Topic / Daily Challenge. Question schema: `quiz_questions` table (subject, board, topic, difficulty, question, options[], correct_index, explanation). Instant feedback, correct/wrong animation, score + accuracy stored per attempt, XP awarded.

## Phase 4 — Predicted papers store, grade boundaries, planner, onboarding polish, pricing, a11y

- **Predicted store**: expand card metadata (what's included, difficulty, est. completion time, preview). Bundles page already exists — surface Subject / Board / Full GCSE bundles more prominently. Keep existing paid-unlock + refund enforcement.
- **Grade boundaries**: improve existing page with tier selector, visual progress-to-next-grade bar, clear "estimate only" disclaimer.
- **Revision planner** (new `/planner` route): exam date + subjects + weak topics + days + session length → generates weekly plan. Pomodoro timer. Persist plan + completion.
- **Onboarding**: post-verification profile setup (username, avatar, qualification, year, subjects, boards, target grades). Skip allowed; nudge later. Already partially exists — polish.
- **Pricing/FAQ**: extend FAQ with refunds / downloads / access / boards / account issues sections.
- **Theme + a11y**: Light/Dark/System already exists — tune light mode to softer tone, add narrator mode (uses `speechSynthesis`), audit contrast + focus rings, verify keyboard nav on new surfaces.

---

## Technical notes

- All new tables in `public` get GRANT + RLS + policies scoped to `auth.uid()::text = user_id` (Clerk id pattern used elsewhere in this project).
- No fake data anywhere. Empty states are first-class.
- Free routes stay free: `/past-papers`, `/dashboard-preview`, `/subjects`, `/grade-boundaries` — no auth wall.
- Paid content stays gated: predicted papers only unlock via existing Stripe webhook path.
- All new server logic uses `createServerFn` + `requireSupabaseAuth`, with `supabaseAdmin` imported inside handlers only (matches existing pattern).
- No new deps expected beyond what's already installed.

---

## Deliverable per phase

Working, verified UI. I'll run a Playwright screenshot pass at the end of each phase against localhost so you can see it before we move to the next.

---

**Reply "go phase 1"** to start with the homepage + subjects. Or tell me to reorder (e.g. "do dashboard first"), or to compress into fewer/bigger phases.
