# Bailey & Love: grouped by Part, "opener card" look

## Why

The owner finds `/BaileyLove` generic: 18 identical gradient-frame tiles in one grid, the same frame
as Book Bank and Past Papers. They want it visually appealing but professional and formal. They plan
to write MCQs for every chapter of the book (~92), so chapters should be grouped the way the book
groups them, into its 13 Parts, and the grouping must keep working as chapters are added.

## Goals

- `/BaileyLove` lists chapters under their book Part, in the chosen style (mockup **H**): one
  collapsible panel per Part holding navy "chapter opener" cards.
- `/BaileyLove/[chapter]` uses the same card style for its section tiles, so the two pages match.
- A newly imported chapter lands in the right Part with nothing to tag.

## Non-goals

- Past Papers and Book Bank keep the gradient tiles (`TileGrid`, `module-wrapper.module.css`).
- No progress per chapter, no search, no remembering which panels were collapsed.
- The chapter page's High-yield summary box and the quiz pages are unchanged.
- No change to URLs, `Database/BaileyLove/*.json` (kept verbatim), `blIndex.json`, the sitemap or metadata.

## Anti-goals

- Anything that looks playful: no rainbow gradients, no emoji or organ icons. Navy and brand blue only.
- A new font (the owner rejected the Literata serif). Use the site font.
- Client JavaScript or a new dependency for the panels.

## Approaches

1. **Native `<details open>`, server-rendered (picked).** Same technique as `Overview.tsx`. No JS,
   stays prerendered, collapsing works without hydration.
2. shadcn/Radix accordion. Rejected: adds a dependency and makes the page a client island for no gain.
3. Client component remembering collapsed Parts in localStorage. Rejected: the owner chose "all
   open, nothing remembered".

## Design

**Part table.** A pure module (e.g. `app/(BaileyLove)/blParts.ts`) lists the 13 Parts of the
28th edition with the first chapter of each:

| Part | Name | From ch. |
|---|---|---|
| 1 | Basic principles | 1 |
| 2 | General paediatrics | 17 |
| 3 | Perioperative care | 21 |
| 4 | Trauma | 26 |
| 5 | Elective orthopaedics | 35 |
| 6 | Skin, plastic and reconstructive | 45 |
| 7 | Head and neck | 48 |
| 8 | Endocrine and breast | 55 |
| 9 | Cardiothoracic | 59 |
| 10 | Vascular | 61 |
| 11 | Abdominal | 63 |
| 12 | Genitourinary | 81 |
| 13 | Transplantation | 88 |

A chapter belongs to the last Part whose first chapter is ≤ its `chapter.num`. The source is the
Routledge contents page. The owner confirmed that Part 2 starts at chapter 17. Only Parts that have
at least one live chapter are rendered (today Part 8: Thyroid; Part 11: the other 17).

**Index page (`/BaileyLove`).**
- Header: small uppercase brand-ink eyebrow "Surgery MCQs", the "Bailey & Love" h1, and the line
  "5,476 MCQs · 18 chapters".
- Per Part: a bordered, rounded panel, `<details open>`. The `<summary>` row shows a navy square
  badge with the Part number, the Part name (semibold), "17 chapters · 5,110 MCQs" (muted), and a
  chevron that rotates when the panel is open. The body has a faint tinted background and a grid of
  opener cards (1 column on phones, 2 from `sm`, 3 from `lg`).

**Opener card** (replaces `Tiles.tsx`'s gradient tile, B&L only):
- A navy gradient top (`#0b2a3c → #0f4a66`) with a tiny uppercase light-blue label ("Chapter" /
  "Section") and a large, thin, faint number in the corner.
- A body below with the title (semibold) and a muted meta line ("15 sections · 286 MCQs";
  on the chapter page "pp. 1220–1223 · 24 MCQs").
- Thin border, rounded corners, a soft shadow on hover. A `<Link prefetch={false}>` like every
  other link.
- Dark mode: the navy top stays, and the body/border use `bg-card`/`border` tokens.

**Chapter page (`/BaileyLove/[chapter]`).**
- Header eyebrow becomes "Bailey & Love · Part 11 · Chapter 69", in the same eyebrow style.
  The title and count line are unchanged.
- The High-yield summary stays as is. Section tiles become opener cards labelled "Section" with
  their number, in the same responsive grid (no Part panel here).

## Left to the builder

- Exact Tailwind classes, spacing and the chevron glyph. Match the H mockup in
  `.superpowers/brainstorm/` (local only).
- Whether the summary counts are computed in the page or in `baileyLove.ts`.
- Verify with `npm run build`, check the prerendered `/BaileyLove.html` and a chapter page for
  the Part panels and card links, and look at both themes in the browser.
