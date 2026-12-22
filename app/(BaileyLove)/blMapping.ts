import type { ExplainBlock, Question, Quiz } from "@/app/_QAFormat/types"

// Pure (no fs, no runtime imports), so node --test can load it directly.
// The JSON files in Database/BaileyLove/ are the artifacts' data.json, verbatim.

export type BLQuestion = {
  id: string
  stem: string
  ask: string
  options: string[]
  answer: number
  exp: Record<string, unknown>[]
  why: string[]
  objective: string
  beyond?: string
  ref: string
  fixedOrder?: boolean
  img?: string
  imgAlt?: string
}

export type BLSection = { id: string, title: string, pages: string, questions: BLQuestion[] }

export type BLChapter = {
  chapter: { num: number, title: string, book: string, exam: string }
  overview: { h: string, items: string[] }[]
  sections: BLSection[]
}

// Section URLs come from titles, so renaming a section in its artifact changes
// the path and orphans saved progress for it (the import reports renames)
export function sectionSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
}

// "img/f70-1.png" → "/bailey-love/spleen/f70-1.webp" (converted at import)
export function imageSrc(chapterSlug: string, path: string): string {
  const name = path.replace(/^img\//, "").replace(/\.png$/, "")
  return `/bailey-love/${chapterSlug}/${name}.webp`
}

// Chapters still being written have empty sections: no tile, no route
export function liveSections(data: BLChapter): BLSection[] {
  return data.sections.filter(s => s.questions.length > 0)
}

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === "string")

// Unknown block kinds are dropped rather than rendered half-understood
function toBlock(b: Record<string, unknown>, chapterSlug: string): ExplainBlock | null {
  if (typeof b.p === "string") return { p: b.p }
  if (isStrings(b.list)) return { list: b.list }
  if (typeof b.fig === "string") return { fig: imageSrc(chapterSlug, b.fig), ...(typeof b.cap === "string" ? { cap: b.cap } : {}) }
  const t = b.table as { head?: unknown, rows?: unknown } | undefined
  if (t && isStrings(t.head) && Array.isArray(t.rows) && t.rows.every(isStrings)) return { table: { head: t.head, rows: t.rows } }
  return null
}

function toQuestion(q: BLQuestion, i: number, info: string, chapterSlug: string): Question {
  // The question text renders no markup, so a few stray **word** markers would show as asterisks
  const ask = q.ask.replaceAll("**", "")
  return {
    id: i + 1,
    info,
    // questionKey hashes this, so it must stay stable across imports
    question: q.stem.trim() ? `${q.stem}\n\n${ask}` : ask,
    answers: q.options.map((option, j) => ({ option, bool: j === q.answer })),
    ...(q.fixedOrder ? { fixedOrder: true } : {}),
    ...(q.img ? { image: { src: imageSrc(chapterSlug, q.img), alt: q.imgAlt ?? "" } } : {}),
    explain: {
      blocks: q.exp.map(b => toBlock(b, chapterSlug)).filter((b): b is ExplainBlock => b !== null),
      why: q.why,
      objective: q.objective,
      ...(q.beyond ? { beyond: q.beyond } : {}),
      ref: q.ref,
    },
  }
}

export function toQuiz(chapterSlug: string, data: BLChapter, section: BLSection): Quiz {
  const info = `Bailey & Love · ${data.chapter.title} · ${section.title}`
  return section.questions.map((q, i) => toQuestion(q, i, info, chapterSlug))
}
