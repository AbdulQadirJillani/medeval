# Cross out options

## Why

The quiz never reveals the answer after a wrong pick: students keep guessing until they find it.
On a question with five or more options they rule some out in their head before the next pick.
Crossing those out on screen (as UWorld and similar question banks allow) lets them narrow the
field without holding it in memory.

## Goals

- A small × beside each option. Tapping it strikes the option through and fades it; tapping × again
  undoes it.
- Works in all three quizzes (Past Papers, System Review, the Saved quiz). They share `Format`.

## Non-goals

- Saving cross-outs, syncing them, or restoring them on Resume.
- A keyboard shortcut (picked: none; Shift+letter keeps answering as it does today).
- Any change to scoring or to which option counts as the first pick.

## Anti-goals

- Crossing out must never answer, score, or reveal anything.
- An option must stay as easy to tap as it is now.

## Approaches

1. **Local state in `Options`, remounted per question** (picked). A `Set` of crossed option
   indices lives in `Options`. `Format` keys `<Options>` the way it keys `<Question>`
   (`` `${index}-${visit}` ``), so a move, Retake or Review starts with nothing crossed out, the
   same as stem highlights.
2. **State in `Format`, per question index.** Cross-outs would survive going back to a question.
   Rejected: the user picked "cleared on every move".
3. **Long-press / right-click on the option.** No extra button, but phone users rarely find
   long-press and it can clash with text selection. Rejected by the user in favour of a visible ×.

## Behaviour (decided)

- The × shows on each option the student **hasn't picked**, while the question's correct option
  **hasn't been found** yet, and **not** in Review.
- After Finish (outside Review) the paper is read-only: tapping × does what tapping an option does
  there, bringing the results back (builder's call). Hiding it instead would mean reading the
  `recorded` ref during render, which `react-hooks` lint flags; Finish is tracked only in that ref.
- Tapping a crossed-out option **answers it as usual** (picked over "ignore until un-crossed").
  Once picked, it loses the strike and shows red or green as normal.
- Crossed out = line-through + reduced opacity on the option text. The × button has
  `aria-pressed` and an `aria-label` ("Cross out option B" / "Restore option B").
- Never written to `localStorage`, never in the Sync backup.

## Left to the builder

- Markup: the × must be a sibling of the option `<button>`, not inside it (nested buttons are
  invalid). The option keeps its full-width tap area; the × sits at its right edge inside the same
  grey row.
- Exact sizes, colours and icon (lucide `X` matches the existing header icons).
- How "correct option found" is derived (it's already computed from `clickedOption` for the
  explanation box: `foundCorrect`).
