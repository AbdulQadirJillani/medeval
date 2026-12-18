# Bailey & Love Parts and Opener Cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Group `/BaileyLove` chapters into the book's 13 Parts as collapsible panels of navy "chapter opener" cards, and use the same cards for section tiles on chapter pages.

**Architecture:** A pure `blParts.ts` maps a chapter number to its Part (a table of each Part's first chapter). `Tiles.tsx` is rewritten from the shared gradient tile to an opener card grid, used by both B&L pages. The index page wraps each Part's grid in a server-rendered `<details open>`, so there's no client JS.

**Tech Stack:** Next.js 16 (App Router, static prerender), React 19, Tailwind v4, TypeScript, lucide-react (already a dependency). Tests: throwaway `node --test` files in the session scratchpad (Node 24 strips TS types); `npm run build` is the type-check gate.

**Spec:** `docs/superpowers/specs/2026-12-18-bailey-love-parts-design.md`

## Global Constraints

- No new dependencies. No client components for the panels.
- Past Papers and Book Bank are untouched: don't edit `app/_components/TileGrid.tsx`, `LinkGrid*`, `module-wrapper.module.css`.
- `Database/BaileyLove/*.json`, `lib/blIndex.json`, URLs, sitemap and metadata unchanged.
- Every `<Link>` keeps `prefetch={false}`.
- Site font only. Colours: navy gradient `#0b2a3c → #0f4a66`; label light blue `#7fd6f2`; small accent text `text-brand-ink`.
- Panels render `open` by default; nothing persisted.
- Tests live in `/tmp/claude-1000/s/283750596921/scratchpad/tests/`, importing repo files by absolute path with a `.ts` extension. `blParts.ts` must have no runtime imports.

## Review Focus

1. A chapter number outside 1–92 (typo in an artifact's `chapter.num`) should fail the build with a clear message, not silently land in Part 1 or 13. Test in Task 1.
2. Chapters exactly on a Part boundary (16/17, 62/63, 80/81) must land in the right Part. Test in Task 1.
3. The longest title ("The peritoneum, mesentery, greater omentum and retroperitoneal space") wraps inside its card at a 360 px viewport without overflow. Check in Task 3.
4. Dark mode: card body, meta text and panel background stay readable, and the navy top still separates from the dark page. Check in Task 3.
5. Keyboard: Tab reaches each `<summary>` and each card link with a visible focus ring; Enter/Space toggles a panel. Check in Task 3.

---

### Task 1: Part table

**Files:**
- Create: `app/(BaileyLove)/blParts.ts`
- Test: `/tmp/claude-1000/s/283750596921/scratchpad/tests/blParts.test.ts`

**Interfaces:**
- Produces:
  - `type Part = { num: number, name: string, from: number }`
  - `const PARTS: Part[]` (13 entries, the spec's table verbatim: names "Basic principles", "General paediatrics", "Perioperative care", "Trauma", "Elective orthopaedics", "Skin, plastic and reconstructive", "Head and neck", "Endocrine and breast", "Cardiothoracic", "Vascular", "Abdominal", "Genitourinary", "Transplantation"; `from` 1, 17, 21, 26, 35, 45, 48, 55, 59, 61, 63, 81, 88)
  - `partOf(chapterNum: number): Part`: throws `Error` whose message contains the number when `chapterNum < 1` or `> 92`, or when it isn't an integer
  - `groupByPart<T extends { num: number }>(chapters: T[]): { part: Part, chapters: T[] }[]`: Part order, empty Parts omitted, input order kept within a Part

- [ ] **Step 1: Write the failing test**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { PARTS, partOf, groupByPart } from "/home/jillani/Programming/Next/med-eval/app/(BaileyLove)/blParts.ts"

test("13 parts", () => assert.equal(PARTS.length, 13))
test("current chapters", () => {
  assert.equal(partOf(55).name, "Endocrine and breast")
  assert.equal(partOf(64).num, 11)
  assert.equal(partOf(80).num, 11)
})
test("boundaries", () => {
  assert.equal(partOf(1).num, 1); assert.equal(partOf(16).num, 1); assert.equal(partOf(17).num, 2)
  assert.equal(partOf(62).num, 10); assert.equal(partOf(63).num, 11); assert.equal(partOf(81).num, 12)
  assert.equal(partOf(92).num, 13)
})
test("out of range throws", () => {
  for (const n of [0, 93, 55.5]) assert.throws(() => partOf(n), new RegExp(String(n)))
})
test("groupByPart", () => {
  const g = groupByPart([{ num: 55 }, { num: 64 }, { num: 65 }])
  assert.deepEqual(g.map(x => [x.part.num, x.chapters.map(c => c.num)]), [[8, [55]], [11, [64, 65]]])
})
```

- [ ] **Step 2: Run** `node --test /tmp/claude-1000/s/283750596921/scratchpad/tests/blParts.test.ts`. Expect FAIL (module not found).
- [ ] **Step 3: Implement** `blParts.ts` per Interfaces. Add a header comment citing the 28th edition contents (Routledge) and noting that the owner confirmed Part 2 starts at ch 17.
- [ ] **Step 4: Run** the test again. Expect all pass.
- [ ] **Step 5: Commit** `git add "app/(BaileyLove)/blParts.ts" && git commit -m "Map Bailey & Love chapters to the book's Parts"`

### Task 2: Opener cards on the chapter page

**Files:**
- Modify: `app/(BaileyLove)/Tiles.tsx` (full rewrite)
- Modify: `app/(BaileyLove)/BaileyLove/[chapter]/page.tsx`

**Interfaces:**
- Consumes: `partOf` (Task 1)
- Produces: `type Tile = { href: string, label: "Chapter" | "Section", num: number, title: string, meta: string }`; default export `Tiles({ items, className }: { items: Tile[], className?: string })`, which renders a `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4` (merged with `className` via `cn`) of opener cards.

- [ ] **Step 1: Rewrite `Tiles.tsx`.** Each card is a `<Link prefetch={false}>` with `rounded-xl border bg-card overflow-hidden flex flex-col`, hover shadow, and `focus-visible` ring. Top: navy gradient, min height ~3.5rem, `relative`, a tiny uppercase tracked `#7fd6f2` label (`t.label`), and `t.num` absolutely positioned bottom-right, ~text-5xl, `font-extralight`, `text-white/20`, `tabular-nums`, `aria-hidden` (the label plus title carries meaning). Body: `h2` title `font-semibold text-balance leading-snug`, then a muted `text-sm` meta line pushed to the bottom.
- [ ] **Step 2: Update the chapter page.** The eyebrow becomes `Bailey & Love · Part {part.num} · Chapter {num}` in `text-xs uppercase tracking-[0.14em] font-semibold text-brand-ink`. Tiles get `label: "Section"`, `num: i + 1`, and the same title/meta as now, with `className="mx-12 my-8"` (matches the old `TileGrid` side margin).
- [ ] **Step 3: Run** `npm run build`. Expect success, and the route count unchanged from before the change (~751 pages).
- [ ] **Step 4: Check the HTML.** `grep -c 'href="/BaileyLove/liver/' .next/server/app/BaileyLove/liver.html` should be ≥ 17 (live sections, links appear in markup and flight payload), and `grep -o 'Part 11 · Chapter 69' .next/server/app/BaileyLove/liver.html | head -1` should print the eyebrow.
- [ ] **Step 5: Commit** `git commit -am "Use chapter-opener cards for Bailey & Love sections"`

### Task 3: Part panels on the index, and docs

**Files:**
- Modify: `app/(BaileyLove)/BaileyLove/page.tsx`
- Modify: `CLAUDE.md` (Bailey & Love section)

**Interfaces:**
- Consumes: `groupByPart` (Task 1); `Tiles`/`Tile` (Task 2); `chapterSummaries()` (existing, `ChapterSummary` has `num`)

- [ ] **Step 1: Rewrite the page body.** The header (`mx-12 mt-10`) has the eyebrow "Surgery MCQs" (same style as Task 2), the h1 "Bailey & Love", and the muted line `{total} MCQs · {chapters.length} chapters`. Then, for each `groupByPart(chapters)` entry, render `<details open className="group mx-12 mt-6 rounded-xl border overflow-hidden">`:
  - `<summary>` with `list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center gap-4 px-4 py-3.5` and a focus-visible ring. Inside: a 40 px navy-gradient badge with the Part number (white, bold); a block with the name (`font-semibold text-base sm:text-lg`) and a muted `text-sm` `{n} chapter(s) · {mcqs} MCQs`; and lucide `ChevronDown` with `ml-auto text-muted-foreground transition-transform group-open:rotate-180`.
  - Body `border-t bg-muted/40 p-4` holding `<Tiles>` with `label: "Chapter"`, `num: c.num`, `title: c.title`, `meta: "{sections} sections · {questions} MCQs"`.
  - Use `toLocaleString("en-US")` for counts ≥ 1,000, matching the current page. Singular "1 chapter".
- [ ] **Step 2: Run** `npm run build`. Expect success.
- [ ] **Step 3: Check the HTML.** In `.next/server/app/BaileyLove.html`: `grep -c '<details open'` = 2; `grep -o 'Endocrine and breast\|Abdominal' | sort -u` prints both; `grep -o 'href="/BaileyLove/[a-z-]*"' | sort -u | wc -l` = 18.
- [ ] **Step 4: Check in a browser** with `npx next start` (stop any stale :3000 listener first, found with `ss -ltnp`). Check Review Focus 3–5 at 360 px and desktop widths, in light and dark mode, plus collapse/expand on `/BaileyLove` and a chapter page. Delete any untracked `.playwright-mcp/` afterwards.
- [ ] **Step 5: Update `CLAUDE.md`.** In the Bailey & Love section add one bullet: chapters are grouped by book Part via `blParts.ts` (`partOf` by first chapter of each Part, 28th ed.; build fails for a chapter number outside 1–92); `/BaileyLove` renders each Part as `<details open>` of opener cards from `Tiles.tsx`, which is B&L-only (Past Papers/Book Bank keep `TileGrid`). Update the route table rows for `/BaileyLove` ("Chapters grouped by Part") and `/BaileyLove/[chapter]`.
- [ ] **Step 6: Commit** `git add -A "app/(BaileyLove)" CLAUDE.md docs/superpowers && git commit -m "Group Bailey & Love chapters by Part"`
