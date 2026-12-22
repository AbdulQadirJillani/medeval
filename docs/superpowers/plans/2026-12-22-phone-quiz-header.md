# Phone Quiz Header Implementation Plan

**Goal:** Below 768px the quiz title takes one line on its own row and expands on tap.

**Spec:** `docs/superpowers/specs/2026-12-22-phone-quiz-header-design.md`

**Execution:** inline, one task. No new dependency; desktop (≥768px) stays pixel-identical.

## Review Focus

- A title that only just fits: no "…" and no chevron flicker (measure against the row, not the text box the chevron shrinks).
- Moving from a cut title to one that fits, and back: the chevron follows.
- Title opened, then Next: stays open. Closed again: one line.
- Rotating or resizing the phone: cut is measured again.
- Tapping the title must not trigger copy/save/map on the row below.

## Task: phone title

- [x] `quizLogic.ts`: `shortTitle(title: string): string` — `a/b/c` → `b · c`; `Bailey & Love · chapter · section` → `section`; anything else unchanged.
- [x] `PhoneTitle.tsx`: `{ full, short, className }`. Holds `open`; measures `cut` with a ResizeObserver; a chevron button with `aria-expanded` covers the row only when cut or open.
- [x] `Header.tsx`: `PhoneTitle` under `md`, the current title from `md`; buttons on their own row under `md`, map button pushed right.
- [x] `CLAUDE.md`: note the behaviour in the QA Format Engine section.
- [x] Verify: `npm run build`; lint still 16 errors / 2 warnings; browser checks from the spec; 1440px screenshots identical to before.
