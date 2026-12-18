import Link from "next/link"
import { cn } from "@/lib/utils"
import { labelParts } from "@/lib/papers"
import { MODULE_ORDER, papersFor } from "./pastPapers"
import styles from "./PastPaper.module.css"

// Papers this short are mostly scraping leftovers; still linked, but drawn faint
const FAINT_BELOW = 5

const PastPaper = ({ annual }: { annual: string }) => {
  const modules = MODULE_ORDER[annual].map(m => {
    const papers = papersFor(annual, m)
    const dated = papers.filter(p => p.tag !== "compiled").reverse()
    const compiled = papers.find(p => p.tag === "compiled")
    return { m, dated, compiled, total: compiled?.count ?? dated.reduce((n, p) => n + p.count, 0) }
  })
  const total = modules.reduce((n, x) => n + x.total, 0)

  return (
    <>
      <header className="mx-4 sm:mx-12 mt-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">Past Papers</p>
        <h1 className="text-2xl sm:text-3xl font-bold">{labelParts(annual)[0]}</h1>
        <p className="text-muted-foreground">{modules.length} modules · {total.toLocaleString("en-US")} MCQs</p>
      </header>
      <div className="mx-4 sm:mx-12 mt-6 mb-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {modules.map(({ m, dated, compiled }) => (
          <section key={m} className="flex flex-col overflow-hidden rounded-xl border bg-card">
            <div className="relative h-24 bg-muted">
              {/* Right half only, so wide artwork (a bone, an eye) stays clear of the name */}
              <div aria-hidden className={cn("absolute inset-y-1 right-1 w-1/2 bg-no-repeat bg-contain bg-right", styles[m])} />
              <div className="absolute left-4 bottom-3">
                <h2 className="text-lg font-semibold">{labelParts(m)[0]}</h2>
                <p className="text-sm text-muted-foreground">{dated.length} {dated.length === 1 ? "paper" : "papers"}</p>
              </div>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-3 gap-1.5 p-4">
              {dated.map(({ tag, count }) => (
                <Link
                  prefetch={false}
                  key={tag}
                  href={`/PastPapers/${annual}/${m}/${tag}`}
                  aria-label={`${tag}, ${count} ${count === 1 ? "question" : "questions"}`}
                  className={cn(
                    "flex h-11 flex-col items-center justify-center rounded-lg border text-sm leading-tight hover:border-brand focus-visible:outline-2 focus-visible:outline-brand",
                    count < FAINT_BELOW ? "border-dashed text-muted-foreground" : "bg-muted/50",
                  )}
                >
                  <span className="font-semibold">{tag}</span>
                  <span className="text-[11px] text-muted-foreground">{count}</span>
                </Link>
              ))}
            </div>
            {compiled && (
              <Link
                prefetch={false}
                href={`/PastPapers/${annual}/${m}/compiled`}
                // Brand ink, not brand: white on #00ACE6 is 2.6:1, on #0077a3 5.0:1 (both themes)
                className="mt-auto mx-4 mb-4 flex h-11 items-center justify-center rounded-lg bg-[#0077a3] text-sm font-semibold text-white hover:bg-[#00668c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Compiled · {compiled.count.toLocaleString("en-US")} MCQs
              </Link>
            )}
          </section>
        ))}
      </div>
    </>
  )
}

export default PastPaper
