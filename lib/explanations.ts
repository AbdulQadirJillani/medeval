// Shared by the explanations API route and the quiz client: no fs, no window,
// no env access, so it runs on both sides (and under node --test).

export const EXPLAIN_KEY_STORAGE = "explain-key"
export const MAX_TEXT = 20000
export const MAX_KEYS = 100
export const MAX_INFO = 200

// questionKey() output: a base36 hash, at most 11 characters today
export function isQuestionKey(s: unknown): s is string {
  return typeof s === "string" && /^[0-9a-z]{1,12}$/.test(s)
}

function isObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v)
}

export function parseReadBody(body: unknown): string[] | null {
  if (!isObject(body) || !Array.isArray(body.keys)) return null
  const keys = body.keys
  if (keys.length > MAX_KEYS || !keys.every(isQuestionKey)) return null
  return keys
}

export function parseWriteBody(body: unknown): { key: string, text: string, info: string } | null {
  if (!isObject(body)) return null
  const { key, text, info } = body
  if (!isQuestionKey(key) || typeof text !== "string" || typeof info !== "string") return null
  const trimmed = text.trim()
  if (trimmed.length > MAX_TEXT || info.length > MAX_INFO) return null
  return { key, text: trimmed, info }
}

// Search (author only): every query word must appear in the explanation or
// its paper label. "-" and "/" count as spaces, so "blood 2019" matches
// 1st-year/blood/2019 and "anti dsdna" matches "anti-dsDNA".
export const MIN_QUERY = 2
export const MAX_QUERY = 100
export const MAX_RESULTS = 20

export type SearchResult = { key: string, info: string, text: string }

// One space per "-" or "/" (not per run) keeps positions, for snippetFor
const searchable = (s: string) => s.toLowerCase().replace(/[-/]/g, " ")

export function searchWords(query: string): string[] {
  return [...new Set(searchable(query).split(/\s+/).filter(Boolean))]
}

export function isSearchRequest(body: unknown): boolean {
  return isObject(body) && "search" in body
}

export function parseSearchBody(body: unknown): string[] | null {
  if (!isObject(body) || typeof body.search !== "string") return null
  const length = body.search.trim().length
  if (length < MIN_QUERY || length > MAX_QUERY) return null
  const words = searchWords(body.search)
  // "--" has no words, and would otherwise match everything
  return words.length ? words : null
}

export function matchesSearch(words: string[], text: string, info: string): boolean {
  const haystack = searchable(`${text}\n${info}`)
  return words.every(w => haystack.includes(w))
}

// A match within LEAD characters shows the line from its start; a later one
// starts about CONTEXT characters before it, so it isn't cut off by the row's
// two-line clamp
const LEAD = 40
const CONTEXT = 25

// The line to show under a result: the first one mentioning a query word,
// else the first non-blank line, minus a leading heading/list/quote marker
export function snippetFor(text: string, words: string[]): string {
  const lines = text.split("\n").filter(l => l.trim())
  const found = lines.find(l => words.some(w => searchable(l).includes(w))) ?? lines[0] ?? ""
  const line = found.trim().replace(/^(?:#{1,6}|[-*+>]|\d+\.)\s+/, "")
  const flat = searchable(line)
  const at = Math.min(...words.map(w => flat.indexOf(w)).filter(i => i >= 0))
  // Infinity when only the paper label matched
  if (!Number.isFinite(at) || at <= LEAD) return line
  const space = line.lastIndexOf(" ", at - CONTEXT)
  return `…${line.slice(space >= 0 ? space + 1 : at - CONTEXT).trimStart()}`
}

// A picked explanation goes after what's already typed, never over it
export function appendExplanation(current: string, picked: string): string {
  return current.trim() ? `${current.trimEnd()}\n\n${picked}` : picked
}
