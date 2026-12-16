export type TextRun = { text: string, bold: boolean }

// The Bailey & Love data's only inline markup is **bold**. Split on pairs of
// "**"; an unpaired one stays literal. Rendered as text, so nothing in the data
// can inject markup.
export function boldRuns(text: string): TextRun[] {
  const parts = text.split("**")
  // An even number of parts means one "**" has no partner: rejoin it at the end
  if (parts.length % 2 === 0) {
    const tail = parts.splice(-2, 2).join("**")
    parts.push(tail)
  }
  return parts
    .map((t, i) => ({ text: t, bold: i % 2 === 1 }))
    .filter(r => r.text !== "")
}
