import { readdirSync, readFileSync } from "fs"
import { join } from "path"
import { type BLChapter, liveSections, sectionSlug } from "./blMapping"

const DB_ROOT = join(process.cwd(), "Database", "BaileyLove")

export type ChapterSummary = { slug: string, num: number, title: string, sections: number, questions: number }

// Filesystem-driven like Past Papers: a chapter is Database/BaileyLove/<slug>.json
export function loadChapter(slug: string): BLChapter {
  return JSON.parse(readFileSync(join(DB_ROOT, `${slug}.json`), "utf8"))
}

// A missing folder yields [] (like yearsFor), so it can't fail the build from
// generateStaticParams or the sitemap. Chapters with no questions yet are hidden.
export function chapterSummaries(): ChapterSummary[] {
  let files: string[]
  try {
    files = readdirSync(DB_ROOT)
  } catch {
    return []
  }
  return files
    .filter(f => f.endsWith(".json"))
    .map(f => {
      const slug = f.slice(0, -".json".length)
      const data = loadChapter(slug)
      const live = liveSections(data)
      return {
        slug,
        num: data.chapter.num,
        title: data.chapter.title,
        sections: live.length,
        questions: live.reduce((n, s) => n + s.questions.length, 0),
      }
    })
    .filter(c => c.questions > 0)
    .sort((a, b) => a.num - b.num)
}

// Every live section, in chapter order
export function blRoutes(): { chapter: string, section: string }[] {
  return chapterSummaries().flatMap(c =>
    liveSections(loadChapter(c.slug)).map(s => ({ chapter: c.slug, section: sectionSlug(s.title) })))
}
