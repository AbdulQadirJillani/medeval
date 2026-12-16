import Link from "next/link"
import TileGrid from "@/app/_components/TileGrid"
import styles from "@/app/_components/LinkGrid.module.css"

export type Tile = { href: string, eyebrow: string, title: string, meta: string }

// Chapter and section tiles share the Book Bank/Past Papers frame
function Tiles({ items }: { items: Tile[] }) {
  return (
    <TileGrid>
      {items.map(t => (
        <Link prefetch={false} key={t.href} href={t.href} className={`${styles.modulewrapper} flex-col gap-1`}>
          <span className="text-sm text-muted-foreground">{t.eyebrow}</span>
          <h2 className="font-medium text-lg text-balance">{t.title}</h2>
          <span className="text-sm text-muted-foreground">{t.meta}</span>
        </Link>
      ))}
    </TileGrid>
  )
}

export default Tiles
