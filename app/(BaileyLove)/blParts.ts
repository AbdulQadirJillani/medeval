// Pure (no runtime imports), so node --test can load it directly.
// The 13 Parts of Bailey & Love (28th ed.), each with its first chapter, from
// the publisher's contents page. Its numbering for Parts 1–2 is garbled; the
// owner confirmed Part 2 starts at chapter 17.

export type Part = { num: number, name: string, from: number }

export const PARTS: Part[] = [
  { num: 1, name: "Basic principles", from: 1 },
  { num: 2, name: "General paediatrics", from: 17 },
  { num: 3, name: "Perioperative care", from: 21 },
  { num: 4, name: "Trauma", from: 26 },
  { num: 5, name: "Elective orthopaedics", from: 35 },
  { num: 6, name: "Skin, plastic and reconstructive", from: 45 },
  { num: 7, name: "Head and neck", from: 48 },
  { num: 8, name: "Endocrine and breast", from: 55 },
  { num: 9, name: "Cardiothoracic", from: 59 },
  { num: 10, name: "Vascular", from: 61 },
  { num: 11, name: "Abdominal", from: 63 },
  { num: 12, name: "Genitourinary", from: 81 },
  { num: 13, name: "Transplantation", from: 88 },
]

const LAST_CHAPTER = 92

// Throws (failing the build) rather than filing a mistyped chapter.num under
// the wrong Part; `source` (the JSON file) goes in the message so the typo is easy to find
export function partOf(chapterNum: number, source?: string): Part {
  if (!Number.isInteger(chapterNum) || chapterNum < 1 || chapterNum > LAST_CHAPTER) {
    const where = source ? `${source}: ` : ""
    throw new Error(`${where}Bailey & Love chapter ${chapterNum} is outside chapters 1–${LAST_CHAPTER}`)
  }
  return PARTS.findLast(p => p.from <= chapterNum)!
}

// Parts in book order, only those with chapters; chapter order is kept
export function groupByPart<T extends { num: number }>(chapters: T[]): { part: Part, chapters: T[] }[] {
  return PARTS
    .map(part => ({ part, chapters: chapters.filter(c => partOf(c.num) === part) }))
    .filter(g => g.chapters.length > 0)
}
