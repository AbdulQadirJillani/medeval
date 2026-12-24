import { ReactNode } from "react"
import Film from "./Film"
import { lerp, out, pulse, Script, seg, show } from "./stage"
import styles from "./films.module.css"

const PARTS: [number, number][][] = [[[0, 3.1]], [[3.1, 6.5]], [[6.5, 9.4]], [[9.4, 13]]]

const script: Script = stage => {
  const books = stage.get("books"), subjects = stage.get("subjects")
  const phones = [stage.get("phone-light"), stage.get("phone-dark")]
  const phone = stage.window < 768
  const booksW = phone ? 390 : stage.window < 1024 ? 700 : 1180, subjectsW = phone ? 390 : 1200
  books.style.width = `${booksW}px`
  subjects.style.width = `${subjectsW}px`

  const cards = [...(books.firstElementChild?.children ?? [])] as HTMLElement[]
  const cover = cards[0]?.querySelector("img")?.parentElement, download = cards[0]?.querySelector("a")
  const tiles = [...subjects.querySelectorAll("a")], tile = tiles.find(a => a.pathname.endsWith("/surgery"))

  const page = (y: number) => ({ x: 0, y, w: booksW, h: phone ? 640 : 900 })
  const grid = { x: 0, y: 10, w: subjectsW, h: phone ? 620 : subjects.offsetHeight - 20 }

  return (t, clock) => {
    show(books, 1 - seg(t, 6.5, 6.9))
    cards.forEach((c, i) => {
      const p = out(seg(t, 0.05 + i * 0.1, 0.85 + i * 0.1))
      c.style.transform = `translateY(${(1 - p) * 180}px)`
      c.style.opacity = String(p)
    })
    const b = stage.camera(books, t, [
      [0, 0, page(phone ? 0 : 40), { rx: 36, rz: -14, zoom: phone ? 1.1 : 1.2, fitWidth: true, pad: 0 }],
      [0.3, 3.2, page(phone ? 200 : 190), { rx: 30, rz: -9, zoom: phone ? 1.15 : 1.25, fitWidth: true, pad: 0 }],
      [3.1, 4.3, cards[0], { pad: 20 }],
      [6.4, 7, cards[0], { pad: 90 }],
    ])
    if (cover) {
      const lift = Math.sin(seg(t, 5.25, 6.5) * Math.PI)
      cover.style.transform = `perspective(900px) translateY(${-lift * 16}px) rotateY(${-lift * 22}deg) scale(${1 + lift * 0.14})`
    }
    if (download) download.style.backgroundColor = t > 4.8 && t < 5.9 ? "var(--brand-hover)" : ""

    show(subjects, pulse(t, 6.5, 9.7, 0.4))
    tiles.forEach((a, i) => {
      const p = out(seg(t, 6.55 + i * 0.035, 7.1 + i * 0.035)), pressed = a === tile && t > 8.75 && t < 9
      a.style.transform = `translateY(${(1 - p) * 60}px) scale(${lerp(0.8, 1, p) * (pressed ? 0.95 : 1)})`
      a.style.opacity = String(p)
    })
    const s = stage.camera(subjects, t, [
      [0, 0, grid, { rx: 24, rz: 8, zoom: 0.95, fitWidth: true, pad: 0 }],
      [6.6, 7.9, phone ? { x: 0, y: stage.rect(tile, subjects).y - 300, w: 390, h: 420 } : grid, { pad: 10 }],
      [9, 9.6, tile, { pad: 60 }],
    ])

    phones.forEach((e, i) => {
      const p = out(seg(t, 9.45 + i * 0.22, 10.35 + i * 0.22)), w = e.offsetWidth, side = i ? 1 : -1
      const x = stage.w / 2 - w / 2 + side * w * (stage.narrow ? 0.47 : 0.62)
      const y = lerp(stage.h * 1.1, stage.h * (i ? 0.16 : 0.08), p) + Math.sin(clock * 1.1 + i * 2) * 5
      e.style.visibility = p > 0 ? "visible" : "hidden"
      e.style.transform = `translate(${x}px,${y}px) perspective(1200px) rotateY(${-side * 13}deg) rotateZ(${side * 2.5}deg)`
    })

    const onDownload = stage.at(download, books, b, 0.55, 0.6), onTile = stage.at(tile, subjects, s, 0.6, 0.6)
    stage.pointer(t, [
      [3.7, [stage.w * 0.95, stage.h * 1.05]],
      [4.75, onDownload], [6.6, onDownload],
      [8.5, onTile], [9.3, onTile],
    ], [5.15, 8.8], Math.max(pulse(t, 3.8, 6.3, 0.3), pulse(t, 7.4, 9.3, 0.3)))
  }
}

// books and subjects: Book Bank pages, rendered on the server
const BooksFilm = ({ books, subjects }: { books: ReactNode, subjects: ReactNode }) => (
  <Film script={script} length={13} still={4.9} parts={PARTS} label="Film: a textbook is downloaded from the Book Bank, then the subject list and the same pages on phones">
    <div data-f="books" className={styles.sheet}>{books}</div>
    <div data-f="subjects" className={styles.sheet}>{subjects}</div>
    {["light", "dark"].map(theme => (
      // eslint-disable-next-line @next/next/no-img-element -- pre-converted WebP; next/image would spend the Hobby transform quota
      <img key={theme} data-f={`phone-${theme}`} src={`/homepage/phone-${theme}.webp`} alt="" className={styles.phone} />
    ))}
  </Film>
)

export default BooksFilm
