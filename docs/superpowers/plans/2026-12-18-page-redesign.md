# Past Papers, Bailey & Love and Chapter Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Past Papers year pages as art-band cards with year chips. Turn `/BaileyLove` into a contents page with chapter progress, and the chapter page into a navy title band, a section checklist and a summary column.

**Architecture:**
- **Pure progress logic:** `lib/blProgress.ts` (no runtime imports, so `node --test` can load it) turns this browser's `-performance` / `-module` values into section and chapter progress.
- **Client wrappers:** small components read it with `useSyncExternalStore`. They show nothing in prerendered HTML, so the pages stay static.
- **Past Papers:** `PastPaper.tsx` stays a server component and reads question counts from `Database/` at build.

**Tech Stack:** Next.js 16 (App Router, static prerender), React 19, Tailwind v4, TypeScript. Tests are throwaway `node --test` files in the session scratchpad (Node 24 strips TS types). `npm run build` is the type-check gate.

**Spec:** `docs/superpowers/specs/2026-12-18-page-redesign-design.md` (mockups linked at its top)

## Global Constraints

- **Packages and rendering:**
  - No new dependencies.
  - No `useSearchParams`.
  - Every `<Link>` keeps `prefetch={false}`.
- **Unchanged:** URLs, `generateStaticParams`, metadata, sitemap and `Database/`.
- **Look:**
  - Site font only.
  - Navy gradient `from-[#0b2a3c] to-[#0f4a66]`, label light blue `#7fd6f2`, band subtext `#b9e6f7`.
  - Small accent text `text-brand-ink`. Done = `brand-ink`, in progress = `brand`.
  - Theme tokens (`bg-card`, `border`, `text-muted-foreground`, `bg-muted`) so dark mode works; navy bands stay navy in both themes.
- **Progress:**
  - Read-only: never write or delete a storage key.
  - Prerendered HTML contains no progress text.
- **Faint chips:** a paper with fewer than **5** questions gets a faint dashed chip and stays a link.
- **Touch targets:** chips, rows and buttons are ≥ 44 px tall.
- **Lint:** may not go above 16 errors / 2 warnings.
- **Tests:** in `/tmp/claude-1000/s/188052811852/scratchpad/tests/`, importing repo files by absolute path with a `.ts` extension.

## Review Focus

1. **Retake in progress:** a section with a finished attempt *and* a newer in-progress session shows as done with the latest score, not "n/total". Test in Task 1.
2. **Corrupt values:**
   - A hand-edited or legacy `-performance` value (single object, bad JSON, `totalQuestions: 0`) must not crash or show NaN%.
   - A `-module` with `answers: []` (written merely by opening a section) is not "in progress".
   - Test in Task 1.
3. **Tags without counts:** a module folder with no compiled file still gets a header count (sum of its papers). A missing folder renders an empty card, not a build failure (`yearsFor` contract). Check in Task 2.
4. **Long titles:** "The peritoneum, mesentery, greater omentum and retroperitoneal space" (index) and "Umbilical conditions, abdominal wall infection, compartment syndrome and desmoid" (chapter) wrap at 360 px without pushing the status off-screen. Check in Tasks 3 and 4.
5. **Hydration:** first paint shows section numbers, never ✓, and no hydration warning appears in the console on a production server with progress stored. Check in Task 5.

---

### Task 1: Progress logic

**Files:**
- Create: `lib/blProgress.ts`
- Test: `/tmp/claude-1000/s/188052811852/scratchpad/tests/blProgress.test.ts`

**Interfaces:**
- **Produces:**
  - `type SectionRef = { path: string, total: number }`: `path` like `/BaileyLove/abdominal-wall/femoral-hernia`, `total` = live question count.
  - `type SectionProgress = { status: "none" } | { status: "done", percent: number } | { status: "active", answered: number, total: number }`
  - `type ChapterProgress = { done: number, sections: number, percent: number | null, started: boolean }`
  - `sectionProgress(get: (key: string) => string | null, s: SectionRef): SectionProgress`
  - `chapterProgress(get: (key: string) => string | null, sections: SectionRef[]): ChapterProgress`
- **Rules:**
  - **Done:** the latest valid entry of `${path}-performance` (an array, or a legacy single object) by `finishDateTime`. Valid means finite `score`, `totalQuestions > 0`, parseable date. `percent = Math.round(score / totalQuestions * 100)`.
  - **Active:** no done entry, and `${path}-module` parses to an object with numeric `totalQuestions` and a non-empty `answers` array. `answered = answers.length`, `total = s.total`.
  - **Everything else** is `none`, including JSON that won't parse.
  - **Chapter:** `done` = count of done sections. `percent` = `Math.round(Σscore / ΣtotalQuestions * 100)` over those latest entries, or `null` when `done === 0`. `started` = any section done or active.
  - No runtime imports. Type-only imports are fine.

- [ ] **Step 1: Write the failing test**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { sectionProgress, chapterProgress } from "/home/jillani/Programming/Next/med-eval/lib/blProgress.ts"

const P = "/BaileyLove/ch/s1", Q = "/BaileyLove/ch/s2"
const store = (o: Record<string, unknown>) => (k: string) => k in o ? (typeof o[k] === "string" ? o[k] as string : JSON.stringify(o[k])) : null
const att = (score: number, total: number, d: string) => ({ pathname: P, score, totalQuestions: total, finishDateTime: d })

test("nothing stored", () => assert.deepEqual(sectionProgress(store({}), { path: P, total: 20 }), { status: "none" }))
test("latest attempt wins", () => assert.deepEqual(
  sectionProgress(store({ [`${P}-performance`]: [att(18, 20, "2026-12-10"), att(10, 20, "2026-12-01")] }), { path: P, total: 20 }),
  { status: "done", percent: 90 }))
test("legacy single object", () => assert.deepEqual(
  sectionProgress(store({ [`${P}-performance`]: att(15, 20, "2026-12-01") }), { path: P, total: 20 }), { status: "done", percent: 75 }))
test("bad JSON and zero total are ignored", () => {
  assert.deepEqual(sectionProgress(store({ [`${P}-performance`]: "{oops" }), { path: P, total: 20 }), { status: "none" })
  assert.deepEqual(sectionProgress(store({ [`${P}-performance`]: [att(0, 0, "2026-12-01")] }), { path: P, total: 20 }), { status: "none" })
})
test("in progress", () => assert.deepEqual(
  sectionProgress(store({ [`${P}-module`]: { totalQuestions: 20, answers: [{}, {}, {}, {}, {}, {}, {}] } }), { path: P, total: 20 }),
  { status: "active", answered: 7, total: 20 }))
test("empty session is not in progress", () => assert.deepEqual(
  sectionProgress(store({ [`${P}-module`]: { totalQuestions: 20, answers: [] } }), { path: P, total: 20 }), { status: "none" }))
test("done beats a retake in progress", () => assert.deepEqual(
  sectionProgress(store({ [`${P}-performance`]: [att(17, 20, "2026-12-01")], [`${P}-module`]: { totalQuestions: 20, answers: [{}] } }), { path: P, total: 20 }),
  { status: "done", percent: 85 }))
test("chapter pools latest attempts", () => assert.deepEqual(
  chapterProgress(store({ [`${P}-performance`]: [att(18, 20, "2026-12-01")], [`${Q}-performance`]: [att(6, 10, "2026-12-01")] }),
    [{ path: P, total: 20 }, { path: Q, total: 10 }, { path: "/BaileyLove/ch/s3", total: 5 }]),
  { done: 2, sections: 3, percent: 80, started: true }))
test("chapter not started", () => assert.deepEqual(
  chapterProgress(store({}), [{ path: P, total: 20 }]), { done: 0, sections: 1, percent: null, started: false }))
test("chapter only active", () => assert.deepEqual(
  chapterProgress(store({ [`${P}-module`]: { totalQuestions: 20, answers: [{}] } }), [{ path: P, total: 20 }]),
  { done: 0, sections: 1, percent: null, started: true }))
```

- [ ] **Step 2: Run** `node --test /tmp/claude-1000/s/188052811852/scratchpad/tests/blProgress.test.ts`. Expect FAIL (module not found).
- [ ] **Step 3: Implement** `lib/blProgress.ts` with the interfaces and rules above.
- [ ] **Step 4: Run** the same command. Expect all 10 tests to pass.
- [ ] **Step 5: Commit** `git add lib/blProgress.ts && git commit -m "Read Bailey & Love section progress from stored attempts"`

---

### Task 2: Past Papers year page

**Files:**
- Modify: `app/(PastPapers)/pastPapers.ts` (add `papersFor`)
- Rewrite: `app/(PastPapers)/PastPaper.tsx`
- Modify: `app/(PastPapers)/PastPaper.module.css`
- Modify: `app/(PastPapers)/PastPapers/{1st,2nd,3rd,4th,5th}-year/page.tsx`

**Interfaces:**
- **Produces:**
  - `papersFor(year: string, mod: string): { tag: number | "compiled", count: number }[]`. Same tags and order as `yearsFor` (it calls it). `count` = length of the parsed `Database/PastPapers/<year>/<mod>/<mod>-<tag>.json` array, via `readFileSync`.
  - `PastPaper({ annual }: { annual: string })`: a server component that reads `MODULE_ORDER[annual]` and `papersFor` itself. Year pages render `<PastPaper annual={ANNUAL} />` and drop their `yearsFor` and `modules` lines.
- **Layout** (spec § Past Papers; mockup "Past Papers · A"):
  - **Header:** `mx-4 sm:mx-12 mt-10`, the same markup as `/BaileyLove`'s header.
    - Eyebrow: "Past Papers".
    - `h1`: `labelParts(annual)[0]` ("3rd Year").
    - Line: `${modules.length} modules · ${total.toLocaleString("en-US")} MCQs`, where each module contributes its compiled count, or else the sum of its paper counts.
  - **Grid:** `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4`, same margins. Each module is a `<section>` card (`rounded-xl border bg-card overflow-hidden flex flex-col`).
  - **Band:**
    - `relative h-24 bg-muted bg-no-repeat bg-right bg-contain` plus `styles[m]` for the artwork.
    - Bottom-left: `h2` with `labelParts(m)[0]` ("Foundation 2"), and under it "N papers" (dated tags only).
  - **Chips:**
    - `grid grid-cols-5 sm:grid-cols-3 gap-1.5 p-4`, newest year first.
    - Each chip is a `<Link prefetch={false}>` to `/PastPapers/${annual}/${m}/${tag}`, `h-11`, with the year (semibold) over its count (`text-[11px] text-muted-foreground`).
    - `count < 5`: `border-dashed text-muted-foreground` and no fill. Otherwise `border bg-muted/50`.
  - **Compiled:** when the tag exists, a `mt-auto mx-4 mb-4 h-11` brand button link reading `Compiled · ${count} MCQs`.
- **CSS:**
  - Delete `.modulewrapper`, its `::before`/`::after` and the `rotation` keyframes and `@property` if only it uses them (grep first).
  - Keep every per-module class (it now only sets `background-image`). Drop `.drg`'s `background-size: cover` so it fits the band.

- [ ] **Step 1: Implement** `papersFor`, then rewrite `PastPaper.tsx`, the CSS and the five year pages as above.
- [ ] **Step 2: Build** `npm run build`. Expect success, with the same number of `/PastPapers/` routes as before. Run `ls .next/server/app/PastPapers/*/*/*.html | wc -l` before the change and after; the two numbers must match.
- [ ] **Step 3: Check the prerendered 3rd-year page.**
  - `grep -o 'Compiled · 773 MCQs' .next/server/app/PastPapers/3rd-year.html | head -1` prints the line.
  - `grep -c 'border-dashed' .next/server/app/PastPapers/3rd-year.html` is > 0.
  - The `h1` reads "3rd Year".
  - The header line reads "8 modules · 5,483 MCQs".
- [ ] **Step 4: Look** (prod server on a free port, `npx next start -p 3100`). Check `/PastPapers/3rd-year` and `/PastPapers/4th-year` (DRG artwork) at 1280 and 390 px, light and dark:
  - The art sits on the band, not behind the years.
  - Chips are readable.
  - No neon frame remains.
- [ ] **Step 5: Commit** `git commit -am "Redesign Past Papers year pages as art-band cards with year chips"`

---

### Task 3: Progress components and Bailey & Love contents page

**Files:**
- Create: `app/(BaileyLove)/Progress.tsx` (`"use client"`)
- Rewrite: `app/(BaileyLove)/BaileyLove/page.tsx`
- Modify: `app/(BaileyLove)/baileyLove.ts`, only if chapter summaries lack per-section refs (see Consumes)

**Interfaces:**
- **Consumes:**
  - `SectionRef`, `sectionProgress`, `chapterProgress` (Task 1).
  - `loadChapter(slug)`, `liveSections(data)`, `sectionSlug(title)` to build each chapter's `SectionRef[]` on the server: `{ path: \`/BaileyLove/${slug}/${sectionSlug(s.title)}\`, total: s.questions.length }`.
- **Produces** (all in `Progress.tsx`):
  - `useStored<T>(read: (get: (k: string) => string | null) => T): T | null`. Implemented with `useSyncExternalStore`:
    - Server snapshot is `null`.
    - The client snapshot is `JSON.stringify(read(k => localStorage.getItem(k)))`, so the snapshot is a stable string.
    - It subscribes to the window `storage` event.
    - It returns the parsed value.
  - `ChapterStatus({ sections }: { sections: SectionRef[] })`, used on the index:
    - Nothing when not started.
    - Otherwise a `w-full sm:w-36` block: a 4 px bar (`done/sections` wide), then text. The text is `✓ Done · ${percent}%` when `done === sections`, else `${done}/${sections} · ${percent}%`, or `${done}/${sections}` when `percent` is null.
  - `SectionMark({ section, num }: { section: SectionRef, num: number })`: a 32 px circle.
    - It shows `num` until mounted and when `none`.
    - Filled `bg-brand-ink text-white` with "✓" when done (sr-only text "done").
    - A 2 px `border-brand` ring with `num` when active.
  - `SectionScore({ section }: { section: SectionRef })`: `${percent}%` when done, `${answered}/${total}` when active, nothing otherwise.
  - `ChapterSummary({ sections }: { sections: SectionRef[] })`: ` · ${done} of ${sections} done` plus ` · ${percent}% average` when `percent` isn't null. Nothing when not started.
- **Index layout** (spec § Bailey & Love index; mockup "Bailey & Love · B"):
  - Header unchanged.
  - Container `max-w-[920px]` (kept on the left, aligned with the header's margins).
  - **Per Part:** a `<section className="mt-7 rounded-xl border overflow-hidden">`.
  - **Navy band:**
    - Eyebrow `Part {num}` (`text-[11px] tracking-[0.18em] uppercase text-[#7fd6f2]`).
    - `h2` with the Part name.
    - Meta `{n} chapters · {mcqs} MCQs` in `text-[#b9e6f7]`: right-aligned from `sm`, its own line below that.
  - **Chapter rows:** `<Link prefetch={false}>` with `border-t px-4 sm:px-5 py-3 min-h-14 hover:bg-muted/60 flex gap-3 sm:gap-4`. Inside:
    - Number: `aria-hidden`, light, `text-muted-foreground`, `w-7 sm:w-9`.
    - `h3`: the title, `<span className="sr-only">Chapter {num}: </span>` first.
    - Meta: `{sections} sections · {questions} MCQs`.
    - `ChapterStatus`: on the right from `sm`, under the meta on phones.
  - Remove the `<details>`, `ChevronDown` and `Tiles` usage.

- [ ] **Step 1: Implement** `Progress.tsx` and the index page.
- [ ] **Step 2: Build** `npm run build`. Expect success.
- [ ] **Step 3: Check the prerendered index.**
  - `grep -c '/BaileyLove/' .next/server/app/BaileyLove.html` still covers all 18 chapter links. Compare with `grep -o 'href="/BaileyLove/[a-z-]*"' … | sort -u | wc -l` = 18.
  - `grep -c '✓ Done' .next/server/app/BaileyLove.html` = 0.
- [ ] **Step 4: Look** at 1280 and 390 px, light and dark, on the prod server (Playwright).
  - Seed `localStorage` with one complete chapter's (`spleen`) `-performance` keys and one in-progress section of `abdominal-wall`.
  - Expect "✓ Done · …%" on The spleen and "0/15" with a bar on abdominal wall.
  - Expect the 68-character peritoneum title to wrap cleanly at 390 px.
  - Delete `.playwright-mcp/` afterwards.
- [ ] **Step 5: Commit** `git commit -am "Turn the Bailey & Love index into a contents page with chapter progress"` (with `git add` for the new file).

---

### Task 4: Chapter page, summary and cleanup

**Files:**
- Rewrite: `app/(BaileyLove)/BaileyLove/[chapter]/page.tsx` (keeps the breadcrumb link already in the working tree)
- Rewrite: `app/(BaileyLove)/Overview.tsx`
- Delete: `app/(BaileyLove)/Tiles.tsx`

**Interfaces:**
- **Consumes:** `SectionMark`, `SectionScore`, `ChapterSummary` (Task 3); `partOf`, `liveSections`, `sectionSlug`, `loadChapter`.
- **Produces:** `Overview({ overview }: { overview: BLChapter["overview"] })`. It still returns `null` for an empty overview and renders both forms:
  - **Phones** (`lg:hidden`): one `<details>` with a `min-h-14` `<summary>` reading **High-yield summary** and `{topics} topics · {points} points ▸`, plus every topic inside.
  - **Desktop** (`hidden lg:block`): an `<aside>` (`rounded-xl border bg-muted/40 p-5`) with an `h2` "High-yield summary" and the count line. Each topic is a `<details>` (first one `open`) whose `<summary>` is the topic `h3` (`text-brand-ink`), followed by its `BoldText` list.
- **Layout** (spec § Chapter page; mockup "Chapter · B"):
  - **Navy band:** full-bleed `bg-gradient-to-br from-[#0b2a3c] to-[#0f4a66] text-white relative overflow-hidden`, inner `mx-4 sm:mx-12 py-7`.
    - The existing eyebrow, recoloured `text-[#7fd6f2]`.
    - `h1`.
    - Line (`text-[#b9e6f7]`): `${questions} MCQs · ${sections.length} sections · pp. ${first}–${last}` + `<ChapterSummary>`. `first` is the part of the first live section's `pages` before `–`, `last` the part of the last one's after `–`. If a `pages` value has no `–`, use it whole.
    - The chapter number: `aria-hidden`, `absolute right-6 -bottom-5 text-[96px] sm:text-[140px] font-extralight text-white/10`.
  - **Body:**
    - `mx-4 sm:mx-12 my-7 flex flex-col lg:flex-row lg:items-start gap-7`.
    - Phone `Overview` details first, then the section list (`flex-1 min-w-0 rounded-xl border overflow-hidden`, header row "Sections"), then the desktop aside (`lg:w-[340px] shrink-0`).
  - **Section rows:** `<Link prefetch={false}>` with `border-t px-4 sm:px-5 py-3 min-h-15 flex items-start sm:items-center gap-3 sm:gap-4 hover:bg-muted/60`. Inside:
    - `SectionMark` (num = index + 1).
    - `h3`: the title, `<span className="sr-only">Section {n}: </span>` first.
    - `pp. {pages} · {n} MCQs`.
    - `SectionScore`, right-aligned, `text-brand-ink`.
- **Cleanup:**
  - `Tiles.tsx` must have no importers left (`grep -rn "Tiles" app`). Delete it.

- [ ] **Step 1: Implement** the page, `Overview.tsx` and the deletion.
- [ ] **Step 2: Build** `npm run build`. Expect success.
- [ ] **Step 3: Check the prerendered chapter page.**
  - `.next/server/app/BaileyLove/abdominal-wall.html` contains `pp. 1058–1082` and 15 section links (`grep -o 'href="/BaileyLove/abdominal-wall/[^"]*"' | sort -u | wc -l` = 15).
  - It contains no `% average`.
- [ ] **Step 4: Look** at 1280 and 390 px, light and dark, with the same seeded storage as Task 3:
  - Done sections show ✓ and %; the in-progress section shows a ring and n/total.
  - Desktop shows the summary column with the first topic open; the phone shows one collapsed row above the list.
  - The longest section title wraps without pushing the score off-screen.
  - Delete `.playwright-mcp/` afterwards.
- [ ] **Step 5: Commit** `git add -A "app/(BaileyLove)" && git commit -m "Rebuild the chapter page as a section checklist with a summary column"`

---

### Task 5: Docs and final verification

**Files:**
- Modify: `CLAUDE.md`

- [ ] **Step 1: Update CLAUDE.md.**
  - **Bailey & Love → Parts:** the index is a contents page of navy Part bands with chapter rows, no `<details>`.
  - **Bailey & Love → Look:** `Tiles.tsx` is gone. Name `Progress.tsx` + `lib/blProgress.ts`: client-only, read-only, latest attempt wins, nothing prerendered.
  - **Past Papers:** describe the art-band cards and `papersFor`.
  - **Gotchas → tile artwork:** classes now set only the band's `background-image`.
  - **Gotchas:** remove the `PastPaper.tsx` `_`-splitting gotcha, since names now come from `labelParts`.
- [ ] **Step 2: Lint** `npm run lint 2>&1 | tail -3`. Expect ≤ 16 errors and ≤ 2 warnings.
- [ ] **Step 3: Production run.** Run `npm run build && npx next start -p 3100`.
  - With seeded progress, open `/BaileyLove` and `/BaileyLove/abdominal-wall`. The console has no hydration warnings.
  - Curl `/PastPapers/1st-year` … `/5th-year`, `/BaileyLove` and 3 chapter pages; all return 200.
  - Stop the server by its PID (`ss -ltnp | grep 3100`).
- [ ] **Step 4: Commit** `git commit -am "Document the page redesign"`
