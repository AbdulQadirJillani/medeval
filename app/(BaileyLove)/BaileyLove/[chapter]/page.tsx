import type { Metadata } from "next"
import Link from "next/link"
import { pageMetadata } from "@/lib/metadata"
import { chapterSummaries, loadChapter } from "../../baileyLove"
import { liveSections, sectionSlug } from "../../blMapping"
import { partOf } from "../../blParts"
import Overview from "../../Overview"
import Tiles from "../../Tiles"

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

export default async function page({ params }: { params: Promise<Props> }) {
  const { chapter } = await params
  const data = loadChapter(chapter)
  const sections = liveSections(data)
  const questions = sections.reduce((n, s) => n + s.questions.length, 0)
  const part = partOf(data.chapter.num)
  return (
    <>
      <header className="mx-4 sm:mx-12 mt-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
          <Link prefetch={false} href="/BaileyLove" className="hover:underline focus-visible:underline focus-visible:outline-none">
            <span aria-hidden>‹ </span>Bailey &amp; Love
          </Link>{" "}
          · Part {part.num} · Chapter {data.chapter.num}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold">{data.chapter.title}</h1>
        <p className="text-muted-foreground">{questions} MCQs in {sections.length} sections</p>
      </header>
      <Overview overview={data.overview} />
      <Tiles className="mx-4 sm:mx-12 my-8" items={sections.map((s, i) => ({
        href: `/BaileyLove/${chapter}/${sectionSlug(s.title)}`,
        label: "Section",
        num: i + 1,
        title: s.title,
        meta: `pp. ${s.pages} · ${s.questions.length} MCQs`,
      }))} />
    </>
  )
}
