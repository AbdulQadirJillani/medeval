import { pageMetadata } from "@/lib/metadata"
import { chapterSummaries } from "../baileyLove"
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
      <header className="mx-12 mt-10">
        <h1 className="text-2xl sm:text-3xl font-bold">Bailey &amp; Love</h1>
        <p className="text-muted-foreground">{total.toLocaleString("en-US")} surgery MCQs in {chapters.length} chapters</p>
      </header>
      <Tiles className="mx-12 my-8" items={chapters.map(c => ({
        href: `/BaileyLove/${c.slug}`,
        label: "Chapter",
        num: c.num,
        title: c.title,
        meta: `${c.sections} sections · ${c.questions} MCQs`,
      }))} />
    </>
  )
}
