import { MODULE_ORDER, modulesFor } from "@/app/(PastPapers)/pastPapers"
import type { Quiz } from "@/app/_QAFormat/types"
import paper from "@/Database/PastPapers/1st-year/cardiovascular/cardiovascular-2022.json"

// The question answered on screen, 0-based
const STAR = 9
const RUN = 10

export type PapersSample = {
  // The year pages' totals added up
  totalQuestions: number,
  paperLength: number,
  // The first question, the one answered on screen, then the ones that flash past to the end
  questions: { index: number, q: Quiz[number] }[]
}

// Server only (reads the papers). Just the questions the film shows, not the whole paper.
export function papersSample(): PapersSample {
  const quiz: Quiz = paper
  const last = quiz.length - 1
  const run = Array.from({ length: RUN }, (_, i) => Math.round(STAR + 1 + (i + 1) / RUN * (last - STAR - 1)))
  return {
    totalQuestions: Object.keys(MODULE_ORDER).flatMap(modulesFor).reduce((n, m) => n + m.total, 0),
    paperLength: quiz.length,
    questions: [0, STAR, ...run].map(index => ({ index, q: quiz[index] })),
  }
}
