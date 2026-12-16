// Human-readable labels for quiz paths, e.g.
// "/PastPapers/2nd-year/renal-2/2024" → ["2nd Year", "Renal 2", "2024"]
export function labelParts(path: string): string[] {
  const segs = path.split("/").filter(Boolean)
  if (segs[0] === "PastPapers") segs.shift()
  else if (segs[0] === "SystemReview") segs[0] = "System Review"
  else if (segs[0] === "BaileyLove") segs[0] = "Bailey & Love"
  return segs.map(s => s
    .split("-")
    .map(w => (w === "and" ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" "))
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
