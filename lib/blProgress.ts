// Bailey & Love progress from this browser's stored attempts. Read-only, and no
// runtime imports, so `node --test` can load it.

export type SectionRef = { path: string, total: number }

export type SectionProgress =
  | { status: "none" }
  | { status: "done", percent: number }
  | { status: "active", answered: number, total: number }

export type ChapterProgress = { done: number, sections: number, percent: number | null, started: boolean }

type Get = (key: string) => string | null
type Attempt = { score: number, totalQuestions: number, time: number }

function parse(value: string | null): unknown {
  if (value === null) return null
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

// The latest valid attempt, the rule moduleStats uses. Reads tolerate the
// legacy single-object value.
function latestAttempt(get: Get, path: string): Attempt | null {
  const raw = parse(get(`${path}-performance`))
  const list = Array.isArray(raw) ? raw : raw ? [raw] : []
  let latest: Attempt | null = null
  for (const item of list) {
    if (!item || typeof item !== "object") continue
    // Shape checked field by field below
    const e = item as { score: number, totalQuestions: number, finishDateTime: string }
    const time = new Date(e.finishDateTime).getTime()
    if (!Number.isFinite(e.score) || !(e.totalQuestions > 0) || Number.isNaN(time)) continue
    if (!latest || time > latest.time) latest = { score: e.score, totalQuestions: e.totalQuestions, time }
  }
  return latest
}

export function sectionProgress(get: Get, s: SectionRef): SectionProgress {
  const attempt = latestAttempt(get, s.path)
  if (attempt) return { status: "done", percent: Math.round(attempt.score / attempt.totalQuestions * 100) }
  // Opening a section writes a session with no answers; that isn't progress
  const session = parse(get(`${s.path}-module`)) as { totalQuestions?: unknown, answers?: unknown } | null
  if (session && typeof session === "object" && typeof session.totalQuestions === "number"
    && Array.isArray(session.answers) && session.answers.length > 0) {
    return { status: "active", answered: session.answers.length, total: s.total }
  }
  return { status: "none" }
}

export function chapterProgress(get: Get, sections: SectionRef[]): ChapterProgress {
  let done = 0, score = 0, total = 0, started = false
  for (const s of sections) {
    const attempt = latestAttempt(get, s.path)
    if (attempt) {
      done++
      score += attempt.score
      total += attempt.totalQuestions
      started = true
    } else if (sectionProgress(get, s).status === "active") {
      started = true
    }
  }
  return { done, sections: sections.length, percent: done > 0 ? Math.round(score / total * 100) : null, started }
}
