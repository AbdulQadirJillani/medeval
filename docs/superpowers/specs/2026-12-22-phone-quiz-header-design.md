# Short quiz header on phones

## Why

On phones the quiz title shares a row with the copy, save and map buttons, which leaves it about
130px. Long titles wrap onto many lines: the header is 96px tall for a short Bailey & Love title,
144px for a compiled past paper and 312px for the longest section, pushing the question down.

## What changes

Below 768px (Tailwind `md`), in every quiz that uses `Format` (Past Papers, Bailey & Love, System
Review, Saved):

- The title gets its own full-width row and stays on one line, cut with "…" if it doesn't fit.
- It drops the leading part the student already knows:

  | Full title | Phone title |
  |---|---|
  | `3rd Year/Hematology/Compiled (2022, 2021)` | `Hematology · Compiled (2022, 2021)` |
  | `Bailey & Love · The spleen · Haemolytic anaemias` | `Haemolytic anaemias` |
  | `Cardiovascular System` | unchanged |

- When the title is cut, a small chevron shows and tapping the row reveals the full original title,
  wrapped. Tapping again closes it. A title that fits has no chevron and isn't a button.
- An opened title stays open while moving between questions, so a student who wants a compiled
  paper's years always visible opens it once. Leaving the quiz resets it; nothing is stored.
- The buttons sit on the row below: copy and save on the left, question map on the right.

At 768px and wider the header is exactly as it is now.

## Constraints

- Display only. `info` in the data, bookmarks, stored progress and `questionKey` don't change.
- Same font, gradient and button styles. No new dependency.
- The prerendered HTML and first client render must match: whether the title is cut is measured
  after mount, and again when the title or width changes.
- The chevron row is a real button with `aria-expanded`.

## Approaches considered

- **A. Own row, one line, tap to expand (picked).** Same height for every title; a compiled paper's
  years may need a tap.
- **B. Everything on one row.** Shortest (32px), but even "Haemolytic anaemias" gets cut.
- **C. Full title in smaller text.** Nothing hidden, but the longest still takes four lines.

## Not included

The other question-screen ideas (scroll position, pinned Next, answer colours, column width, phone
margins, first-pick tag).

## Left to the builder

Component structure and the short-title helper, a pure function in `quizLogic.ts`.

## Checking it

`npm run build`, then a production server at 390px, 767px and 768px: the longest Bailey & Love
title, a short one, a compiled paper, System Review and Saved, in light and dark. Expand and
collapse, move between questions, no hydration errors. Desktop compared with screenshots from
before the change.
