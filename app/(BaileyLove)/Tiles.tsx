import Link from "next/link"
import { cn } from "@/lib/utils"

export type Tile = { href: string, label: "Chapter" | "Section", num: number, title: string, meta: string }

// Bailey & Love's own "chapter opener" cards: a navy top with a faint number,
// like a textbook title page. Past Papers and Book Bank keep TileGrid.
// level: h3 on the index, where the Part name is the h2; h2 on a chapter page
function Tiles({ items, className, level = 2 }: { items: Tile[], className?: string, level?: 2 | 3 }) {
  const Heading = level === 3 ? "h3" : "h2"
  return (
    <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4", className)}>
      {items.map(t => (
        <Link
          prefetch={false}
          key={t.href}
          href={t.href}
          className="flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <div className="relative min-h-14 overflow-hidden bg-gradient-to-br from-[#0b2a3c] to-[#0f4a66] px-4 py-3">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7fd6f2]">
              {t.label}<span className="sr-only"> {t.num}</span>
            </span>
            <span aria-hidden className="absolute right-3 -bottom-2 text-5xl leading-none font-extralight tabular-nums text-white/20">{t.num}</span>
          </div>
          <div className="flex flex-1 flex-col gap-3 px-4 py-3">
            <Heading className="font-semibold leading-snug text-balance">{t.title}</Heading>
            <span className="mt-auto text-sm text-muted-foreground">{t.meta}</span>
          </div>
        </Link>
      ))}
    </div>
  )
}

export default Tiles
