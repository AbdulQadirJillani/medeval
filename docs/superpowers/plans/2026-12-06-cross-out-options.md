# Cross Out Options Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A small × beside each quiz option that strikes it through (tap again to undo), cleared on every move and never saved.

**Architecture:** `Options.tsx` keeps a `Set` of crossed option indices in local state and renders a × button beside each option. `Format.tsx` decides when crossing out is allowed (`canCrossOut`: not in Review, correct option not yet found) and keys `<Options>` by `` `${index}-${visit}` `` like `<Question>`, so each move, Retake or Review remounts it with nothing crossed out.

**Tech Stack:** Next.js 16 / React 19, Tailwind v4 (`dark:` = `&:is(.dark *)`), lucide-react icons. No new logic worth a unit test: UI is checked with `npm run build` plus Playwright MCP against a production `npx next start`.

**Spec:** `docs/superpowers/specs/2026-12-06-cross-out-options-design.md`

## Global Constraints

- No new npm dependencies. Nothing written to `localStorage`, nothing added to the Sync backup.
- Crossing out never answers, scores, changes `clickedOption`, or reveals anything.
- No keyboard shortcut. Shift+letter keeps answering as it does today.
- Tapping a crossed-out option answers it as usual; once picked it shows red/green with no strike.
- × shows only on unpicked options, only while `canCrossOut` is true (not in Review, correct not found).
- After Finish (outside Review) a × tap calls `onFinishedClick` instead of crossing out, matching option taps. Don't read `finished.current` during render (`react-hooks` lint).
- The × is a sibling of the option `<button>`, never nested inside it. The option keeps its full-width tap area.
- Lint baseline is 16 errors, 2 warnings. The count must not rise.
- Match the file's style (2-space indent, no semicolons). Comments only where the why isn't obvious.
- Branch `cross-out-options`. Commit only the files a task names. Delete `.playwright-mcp/` after browser checks. Never open `?key=` URLs.

## Review Focus

1. **A × tap must not touch the quiz:** after crossing out an option, the map still shows the question unanswered, the score is unchanged, and the stored `-module` `answers` don't change (Step 5, check a).
2. **Answering a crossed option:** a tap on a crossed-out wrong option turns it red with no strike, the × on it goes, and the others keep their strikes (Step 5, check b).
3. **Same-index moves clear:** Retake while on the question you crossed things on shows it clean. Review hides × entirely (Step 5, check c).
4. **Solved and finished states:** once the correct option is found, no option shows ×. After Finish, closing the results and tapping a × on an unsolved question brings the results back (Step 5, check d).
5. **Narrow phone, long options:** at 375px wide, with a long option and System Review's 13-option questions, the × doesn't overlap option text, and it stays visible in dark mode (Step 5, check e).

---

### Task 1: Cross-out × on quiz options

**Files:**
- Modify: `app/_QAFormat/Options.tsx`
- Modify: `app/_QAFormat/Format.tsx:219` (the `<Options>` element)

**Interfaces:**
- Produces: `Options` gains prop `canCrossOut: boolean`.
- Consumes: `foundCorrect(q, clicked, index)` from `quizLogic.ts` (already imported in `Format.tsx`).

- [ ] **Step 1: Branch.** Run: `git checkout -b cross-out-options`. Expected: switched to the new branch.

- [ ] **Step 2: Wire it in `Format.tsx`.** Give the `<Options>` element `key={`${index}-${visit}`}` and `canCrossOut={review === null && !foundCorrect(data[index], clickedOption, index)}`. Extend the `visit` comment (line ~40) to say it clears cross-outs too.

- [ ] **Step 3: Build the × in `Options.tsx`.**
  - State: `const [crossed, setCrossed] = useState<ReadonlySet<number>>(new Set())`, toggled by option index (copy the set; don't mutate).
  - `picked` per option = `clickedOption` has an entry for `questionIndex` whose `optionIndex` includes it (the same test the colour classes use).
  - Wrap each option in a `relative` element. The option `<button>` keeps its classes and handler, adds `w-full` and enough right padding (`pr-12`, always on so text doesn't reflow when the × goes) to clear the ×.
  - When `canCrossOut && !picked`, render a sibling `<button type="button">` positioned at the row's right edge, aligned with the first line (like the letter badge), showing lucide `X` (`h-4 w-4`). Use the header icons' muted look (`text-muted-foreground`, round, `hover:bg-input`, `focus-visible:ring-2 focus-visible:ring-ring`).
    - `aria-pressed={crossed.has(i)}`
    - `aria-label`: `Cross out option ${optionLetter(i)}`, or `Restore option ${optionLetter(i)}` when crossed.
    - `title`: `Cross out` / `Restore`.
    - onClick: if `finished.current`, call `onFinishedClick?.()` and return; otherwise toggle `i`.
  - Crossed and not picked: `line-through` plus `opacity-50` on the option's text (the letter badge may fade too, but don't strike it). A picked option never shows the strike, whatever `crossed` holds.

- [ ] **Step 4: Build and lint.** Run: `npm run build`. Expected: compiles, TypeScript passes, ~413 pages prerendered. Then `npm run lint 2>&1 | tail -1`. Expected: `✖ 18 problems (16 errors, 2 warnings)`.

- [ ] **Step 5: Browser checks** against `npx next start` (free :3000 first with `ss -ltnp`), using Playwright MCP on `/PastPapers/1st-year/blood/2016` (and `/SystemReview/<any system>` for e):
  - a. Cross out a wrong option. It fades and strikes; the × label flips to Restore. The map shows the question unanswered. `localStorage["/PastPapers/1st-year/blood/2016-module"]` `answers` is unchanged. Tap × again: restored.
  - b. Cross out two wrong options, then tap one of them. It turns red with no strike and loses its ×. The other stays struck.
  - c. Cross out on question 2 and go to 3, then back: clean. Finish anyway → Retake while showing the same question: clean. Finish with a wrong answer → Review missed: no × anywhere.
  - d. Find the correct option: every × on that question disappears. Leave another question unsolved, Finish, close the results, go to the unsolved question and tap its ×: the results reopen and nothing is struck.
  - e. Resize to 375×800. A long option's text doesn't run under the ×. On a 13-option System Review question every row has its ×. Toggle dark mode: × and strike both visible.
  - Then stop the server and run `rm -rf .playwright-mcp`.

- [ ] **Step 6: Commit.**

```bash
git add app/_QAFormat/Options.tsx app/_QAFormat/Format.tsx docs/superpowers/specs/2026-12-06-cross-out-options-design.md docs/superpowers/plans/2026-12-06-cross-out-options.md
git commit -m "Cross out quiz options with a × beside each one

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 7: Update `CLAUDE.md`.** In the QA Format Engine section, next to the stem highlights paragraph, add two lines: the × per option (`crossed` in `Options`, never persisted, cleared by the `` `${index}-${visit}` `` key on `<Options>`), and that a picked option or `canCrossOut === false` hides it. Commit `CLAUDE.md` separately.
