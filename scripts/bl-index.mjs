// Writes lib/blIndex.json: every live Bailey & Love section's title, keyed by
// chapter slug and section slug. Client code (labels, the Continue strip) reads
// it, since it can't read Database/. Run after importing or updating a chapter:
//   node scripts/bl-index.mjs
// The build fails if it's stale (checkBlIndex in app/(BaileyLove)/baileyLove.ts).
import { readdirSync, readFileSync, writeFileSync } from "fs"
import { join } from "path"

// Same as sectionSlug() and liveSections() in app/(BaileyLove)/blMapping.ts
const sectionSlug = title => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")

const root = join(process.cwd(), "Database", "BaileyLove")
const index = {}
for (const f of readdirSync(root).filter(f => f.endsWith(".json")).sort()) {
  const data = JSON.parse(readFileSync(join(root, f), "utf8"))
  const sections = Object.fromEntries(
    data.sections.filter(s => s.questions.length > 0).map(s => [sectionSlug(s.title), s.title]))
  if (Object.keys(sections).length) index[f.slice(0, -".json".length)] = sections
}
writeFileSync(join(process.cwd(), "lib", "blIndex.json"), JSON.stringify(index, null, 1) + "\n")
console.log(`lib/blIndex.json: ${Object.keys(index).length} chapters, ${Object.values(index).reduce((n, s) => n + Object.keys(s).length, 0)} sections`)
