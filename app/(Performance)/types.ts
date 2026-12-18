import { isAttempt } from "@/lib/blProgress"

export type PerformanceEntry = {
  pathname: string
  score: number
  totalQuestions: number
  finishDateTime: Date
}

export type PerformanceData = PerformanceEntry[]

// Hand-edited or extension-written values would otherwise crash the page on every visit.
// What counts as a usable attempt is defined once, in isAttempt.
export function isEntry(e: unknown): e is PerformanceEntry {
  return isAttempt(e) && typeof (e as { pathname?: unknown }).pathname === "string"
}
