export type Answer = {
  option: string
  explanation?: string
  bool: boolean
}

// Bailey & Love explanation, shown under the options once the answer is known.
// Inline text may contain **bold**; fig is a public URL.
export type ExplainBlock =
  | { p: string }
  | { list: string[] }
  | { table: { head: string[], rows: string[][] } }
  | { fig: string, cap?: string }

// why: one line per option, in the question's original answers order
export type Explain = { blocks: ExplainBlock[], why: string[], objective: string, beyond?: string, ref: string }

export type Question = {
  id: number
  info: string
  question: string
  difficulty?: number
  hint?: string
  answers: Answer[]
  // Options whose order carries meaning ("8th, 9th, 10th rib"): never sorted
  fixedOrder?: boolean
  image?: { src: string, alt: string }
  explain?: Explain
}

export type Quiz = Question[]

export type Clicked = { questionIndex: number, optionIndex: number[] }[]

export type QuizLink = { href: string, label: string }

// Where a question lives: its quiz pathname, its content key (questionKey),
// and its 0-based position in the paper when it was saved (display only)
export type QuestionRef = { path: string, key: string, index: number }

// Saved quiz: per-question sources, plus the finish-screen actions that
// replace Retake / Next paper / Back. Persistence is off while practising.
export type Practice = { refs: QuestionRef[], onAgain: () => void, onExit: () => void }
