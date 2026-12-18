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

// The one definition of a usable stored attempt, shared with the Performance
// page and Sync (via isEntry). It lives here because `node --test` loads this
// file without a module resolver, so it can't import it from elsewhere.
// Hand-edited or extension-written values would otherwise show NaN% or 150%.
export function isAttempt(e: unknown): e is { score: number, totalQuestions: number, finishDateTime: string | Date } {
  const o = e as Record<string, unknown> | null
  if (!o || typeof o !== "object") return false
  const { score, totalQuestions } = o
  return typeof score === "number" && typeof totalQuestions === "number"
    && Number.isFinite(score) && totalQuestions > 0 && score >= 0 && score <= totalQuestions
    && !Number.isNaN(new Date(o.finishDateTime as string).getTime())
}

// The latest valid attempt, the rule moduleStats uses. Reads tolerate the
// legacy single-object value.
function latestAttempt(get: Get, path: string): Attempt | null {
  const raw = parse(get(`${path}-performance`))
  const list = Array.isArray(raw) ? raw : raw ? [raw] : []
  let latest: Attempt | null = null
  for (const e of list) {
    if (!isAttempt(e)) continue
    const time = new Date(e.finishDateTime).getTime()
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
    // A session saved before the section lost questions can hold more answers than it has now
    return { status: "active", answered: Math.min(session.answers.length, s.total), total: s.total }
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
