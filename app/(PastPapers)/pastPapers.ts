import { readdirSync, readFileSync } from "fs"
import { join } from "path"
import { MODULE_ORDER } from "./modules"

const DB_ROOT = join(process.cwd(), "Database", "PastPapers")

export { MODULE_ORDER } from "./modules"

// Years (and "compiled") available for a given year+module, derived from the
// filesystem. Only YYYY and "compiled" tags are surfaced as quiz options.
// A MODULE_ORDER module whose folder is missing yields [] rather than throwing:
// readdirSync raises ENOENT, which would otherwise fail the whole build from
// generateStaticParams/sitemap and 500 the year page.
export function yearsFor(year: string, mod: string): (number | string)[] {
  const dir = join(DB_ROOT, year, mod)
  let entries: string[]
  try {
    entries = readdirSync(dir)
  } catch {
    return []
  }

  const tags: (number | string)[] = []
  for (const f of entries) {
    const m = f.match(new RegExp(`^${mod}-(.+)\\.json$`))
    if (!m) continue
    const tag = m[1]
    if (/^\d{4}$/.test(tag)) tags.push(Number(tag))
    else if (tag === "compiled") tags.push("compiled")
  }
  return tags.sort((a, b) => {
    if (a === "compiled") return 1
    if (b === "compiled") return -1
    return Number(a) - Number(b)
  })
}

// yearsFor's tags with each paper's question count, read at build time.
export function papersFor(year: string, mod: string): { tag: number | "compiled", count: number }[] {
  return yearsFor(year, mod).map(tag => {
    const file = join(DB_ROOT, year, mod, `${mod}-${tag}.json`)
    // No try/catch: an unparseable paper already fails the build when Turbopack
    // bundles it for its quiz page, so it could never reach here
    const data = JSON.parse(readFileSync(file, "utf8"))
    return { tag: tag as number | "compiled", count: Array.isArray(data) ? data.length : 0 }
  })
}

// A year's modules as its page shows them, papers newest first. total counts a
// module's questions once: the compiled paper, or the sum of the papers when there isn't one.
export function modulesFor(annual: string) {
  return MODULE_ORDER[annual].map(m => {
    const papers = papersFor(annual, m)
    const dated = papers.filter(p => p.tag !== "compiled").reverse()
    const compiled = papers.find(p => p.tag === "compiled")
    return { m, dated, compiled, total: compiled?.count ?? dated.reduce((n, p) => n + p.count, 0) }
  })
}

// Every (year, module, tag) tuple available for prerendering.
export function allRoutes(): { QA: string[] }[] {
  const out: { QA: string[] }[] = []
  for (const year of Object.keys(MODULE_ORDER)) {
    for (const mod of MODULE_ORDER[year]) {
      for (const tag of yearsFor(year, mod)) {
        out.push({ QA: [year, mod, String(tag)] })
      }
    }
  }
  return out
}
