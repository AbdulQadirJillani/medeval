import type { Metadata } from "next"
import { redirect } from "next/navigation"
import Format from "@/app/_QAFormat/Format"
import type { QuizLink } from "@/app/_QAFormat/types"
import { pageMetadata } from "@/lib/metadata"
import { blRoutes, loadChapter } from "../../../baileyLove"
import { liveSections, sectionSlug, toQuiz } from "../../../blMapping"

export function generateStaticParams() {
  return blRoutes()
}

// A renamed or missing section is a real 404, not a 200 that redirects home
export const dynamicParams = false

type Props = { chapter: string, section: string }

function find(chapter: string, section: string) {
  const data = loadChapter(chapter)
  const s = liveSections(data).find(x => sectionSlug(x.title) === section)
  if (!s) throw new Error(`No section ${chapter}/${section}`)
  return { data, s }
}

export async function generateMetadata({ params }: { params: Promise<Props> }): Promise<Metadata> {
  const { chapter, section } = await params
  try {
    const { data, s } = find(chapter, section)
    return pageMetadata(
      `${s.title} · ${data.chapter.title}`,
      `${s.questions.length} MCQs on ${s.title.toLowerCase()} from Bailey & Love chapter ${data.chapter.num}, as a free interactive quiz with explanations.`,
      `/BaileyLove/${chapter}/${section}`,
    )
  } catch {
    return {}
  }
}

export default async function page({ params }: { params: Promise<Props> }) {
  try {
    const { chapter, section } = await params
    const { data, s } = find(chapter, section)

    // Next: the following section, running on into the next chapter
    const routes = blRoutes()
    const i = routes.findIndex(r => r.chapter === chapter && r.section === section)
    const after = routes[i + 1]
    let next: QuizLink | undefined
    if (after) {
      const title = after.chapter === chapter
        ? liveSections(data).find(x => sectionSlug(x.title) === after.section)?.title
        : loadChapter(after.chapter).chapter.title
      next = { href: `/BaileyLove/${after.chapter}/${after.section}`, label: `Next: ${title}` }
    }
    const back: QuizLink = { href: `/BaileyLove/${chapter}`, label: `Back to ${data.chapter.title}` }

    // Keyed per section so "Next" mounts a fresh quiz
    return <Format key={`${chapter}/${section}`} data={toQuiz(chapter, data, s)} next={next} back={back} />
  }
  catch (e) {
    console.log(e)
    redirect("/")
  }
}
