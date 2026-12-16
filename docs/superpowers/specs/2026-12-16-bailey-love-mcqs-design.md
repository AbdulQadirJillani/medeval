# Bailey & Love MCQs — design

## Intent

The owner wrote single-best-answer surgery MCQs chapter by chapter from Bailey & Love (28th ed.)
in Claude chat. They live as 18 claude.ai artifacts ("Spleen MCQs", "Liver MCQs", …), each a
quiz page plus a `data.json` and an `img/` folder. The goal is to bring them into MedEval as a
**public** section any student can use, with the same quiz screen, Resume, bookmarks and
Performance tracking as Past Papers, and with the artifacts' rich explanations intact.

## What's in the data (surveyed 2026-12-16)

- 18 chapters (55, 64–80), **5,178 questions** in 259 sections (12–40 questions each).
  Thyroid (ch 55) is still being written: 3 of its 17 sections have questions, the rest are empty.
- Clean: no duplicate ids, every `answer` index in range, `why` has one entry per option, no
  duplicate or empty options, always 5 options.
- `data.json` shape:
  ```ts
  { chapter: { num, title, book, exam },
    overview: { h: string, items: string[] }[],            // high-yield summary
    sections: { id, title, pages, questions: {
      id: string,            // "70-1-1"
      stem: string,          // may be ""
      ask: string,
      options: string[5],
      answer: number,        // index into options
      fixedOrder?: true,     // 600 questions, e.g. "8th / 9th / 10th rib": never reorder
      img?: string, imgAlt?: string,   // 336 questions need a picture to answer
      exp: ({ p } | { table: { head, rows } } | { fig, cap } | { list })[],
      why: string[5],        // per option, same order as options
      objective: string, beyond?: string, ref: string
    }[] }[] }
  ```
- The only inline markup is `**bold**`. `~` means "approximately" (never strikethrough).
- Images are PNG scans of the book's figures (~300 KB each; Spleen's 31 files are 9.4 MB).
  The owner chose to publish them publicly.

## Goals

- A public "Bailey & Love" section: index → chapter → section quiz.
- One quiz per **section** (owner's choice), so each section has its own Resume and Performance entry.
- The full explanation (paragraphs, tables, figures, per-option why, objective, beyond, ref),
  shown once the correct option is found and in Review — through a **dedicated block renderer**
  (owner's choice over converting to Markdown).
- Question images shown above the options.
- Re-importable: new chapters (and finishing Thyroid) are a copy-in, not a code change.

## Non-goals

- No in-app editing of B&L questions; the artifacts stay the source.
- No owner private explanations (`/api/explanations`) on B&L quizzes: they have their own.
- No import script that talks to claude.ai: artifacts need the owner's login, so import is done
  by Claude through the artifacts connector (see Import).

## Anti-goals

- Revealing the answer on a wrong pick. The guess-until-correct rule holds: a wrong pick only
  turns red; explanation and why-list appear only after the correct option is found, or in Review.
- Reordering `fixedOrder` options by length.
- New npm dependencies, or `next/image` optimisation (Vercel Hobby transform quota).
- Prefetching links (keep `prefetch={false}` everywhere).

## Approaches considered

1. **Reuse the quiz engine, convert explanations to Markdown, render with `ExplanationMarkdown`.**
   Least new code, inherits table/swipe fixes. Not chosen.
2. **Reuse the quiz engine, new block renderer for the artifact's `exp` blocks.** More new code,
   closer to the artifacts' look (coloured letters, boxed objective). **Chosen by the owner.**
3. **Host the artifact pages as-is.** Ruled out: separate UI, no Resume/bookmarks/Performance/Sync.

## Design

### Storage (my call)

- `Database/BaileyLove/<chapter-slug>.json` — the artifact's `data.json` **verbatim**.
  Filesystem-driven like Past Papers: the chapter list is `readdirSync` of that folder, ordered by
  `chapter.num`. Chapter slugs are short names chosen at import:
  `abdominal-wall`, `peritoneum`, `oesophagus`, `stomach-and-duodenum`, `bariatric-surgery`,
  `liver`, `spleen`, `gallbladder-and-bile-ducts`, `pancreas`, `functional-intestinal-disorders`,
  `small-intestine`, `inflammatory-bowel-disease`, `appendix`, `large-intestine`,
  `intestinal-obstruction`, `rectum`, `anus-and-anal-canal`, `thyroid`.
- `public/bailey-love/<chapter-slug>/<name>.webp` — images converted from PNG to WebP at import
  (Pillow, outside the repo; long side capped ~1400 px), to keep the repo and transfer small.
  Code maps `img/f70-1.png` → `/bailey-love/spleen/f70-1.webp`.

### Routes (my call)

| URL | Page |
|---|---|
| `/BaileyLove` | Chapter grid: number, title, section count, question count |
| `/BaileyLove/<chapter>` | Collapsible high-yield summary (`overview`) above section tiles (number, title, `pages`, question count) |
| `/BaileyLove/<chapter>/<section>` | Quiz (`Format`) |

- `<section>` is the slugified section title (unique within each chapter; median 49 chars).
  Readable URLs and labels without loading data. Risk: renaming a section in an artifact changes
  its path and orphans saved progress for it — the import must report any changed slugs.
- Empty sections (Thyroid in progress) get no tile and no route; a chapter with zero questions is
  hidden.
- All three routes: `generateStaticParams`, `dynamicParams = false`, `loading.tsx` one-liners,
  `pageMetadata()` titles/descriptions with counts. Adds ~264 prerendered pages.
- Finish screen: `next` = next section in the chapter (then first section of the next chapter);
  `back` = the chapter page.

### Question mapping (server page → `Format`)

- `question` = `stem ? stem + "\n\n" + ask : ask` (must stay stable: `questionKey` hashes it).
- `answers` = `options.map((o, i) => ({ option: o, bool: i === answer }))`.
- New optional `Question` fields: `fixedOrder`, `image: { src, alt }`, and `explain`
  (`{ blocks, why, objective, beyond?, ref }`, with `why` kept in original option order and
  image paths already mapped).
- `id` = 1-based position; `info` = a readable header for the chapter/section.

### Engine changes

- **Option order:** a single helper replaces direct `sortOptions(q.answers)` calls (Options,
  `questionStatuses`, `remapAnswers`, review/key logic, bookmarks text): returns `q.answers`
  unchanged when `q.fixedOrder`, else `sortOptions`. Deterministic either way, so persisted
  indices stay valid.
- **Question image:** rendered between the stem and the options; tapping opens the full image.
- **`BLExplanation` block renderer** (new component in `_QAFormat/`), shown under the options
  with the same gate as the private explanation box (correct found, or Review):
  - `p` → paragraph; `list` → bullets; `table` → table in an `overflow-x-auto` wrapper that uses
    the existing `keepTouches` pattern so dragging it doesn't change the question;
    `fig` + `cap` → figure with caption, tap to open full size.
  - Inline `**bold**` → `<strong>` via a tiny split-on-`**` parser (no Markdown library, no raw HTML).
  - Why-list in the order the student saw the options, with the same letters; correct option
    green, the student's wrong picks red.
  - Objective box, "Beyond B&L" box (only if present), reference line.
  - Light and dark mode via existing Tailwind tokens; brand colours, not the artifact's teal.

### App-wide integration (my call)

- **Navbar** link and a **homepage feature card** for Bailey & Love.
- **Sitemap:** index, chapters, sections.
- **Sync:** `QUIZ_PATH` accepts `/BaileyLove/…`, so B&L sessions and attempts back up and restore.
- **Continue strip:** lists B&L sessions too; stale paths filtered like renamed Past Papers modules.
- **Performance:** `moduleKey` groups B&L sections by chapter ("By module" shows the chapter);
  `labelParts` renders "Bailey & Love · Spleen · <section title>".
- **Bookmarks / Saved:** the full question copy includes `explain` and `image`, so `/Saved` shows
  them without loading data; Saved practice uses the same rendering and order rules.

### Import (repeatable, done by Claude)

1. List the owner's "… MCQs" artifacts; download `data.json` and `img/*` for new or changed ones.
2. Validate: parses; every question has 5 unique non-empty options, `answer` in range, `why`
   length matches; every referenced image exists.
3. Convert images to WebP into `public/bailey-love/<slug>/`; copy JSON to `Database/BaileyLove/`.
4. Report counts and any section slug that changed or disappeared versus the previous import.
5. `npm run build`; check the route count and spot-check prerendered HTML.
CLAUDE.md gets a Bailey & Love section describing this.

## Left to the builder

- Exact component split and styling of chapter/section tiles (follow `PastPaper.tsx` / BookBank).
- How the quiz header (`info`) reads for B&L.
- Whether the full-size image opens in a dialog or a new tab.
- Chapter-grid artwork: none initially (no per-chapter art exists).

## Verification

- `npm run build` passes; ~264 new routes prerendered; prerendered HTML shows chapter and section
  tiles with correct counts.
- Production build (`npx next start`): answer a fixedOrder question and an image question; wrong
  pick reveals nothing; correct pick shows explanation, table scrolls without changing question;
  Resume after reload; bookmark → `/Saved` shows explanation; finish → Performance groups by chapter;
  Sync export contains `/BaileyLove/` keys.
- Lint count unchanged from baseline (16 errors, 2 warnings).
