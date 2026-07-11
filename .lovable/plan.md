## Revizo Premium UI/UX Overhaul — Phased Plan

This is a full-platform redesign spanning ~40+ components and 15+ routes. Shipping it in one turn would produce shallow changes everywhere and regressions. I'll ship it in 5 focused phases so each layer is genuinely premium, not just repainted.

**Branding is preserved throughout**: Revizo logo, navy/purple/blue gradient identity, dark theme, EduOwl mascot, existing routes and features stay.

---

### Phase 1 — Design system foundation (the "handcrafted" layer)
Everything downstream depends on this, so it goes first.

- **Spacing scale**: enforce 8/16/24/32/48/64/96 tokens across `src/styles.css`; add `--space-*` variables and section rhythm utilities (`section-y`, `container-x`).
- **Type scale**: 7-step scale (display / h1 / h2 / h3 / body-lg / body / caption / label) with locked line-heights and tracking. Add a serif display accent (Instrument Serif) paired with Inter for a recognisable Revizo voice — no font swap, just an additional display face.
- **Component primitives**: rebuild `Button`, `Card`, `Badge`, `Section` variants with premium hover/press/focus states, ripple + elevation transitions, satisfying easing curves.
- **Motion library**: shared keyframes for stagger, counter roll, progress fill, scroll reveal, floating highlight; respects `prefers-reduced-motion`.
- **Backgrounds & depth**: layered aurora + subtle noise + section separators (thin gradient hairlines instead of hard borders). Reduce glass overuse — glass becomes a rare emphasis tool, not the default.

### Phase 2 — Homepage rebuild
Reorder to the exact flow requested and rewrite each section against the new system.

Hero → Qualification Selection → Upcoming Exams (guest: countdown; auth: live) → Continue Revising (auth) / Feature preview (guest) → Past Papers → Predicted Papers → AI Revision Tools → Progress Features → Testimonials → FAQ → Footer.

- Hero: bigger display type, serif accent word, deeper multi-layer lighting, refined mockup with real UI chrome, staggered entrance.
- Kill redundant sections (Stats band, ExamBoardCarousel, BuiltForStudents, WeeklyLeague on home) — move to dedicated pages or dashboard where they belong.
- Every section gets whitespace, a single clear CTA, and a natural handoff to the next.

### Phase 3 — Dashboard as the core product
Rebuild `_authenticated/dashboard.tsx` around the requested priority stack: Today's Focus → Upcoming Exams → Continue Revising → Streak → Subject Progress → Weak Topics → Study Calendar → Purchased Papers → EduOwl. Bento-grid layout, live counters, progress fills on mount, EduOwl inline greeting card (not just floating bubble).

### Phase 4 — EduOwl as brand character
- Contextual EduOwl messages: welcome, empty states, streak reminders, milestone celebrations, exam countdown nudges, achievement unlocks.
- Consistent empty / loading / success / error state components using EduOwl.
- Keep the floating bubble but make it feel intentional, not tacked on.

### Phase 5 — Cross-page polish & QA
- Apply the new system to: Past Papers, Predicted Papers, Bundles, Flashcards, Timetable, Tutors, Settings, Auth pages, Updates, Privacy.
- Mobile pass: touch targets, sticky nav behaviour, card density, scroll rhythm.
- Accessibility pass: contrast on the new tokens, focus rings, ARIA on new primitives.
- Perf pass: lazy-load below-fold sections, remove unused animations, verify no CLS from new hero.

---

### Technical notes
- All work in frontend/presentation code. No schema, no server-function logic changes.
- Design tokens in `src/styles.css` under `@theme` and `:root` / `.dark` — no new config files (Tailwind v4).
- Load Instrument Serif via `<link>` in `src/routes/__root.tsx`, register `--font-serif` in `@theme` — never `@import` a remote URL.
- New primitives extend existing shadcn components via `cva` variants (`variant="premium"`, `size="hero"`) so existing usages don't break.
- No new dependencies; motion via CSS + existing keyframes.

---

### Scope confirmation before I start

Two calls I need from you:

1. **Order** — ship Phase 1 → 5 sequentially over multiple turns (recommended, each phase is 1–2 turns and you review as we go), or do you want me to compress and skip Phase 5 polish?
2. **Homepage sections I want to remove from `/`** — Stats band, ExamBoardCarousel, BuiltForStudents, WeeklyLeague. They'd move to more relevant pages (WeeklyLeague → dashboard, ExamBoardCarousel → past-papers page, Stats/BuiltForStudents retired). OK to remove from home, or keep any of them?

Confirm and I'll start Phase 1 immediately.