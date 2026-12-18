import type { Metadata } from "next"
import Link from "next/link"
import { pageMetadata } from "@/lib/metadata"
import { chapterSummaries, loadChapter, sectionRefs } from "../../baileyLove"
import { liveSections } from "../../blMapping"
import { partOf } from "../../blParts"
import { OverviewColumn, OverviewRow } from "../../Overview"
import { ChapterSummary, SectionMark, SectionScore } from "../../Progress"

export function generateStaticParams() {
  return chapterSummaries().map(c => ({ chapter: c.slug }))
}

// Unknown chapters get a real 404
export const dynamicParams = false

type Props = { chapter: string }

export async function generateMetadata({ params }: { params: Promise<Props> }): Promise<Metadata> {
  const { chapter } = await params
  const c = chapterSummaries().find(x => x.slug === chapter)
  if (!c) return {}
  return pageMetadata(
    `${c.title} MCQs · Bailey & Love`,
    `${c.questions} MCQs on ${c.title.toLowerCase()} from Bailey & Love chapter ${c.num}, in ${c.sections} sections, with explanations.`,
    `/BaileyLove/${chapter}`,
  )
}

// "1058–1060" … "1080–1082" → "1058–1082"
function pageRange(first: string, last: string): string {
  return `${first.split("–")[0]}–${last.split("–").at(-1)}`
}

export default async function page({ params }: { params: Promise<Props> }) {
  const { chapter } = await params
  const data = loadChapter(chapter)
  const sections = liveSections(data)
  const refs = sectionRefs(chapter)
  const questions = sections.reduce((n, s) => n + s.questions.length, 0)
  const part = partOf(data.chapter.num)
  return (
    <>
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0b2a3c] to-[#0f4a66] text-white">
        <header className="relative z-10 mx-4 sm:mx-12 py-7">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7fd6f2]">
            <Link prefetch={false} href="/BaileyLove" className="hover:underline focus-visible:underline focus-visible:outline-none">
              <span aria-hidden>‹ </span>Bailey &amp; Love
            </Link>{" "}
            · Part {part.num} · Chapter {data.chapter.num}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold">{data.chapter.title}</h1>
          <p className="mt-1 text-[#b9e6f7]">
            {questions} MCQs · {sections.length} sections
            {sections.length > 0 && ` · pp. ${pageRange(sections[0].pages, sections.at(-1)!.pages)}`}
            <ChapterSummary sections={refs} />
          </p>
        </header>
        <span aria-hidden className="absolute right-6 -bottom-5 text-[96px] sm:text-[140px] leading-none font-extralight tabular-nums text-white/10">
          {data.chapter.num}
        </span>
      </div>
      <div className="mx-4 sm:mx-12 my-7 flex flex-col gap-7 lg:flex-row lg:items-start">
        <OverviewRow overview={data.overview} />
        <div className="min-w-0 flex-1 overflow-hidden rounded-xl border">
          <h2 className="bg-muted/40 px-4 py-3 font-semibold sm:px-5">Sections</h2>
          {sections.map((s, i) => (
            <Link
              prefetch={false}
              key={refs[i].path}
              href={refs[i].path}
              className="flex min-h-15 items-start gap-3 border-t px-4 py-3 hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand sm:items-center sm:gap-4 sm:px-5"
            >
              <SectionMark section={refs[i]} num={i + 1} />
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold leading-snug"><span className="sr-only">Section {i + 1}: </span>{s.title}</h3>
                <p className="text-sm text-muted-foreground">pp. {s.pages} · {s.questions.length} MCQs</p>
              </div>
              <SectionScore section={refs[i]} />
            </Link>
          ))}
        </div>
        <OverviewColumn overview={data.overview} />
      </div>
    </>
  )
}
