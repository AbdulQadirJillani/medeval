import blIndex from "./blIndex.json"

const titleCase = (slug: string) => slug
  .split("-")
  .map(w => (w === "and" ? w : w.charAt(0).toUpperCase() + w.slice(1)))
  .join(" ")

// Human-readable labels for quiz paths, e.g.
// "/PastPapers/2nd-year/renal-2/2024" → ["2nd Year", "Renal 2", "2024"]
// A Bailey & Love section shows its real title from lib/blIndex.json
// ("PSC, PBC and NAFLD"), which a slug can't rebuild
export function labelParts(path: string): string[] {
  const segs = path.split("/").filter(Boolean)
  if (segs[0] === "BaileyLove") {
    const [, chapter, section] = segs
    const title = section ? blSectionTitle(chapter, section) : undefined
    return ["Bailey & Love", ...segs.slice(1).map((s, i) => (i === 1 && title) || titleCase(s))]
  }
  if (segs[0] === "PastPapers") segs.shift()
  else if (segs[0] === "SystemReview") segs[0] = "System Review"
  return segs.map(titleCase)
}

// The title of a live Bailey & Love section, or undefined if there's no such
// section now (renamed, removed, or never existed)
export function blSectionTitle(chapter: string, section: string): string | undefined {
  const sections = (blIndex as Record<string, Record<string, string>>)[chapter]
  return sections && Object.hasOwn(sections, section) ? sections[section] : undefined
}

export function paperLabel(path: string): string {
  return labelParts(path).join(" · ")
}

// Every quiz pathname that currently exists, from allRoutes(), the systems list
// and blRoutes()
export function quizPaths(routes: { QA: string[] }[], systems: string[], bl: { chapter: string, section: string }[] = []): string[] {
  return [
    ...routes.map(r => `/PastPapers/${r.QA.join("/")}`),
    ...systems.map(s => `/SystemReview/${s}`),
    ...bl.map(b => `/BaileyLove/${b.chapter}/${b.section}`),
  ]
}
