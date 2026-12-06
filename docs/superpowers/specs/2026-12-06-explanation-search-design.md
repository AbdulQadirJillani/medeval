# Reuse a previous explanation

## Why

The owner writes explanations while working through papers. A different question on a topic
they've already explained often turns up later (for example, spherocytosis in Blood 2019, then
again in Blood 2022). Reusing that explanation today means remembering which paper it was in,
going there, copying, coming back and pasting. The owner wants to find it from where they're
writing.

Exact repeats (same stem and options, in another year or a compiled paper) already share one
explanation through `questionKey`. This is for questions on the same topic that are worded
differently.

## Goals

- A search box in the explanation editor dialog that finds the owner's earlier explanations by
  words in the explanation text or the paper name ("blood 2019").
- Tapping a result **copies** its text into the editor (picked by the owner). The copy is
  independent: later edits to either one don't affect the other.
- Works on every explanation already written, with no migration.

## Non-goals

- Searching by the question's own wording (the store doesn't keep stems; the owner chose not to
  add them).
- Linking a question to another question's explanation.
- Search for the reader, or anywhere outside the editor.

## Anti-goals

- A keyless visitor or the reader can't search, and gets no explanation text they couldn't already
  read. Search is author-only on the server, not just hidden in the UI.
- Nothing already typed in the editor is lost by tapping a result.

## Approaches

1. **Server searches, returns the top matches** (picked). Debounced as the owner types. The
   response size stays fixed however many explanations exist.
2. **Download all explanations, filter in the browser.** Instant, but the download grows with every
   explanation and eventually hits Vercel's 4.5 MB response cap. Rejected.
3. **A search service (Upstash Search etc.).** New dependency and setup for a few hundred notes.
   Rejected.

## Design

- **API:** a new author-only request on `/api/explanations`: `POST { search: string }` →
  `{ results: { key, info, text }[] }`. The reader key gets 403. Same auth, `no-store` and 503/502
  handling as the existing requests. The body parser lives in `lib/explanations.ts` next to the
  others.
- **Matching:** case-insensitive. The query is split into words, and **every** word must appear in
  the explanation text or the paper label (`info` with `-` and `/` read as spaces, so
  "blood 2019" matches `1st-year/blood/2019`). Queries under 2 characters (or over 100) are
  rejected. *(my call)*
- **Reading the store:** `HSCAN` the `explanations` hash in pages until the cursor returns to 0,
  filtering each page on the server. That's a few Redis commands per search, far inside Upstash's
  free plan. *(my call; builder may pick the page size)*
- **Results:** newest `updatedAt` first, at most 20. *(my call)*
- **Editor UI** (`Explanation.tsx`): a search input above the textarea, labelled "Reuse a previous
  explanation". It searches 300 ms after typing stops. Matches are listed in a scrollable list
  (capped height, so the textarea stays on screen on a phone), each row showing `paperLabel(info)`
  and the line containing the first matched word. The question being edited is left out of the
  list. States: searching, "No matches", "Couldn't search". *(my call)*
- **Tapping a result:** if the editor is empty, the text fills it; otherwise it's appended after a
  blank line. Nothing is saved until the owner presses Save, as today. The search and its results
  stay put, so another result can be added. *(my call)*

## Left to the builder

- Exact HSCAN page size, the debounce mechanics, and how the search function reaches
  `Explanation` (likely a `search` from `useExplanations`, like `save`).
- Cancelling an in-flight search when the query changes or the dialog closes.
