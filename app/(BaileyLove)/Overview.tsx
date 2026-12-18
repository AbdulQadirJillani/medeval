import BoldText from "@/app/_QAFormat/BoldText"
import type { BLChapter } from "./blMapping"

// The chapter's high-yield summary, collapsed by default (no client JS needed)
function Overview({ overview }: { overview: BLChapter["overview"] }) {
  if (overview.length === 0) return null
  return (
    <details className="mx-4 sm:mx-12 mt-6 rounded-xl ring ring-accent px-4 sm:px-6 py-3 [&[open]>summary]:mb-3">
      <summary className="cursor-pointer font-semibold text-base sm:text-lg">High-yield summary</summary>
      <div className="space-y-4">
        {overview.map(o => (
          <section key={o.h}>
            <h3 className="font-semibold text-brand">{o.h}</h3>
            <ul className="list-disc pl-5 space-y-1 text-sm sm:text-base">
              {o.items.map((item, i) => <li key={i}><BoldText text={item} /></li>)}
            </ul>
          </section>
        ))}
      </div>
    </details>
  )
}

export default Overview
