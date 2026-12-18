import { ChevronDown } from "lucide-react"
import { pageMetadata } from "@/lib/metadata"
import { chapterSummaries } from "../baileyLove"
import { groupByPart } from "../blParts"
import Tiles from "../Tiles"

const chapters = chapterSummaries()
const total = chapters.reduce((n, c) => n + c.questions, 0)

export const metadata = pageMetadata(
  "Bailey & Love Surgery MCQs",
  `${total.toLocaleString("en-US")} single-best-answer surgery MCQs from Bailey & Love, chapter by chapter, with explanations.`,
  "/BaileyLove",
)

export default function page() {
  return (
    <>
      <header className="mx-4 sm:mx-12 mt-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">Surgery MCQs</p>
        <h1 className="text-2xl sm:text-3xl font-bold">Bailey &amp; Love</h1>
        <p className="text-muted-foreground">{total.toLocaleString("en-US")} MCQs · {chapters.length} chapters</p>
      </header>
      <div className="mt-6 mb-12">
        {/* Native <details>: collapsible with no client JS; open on every visit */}
        {groupByPart(chapters).map(({ part, chapters }) => {
          const mcqs = chapters.reduce((n, c) => n + c.questions, 0)
          return (
            <details open key={part.num} className="group mx-4 sm:mx-12 mt-6 overflow-hidden rounded-xl border">
              <summary className="flex cursor-pointer list-none items-center gap-4 px-4 py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
                <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#0b2a3c] to-[#0f4a66] font-bold text-white tabular-nums">
                  {part.num}
                </span>
                <div>
                  <h2 className="font-semibold sm:text-lg"><span className="sr-only">Part {part.num}: </span>{part.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {chapters.length} {chapters.length === 1 ? "chapter" : "chapters"} · {mcqs.toLocaleString("en-US")} MCQs
                  </p>
                </div>
                <ChevronDown aria-hidden className="ml-auto shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="border-t bg-muted/40 p-4 dark:bg-black/30">
                <Tiles level={3} items={chapters.map(c => ({
                  href: `/BaileyLove/${c.slug}`,
                  label: "Chapter",
                  num: c.num,
                  title: c.title,
                  meta: `${c.sections} sections · ${c.questions} MCQs`,
                }))} />
              </div>
            </details>
          )
        })}
      </div>
    </>
  )
}
