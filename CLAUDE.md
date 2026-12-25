# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server at localhost:3000
npm run build    # Production build — also the only type-check gate ("Running TypeScript ...")
npm run start    # Serve production build
npm run lint     # eslint . (native flat config from eslint-config-next; Database/ is ignored)
```

There are no tests in this project. Lint is not clean: it reports 16 errors and 2 warnings that
predate the lint fix (`react-hooks` v7 rules flagging refs passed as hook arguments and setState
in mount effects), so compare counts rather than expecting a zero exit. Verify changes with `npm run build`, then inspect prerendered HTML under
`.next/server/app/` (see Verifying, below).

## Architecture Overview

MedEval is a Next.js 16 (React 19) app for MBBS students — past papers, Bailey & Love surgery MCQs, a
book bank, system review questions, hospital maps, and a performance tracker. It has **no accounts and one API route**:
`/api/explanations`, for the owner's private explanations (see below), backed by Upstash Redis. All
other data lives in `Database/` and all user state lives in `localStorage`. Deployed to Vercel at
`med-eval.vercel.app`.

Vercel Web Analytics (`@vercel/analytics`) is mounted in `layout.tsx` via
`_components/SiteAnalytics.tsx`, a client wrapper whose `beforeSend` drops any `key` query param so
an explanations key can never reach the dashboard. Its `useSearchParams` sits inside the package's
own Suspense, so pages stay prerendered (one empty `BAILOUT_TO_CLIENT_SIDE_RENDERING` boundary per
page is that component, not a regression). Hobby allows 50k events/month; over that, collection
pauses and nothing is billed.

Scale: ~59.3k past-paper questions across 364 JSON files (5 years), ~22.5k Bailey & Love questions in
92 chapter files (1,093 section quizzes; the whole book), ~4.9k System Review questions across 17 JSX files (~20 MB),
90 books. A full build prerenders ~1,659 pages.

### Route Structure

Route groups (`(BookBank)`, `(PastPapers)`, `(BaileyLove)`, `(SystemReview)`, `(Performance)`) are purely
organizational — they don't affect URLs. Folders prefixed with `_` (`_NavBar`, `_Homepage`,
`_QAFormat`, `_components`, `_assets`) are shared components, not routes.

| URL pattern | Route group | Description |
|---|---|---|
| `/PastPapers/[1st-year…5th-year]` | `(PastPapers)` | Module grid for a given year |
| `/PastPapers/[annual]/[module]/[year]` | `(PastPapers)/[...QA]` | Quiz session |
| `/BaileyLove` | `(BaileyLove)` | Chapters grouped by book Part |
| `/BaileyLove/[chapter]` | `(BaileyLove)` | High-yield summary + section tiles |
| `/BaileyLove/[chapter]/[section]` | `(BaileyLove)` | Quiz session (one per section) |
| `/SystemReview` | `(SystemReview)` | System selector grid |
| `/SystemReview/[system]` | `(SystemReview)/[QA]` | Quiz session |
| `/BookBank` | `(BookBank)` | Subject list |
| `/BookBank/[subject]` | `(BookBank)/[subject]` | Book cards for a subject |
| `/Maps` | `Maps/` | 3D hospital map (flat SVG as fallback) |
| `/Performance` | `(Performance)` | Quiz history dashboard |
| `/Saved` | `Saved/` | Bookmarked questions; `?practise=all\|<module key>` runs them as a quiz |
| `/Sync` | `Sync/` | Back up all stored progress to a file and restore it on another device |

Every `loading.tsx` is a one-liner: `export { default } from '@/app/_components/RouteLoader'`.
Also present: `app/robots.ts`, `app/sitemap.ts` (enumerates all quiz and book routes from the
same source lists; `/Saved` and `/Sync` are deliberately left out — they're per-browser — and so
is System Review while it's hidden), `app/not-found.tsx`.

Every route except the homepage sets its own title and description through `pageMetadata()`
(`lib/metadata.ts`). The layout's title template adds " | MedEval". Quiz and book pages count their
data in `generateMetadata` ("39 MCQs from the 1st Year Blood 2016 paper…"), and labels come from
`labelParts`. Next merges metadata shallowly, so a page's `openGraph` replaces the layout's whole
object. Build it from `baseOpenGraph`, or link previews lose the image and site name.
`Performance/page.tsx` is a client component, so its metadata lives in a pass-through `layout.tsx`.

### Past Papers routing (`app/(PastPapers)/pastPapers.ts`)

Module/tag discovery is **filesystem-driven** via `readdirSync` at build time:

- `MODULE_ORDER` — per-year module lists in curriculum order. It lives in `modules.ts` (no `fs`
  import, so the client navbar can use it; `pastPapers.ts` re-exports it), which also exports
  `YEARS` — the one years list the navbar menu and hero buttons render from. **Names must match the
  `Database/PastPapers/<year>/` folder names exactly.** A mismatch is the single most likely way to
  break the build. Note the irregular names: 3rd/4th-year module repeats carry a `-2` suffix
  (`cardiovascular-2`, `reproductive-2`, …), and 3rd-year blood is foldered as `hematology`.
- `yearsFor(year, mod)` — surfaces only `YYYY` and `compiled` tags. Returns `[]` for a missing
  folder rather than throwing, so a stale `MODULE_ORDER` entry degrades to an empty tile instead of
  failing the build and 500ing the year page.
- `papersFor(year, mod)` — `yearsFor`'s tags with each paper's question count (reads the JSON at
  build time), for the year page.
- `allRoutes()` — every `(year, module, tag)` tuple; feeds both `generateStaticParams` and
  `sitemap.ts`.

The year page (`PastPaper.tsx`, a server component; each `PastPapers/<year>/page.tsx` is just
`<PastPaper annual={ANNUAL} />`) has a header like Bailey & Love's ("3rd Year · 8 modules · 5,483
MCQs": each module's compiled count, else the sum of its papers) and one card per module. A card has
a `bg-muted` band with the artwork on its right half and the name from `labelParts` ("Foundation 2"),
year chips newest first, each with its question count (papers under 5 questions get a faint dashed
chip but stay links), and a "Compiled · N MCQs" button in `#0077a3` (white on the brand blue is
only 2.6:1).

Adding a year means: a `Database/PastPapers/<year>/` folder, a `MODULE_ORDER` entry, a
`PastPapers/<year>/page.tsx` + `loading.tsx` (copy an existing year, change `ANNUAL`), and artwork
classes in `PastPaper.module.css`. The navbar and hero pick the year up from `MODULE_ORDER`.

### Data Loading

All quiz and book data is loaded via dynamic `import()` at the server-component level — no fetch
calls, no API. The import paths resolve into `Database/`:

- Past Papers: `Database/PastPapers/[annual]/[module]/[module]-[year].json`
- System Review: `Database/SystemReview/[system].jsx`
- Book Bank: `Database/BookBank/[subject].json`

All three dynamic routes set `dynamicParams = false`, so a URL that wasn't prerendered (a missing
paper or subject, an extra segment like `/PastPapers/1st-year/blood/2016/x`) is a real 404 with
`not-found.tsx`. Before that it returned 200 and streamed a redirect home after `loading.tsx`'s shell.
The `catch` → `redirect("/")` remains only for an import failing during the build.

### Bailey & Love (`app/(BaileyLove)/`)

Single-best-answer surgery MCQs the owner wrote chapter by chapter in Claude chat; each chapter is a
claude.ai artifact ("Spleen MCQs", …) holding a `data.json` and an `img/` folder.

- **Storage:** `Database/BaileyLove/<chapter-slug>.json` is the artifact's `data.json` **verbatim**
  (`{ chapter, overview, sections: { title, pages, questions }[] }`); its images are converted to
  WebP in `public/bailey-love/<chapter-slug>/` (Pillow, long side ≤ 1400 px). Plain `<img>`, never
  `next/image` (Hobby transform quota). Chapter slugs are short names picked at import.
- **Discovery** is filesystem-driven (`baileyLove.ts`, like `pastPapers.ts`): `chapterSummaries()`,
  `blRoutes()`. Empty sections (a chapter still being written) get no tile and no route.
- **Mapping** (`blMapping.ts`, pure): `toQuiz` turns a section into a `Quiz`. `question` is
  `stem + "\n\n" + ask` (just `ask` when the stem is empty) — `questionKey` hashes it, keep it stable.
  Adds the optional `Question` fields `fixedOrder`, `image` and `explain`.
- **Parts:** chapters are grouped by the book's 13 Parts (28th ed.) in `blParts.ts` (pure): `partOf`
  picks the last Part whose first chapter is ≤ `chapter.num`, and throws (failing the build) for a
  number outside 1–92 rather than misfiling it; `chapterSummaries` checks every file first, so the
  error names the JSON file. `/BaileyLove` is a contents page, centred and capped at `max-w-6xl`
  (a full-width list was hard to scan on wide screens): one bordered block per Part with a navy band
  (the `h2` holds "Part 11" and the name, so headings read "Part 11: Abdominal") and a row per
  chapter (`h3`), always open. The chapter page has a
  navy title band (breadcrumb back to `/BaileyLove`, Part, page range), a numbered section list, and
  the high-yield summary (`Overview.tsx`): a side column of per-topic `<details>` on `lg`+, one
  collapsed `<details>` row above the list on phones; both are rendered and CSS shows one, so no
  client JS. Topic titles in the column are plain text, not headings (some screen readers flatten
  `<summary>`); the phone row carries an sr-only `h2` so the outline stays h1 → h2 → h3.
- **Progress** on both pages comes from this browser's stored attempts: `lib/blProgress.ts` (pure,
  no runtime imports) gives each section `done` (latest `-performance` attempt, the `moduleStats`
  rule), `active` (a `-module` with answers, capped at the live question count) or `none`, and pools a
  chapter's latest attempts. A chapter with something started but nothing finished reads "In
  progress", not "0/15". `isAttempt` there is the one definition of a usable stored attempt
  (`0 ≤ score ≤ totalQuestions`, `totalQuestions > 0`, valid date); the Performance page and Sync use
  it through `isEntry`. It lives in this file because `node --test` loads it without a resolver.
  `Progress.tsx` reads it with `useSyncExternalStore` (server snapshot `null`), so prerendered HTML
  carries no progress and nothing mismatches on hydrate. Read-only: it never writes or deletes keys.
  `sectionRefs(slug)` (`baileyLove.ts`) lists each live section's path and question count.
- **Section URLs are slugified titles** (`sectionSlug`). Renaming a section in its artifact changes the
  path and orphans saved progress for it; the import reports renamed/removed slugs.
- **`fixedOrder`** (1,228 questions, e.g. "8th…12th rib"): `displayOptions(q)` (`quizLogic.ts`) returns
  them unsorted. Every place options are shown, scored, persisted or copied goes through it — never
  call `sortOptions(q.answers)` directly.
- **Explanation:** `BLExplanation` renders `explain` (paragraphs, lists, tables, figures, a "why"
  line per option in display order, educational objective, "Beyond Bailey & Love", reference) under the same
  gate as private explanations: correct option found, or Review. Inline markup is only `**bold**`
  (`boldRuns`, rendered as React text, never HTML); `~` is literal. Tables use `keepTouches`
  (`keepTouches.ts`, its own module so the quiz bundle doesn't pull in the Markdown libraries).
- **Look:** both explanation boxes (this one and the private Markdown one) share
  `explanationStyle.ts`, copied from the artifacts' explanation style but in the site's own font
  (the owner tried the artifacts' Literata serif and rejected it). Small accent text uses
  `brand-ink` (`#0077a3`, brand blue in dark mode).
- **Section titles on the client:** `lib/blIndex.json` (generated by `node scripts/bl-index.mjs`,
  committed) maps chapter slug → section slug → title for live sections. `labelParts` uses it, so
  labels read "Bailey & Love · Liver · PSC, PBC, NAFLD/CASH, …", and the Continue strip hides sessions
  whose section no longer exists. `blRoutes()` fails the build if the index is stale; regenerate it
  after every import. `loadChapter` caches parsed chapters per build worker (read-only).
- **Quiz differences:** the header shows the B&L `info` as written (Past Papers/System Review paths
  are de-hyphenated and capitalised). A blank line in `question` starts a new paragraph
  (`paragraphRanges`), keeping the stem and the ask apart; the ask is bold when
  there's a stem above it (`boldAsk`; a question with no stem stays normal, the owner's choice), and `**` in an ask is stripped at mapping. No private explanation box: `Format`
  hides it for any question with `explain`.
- **Elsewhere:** Performance groups sections by chapter (`moduleKey`); Sync's `QUIZ_PATH`, the
  Continue strip, Saved and the sitemap all include `/BaileyLove/`. Bookmarks copy `explain`/`image` and `isBookmark` guards their shapes.
- **Importing a new or updated chapter** (Claude does this; the artifacts need the owner's
  claude.ai login): download `data.json` and `img/*` with the artifacts connector, validate (5 unique
  non-empty options, `answer` in range, one `why` per option, every image present), copy the JSON,
  convert images (WebP `quality=80, method=6`), run `node scripts/bl-index.mjs`, report slug changes, `npm run build`. The connector returns each image to Claude as a
  picture (~1k tokens each), so bulk image downloads go to background helper agents.

### Data Shapes

**Past Papers question** (JSON):
```ts
{ id: number, info: string, question: string, answers: { option: string, bool: boolean }[] }
```
`info` is `"<year>/<module>/<tag>"`, e.g. `"1st-year/blood/2016"`. In `-compiled.json` files it also
records which years the question recurred in: `"1st-year/blood/compiled (2023, 2019, 2017)"`.
`Format.tsx` renders it as the quiz header with hyphens replaced by spaces (not Bailey & Love's `info`, which is a title).

**System Review question** (JSX default export):
```ts
{ id: number, info: string, question: string, difficulty: number, hint: string, answers: { option: string, explanation: string, bool: boolean }[] }
```

**Book Bank entry** (JSON):
```ts
{ title: string, authors: string, edition: string, tag: string, cover: string, fileID: string }
```
`fileID` is a Google Drive file ID — downloads go to
`https://drive.google.com/uc?export=download&id=${fileID}`. `cover` points into `public/covers/`.
`tag` is currently unused by the UI.

### QA Format Engine (`app/_QAFormat/`)

The shared quiz UI used by both Past Papers and SystemReview. `Format.tsx` is the `"use client"`
container that receives `data`, `next?` and `back?` (finish-screen links, computed in the server
page and keyed per paper so "Next paper" remounts a fresh quiz), and `practice?` for the Saved quiz
(per-question sources + finish actions; turns all persistence off — no `-module`, no Resume, no
`-performance`). It composes `Header`,
`ProgressMap` (colour-coded bar + jump-to-question sheet), `Question`, `HintDifficulty`, `Options`,
`Footer`, `ResumeModal`, `FinishConfirm` and `FinishModal`. All persistence lives in the `useQuizPersistence.ts` hook,
not in `Format.tsx`. Pure logic (option sort, per-question status, review stepping, key mapping,
resume point) lives in `quizLogic.ts`.

**Header on phones** (below `md`): the title sits on its own row, one line, cut with "…"
(`PhoneTitle.tsx`), and `shortTitle` (`quizLogic.ts`) drops the year or "Bailey & Love · chapter". Only
when it's cut does a chevron button cover the row; tapping shows the full title, which stays open
between questions and is never stored. From `md` up the full title and buttons share one row.

**One definition of right/wrong:** a question's status comes from the *first* option clicked
(`questionStatuses`), matching scoring. During a quiz a wrong pick only turns red and the correct
answer is never revealed (deliberate: students keep guessing). Finish with any question unanswered
first asks (`FinishConfirm`: "Go to question N" / "Finish anyway"), only before the first finish.
After Finish the paper is read-only until Retake; "Review missed" steps through wrong + unanswered
questions with the answer shown.

**localStorage keys** (all keyed by `pathname`):
- `${pathname}-module` — in-progress session (score, resumeIndex, totalQuestions, startDateTime,
  answers, updatedAt). Debounced 300ms on answer changes; a save still pending when the student
  leaves (unmount, `pagehide`, tab hidden) is flushed, but only with answers to lose — flushing the
  mount render's empty state would wipe the stored session under Strict Mode. Never written once
  finished; removed on finish. A value that isn't a JSON object is deleted and treated as absent
  (same for unreadable `-performance` keys on `/Performance`). Merely opening a paper writes one with
  `answers: []`. `updatedAt` was added later, so
  readers must fall back to `startDateTime`. It moves only when the answers change: opening a paper
  re-saves the restored answers without touching it, because Sync reads it as when the paper was
  last worked on. `resumeIndex` is the question *after the most recently
  answered one* (`resumeIndexFor`), not the furthest viewed, so peeking ahead via the map doesn't
  move Resume. `answers` holds *positions*, which go stale if a paper is re-scraped or reordered,
  so each save also writes `answerKeys` (`{ key: questionKey, options: clicked option texts }[]`).
  Restore places answers by content (`remapAnswers`), drops any it can't place, and recounts the
  score. A legacy session without `answerKeys` is trusted only if `totalQuestions` still matches;
  otherwise it's discarded.
- `${pathname}-performance` — **an array** of completed attempts, appended once per finish (guarded
  by a `recorded` ref). Reads tolerate the legacy single-object value.
- `${pathname}-reset` — legacy. Nothing sets it any more (it made the *next* load skip restore and
  wipe progress); restore just deletes stale copies.
- `bookmarks` (not per-pathname) — newest-first array of `{ path, key, index, savedAt, question }`
  with a **full copy** of each question, so `/Saved` needs no data loading (a later `Database/` fix
  doesn't reach old saves). Changes broadcast a `bookmarks-change` window event; `useBookmarks`
  also listens to `storage` for other tabs.
- `removals` (not per-pathname) — what the student deliberately removed, so restoring another
  device's backup doesn't bring it back (`lib/removals.ts`). Recorded at five sites:
  - `useBookmarks` `write`: a bookmark that's gone from the new list.
  - The Continue strip ×: a discarded session.
  - The `useQuizPersistence` finish effect: a finished session.
  - The Resume popup's "Start from beginning": the abandoned session.
  - "Clear all attempts": one entry per attempt.

  Never pruned, because pruning would let an old backup restore removed items.

**Bookmarks are matched by content, not id or position.** `questionKey()` (`bookmarks.ts`) hashes
the normalised stem + sorted option texts (ignoring `bool`), because ids and question order are not
stable across re-scrapes. `index` is only the position when saved and must not be used to find the
question. Identical questions (same stem and options; 7 papers have a pair) would share a key, so
bookmark keys number repeats in paper order: `a`, `a-1` (`occurrenceKeys`). "Open in paper" links
are `<path>#k=<key>`; `#q=N` (1-based position) also works, for links built from current data. Both
are read in the restore effect, land on the question, and restore progress *without* the Resume
popup. Any `#q=`/`#k=` hash is then stripped, matched or not, via `replaceState(null, …)` — a null
state lets Next sync its stored URL; passing `history.state` skips that. A key with no match opens
the paper normally. Hash, not query string: `useSearchParams` would force a Suspense boundary onto every
prerendered quiz page.

Quiz state uses refs for things that must not trigger rerenders (`score`, `lock`, `resumeIndex`,
`recorded`). Navigation: ArrowLeft/ArrowRight, A–R / 1–9 to answer (letters stop before S; System Review has up to 13 options), S to bookmark (B is an answer
key), swipe via `react-swipeable`, Back/Next/Finish, and the map. Keys are ignored while any `[role="dialog"]` has `data-state="open"`
(`isQuizKeyBlocked`) — a closing one stays mounted ~300ms, and matching it dropped keys pressed
right after closing.

`HintDifficulty` renders only when both `hint` and `difficulty` are present — i.e. System Review
only; Past Papers questions never have these fields.

Stem words are tappable highlights (tap again clears that word; adjacent ones join into one
`<mark>` band via `stemWords`/`markRuns` in `quizLogic.ts`). They live only in `Question`'s local
state, are never persisted, and clear on every move: `Format` keys `<Question>` by
`` `${index}-${visit}` ``, and `visit` bumps in Retake, Review and the first Finish, which can land on (or stay on) the index
already shown. One click handler on the `<p>` finds the word by `data-i` (a handler per word made
each word a separate clickable node for screen readers), falling back to the nearest character for
taps between lines. Don't put `box-decoration-clone` back on the `<mark>`: it turns off the
stem's `text-pretty`, so highlighting a word re-wrapped the lines at some widths. Clicks are ignored while text is selected, so a double-click or drag-select
doesn't toggle; don't go back to `detail > 1`, which also dropped quick taps on phones.

Each option has a × that crosses it out (faded + line-through; tap again to restore). Same rules as
highlights: `crossed` is local state in `Options`, never persisted, cleared by keying `<Options>`
`` `options-${index}-${visit}` ``. **Keep that prefix:** sharing `<Question>`'s exact key made React
lose track of the old stem (two siblings, one key), so every move stacked another stem on screen. The × is hidden on picked options and whenever
`canCrossOut` is false (Review, or the correct option already found). Tapping a crossed option
still answers it. After Finish a × tap reopens the results, like an option tap; it can't hide
instead, because finished lives only in the `recorded` ref.

Options are sorted by **descending string length** (`sortOptions`), so the longest option always
renders first. It's deterministic, which is what keeps persisted answer indices valid across a resume.

**Test persistence changes against a production build** (`npm run build && npx next start`): dev
runs effects twice (React Strict Mode), which masked the `-reset` wipe bug entirely.

### Sync (`app/Sync/`)

`/Sync` downloads (or, on phones, shares) `medeval-backup-YYYY-MM-DD.json`. It holds
`{ app: "medeval", version: 1, exportedAt, sessions, attempts, bookmarks, removals }`: every
`-module` and `-performance` key under `/PastPapers/` or `/SystemReview/`, plus `bookmarks` and
`removals`. `theme` and `-reset` aren't included.

Restore merges the file into this device and never replaces it. All of the logic is pure functions
in `sync.ts`:
- **Sessions:** an empty session never wins (opening a paper writes one), and otherwise the newer
  session wins whole.
- **Bookmarks and attempts:** combined.
- **Removals.** Sessions (identified by path + `startDateTime`, which every copy of a session
  keeps) and attempts are removed by **exact identity, never by a cutoff time**. A cutoff would
  delete the other device's own older items. Only bookmarks compare times: a removal beats an
  older `savedAt`, but re-saving later wins.

Files are validated with the same guards the readers use, and only quiz-path keys can be written.

### Private explanations (`app/api/explanations/`, `lib/explanations.ts`)

The owner writes one explanation per question from the live quiz; only the owner and one reader can
see them. They live **only in Upstash Redis** (hash `explanations`, field = base `questionKey`, value
JSON `{ text, info, updatedAt }`), never in `Database/` or the build.

- **Env vars** (Vercel; locally `.env.local`): `EXPLAIN_WRITE_KEY` (owner), `EXPLAIN_READ_KEY`
  (reader), and the store's `KV_REST_API_URL` / `KV_REST_API_TOKEN`, set by Vercel's Upstash
  integration (`UPSTASH_REDIS_REST_URL` / `_TOKEN` also work). Missing any → the route returns 503.
- **Keys on a device:** opening any page with `?key=<value>` stores it as `explain-key` in
  `localStorage` (`?key=off` forgets it) and strips the param, in an inline script in
  `layout.tsx` that runs **before hydration**. Don't move it into an effect: a layout effect runs
  before Next patches `history`, so its `replaceState` wipes Next's state, breaks Back, and leaves
  the key in the router (re-sent in `_rsc` prefetch URLs). Rotating a key = changing the env var
  and redeploying.
- **Route:** `POST { keys }` (either key) → `{ role, explanations }`; `PUT { key, text, info }`
  (write key only; blank text deletes). `POST { search }` (write key only; the reader gets 403)
  `HSCAN`s the whole hash and returns `{ results: { key, info, text }[] }`: entries containing every
  query word in the text or `info` (case-insensitive, `-`/`/` read as spaces), newest first, at most
  20. Bearer auth compared in constant time (`auth.ts`); every response is `no-store`. Plain
  `Response`, so it runs under `node --test`.
- **Quiz:** `Format`'s `explanations` prop is passed by the Past Papers page and `SavedPage`, not
  System Review (it has per-option explanations). The box shows only once the correct option is
  found (`foundCorrect`, any click) or in Review; the author edits in a dialog. The dialog's
  "Reuse a previous explanation" box (`ExplanationSearch`) searches 300ms after typing stops, each
  keystroke aborting the request in flight, and leaves this question's own explanation out. Tapping
  a result appends a copy to the draft (`appendExplanation`), scrolls the draft's end into view,
  and saves nothing; a draft pushed over the limit keeps every character and disables Save until
  it's shortened. The dialog scrolls (`max-h-[90dvh]`) with its footer pinned, so Save stays
  visible.
- **Markdown:** explanations render with react-markdown + remark-gfm (tables) + remark-breaks (a
  single newline stays a line break). Raw HTML is escaped, never rendered (no rehype-raw).
  `markdownOptions.ts` (no JSX, so `node --test` can render it) shifts headings down two levels
  (`#` → `h3`), wraps tables in `overflow-x-auto` and makes links open in a new tab. Medical text
  guards: `singleTilde: false` (`~100` means approximately; only `~~x~~` strikes), and
  `keepComparisons` escapes a leading `>` before a number so `- >40 years` isn't a blockquote. A
  real `> ` blockquote renders as the key-point box (tinted, brand bar on the left).
  **Scrollable tables stop touch events natively** (`keepTouches` ref callback): `Format`'s
  react-swipeable listens for native touches on an ancestor, so otherwise dragging a table
  sideways changes the question. Code blocks wrap (`pre` is `whitespace-pre-wrap`) rather than
  scroll, for the same reason. `ExplanationMarkdown` is loaded with `next/dynamic` (keyless
  visitors never download it); a failed chunk load falls back to plain text instead of crashing.
  Limits: 20,000 characters per explanation, 100 keys per read request (keeps a response well under
  Vercel's 4.5 MB cap).
- **Setup:** Vercel → Storage → Upstash for Redis; add the two keys (`openssl rand -hex 24`);
  redeploy; open `/?key=<key>` once per device.

### Performance Dashboard

`(Performance)/Performance/page.tsx` is a client component that scans all `*-performance` keys from
localStorage on mount (flattening arrays) and sorts newest-first. `Performance.tsx` renders
`StatCard`s (average accuracy, total attempts, weakest module), a `Graph`, a `ModuleList` ("By
module", weakest first), an `Attempts` list, Overall / Last 30 days / Last 7 days filters
(`date-fns`), and a "Clear all attempts" confirm dialog that deletes every `*-performance` key.

Per-module numbers come from `moduleStats.ts`: only each paper's **latest** attempt counts (within
the active filter), papers are pooled by question count per module (`/PastPapers/<year>/<module>`;
each System Review system is its own module), compiled papers included. "Weakest" skips modules
with fewer than 20 questions in the pool; the list shows them all.

`Graph.tsx` is a **recharts `AreaChart`** ("Accuracy Trend") grouping attempts by calendar day.
`Progress.tsx` is a hand-rolled SVG donut, reused by `FinishModal`.

### Homepage

`app/page.tsx` renders `_Homepage/ContinueStrip` above the `Hero`. The strip is client-only (renders
nothing until mounted, so it's absent from prerendered HTML) and lists `/PastPapers/*-module`
sessions with at least one answer, newest first (`sessions.ts`); its × deletes only that `-module`
key. Rows show counts ("33 of 81 answered · 22 right"), not a question number: the homepage has no
paper data, so a stored position would go stale if the paper were reordered. `page.tsx` passes the current `MODULE_ORDER` year/module pairs so sessions saved under renamed
folders (pre-`-2` 3rd/4th-year names) are hidden; their routes would redirect home. `Hero` is a server component: 1st–5th Year buttons (`id="years"`) and feature cards that link
to `#years`, `/BookBank`, `/Maps`. Human-readable labels for quiz paths ("2nd Year · Renal 2 ·
2024") come from `lib/papers.ts`, shared with the Performance module list.

Below the hero, three `Section`s (Past Papers, Book Bank, Maps) each pair four bullets with a short
looping **film** (`_Homepage/films/`), drawn by code, not a video. The bullet for the part that's
playing lights up; tapping one jumps to its part.
- **Films show the site's real components, never redrawn copies** (the owner rejected those): the
  year page, book cards and subject tiles are server-rendered in `page.tsx` and passed in;
  `QuizStill` composes the quiz's own `Header`/`Question`/`Options`/…; the popups use `ResumeBody` and
  `FinishBody`; the map controls are `RoutePanel`. So UI changes reach the films by themselves.
  `DialogStill` and the open dropdown share class strings exported from `components/ui/`, because a
  real Radix dialog or select would trap focus and lock the homepage's scroll.
- **Some pictures do go stale** and need remaking by hand: `phone-light.webp` / `phone-dark.webp`
  (390 × 780 screenshots of `/BookBank/physiology` and, in dark mode, `/BookBank/surgery`) and the map
  film's `map-*.webp`. Those come from the real 3D map (`scripts/map-film.js`, then
  `scripts/map-film.py`; steps in the first file), so rerun them after changing the map, its labels or
  floors. They also write `films/mapPicture.json`, the route's place on the picture. The film doesn't
  run the 3D map itself: that would put three.js and a WebGL scene on the homepage.
- **Engine:** a script (`PapersFilm.tsx`, …) reads the stage's elements, then draws any time `t`, so
  looping, pausing and jumping are the same operation. `stage.ts` has the camera (`shots`), pointer and
  easing; `player.ts` runs it only while on screen. Scripts rerun on resize, so they mustn't add DOM.
  An element that's gone (`null`) makes the camera or pointer use the sheet's centre instead of crashing.
- **Loading:** a film's chunk and pictures load when its section is within 200px (`near` in
  `Section`); nothing of it is in the prerendered HTML. The stage is `inert` and `aria-hidden`.
  With `prefers-reduced-motion` the film starts paused on its `still` frame.
- `stillCrossed` (`Options`) and `initialMarked` (`Question`) exist for the films; `stillCrossed` also
  switches off the answer keys, which would otherwise be captured on the homepage.

### Theme

Dark mode is client-only. `layout.tsx` injects a blocking inline script that reads `localStorage`
key `theme` (`"true"`/`"false"`) and adds the `dark` class before paint, preventing a flash; `<html>`
carries `suppressHydrationWarning`. `_NavBar/Toggle.tsx` then syncs it; its `hydrated` ref holds off
writing until state matches the stored value, so the mount render's initial `false` can't clobber a
stored `true`. (Setting the ref in the read effect doesn't work: both effects run in the same flush.) The dark variant in Tailwind is
`&:is(.dark *)` (defined in `globals.css`).

### Maps

`app/Maps/page.tsx` is 10 lines. The inline SVG hospital map lives in `HospitalMapSVG.tsx` (~0.9k
lines), its names in `labels.ts`, and the ward route path data in `routes.ts`, where ~50 wards are deduped onto 9 shared
corridor paths. The page opens in 3D (the owner's choice) and has a flat fallback:

- **Flat map:** the SVG. It's prerendered with `opacity-0` (3D reads its shapes, screen readers its names)
  and shown only when 3D can't start (`flatOnly`: no WebGL, or the download failed). `Map.tsx` gives it pan/zoom via `@panzoom/panzoom` and draws the
  picked route as an animated red `<path>`.
- **3D map** (three.js, ~170 KB gzipped): `Map.tsx` loads `scene.ts` with a dynamic `import()`, so only
  `/Maps` pays for it; "Loading the map…" shows meanwhile. It opens tilted, with the buildings rising.
  `scene.ts` has the
  camera, route and loop; `campus.ts` the buildings, materials and roof text; `ViewControls.tsx` the
  2D / turn / zoom buttons. Colours for both themes are in `campus.ts`, repainted when `.dark` toggles.

`campus.ts` reads its shapes from the rendered SVG (`SVGLoader`) and tells them apart by fill:
`#61e6eb` building, `#fac5f3` university ground, `#1a1a1a` entrance arrow. A shape in a new colour is
missing from 3D. A building is as tall as the highest floor its label names, else 2 floors (a guess);
`floors` on its entry in `labels.ts` overrides that, and `kind` draws masjids, gardens, the clock tower
and the roundabout. The owner had a "Walk it" camera from the prototype removed. A frame is drawn only
when something changed (`dirty`).

The notes on Panzoom and `step` below are about the flat map:

- **Panzoom sits on the root `<svg>`, never on a `<g>` inside it.** It counts in screen pixels, and on
  a phone one map unit is ~0.23px, so on the `<g>` a 100px drag moved the map 23px and zooming drifted.
  It must also be the only transform: no CSS transform or transition on the `<svg>` or `<g>`.
- `step` is set from the finger distance when a second finger lands, because Panzoom's pinch adds a
  fixed amount per pixel whatever the zoom. Double-tap is two quick `click`s; some phones never send `dblclick`.
- **Labels are real text** (`labels.ts`: centre, size, lines), never letter outlines, which made the
  page 228 KB compressed instead of 19. They use the visitor's system font, so widths vary: check a new
  label fits its box in DejaVu Sans, one of the widest. Both maps draw from this list. After changing one, remake
  the map film's pictures (see Homepage).
- `RoutePanel` is a bar above the map below `md` and a box in its corner from `md` up. The homepage
  film draws the same component.

### UI Components

shadcn/ui components are in `components/ui/` (button, card, dialog, navigation-menu, select,
separator, sheet, switch). There's no shadcn chart: the app uses recharts directly. `switch.tsx` is customized to render the
local `_NavBar/Sun`/`Moon` icons. `button.tsx` adds a `brand` variant used throughout.
`lib/utils.ts` exports the `cn` helper. Tailwind CSS v4 with `tw-animate-css`.

### Verifying changes (no test suite)

```bash
npm run build                                          # type-checks + prerenders everything
grep -o 'class="[^"]*PastPaper-module__[^"]*"' .next/server/app/PastPapers/3rd-year.html
grep -o 'href="/PastPapers/5th-year/[^"]*"' .next/server/app/PastPapers/5th-year.html
```

Prerendered HTML under `.next/server/app/` is the cheapest way to confirm module cards, artwork
classes and quiz links actually resolved. Note that each class name appears twice in that HTML —
once in the markup and once in the inlined RSC flight payload — so count `class="…"` matches, not
raw substrings.

For a full runtime sweep, `npx next start` and curl every route from `allRoutes()` plus the subject
and system lists (411 routes, all expected 200). Data-side invariants worth re-checking after any
`Database/` edit: every file parses and is a non-empty array, exactly one `bool: true` per question,
and option text unique within a question.

## Gotchas

- **Every `<Link>` has `prefetch={false}` — keep it on new links.** Next 16 prefetches each
  link that scrolls into view with up to ~6 requests (`_tree`, `_head`, one per segment; they show
  in Vercel as `*.segments/*.segment` routes). A 3rd-year page visit cost ~470 CDN requests,
  which took the Hobby plan to 919k of its 1M/month limit (rolling 30 days; over it, Vercel pauses
  the team). There's no global switch in Next 16. Without prefetch a click costs one `_rsc` fetch.
- **A keyless visitor must never call `/api/explanations` or receive explanation text.**
  `useExplanations` returns before hashing or fetching when no `explain-key` is stored; keep it
  that way, and never copy explanations into `Database/` or prerendered pages.
- **Deleting stored data must call `recordRemovals`** (`lib/removals.ts`). Otherwise the next
  restore from another device quietly brings the deleted item back.
- **`MODULE_ORDER` vs. folder names** — see above. `Database/` has been restructured independently
  of the code before (folders renamed to `-2`/`hematology`, a whole 5th year added), silently
  breaking the build at `generateStaticParams`. The data must stay at `Database/PastPapers/`: a
  replacement folder once landed at the repo root instead, and because `yearsFor` swallows ENOENT the
  build still *passed* — with every year page empty and zero quiz routes. Check the route count.
- **Card artwork is keyed by module name.** `PastPaper.tsx` does `styles[m]` against
  `PastPaper.module.css` (each class only sets `background-image`), so each module folder needs a
  matching class there or its card band is blank. Hyphenated and digit-suffixed keys
  (`foundation-2`) work fine as CSS-module class names. The PNGs are cropped tight to the drawing and
  faded to ~50% alpha; `contain` scales them into the band's right half, so padding in the canvas
  makes the art render smaller.
- **`public/` shadows app route handlers.** A static `public/robots.txt` silently overrode
  `app/robots.ts` for months (so the `Sitemap:` directive was never served) until it was deleted.
  Never add `public/robots.txt` or `public/sitemap.xml`.
- **Quiz scoring is answer-derived, not navigation-derived.** `Options.tsx` computes
  `alreadyAnswered` from `clickedOption`; `lock` is only a synchronous latch against two clicks in
  one render, and `Back`/`Next` just clear it. Don't go back to direction-based locking — setting
  `lock = true` in `Back` made questions the student *skipped* unscoreable on return.
- **Known data defects** (content fixes need domain knowledge, so they're unresolved): 24 questions
  carry the same option text twice, 4 have an empty-string option,
  `5th-year/gynecology` 2013 id=60 has zero correct answers so it can never be scored, and
  `1st-year/respiratory` 2025 id=6 has 10 near-duplicate options ("…of T6…" / "…of the T6…") with
  two marked correct. `5th-year/medicine-2` 2017 id=65 has "Delusion of reference" and "Delusion of
  Reference" (unique as written, but restore matches options case-insensitively, so it maps both to
  the first). Each also appears in that module's `-compiled.json` (medicine-2's is id=604). Option
  text must stay unique per question (ignoring case and spacing) and exactly one answer needs
  `bool: true`.
- **System Review is built but hidden** — its nav link is commented out in `_NavBar/Menu.tsx` and
  it's left out of `sitemap.ts`, yet the routes still prerender. Launching it means restoring both.
