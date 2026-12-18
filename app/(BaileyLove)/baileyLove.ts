import { readdirSync, readFileSync } from "fs"
import { join } from "path"
import blIndex from "@/lib/blIndex.json"
import { type BLChapter, liveSections, sectionSlug } from "./blMapping"
import { partOf } from "./blParts"
import type { SectionRef } from "@/lib/blProgress"

const DB_ROOT = join(process.cwd(), "Database", "BaileyLove")

export type ChapterSummary = { slug: string, num: number, title: string, sections: number, questions: number }

// Filesystem-driven like Past Papers: a chapter is Database/BaileyLove/<slug>.json
// Cached: every prerendered B&L page (and the homepage, sitemap and metadata)
// asks for chapters, and re-parsing up to ~1 MB of JSON each time slowed the build.
// Callers must treat the result as read-only.
const chapters = new Map<string, BLChapter>()
export function loadChapter(slug: string): BLChapter {
  let data = chapters.get(slug)
  if (!data) {
    data = JSON.parse(readFileSync(join(DB_ROOT, `${slug}.json`), "utf8")) as BLChapter
    chapters.set(slug, data)
  }
  return data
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
      partOf(data.chapter.num, `Database/BaileyLove/${f}`) // fail fast, naming the file, before any page renders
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
  const routes = chapterSummaries().flatMap(c =>
    liveSections(loadChapter(c.slug)).map(s => ({ chapter: c.slug, section: sectionSlug(s.title), title: s.title })))
  checkBlIndex(routes)
  return routes.map(({ chapter, section }) => ({ chapter, section }))
}

// Each live section's quiz path and question count, for the progress readers
export function sectionRefs(slug: string): SectionRef[] {
  return liveSections(loadChapter(slug)).map(s => ({
    path: `/BaileyLove/${slug}/${sectionSlug(s.title)}`,
    total: s.questions.length,
  }))
}

// lib/blIndex.json gives client code (labels, the Continue strip) section titles.
// It's generated, so fail the build rather than ship labels for sections that
// were renamed or added since.
function checkBlIndex(routes: { chapter: string, section: string, title: string }[]) {
  const index = blIndex as Record<string, Record<string, string>>
  const indexed = Object.values(index).reduce((n, s) => n + Object.keys(s).length, 0)
  if (indexed !== routes.length || routes.some(r => index[r.chapter]?.[r.section] !== r.title)) {
    throw new Error("lib/blIndex.json is out of date with Database/BaileyLove/: run `node scripts/bl-index.mjs`")
  }
}
