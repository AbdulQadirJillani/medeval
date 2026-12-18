import BoldText from "@/app/_QAFormat/BoldText"
import type { BLChapter } from "./blMapping"

type Topics = BLChapter["overview"]

function TopicList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc pl-5 space-y-1 text-sm">
      {items.map((item, i) => <li key={i}><BoldText text={item} /></li>)}
    </ul>
  )
}

const countLine = (overview: Topics) =>
  `${overview.length} topics · ${overview.reduce((n, o) => n + o.items.length, 0)} points`

// Phones: the whole summary is one collapsed row above the sections.
// Rendered alongside OverviewColumn; CSS shows one or the other, so no client JS.
export function OverviewRow({ overview }: { overview: Topics }) {
  if (overview.length === 0) return null
  return (
    <details className="group rounded-xl border bg-muted/40 lg:hidden">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block font-semibold">High-yield summary</span>
          <span className="block text-sm text-muted-foreground">{countLine(overview)}</span>
        </span>
        <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-90">▸</span>
      </summary>
      <div className="space-y-4 px-4 pb-4">
        {/* The visible title is in <summary>, which screen readers don't treat as a
            heading; this keeps the outline h1 → h2 → h3 when the row is open */}
        <h2 className="sr-only">High-yield summary</h2>
        {overview.map(o => (
          <section key={o.h}>
            <h3 className="mb-1 font-semibold text-brand-ink">{o.h}</h3>
            <TopicList items={o.items} />
          </section>
        ))}
      </div>
    </details>
  )
}

// Desktop: a side column, each topic collapsible, the first one open
export function OverviewColumn({ overview }: { overview: Topics }) {
  if (overview.length === 0) return null
  return (
    <aside className="hidden w-[340px] shrink-0 rounded-xl border bg-muted/40 p-5 lg:block">
      <h2 className="text-lg font-semibold">High-yield summary</h2>
      <p className="mb-3 text-sm text-muted-foreground">{countLine(overview)}</p>
      {overview.map((o, i) => (
        <details key={o.h} open={i === 0} className="group border-t py-1">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            {/* Not a heading: some screen readers flatten what's inside <summary> */}
            <span className="font-semibold text-brand-ink">{o.h}</span>
            <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-90">▸</span>
          </summary>
          <div className="pb-3"><TopicList items={o.items} /></div>
        </details>
      ))}
    </aside>
  )
}
