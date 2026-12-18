# Past Papers, Bailey & Love and chapter page redesign

Mockups: https://claude.ai/artifact/PgyhXGZXr8FMWR1mA2tfmi (desktop and phone for each option).

## Intent

The owner reviewed every page and found the Past Papers year pages hard to read: the year links
sit on top of the artwork, folder names show raw ("Foundation-2"), and there's no page title.
The Bailey & Love index and chapter pages looked too alike, and on a phone the index is a
~3,200 px column of cards. The owner compared two mockups per page and picked:

| Page | Pick |
|---|---|
| `/PastPapers/<year>` | **A**: art band + year chips |
| `/BaileyLove` | **B**: contents page |
| `/BaileyLove/<chapter>` | **B**: contents list + summary column |

Goals: readable year links, a title on every one of these pages, much less scrolling on phones, and
a "where am I in this chapter" view for Bailey & Love.

Non-goals: quiz pages, Book Bank, homepage, Performance, Saved. The stored data's shape doesn't
change.

Anti-goals:
- No new dependencies.
- No `useSearchParams`: pages stay prerendered.
- No prefetching links (`prefetch={false}` everywhere).
- No change to how quizzes save progress.

## Approaches considered

- **Layout:** for each page, the two mockup options. The owner picked one each (above).
- **Progress on Bailey & Love pages:** there are no accounts, so progress can only come from
  this browser's `localStorage`. The one way to show it is a small client component that reads
  it after mount and renders nothing before that. Computing it on the server isn't possible.

## Design

### Past Papers year page (`PastPaper.tsx`, all five years)

- **Header** in Bailey & Love's pattern:
  - Eyebrow: "PAST PAPERS".
  - `h1`: "3rd Year".
  - Line: "8 modules · 5,483 MCQs".
  - Count: each module's compiled paper. A module without a compiled file falls back to the
    sum of its papers. *(My call.)*
- **One card per module**, in a responsive grid (4 across on desktop, 1 on phones):
  - **Top band:** a pale tint with the module's existing artwork on the right. The name sits
    bottom-left ("Foundation 2", via `labelParts`' title-casing, so `head-and-neck` →
    "Head and Neck"), with "N papers" under it.
  - **Year chips**, newest first: a grid (3 across on desktop, 5 on phones), each chip showing
    the year and its question count.
  - **Faint chips:** papers with fewer than 5 questions get a faint dashed chip but stay
    links. About 30 tags across the years have 1–3 questions.
  - **Compiled:** a full-width brand button at the bottom, "Compiled · 773 MCQs".
- **Question counts** come from the JSON at build time. `yearsFor` grows a sibling (e.g.
  `papersFor`) returning `{ tag, count }[]`; `allRoutes` keeps using `yearsFor`.
- **Removed from these pages:** the rotating neon glow frame and background-behind-text.
  `TileGrid` stays for Book Bank and System Review (`LinkGrid`).
- **Artwork:** the per-module classes in `PastPaper.module.css` keep naming the images, now
  applied to the band. Every module still needs a class (the existing gotcha still holds).

### Bailey & Love index (`/BaileyLove`)

- **Header** unchanged (eyebrow, `h1`, "5,476 MCQs · 18 chapters").
- **One bordered block per Part:**
  - A navy band (`#0b2a3c → #0f4a66`): "PART 11" eyebrow, Part name as `h2`, "17 chapters ·
    5,110 MCQs" (right-aligned on desktop, its own line on phones).
  - Under it, one row per chapter: light chapter number, title (`h3`), "15 sections ·
    286 MCQs", and status on the right.
- The Part `<details>` collapse goes. These are now plain sections, always open.
- **Status (client-only):**
  - Nothing if the chapter isn't started.
  - "9/15 · 76%" with a thin bar if in progress.
  - "✓ Done · 81%" if every live section has an attempt. Done uses `brand-ink`, partial uses
    brand.
- Container about 920 px wide on desktop.

### Chapter page (`/BaileyLove/<chapter>`)

- **Navy title band**, full width:
  - Eyebrow with the `‹ Bailey & Love` breadcrumb link (already added, uncommitted) · Part ·
    Chapter.
  - `h1`: the chapter title.
  - Line: "286 MCQs · 15 sections · pp. 1058–1082". The page range runs from the first live
    section's start to the last one's end.
  - A large faint chapter number on the right.
  - When there's progress, "· 9 of 15 done · 76% average" (client-only).
- **Sections:** a bordered list, one row per live section:
  - A 32 px circle with the section number. It becomes a filled ✓ when done, or a brand ring
    when in progress.
  - Title (`h3`) and "pp. 1058–1060 · 20 MCQs".
  - On the right: the latest score ("85%") or "7/20" when in progress.
  - The whole row is the link.
- **High-yield summary:**
  - Desktop (`lg`+): a right-hand column. Each topic is its own `<details>`, the first open.
  - Phones: one collapsed `<details>` row above the sections ("High-yield summary · 7 topics ·
    31 points ▸").
  - No client JS. Rendering the summary twice (`lg:hidden` / `hidden lg:block`) is acceptable;
    it's small.
  - The existing `BoldText` inline markup is kept.

### Progress (shared client component)

- **Input:** the server passes each live section's path and question count.
- **Reading, after mount:**
  - **Done:** the section's latest `-performance` attempt, by `finishDateTime`, the same rule as
    `moduleStats`. Score = its percentage.
  - **In progress:** no attempt, but a `-module` session with answers. Show
    `answers.length/totalQuestions`. The same validity checks as `unfinishedSessions` apply.
  - **Chapter:** done = number of sections with an attempt; percentage = pooled score over those
    latest attempts (as `moduleStats`).
- **Rendering:**
  - Nothing until mounted, so prerendered HTML has no status and nothing mismatches on hydrate.
  - Unreadable keys are skipped, never deleted.
  - Sections renamed away (no longer live) are ignored, because only live paths are looked up.

### Cleanup

- `app/(BaileyLove)/Tiles.tsx` loses its last users and is deleted.
- CLAUDE.md is updated: Bailey & Love "Look" and Parts paragraphs, the Past Papers tile
  description, and the tile-artwork gotcha.

### Dark mode

Built with the site's theme tokens (`bg-card`, `border`, `text-muted-foreground`, `brand-ink`). The
navy bands stay navy in both themes; the Past Papers band tint uses `bg-muted`. *(My call: the
mockups are light only.)*

## Left to the builder

- Exact Tailwind classes and breakpoints.
- Whether the progress reader lives in a new `lib/` module or beside `moduleStats`.
- Verification: `npm run build`, route count unchanged, prerendered HTML has the new headers and
  no status text, lint count not above 16 errors / 2 warnings. Check light and dark, desktop and
  phone, with a production server, including a section with an attempt and one in progress.
