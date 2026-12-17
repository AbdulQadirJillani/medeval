# Artifact-style Explanations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Bailey & Love explanation and the owner's private Markdown explanations look like the claude.ai artifacts' explanations.

**Architecture:** A new `app/_QAFormat/explanationStyle.ts` holds the Literata font (via `next/font/google`) and shared Tailwind class strings. `BLExplanation`, `Explanation` and `ExplanationMarkdown` use them. A `--brand-ink` token gives small accent text enough contrast.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, `next/font/google` (built in, no new package).

**Spec:** `docs/superpowers/specs/2026-12-18-explanation-style-design.md`

## Global Constraints

- No new npm dependencies.
- Accent is MedEval blue: bars and borders use `brand` (`#00ACE6`); small accent *text* uses `brand-ink` (`#0077a3` light, `var(--brand)` in `.dark`).
- Literata weights `400` and `600`, subset `latin`, `display: "swap"`. Apply it only inside explanation containers, never site-wide.
- Don't change when explanations render, the edit dialog, `keepTouches`, `keepComparisons`, `markdownOptions` heading shifts, or any data.
- Raw HTML in Markdown stays escaped.
- Match the existing style: Tailwind classes, `cn`, no semicolons.

## Review Focus

- **Dark mode:** all text, chips, boxes and table headers stay readable on the dark background. Check `/BaileyLove/...` in dark mode.
- **Phones (375px):** wide tables still scroll sideways without changing the question, and long words don't overflow.
- **B&L bookmark in `/Saved` with a key stored:** both boxes stack; they shouldn't double up dividers or headings awkwardly.
- **Markdown `- >40 years`** stays a list item (not a box); only a line-leading `> ` is a box.
- **Font fallback:** with Literata blocked, text falls back to Georgia/serif, not the sans font.

There are no automated tests in this project (see CLAUDE.md). Every task ends with `npm run build` plus a check of the rendered page.

---

### Task 1: Shared style module, font and accent token

**Files:**
- Create: `app/_QAFormat/explanationStyle.ts`
- Modify: `app/globals.css` (`@theme inline`, `:root`, `.dark`)

**Interfaces:**
- Produces, from `explanationStyle.ts`:
  - `literata`: the `Literata({ weight: ["400","600"], subsets: ["latin"], display: "swap", variable: "--font-literata", fallback: ["Georgia", "serif"] })` result
  - `xpBox: string`: container classes: `literata.variable`, `mt-6 border-t border-input pt-5`, body `font-[family-name:var(--font-literata)] text-[17px] leading-[1.65] break-words`
  - `xpHeading: string`: small heading: `font-sans text-[15px] font-bold text-brand-ink`
  - `xpObjective: string`: key-point box: `bg-accent/50 border-l-4 border-brand rounded-r-lg px-4 py-3`
  - `xpTable: string`: classes for a `<table>`: `w-full border-collapse font-sans text-[15px] leading-snug`, plus cell rules via `[&_th]`/`[&_td]`: border `border-input`, `px-2.5 py-2 align-top text-left min-w-28`, and a `bg-accent/60 font-semibold` header
- Produces, from `globals.css`: Tailwind colour `brand-ink` (`--color-brand-ink: var(--brand-ink)`; `--brand-ink: #0077a3` in `:root`, `--brand-ink: var(--brand)` in `.dark`)

- [ ] **Step 1:** Add the `brand-ink` token to `globals.css`, next to `--brand`.
- [ ] **Step 2:** Create `explanationStyle.ts` with the exports above. It has no `"use client"` and no JSX.
- [ ] **Step 3:** Run `npm run build`. Expected: it passes and prerenders about 737 pages.
- [ ] **Step 4:** Commit: `Add shared explanation style and Literata font`.

### Task 2: Restyle BLExplanation

**Files:**
- Modify: `app/_QAFormat/BLExplanation.tsx`

**Interfaces:**
- Consumes: `xpBox`, `xpHeading`, `xpObjective`, `xpTable` from Task 1.

- [ ] **Step 1:** Make these changes:
  - The `<section>` uses `xpBox` instead of the tinted box.
  - The "Explanation" `h2` and the "Option by option" `h3` (renamed from "Why each option") use `xpHeading`.
  - Paragraphs get `my-3`.
  - Tables use `xpTable`, keeping the `keepTouches` wrapper.
  - Figure captions are `font-sans text-sm text-muted-foreground`.
- [ ] **Step 2:** Make the "Option by option" chips round (`rounded-full size-[26px]`, `font-sans`):
  - correct: `bg-[#66BB6A] text-white`;
  - the student's wrong pick: `border-[1.5px] border-[#E74C3C] text-[#E74C3C]`, no fill;
  - others: `border-[1.5px] border-input text-muted-foreground`.

  Rows keep the bold option name before the reason, with text `text-base`. Keep the `sr-only` text unchanged.
- [ ] **Step 3:** The "Key point" box becomes `xpObjective`, labelled "Educational objective" in `font-sans text-[13px] font-bold text-brand-ink`. "Beyond Bailey & Love" stays dashed amber, with `font-sans` on its label and `text-[15px]` on its body. The reference line becomes `font-sans text-[13px] text-muted-foreground`.
- [ ] **Step 4:** Run `npm run build`, then `npx next start` (stop any stale :3000 first; use `ss -ltnp`). Open a B&L section in Playwright, answer the first question wrong and then right, and screenshot the explanation in light and dark mode at 1280px and 375px. Expected:
  - serif body text, small blue headings and round chips;
  - the wrong pick has a red outline;
  - a wide table scrolls at 375px.

  Delete `.playwright-mcp/` afterwards.
- [ ] **Step 5:** Commit: `Restyle the Bailey & Love explanation like the artifacts`.

### Task 3: Restyle private explanations

**Files:**
- Modify: `app/_QAFormat/Explanation.tsx` (the `text ?` box)
- Modify: `app/_QAFormat/ExplanationMarkdown.tsx` (`styles`)

**Interfaces:**
- Consumes: `xpBox`, `xpHeading`, `xpObjective`, `xpTable` from Task 1.

- [ ] **Step 1:** In `Explanation.tsx`, the box `div` uses `xpBox` and its "Explanation" `h2` uses `xpHeading`. Keep the edit button. Drop `text-base sm:text-lg` from `PlainExplanation` so it inherits the container's font and size.
- [ ] **Step 2:** In `ExplanationMarkdown.tsx`, change `styles`. Drop `text-base sm:text-lg`, which the container now sets. Then:
  - `h3`: the same look as `xpHeading`, with `mt-5 mb-2`.
  - `h4`: `font-sans text-sm font-bold`.
  - `h5` and `h6`: `font-sans text-sm font-semibold text-muted-foreground`.
  - `p`: `my-3`.
  - Tables: the `xpTable` rules applied through `[&_table]`, `[&_th]` and `[&_td]`.
  - `blockquote`: the `xpObjective` look (`bg-accent/50 border-l-4 border-brand rounded-r-lg px-4 py-3 my-4`, `not-italic`, `[&_blockquote>p]:my-1`).
  - Code keeps `font-mono`.
- [ ] **Step 3:** Run `npm run build`. Expected: it passes.
- [ ] **Step 4:** Check the structure with a scratchpad script that renders `markdownOptions` with `react-dom/server`. Feed it a `#` heading, a `> ` line, `- >40 years`, a 4-column table and `~~x~~`. Expected:
  - the heading becomes an `<h3>`;
  - the `> ` line becomes a `<blockquote>`;
  - `<li>&gt;40 years</li>` stays a list item;
  - the table is wrapped in `overflow-x-auto`;
  - `~~x~~` becomes `<del>`.
- [ ] **Step 5:** Check the look. If `.env.local` has the explanation env vars, use Playwright on the localhost production build only. Store the write key there, never in the real browser, and add the note above to a past-paper question. Screenshot it in light and dark mode at 1280px and 375px, then delete the test note. If the env vars aren't there, say the visual check was skipped. Delete `.playwright-mcp/` afterwards.
- [ ] **Step 6:** Commit: `Restyle private explanations like the artifacts`.

### Task 4: Docs

**Files:**
- Modify: `CLAUDE.md`, the explanations bullets (B&L "Explanation" and private "Markdown")

- [ ] **Step 1:** Add one line to each:
  - Both explanation boxes share `explanationStyle.ts`: Literata via `next/font`, applied only inside explanations, and `brand-ink` for small accent text.
  - A Markdown `>` blockquote renders as the key-point box.
- [ ] **Step 2:** Commit: `Document the shared explanation style`.
