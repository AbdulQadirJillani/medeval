# Bailey & Love MCQs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public `/BaileyLove` section: 18 chapters, 259 section quizzes (5,178 MCQs) on the existing quiz engine, with a dedicated renderer for the artifacts' explanations.

**Architecture:** Artifact `data.json` files are stored verbatim in `Database/BaileyLove/<chapter>.json`; images are converted to WebP in `public/bailey-love/<chapter>/`. A pure mapping module turns a section into the app's `Quiz` (plus new optional `fixedOrder`, `image`, `explain` fields); server pages prerender index → chapter → section. The engine gains one option-order helper, a question image and a block-based explanation component.

**Tech Stack:** Next.js 16 (App Router, static prerender), React 19, Tailwind v4, TypeScript. Tests: throwaway `node --test` files (Node 24 strips TS types) kept in the session scratchpad, since the repo has no test suite; `npm run build` is the type-check gate.

**Spec:** `docs/superpowers/specs/2026-12-16-bailey-love-mcqs-design.md`

## Global Constraints

- No new npm dependencies. No `next/image` for B&L images (Hobby transform quota); plain `<img>` with `{/* eslint-disable-next-line @next/next/no-img-element */}` so the lint count stays 16 errors / 2 warnings.
- Every `<Link>` gets `prefetch={false}`.
- Guess-until-correct: nothing from `explain` (explanation, why-list, objective, beyond, ref) renders until `foundCorrect` or Review.
- `fixedOrder` questions keep their option order everywhere options are shown, scored, persisted or copied.
- Inline markup is only `**bold**`; `~` is literal. Never render raw HTML from data.
- Every new dynamic route: `generateStaticParams`, `dynamicParams = false`, one-line `loading.tsx`, `pageMetadata()`.
- URL scheme: `/BaileyLove`, `/BaileyLove/<chapter-slug>`, `/BaileyLove/<chapter-slug>/<section-slug>`; section slug = `title.toLowerCase().replace(/[^a-z0-9]+/g, "-")` trimmed of `-`.
- Empty sections get no route/tile; a chapter with no questions is hidden.
- Tests run from the scratchpad: `node --test /tmp/claude-1000/s/550711119710/scratchpad/tests/` importing repo files by absolute path with a `.ts` extension. Repo modules they import must have no extensionless *runtime* imports (`import type` is fine).
- Work on branch `bailey-love`. Commit at the end of each task only if the user has OK'd committing.

## Review Focus

1. A student resumes a `fixedOrder` section after reload → answers land on the same options (Task 2 test: `remapAnswers` with `fixedOrder`).
2. A crafted/old backup or localStorage bookmark with a malformed `explain`/`image` → dropped, never crashes the navbar or `/Saved` (Task 6 test: `isBookmark` rejects bad shapes, accepts old Past Papers bookmarks).
3. A question with an empty `stem` → `question` is just `ask`, no leading blank lines, stable `questionKey` (Task 3 test).
4. Wide tables and figures on a phone → table scrolls without changing the question; images never overflow (Task 5: `keepTouches` on the table wrapper; `max-w-full h-auto` on images; manual check in Task 7).
5. Wrong pick → explanation stays hidden; Review shows it with the student's wrong picks red (Task 5 test: `whyRows`; manual check in Task 7).

---

### Task 1: Import the 18 chapters

**Files:**
- Create: `Database/BaileyLove/<slug>.json` ×18, `public/bailey-love/<slug>/*.webp`
- Scratch (not committed): `/tmp/claude-1000/s/550711119710/scratchpad/import_bl.py`

Slug ← artifact (slug in parentheses):
`abdominal-wall` (9e4af307…), `peritoneum` (4bc44ca0…), `oesophagus` (9ad8341b…), `stomach-and-duodenum` (90c8fdca…), `bariatric-surgery` (5c73a141…), `liver` (43541b32…), `spleen` (520c51a5…), `gallbladder-and-bile-ducts` (3391c512…), `pancreas` (2166b32b…), `functional-intestinal-disorders` (86a90181…), `small-intestine` (d25fba58…), `inflammatory-bowel-disease` (af45bab5…), `appendix` (9300bf05…), `large-intestine` (bbe29807…), `intestinal-obstruction` (c86f85e9…), `rectum` (6b24e81f…), `anus-and-anal-canal` (41fa98c0…), `thyroid` (2464d1e3…).

- [ ] **Step 1: Download images.** For each artifact, `list_files`, then `read_file` with `paths` (≤32 files and ≤4 MB per call) for every `img/*.png` referenced by its `data.json` (1,032 references; all match `img/<name>.png`). `data.json` files are already in the scratchpad `artifact-files/<artifact-slug>/`.
- [ ] **Step 2: Write `import_bl.py <artifact-files-dir> <repo>`** (Python, run with `-I`): for each mapping row, validate (5 unique non-empty options ignoring case/space, `0 ≤ answer < 5`, `len(why) == len(options)`, every referenced image present, section slugs unique per chapter); copy `data.json` byte-for-byte to `Database/BaileyLove/<slug>.json`; convert each referenced PNG with Pillow to `public/bailey-love/<slug>/<name>.webp` (long side ≤ 1400 px, `quality=80`, RGBA kept); print per-chapter question/section/image counts and any section slug that differs from the previous `Database/BaileyLove/<slug>.json` if one existed.
- [ ] **Step 3: Run it.** Expected: 18 chapters, 5,178 questions, 0 validation errors, 1,032 image references resolved; `du -sh public/bailey-love` reported (expect tens of MB, not hundreds).
- [ ] **Step 4: Commit** `Database/BaileyLove public/bailey-love` — "Add Bailey & Love MCQ data and figures".

### Task 2: Option order helper (`fixedOrder`)

**Files:**
- Modify: `app/_QAFormat/types.ts`, `app/_QAFormat/quizLogic.ts`, `app/_QAFormat/Options.tsx`, `app/_QAFormat/Format.tsx`
- Test: `scratchpad/tests/displayOptions.test.ts`

**Interfaces:**
- Produces in `types.ts`:
  ```ts
  export type ExplainBlock =
    | { p: string } | { list: string[] }
    | { table: { head: string[], rows: string[][] } }
    | { fig: string, cap?: string }          // fig = public URL, already mapped
  export type Explain = { blocks: ExplainBlock[], why: string[], objective: string, beyond?: string, ref: string }
  // Question gains: fixedOrder?: boolean, image?: { src: string, alt: string }, explain?: Explain
  ```
  `why` is in the question's original `answers` order.
- Produces in `quizLogic.ts`: `displayOptions(q: Question): Answer[]` — `q.answers` as-is when `q.fixedOrder`, else `sortOptions(q.answers)`.

- [ ] **Step 1: Write failing tests:** `displayOptions keeps order when fixedOrder` (answers `["8th","9th","10th","11th","12th"]` → same order); `displayOptions sorts longest-first otherwise`; `foundCorrect uses display order for fixedOrder` (correct = `"10th"` at index 2, clicked `[2]` → true); `remapAnswers keeps fixedOrder picks` (records `[{key, options:["10th"]}]` → `optionIndex: [2]`); `questionPrompt letters follow fixed order` (contains `"C. 10th"`).
- [ ] **Step 2: Run** `node --test scratchpad/tests/displayOptions.test.ts` → FAIL (`displayOptions` not exported).
- [ ] **Step 3: Implement.** Add the types; add `displayOptions`; replace every `sortOptions(q.answers)` / `sortOptions(data[i].answers)` in `quizLogic.ts` (`questionStatuses`, `questionPrompt`, `answerRecords`, `remapAnswers`, `foundCorrect`) with `displayOptions(...)`. `Options` stops sorting: it renders `options` as given (rename the memo away; comment that Format passes display order). Format passes `options={displayOptions(data[index])}`.
- [ ] **Step 4: Run tests** → PASS. `npm run build` → passes.
- [ ] **Step 5: Commit** — "Keep fixed option order for questions that need it".

### Task 3: Chapter data and section → quiz mapping

**Files:**
- Create: `app/(BaileyLove)/blMapping.ts` (pure, no runtime imports), `app/(BaileyLove)/baileyLove.ts` (fs), `app/_QAFormat/richText.ts` (pure)
- Test: `scratchpad/tests/blMapping.test.ts`, `scratchpad/tests/richText.test.ts`

**Interfaces:**
- `blMapping.ts`:
  ```ts
  export type BLQuestion = { id: string, stem: string, ask: string, options: string[], answer: number,
    exp: Record<string, unknown>[], why: string[], objective: string, beyond?: string, ref: string,
    fixedOrder?: boolean, img?: string, imgAlt?: string }
  export type BLSection = { id: string, title: string, pages: string, questions: BLQuestion[] }
  export type BLChapter = { chapter: { num: number, title: string, book: string, exam: string },
    overview: { h: string, items: string[] }[], sections: BLSection[] }
  export function sectionSlug(title: string): string
  export function imageSrc(chapterSlug: string, path: string): string   // "img/f70-1.png" → "/bailey-love/spleen/f70-1.webp"
  export function liveSections(data: BLChapter): BLSection[]            // sections with ≥1 question
  export function toQuiz(chapterSlug: string, data: BLChapter, section: BLSection): Quiz
  ```
  `toQuiz`: `id` = 1-based position; `info` = `` `Bailey & Love · ${chapter.title} · ${section.title}` ``; `question` = `stem.trim() ? `${stem}\n\n${ask}` : ask`; `answers` = options with `bool: i === answer`; `fixedOrder` only when true; `image` from `img`/`imgAlt` via `imageSrc`; `explain` = `{ blocks, why, objective, beyond, ref }` where `{fig,cap}` blocks get `imageSrc`, unknown block kinds are dropped.
- `baileyLove.ts`:
  ```ts
  export type ChapterSummary = { slug: string, num: number, title: string, sections: number, questions: number }
  export function loadChapter(slug: string): BLChapter                  // readFileSync + JSON.parse
  export function chapterSummaries(): ChapterSummary[]                  // readdir Database/BaileyLove, hide 0-question chapters, sort by num
  export function blRoutes(): { chapter: string, section: string }[]   // every live section
  ```
  Missing folder → `[]` (same ENOENT tolerance as `yearsFor`).
- `richText.ts`: `boldRuns(text: string): { text: string, bold: boolean }[]` — splits on `**`; an unmatched trailing `**` is literal text. Used by the chapter overview (Task 4) and the explanation (Task 5).

- [ ] **Step 1: Write failing tests** against `Database/BaileyLove/spleen.json` and small inline fixtures: `sectionSlug("Embryology, anatomy and physiology") === "embryology-anatomy-and-physiology"`; `imageSrc("spleen","img/f70-1.png") === "/bailey-love/spleen/f70-1.webp"`; empty stem → `question === ask`; non-empty stem → `"stem\n\nask"`; `answers[answer].bool` true and exactly one true; `fixedOrder` passed through; fig block src mapped; `liveSections` drops a 0-question section; spleen section 1 → 9th question has `image.src` `/bailey-love/spleen/f70-1q.webp`; across all 18 files `toQuiz` over `liveSections` yields 5,178 questions in **245 live sections** (Thyroid has 14 empty); `boldRuns("a **b** c")` → `[{a ,false},{b,true},{ c,false}]`; `boldRuns("x ** y")` keeps `**` literal; `boldRuns("~100 mL")` unchanged.
- [ ] **Step 2: Run** → FAIL (module missing).
- [ ] **Step 3: Implement the three files.**
- [ ] **Step 4: Run tests** → PASS.
- [ ] **Step 5: Commit** — "Map Bailey & Love chapters to quizzes".

### Task 4: Routes

**Files:**
- Create: `app/(BaileyLove)/BaileyLove/page.tsx`, `loading.tsx`, `[chapter]/page.tsx`, `[chapter]/loading.tsx`, `[chapter]/[section]/page.tsx`, `[chapter]/[section]/loading.tsx`, `app/(BaileyLove)/ChapterTiles.tsx`, `app/(BaileyLove)/Overview.tsx`

**Interfaces:**
- Consumes: Task 3 (`chapterSummaries`, `loadChapter`, `blRoutes`, `liveSections`, `sectionSlug`, `toQuiz`), `pageMetadata`, `TileGrid`, `LinkGrid.module.css` `modulewrapper`.

- [ ] **Step 1: Index page.** Tiles via `TileGrid` + `modulewrapper` class: "Ch 70", chapter title, "10 sections · 184 MCQs". Metadata: title `Bailey & Love Surgery MCQs`, description `` `${total} single-best-answer surgery MCQs from Bailey & Love, chapter by chapter, with explanations.` ``, path `/BaileyLove`.
- [ ] **Step 2: Chapter page.** `generateStaticParams` from `chapterSummaries()`. Heading "70 · The spleen" + count; `Overview` = `<details>` (closed by default, summary "High-yield summary") listing `overview[].h` with `items` bullets, `**bold**` rendered via `boldRuns` (Task 3); section tiles: number, title, `pp. ${pages}`, `${n} MCQs`, linking to `/BaileyLove/<chapter>/<sectionSlug>`. Metadata: title `` `${title} MCQs · Bailey & Love` ``, description with counts.
- [ ] **Step 3: Section page.** `generateStaticParams` = `blRoutes()`; finds the section by slug; `next` = following live section in the chapter, else first live section of the next chapter (label `Next: <section title>`); `back` = `{ href: /BaileyLove/<chapter>, label: "Back to <chapter title>" }`; renders `<Format key={path} data={toQuiz(...)} next={next} back={back} />` (no `explanations` prop). Metadata title `` `${section.title} · ${chapter.title}` ``, description `` `${n} MCQs on ${section.title.toLowerCase()} from Bailey & Love chapter ${num}, as a free interactive quiz with explanations.` ``. `catch` → `redirect("/")` like Past Papers.
- [ ] **Step 4: Verify.** `npm run build` passes; route count rises by 1 + 18 + 245 = **264**. `grep -o 'href="/BaileyLove/spleen/[^"]*"' .next/server/app/BaileyLove/spleen.html | sort -u | wc -l` → 10.
- [ ] **Step 5: Commit** — "Add Bailey & Love index, chapter and section pages".

### Task 5: Question image and explanation renderer

**Files:**
- Create: `app/_QAFormat/QuestionImage.tsx`, `app/_QAFormat/BLExplanation.tsx`
- Modify: `app/_QAFormat/quizLogic.ts`, `app/_QAFormat/markdownOptions.ts` (export `keepTouches`), `app/_QAFormat/Format.tsx`
- Test: `scratchpad/tests/whyRows.test.ts`

**Interfaces:**
- Consumes: `boldRuns` (Task 3), `displayOptions` (Task 2).
- `quizLogic.ts`: `whyRows(q: Question, picked: number[]): { letter: string, option: string, why: string, correct: boolean, picked: boolean }[]` — rows in display order (`displayOptions`), `why` looked up by the option's index in `q.answers`; `picked` = display indices the student clicked. Returns `[]` without `q.explain`.
- `BLExplanation({ q, picked }: { q: Question, picked: number[] })`; `QuestionImage({ image }: { image: { src: string, alt: string } })`.

- [ ] **Step 1: Write failing tests:** `whyRows` on a sorted question maps each row's `why` to its own option; on `fixedOrder` keeps order; `picked: [1]` marks only row 1; `correct` true only on the answer row.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
  - `QuestionImage`: centred `<img>` (`max-w-full h-auto max-h-[440px] rounded-lg border bg-white`), wrapped in `<a href={src} target="_blank" rel="noopener">` for full size.
  - `BLExplanation`: section with heading "Explanation"; blocks in order — `p` → `<p>`, `list` → `<ul>`, `table` → `<div ref={keepTouches} className="overflow-x-auto"><table>` with `<thead>`, `fig` → `<figure>` (lazy `<img>`, link to full size, `<figcaption>`); then "Why each option" list from `whyRows` (letter badge green when `correct`, red when `picked && !correct`); objective box; "Beyond Bailey & Love" box only when `beyond`; reference line. All text through `boldRuns`. Code blocks never needed. Use existing tokens (`bg-accent`, `text-muted-foreground`, `border`), dark mode works via them.
  - `Format`: render `QuestionImage` between `<Question>` and `<Options>` when `data[index].image`; render `<BLExplanation key={index} q={data[index]} picked={…clicked indices for index…} />` under the same `review !== null || solved` gate, before the private `Explanation`.
- [ ] **Step 4: Run tests** → PASS; `npm run build` passes.
- [ ] **Step 5: Commit** — "Show question images and Bailey & Love explanations".

### Task 6: App-wide integration (labels, stats, Saved, Sync, Continue)

**Files:**
- Modify: `lib/papers.ts`, `app/(Performance)/moduleStats.ts`, `app/_QAFormat/bookmarks.ts`, `app/Saved/page.tsx`, `app/Saved/SavedPage.tsx`, `app/Sync/sync.ts`, `app/_Homepage/sessions.ts`, `app/page.tsx`, `app/_Homepage/ContinueStrip.tsx`
- Test: `scratchpad/tests/integration.test.ts`

**Interfaces:**
- `labelParts("/BaileyLove/spleen/embryology-anatomy-and-physiology")` → `["Bailey & Love", "Spleen", "Embryology Anatomy and Physiology"]` (existing capitalisation; `and` stays lower-case).
- `quizPaths(routes, systems, bl: { chapter: string, section: string }[] = [])` adds `/BaileyLove/<c>/<s>`.
- `moduleKey("/BaileyLove/<c>/<s>")` → `"/BaileyLove/<c>"`.
- `unfinishedSessions(entries, modules, blChapters: string[] = [])` also accepts `/BaileyLove/<c>/<s>-module` when `c` is in `blChapters`.
- `QUIZ_PATH = /^\/(PastPapers|SystemReview|BaileyLove)\/[A-Za-z0-9/-]+$/`.

- [ ] **Step 1: Write failing tests:** the four interface lines above; `isBookmark` (via `cleanBookmarks`) keeps an old Past Papers bookmark, keeps a B&L bookmark with valid `explain`/`image`/`fixedOrder`, drops one with `explain: "x"`, `explain.blocks` not an array, `explain.why` with a non-string, or `image.src` not a string.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** `isBookmark` gains optional-field guards (`fixedOrder` boolean; `image` `{src,alt}` strings; `explain` object with array `blocks` of objects, string-array `why`, string `objective`/`ref`, optional string `beyond`) — the renderer additionally ignores block shapes it doesn't know, so a guard per block kind isn't needed. `SavedPage` `tag()` also shows the last label for `/BaileyLove/` paths. `Saved/page.tsx` passes `blRoutes()`. `app/page.tsx` passes `chapterSummaries().map(c => c.slug)` to `ContinueStrip`, which forwards it to `unfinishedSessions`.
- [ ] **Step 4: Run tests** → PASS; `npm run build` passes.
- [ ] **Step 5: Commit** — "Track Bailey & Love in Performance, Saved, Sync and Continue".

### Task 7: Navigation, sitemap, docs, end-to-end check

**Files:**
- Modify: `app/_NavBar/Menu.tsx`, `app/_Homepage/Hero.tsx`, `app/sitemap.ts`, `CLAUDE.md`

- [ ] **Step 1: Navbar** link "Bailey & Love" → `/BaileyLove` after Book Bank (same classes, `prefetch={false}`). **Hero** feature card `{ heading: "Bailey & Love MCQs", description: "Chapter-by-chapter surgery MCQs with explanations.", icon: Stethoscope, href: "/BaileyLove" }`; grid becomes `sm:grid-cols-2 lg:grid-cols-4`. **Sitemap** adds index, chapter and section URLs.
- [ ] **Step 2: CLAUDE.md**: route table rows; a "Bailey & Love" section (storage, mapping, `fixedOrder`, `explain` gate, image WebP mapping, section-slug rename risk, import steps from the spec); update Scale and the page count.
- [ ] **Step 3: Build and lint.** `npm run build` passes with ~264 more pages; `npm run lint` still 16 errors / 2 warnings.
- [ ] **Step 4: Production check** (`npx next start`, Playwright): open a spleen section; wrong pick → red, no explanation; correct pick → explanation with table and figure; on a 390 px viewport a table scrolls without changing the question; the `fixedOrder` rib question shows 8th…12th in order; the image question shows its picture; reload → Resume lands right; bookmark → `/Saved` shows the explanation; finish → `/Performance` "By module" shows "Bailey & Love · Spleen"; `/Sync` export contains `/BaileyLove/` keys; homepage Continue strip lists the session. Delete `.playwright-mcp/` afterwards.
- [ ] **Step 5: Commit** — "Link Bailey & Love from the navbar, homepage and sitemap".
