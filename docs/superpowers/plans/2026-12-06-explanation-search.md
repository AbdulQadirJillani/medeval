# Explanation Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the owner search their earlier explanations from the explanation editor, and copy one into the question being edited.

**Architecture:** `POST /api/explanations` gains an author-only search request, `{ search }`. The server `HSCAN`s the Redis hash, keeps entries where every query word appears in the text or the paper label, and returns the newest 20. The pure helpers (word splitting, matching, snippet, appending) live in `lib/explanations.ts`, so both sides share them and `node --test` can check them. A new `ExplanationSearch` component sits in the editor dialog above the textarea. Tapping a result appends its text to the draft.

**Tech Stack:** Next.js 16 / React 19, Tailwind v4, Upstash Redis REST. Logic is checked with `node --test` (Node 24 strips TS types). UI is checked with `npm run build`, plus Playwright MCP against a production `npx next start` wired to a fake Upstash.

**Spec:** `docs/superpowers/specs/2026-12-06-explanation-search-design.md`

## Global Constraints

- No new dependencies.
- Search is **author-only on the server**. A reader key gets `403`, and the search box renders only inside the editor, which only the author opens.
- `MIN_QUERY = 2`, `MAX_QUERY = 100` (trimmed query length), `MAX_RESULTS = 20`. Results are sorted newest `updatedAt` first.
- Matching is case-insensitive, and `-` and `/` count as spaces on both sides. Every query word must be a substring of the explanation text or of its `info`.
- Tapping a result never discards what's typed. It appends after a blank line, or fills an empty draft. Nothing is saved until Save.
- A keyless visitor still sends no request to `/api/explanations` (unchanged; the search lives behind the editor).
- Every response keeps `Cache-Control: no-store` and the existing `401` / `503` / `502` handling.
- Match each file's existing style (2-space indent, no semicolons). Comments only where the why isn't obvious.
- `npm run build` is the type-check gate. `npx eslint . 2>/dev/null | tail -1` must not exceed **`18 problems (16 errors, 2 warnings)`** (the current baseline). In particular, don't call setState synchronously in an effect.
- Work on branch `explanation-search`. Commit only the files a task names. Delete `.playwright-mcp/` after browser checks. Before starting a server, kill any stale `:3000` / `:8079` listener found with `ss -ltnp` (lsof misses it).
- `$SCRATCH` = `/tmp/claude-1000/s/150251530139/scratchpad`. Tests and the fake store live there and aren't committed. Run tests with `node --import $SCRATCH/ts-resolve.mjs --test <files>`.
- Never open a `?key=` URL in the user's real browser, only in Playwright against localhost (a test key would overwrite the real stored key).

## Review Focus

1. **Reader key:** a search request with the read key gets `403` and no store access. The reader sees no search box (Task 1 test; Task 2 Step 7).
2. **Appending past the limit:** picking a long explanation into a long draft goes over 20,000 characters. Nothing is cut; an over-limit line shows and Save is disabled until it's shortened (Task 1 `appendExplanation` test; Task 2 Step 7).
3. **Typing fast:** an older, slower search must never replace newer results. Each keystroke aborts the in-flight request (Task 2 Step 7, network log).
4. **Phone with the keyboard up (390×844):** the dialog scrolls, so the search, the results, the textarea and Save are all reachable (Task 2 Step 7).
5. **Bad stored entries:** a value that isn't JSON, or has no string `text`, is skipped and the rest still come back. A match only on the paper name ("blood 2019") still gets a snippet (the first line) (Task 1 tests).

---

### Task 1: Server search and shared helpers

**Files:**
- Modify: `lib/explanations.ts`, `app/api/explanations/route.ts`
- Test (not committed): `$SCRATCH/ts-resolve.mjs`, `$SCRATCH/search.test.ts`, `$SCRATCH/route.test.ts`

**Interfaces:**
- Produces, in `lib/explanations.ts`:
  - `MIN_QUERY = 2`, `MAX_QUERY = 100`, `MAX_RESULTS = 20`
  - `type SearchResult = { key: string, info: string, text: string }`
  - `searchWords(query: string): string[]`: lowercase, runs of `-`/`/` → space, split on whitespace, no empties or duplicates.
  - `isSearchRequest(body: unknown): boolean`: a non-array object with a `search` property.
  - `parseSearchBody(body: unknown): string[] | null`: `searchWords(search)` when `search` is a string whose trimmed length is `MIN_QUERY..MAX_QUERY`; otherwise `null`.
  - `matchesSearch(words: string[], text: string, info: string): boolean`
  - `snippetFor(text: string, words: string[]): string`: the first line (top to bottom) whose normalised form contains any word, otherwise the first non-blank line. It's trimmed, with one leading Markdown marker removed (`#`–`######`, `-`, `*`, `+`, `>`, `1.`).
  - `appendExplanation(current: string, picked: string): string`: `picked` if `current.trim()` is empty, else `current.trimEnd() + "\n\n" + picked`. No truncation.
- Produces, in `route.ts`: `POST` with a search body → `200 { results: SearchResult[] }`.

- [ ] **Step 1: Branch and commit the docs.** Run `git checkout -b explanation-search`, then `git add docs/superpowers/specs/2026-12-06-explanation-search-design.md docs/superpowers/plans/2026-12-06-explanation-search.md && git commit -m "Add explanation search design and plan"`.

- [ ] **Step 2: Write the resolve hook** `$SCRATCH/ts-resolve.mjs`. It uses `registerHooks` from `node:module` with a `resolve` hook that rewrites `@/x` to `file:///home/jillani/Programming/Next/med-eval/x`, then tries `next(spec)`. If that throws for a relative or `file:` specifier, it retries `next(spec + ".ts")`.

- [ ] **Step 3: Write the failing helper tests** in `$SCRATCH/search.test.ts` (import `lib/explanations.ts` by absolute path):
  - `searchWords("  Anti-dsDNA  lupus/SLE lupus ")` → `["anti", "dsdna", "lupus", "sle"]`
  - `parseSearchBody({ search: "ab" })` → `["ab"]`. For `{ search: " a " }`, `{ search: "x".repeat(101) }`, `{ search: 5 }`, `{}` and `"ab"` → `null`.
  - `isSearchRequest({ search: "" })` → `true`. For `{ keys: [] }`, `[]` and `null` → `false`.
  - `matchesSearch(["blood", "2019"], "Hereditary spherocytosis", "1st-year/blood/2019")` → `true`. `matchesSearch(["spherocytosis", "renal"], "Hereditary spherocytosis", "1st-year/blood/2019")` → `false`. `matchesSearch(["anti", "dsdna"], "Anti-dsDNA is specific", "")` → `true`.
  - `snippetFor("## Intro\n\n- Spectrin defect\nmore", ["spectrin"])` → `"Spectrin defect"`. `snippetFor("\n## Overview\nbody", ["blood"])` → `"Overview"`.
  - `appendExplanation("", "B")` → `"B"`. `appendExplanation("  \n", "B")` → `"B"`. `appendExplanation("A\n\n", "B")` → `"A\n\nB"`. `appendExplanation("x".repeat(15000), "y".repeat(10000)).length` → `25002`.

- [ ] **Step 4: Write the failing route tests** in `$SCRATCH/route.test.ts`.
  - Setup for each test: set `process.env` (`KV_REST_API_URL=https://kv.test`, `KV_REST_API_TOKEN=tok`, `EXPLAIN_WRITE_KEY=w-key`, `EXPLAIN_READ_KEY=r-key`). Stub `globalThis.fetch` to record each JSON command body and answer from a per-test queue of `{ result }`.
  - Helper: `entry(text, info, updatedAt) = JSON.stringify({ text, info, updatedAt })`.
  - Reader (`Bearer r-key`) POST `{ search: "blood" }` → `403`, fetch not called.
  - Author POST `{ search: "a" }` and `{ search: 5 }` → `400`, fetch not called.
  - **Author POST `{ search: "Spherocytosis blood" }`, store returns two pages:**
    - Page 1: `["7", ["k1", entry("Hereditary spherocytosis", "1st-year/blood/2019", "2026-11-01T00:00:00Z"), "k2", "oops", "k3", JSON.stringify({ info: "x" })]]`
    - Page 2: `["0", ["k4", entry("spherocytosis again", "2nd-year/blood-2/2022", "2026-12-01T00:00:00Z"), "k5", entry("spherocytosis", "1st-year/renal/2019", "2026-12-02T00:00:00Z")]]`
    - Expected: `200 { results: [{ key: "k4", info: "2nd-year/blood-2/2022", text: "spherocytosis again" }, { key: "k1", … }] }`.
    - The two commands are `["HSCAN","explanations","0","COUNT","500"]`, then `["HSCAN","explanations","7","COUNT","500"]`.
  - 25 matching entries in one page (cursor `"0"`) → 20 results, newest first.
  - fetch rejects, or the store answers `{ result: "nope" }` → `502`.
  - Every response above has `Cache-Control: no-store`.
  - Regression: author POST `{ keys: ["a1"] }`, store answers `[entry("T", "i", "2026-11-22T00:00:00Z")]` → `200 { role: "author", explanations: { a1: "T" } }`.

- [ ] **Step 5: Run to verify they fail.** Run: `node --import $SCRATCH/ts-resolve.mjs --test $SCRATCH/search.test.ts $SCRATCH/route.test.ts`. Expected: FAIL (missing exports; search bodies answered `400`). The regression case passes.

- [ ] **Step 6: Implement the helpers** in `lib/explanations.ts`, with the signatures above. Both sides of `matchesSearch` use one private normaliser (lowercase, `[-/]+` → space).

- [ ] **Step 7: Implement the search request** in `route.ts`.
  - After the role check, if `isSearchRequest(body)`:
    - Not the author → `403`.
    - `parseSearchBody` returns `null` → `400`.
    - Otherwise scan → `200 { results }`.
  - Any other body takes the existing read path, unchanged (the body is read once and shared by both paths).
  - The scan is a private `scan(cfg)`. It loops `["HSCAN", HASH, cursor, "COUNT", "500"]` from `"0"` until the returned cursor is `"0"`. It throws (→ `502`) when a result isn't `[string, string[]]`, or after 200 pages. It parses each value like `storedText` does, skipping entries without a string `text`. A non-string `info` becomes `""`, and a missing `updatedAt` sorts last.

- [ ] **Step 8: Run to verify they pass.** Same command; expected: all pass.

- [ ] **Step 9: Commit.** `git add lib/explanations.ts app/api/explanations/route.ts && git commit -m "Add author-only explanation search to the explanations API"`

---

### Task 2: Search box in the explanation editor

**Files:**
- Create: `app/_QAFormat/ExplanationSearch.tsx`
- Modify: `app/_QAFormat/useExplanations.ts`, `app/_QAFormat/Explanation.tsx`, `app/_QAFormat/Format.tsx` (the `<Explanation … />` line), `CLAUDE.md`
- Test (not committed): `$SCRATCH/fake-upstash.mjs`

**Interfaces:**
- Consumes (Task 1): `SearchResult`, `MIN_QUERY`, `MAX_TEXT`, `searchWords`, `snippetFor`, `appendExplanation`. Also `paperLabel` from `@/lib/papers`.
- Produces:
  - In `useExplanations`'s return: `search(i: number, query: string, signal: AbortSignal): Promise<SearchResult[] | null>`. It POSTs `{ search: query }` with the stored key and drops the result whose `key === keyAt(i)`. It returns `null` on a missing key, a non-OK status or a thrown or aborted request. It's a `useCallback` on `[keyAt]`.
  - `ExplanationSearch({ onSearch, onPick }: { onSearch: (query: string, signal: AbortSignal) => Promise<SearchResult[] | null>, onPick: (text: string) => void })`
  - `Explanation` gains a required prop `onSearch: (query: string, signal: AbortSignal) => Promise<SearchResult[] | null>`. `Format` passes `onSearch={(q, s) => explain.search(index, q, s)}`.

- [ ] **Step 1: Implement `search`** in `useExplanations.ts`, as above.

- [ ] **Step 2: Implement `ExplanationSearch.tsx`.**
  - A labelled `<input type="search">`: label `Reuse a previous explanation`, placeholder `Search your explanations`.
  - Debounce lives in the `onChange` handler, not an effect (lint). Each change clears the pending timer and aborts the in-flight request.
    - A trimmed query shorter than `MIN_QUERY` clears the results and status, and sends nothing.
    - Otherwise it calls `onSearch` 300 ms later with a fresh `AbortController`, and ignores the answer if that controller was aborted.
  - The unmount effect only clears the timer and aborts. Keep the timer and controller in one ref object, read once at the top of the effect, to avoid the stale-ref warning.
  - Status lines: `Searching…`, `No matches`, `Couldn't search. Check your connection.`
  - Results are a `<ul>` with `max-h-48 overflow-y-auto`. Each row is a full-width `<button type="button">` showing `paperLabel(info)` (small, muted) above `snippetFor(text, searchWords(query))` (`line-clamp-2`, plain text). A click calls `onPick(text)`.

- [ ] **Step 3: Wire it into `Explanation.tsx`.**
  - Render `<ExplanationSearch onSearch={onSearch} onPick={t => setDraft(appendExplanation(value, t))} />` between the description and the textarea. The textarea keeps `autoFocus`.
  - `DialogContent` gets `max-h-[90dvh] overflow-y-auto`.
  - When `value.trim().length > MAX_TEXT`, show `<p role="alert">` reading `Over the 20,000-character limit by N. Shorten it to save.` (N with `toLocaleString`), and disable Save.
  - Then the `Format.tsx` prop.

- [ ] **Step 4: Update `CLAUDE.md`.**
  - In the Private explanations **Route** bullet, add: `POST { search }` (write key only; reader → 403) `HSCAN`s the hash and returns `{ results: { key, info, text }[] }`. That's every query word (case-insensitive, `-`/`/` as spaces) in the text or `info`, newest first, at most 20.
  - In the **Quiz** bullet, add: the editor's "Reuse a previous explanation" box searches on the server, 300 ms after typing; tapping a result appends it to the draft (`appendExplanation`), saving nothing.

- [ ] **Step 5: Build and lint.** Run `npm run build`. Expected: success, `/api/explanations` dynamic (ƒ), and about 413 pages prerendered as before. Then run `npx eslint . 2>/dev/null | tail -1`; expected: `18 problems (16 errors, 2 warnings)` or fewer.

- [ ] **Step 6: Fake store and seed.**
  - Write `$SCRATCH/fake-upstash.mjs`: an in-memory `node:http` server on `127.0.0.1:8079`.
    - It requires `Authorization: Bearer test-token` and takes a JSON-array command body.
    - It implements `HMGET` / `HSET` / `HDEL`, plus `HSCAN hash cursor COUNT n`, returning `[nextCursor, [field, value, …]]` in pages of `n` with `"0"` at the end.
    - It replies `{ result }`, or `400 { error }` for anything else.
  - Start it in the background, then `KV_REST_API_URL=http://127.0.0.1:8079 KV_REST_API_TOKEN=test-token EXPLAIN_WRITE_KEY=test-write-key-0123 EXPLAIN_READ_KEY=test-read-key-4567 npx next start`.
  - Seed with curl `PUT /api/explanations` (`Authorization: Bearer test-write-key-0123`):
    - 24 entries `s1`…`s24` whose text contains `spherocytosis`, with info `1st-year/blood/2019`.
    - One entry `long1` with info `2nd-year/renal-2/2024` whose text is `nephritic ` plus 19,000 `x`s.
  - curl check: POST `{"search":"blood"}` with the read key → `403`; with the write key → 20 results.

- [ ] **Step 7: Browser check (Playwright MCP), at 390×844 and at desktop size.**
  - Open `/PastPapers/1st-year/blood/2016?key=test-write-key-0123#q=1`. Answer Q1 correctly, then open `Add explanation`.
  - Type `spherocytosis blood`. Expected: one search request about 300 ms after the last keystroke, and 20 rows labelled `1st Year · Blood · 2019`, each with its matching line.
  - Type quickly (`sph`, then more letters). Expected: only the last request completes; earlier ones show as cancelled, or were never sent.
  - Type `a`. Expected: the list clears and nothing is sent.
  - Write `Mine` in the textarea, then tap a result. Expected: `Mine`, a blank line, then that text. Tap another → appended again. Cancel, then reopen → the draft is kept and the search is empty.
  - Save, then search a word from Q1's saved text. Expected: Q1 itself is not in the list.
  - Type 2,000 characters, then search `nephritic` and tap the `long1` result. Expected: the over-limit line shows the excess, Save is disabled, the text is intact, and deleting enough re-enables Save. This is Review Focus 2.
  - At 390×844 with the textarea focused, scroll the dialog. Expected: the search, results, textarea and Save are all reachable, and the page behind doesn't move. This is Review Focus 4.
  - Reader: in a fresh context, open `/?key=test-read-key-4567`, then the paper, and answer Q1 correctly. Expected: the explanation shows with no ✎, so there's no editor and no search box.
  - Keyless: in a fresh context, answer Q1 correctly. Expected: no `/api/explanations` request at all.
  - Dark mode: the search rows and status lines are readable.

- [ ] **Step 8: Clean up and commit.** Stop both servers and `rm -rf .playwright-mcp`. Then `git add app/_QAFormat/ExplanationSearch.tsx app/_QAFormat/useExplanations.ts app/_QAFormat/Explanation.tsx app/_QAFormat/Format.tsx CLAUDE.md && git commit -m "Search earlier explanations from the editor and copy one in"`
