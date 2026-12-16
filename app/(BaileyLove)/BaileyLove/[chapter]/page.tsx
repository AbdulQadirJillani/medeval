import type { Metadata } from "next"
import { pageMetadata } from "@/lib/metadata"
import { chapterSummaries, loadChapter } from "../../baileyLove"
import { liveSections, sectionSlug } from "../../blMapping"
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
  return (
    <>
      <header className="mx-12 mt-10">
        <p className="text-sm text-muted-foreground">Bailey &amp; Love · Chapter {data.chapter.num}</p>
        <h1 className="text-2xl sm:text-3xl font-bold">{data.chapter.title}</h1>
        <p className="text-muted-foreground">{questions} MCQs in {sections.length} sections</p>
      </header>
      <Overview overview={data.overview} />
      <Tiles items={sections.map((s, i) => ({
        href: `/BaileyLove/${chapter}/${sectionSlug(s.title)}`,
        eyebrow: `Section ${i + 1}`,
        title: s.title,
        meta: `pp. ${s.pages} · ${s.questions.length} MCQs`,
      }))} />
    </>
  )
}
