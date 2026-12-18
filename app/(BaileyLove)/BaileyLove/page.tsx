import Link from "next/link"
import { pageMetadata } from "@/lib/metadata"
import { chapterSummaries, sectionRefs } from "../baileyLove"
import { groupByPart } from "../blParts"
import { ChapterStatus } from "../Progress"

const chapters = chapterSummaries()
const total = chapters.reduce((n, c) => n + c.questions, 0)

export const metadata = pageMetadata(
  "Bailey & Love Surgery MCQs",
  `${total.toLocaleString("en-US")} single-best-answer surgery MCQs from Bailey & Love, chapter by chapter, with explanations.`,
  "/BaileyLove",
)

// A contents page: one navy band per Part, one row per chapter
export default function page() {
  return (
    // Centred and capped at 72rem: one list stretched across a wide screen is hard to scan
    <div className="mx-auto max-w-6xl px-4 sm:px-12">
      <header className="mt-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">Surgery MCQs</p>
        <h1 className="text-2xl sm:text-3xl font-bold">Bailey &amp; Love</h1>
        <p className="text-muted-foreground">{total.toLocaleString("en-US")} MCQs · {chapters.length} chapters</p>
      </header>
      <div className="mb-12">
        {groupByPart(chapters).map(({ part, chapters }) => {
          const mcqs = chapters.reduce((n, c) => n + c.questions, 0)
          return (
            <section key={part.num} className="mt-7 overflow-hidden rounded-xl border">
              <div className="flex flex-col gap-x-3 bg-gradient-to-br from-[#0b2a3c] to-[#0f4a66] px-4 py-3 text-white sm:flex-row sm:items-baseline sm:px-5">
                {/* The eyebrow sits inside the h2, so heading navigation reads "Part 11: Abdominal" */}
                <h2 className="text-lg font-semibold">
                  <span className="block text-[11px] uppercase tracking-[0.18em] text-[#7fd6f2] sm:mr-3 sm:inline">
                    Part {part.num}<span className="sr-only">:</span>
                  </span>{" "}
                  {part.name}
                </h2>
                <span className="text-sm text-[#b9e6f7] sm:ml-auto">
                  {chapters.length} {chapters.length === 1 ? "chapter" : "chapters"} · {mcqs.toLocaleString("en-US")} MCQs
                </span>
              </div>
              {chapters.map(c => (
                <Link
                  prefetch={false}
                  key={c.slug}
                  href={`/BaileyLove/${c.slug}`}
                  className="flex min-h-14 gap-3 border-t px-4 py-3 hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand sm:items-center sm:gap-4 sm:px-5"
                >
                  <span aria-hidden className="w-7 shrink-0 text-xl font-light tabular-nums text-muted-foreground sm:w-9 sm:text-2xl">{c.num}</span>
                  <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold leading-snug"><span className="sr-only">Chapter {c.num}: </span>{c.title}</h3>
                      <p className="text-sm text-muted-foreground">{c.sections} sections · {c.questions} MCQs</p>
                    </div>
                    <ChapterStatus sections={sectionRefs(c.slug)} />
                  </div>
                </Link>
              ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}
