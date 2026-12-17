# Artifact-style explanations — design

## Intent

The owner liked how explanations look in their Bailey & Love claude.ai artifacts ("Spleen MCQs", …).
Bring that look to MedEval's Bailey & Love explanation (`BLExplanation`) **and** the owner's private
Markdown explanations (`Explanation` / `ExplanationMarkdown`), so both read the same.

Non-goals: new explanation content; changing when explanations show (correct option found, or
Review); the edit dialog; any data.

## Approaches

- **Shared style module (picked).** One module of Tailwind class strings plus the Literata font,
  used by both boxes. Matches the project's Tailwind styling; one place to change.
- CSS module copying the artifact's CSS: two styling systems inside the quiz. Rejected.
- Restyle each component separately: the two boxes drift apart. Rejected.

## Design (owner's answers)

- **Font:** Literata serif for explanation body text, via `next/font/google` (no new package),
  weights 400/600, Latin, used only inside explanations. ~17px, relaxed line height.
- **Accent:** MedEval blue, not the artifact's teal.
- **Markdown `> ` blockquote** renders as the key-point box (tinted, accent left bar), not grey
  italics. No automatic label.

## Design (Claude's calls)

- Container: no tinted box; a top border divider, then a small bold sans "Explanation" heading in
  the accent.
- Small accent text uses a darker blue in light mode (`#00ACE6` on white is too low-contrast for
  ~15px text); dark mode keeps the brand blue. Bars and borders use `--brand`.
- Headings ("Explanation", "Option by option", Markdown `#`) in the artifact's small bold sans
  accent style; lower Markdown levels slightly smaller.
- Option by option: round letter chips — correct solid green, the student's wrong pick red
  outline, others muted. Each line keeps the option name in bold before the reason (the artifact's
  reasons don't name the option).
- Key point renamed "Educational objective" (tinted box, accent left bar). "Beyond Bailey & Love"
  stays a dashed amber box.
- Tables full width, smaller sans text, tinted header; keep `keepTouches` and the cell min-width so
  they scroll on phones. Figure captions small, muted, sans.

## Left to the builder

Exact shades and spacing, within the above.
