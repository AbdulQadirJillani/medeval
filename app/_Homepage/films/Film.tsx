"use client"

import { ReactNode, useContext, useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import { cn } from "@/lib/utils"
import { FilmContext } from "./context"
import { createPlayer, FilmOptions, Player } from "./player"
import styles from "./films.module.css"

type Props = FilmOptions & {
  label: string,
  children: ReactNode
}

const Film = ({ script, length, still, parts, label, children }: Props) => {
  const film = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const player = useRef<Player | null>(null)
  const { setPart, setSeek } = useContext(FilmContext)
  // Only ever rendered in the browser (ssr: false)
  const [autoplay] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches)
  const [playing, setPlaying] = useState(autoplay)

  useEffect(() => {
    if (!film.current || !stage.current) return
    const p = createPlayer(film.current, stage.current, { script, length, still, parts }, autoplay, setPart)
    player.current = p
    setSeek(p.seek)
    return () => {
      p.destroy()
      player.current = null
      setSeek(null)
    }
  }, [script, length, still, parts, autoplay, setPart, setSeek])

  const onToggle = () => {
    player.current?.setPlaying(!playing)
    setPlaying(!playing)
  }

  return (
    <div ref={film} role="group" aria-label={label} className="group absolute inset-0 isolate">
      {/* A moving picture of the site: nothing in it can be clicked, focused or read out */}
      <div ref={stage} inert aria-hidden="true" className={styles.stage}>
        {children}
        <div data-f="pointer" className={styles.pointer}>
          <i className={styles.ripple} />
          <i className={styles.dot} />
          <svg className={styles.arrow} viewBox="0 0 24 24">
            <path d="M4 2l15 11-7 1 4 7-3 1.5-4-7-5 5z" fill="#020618" stroke="#fff" strokeWidth="1.5" />
          </svg>
        </div>
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-label={playing ? "Pause film" : "Play film"}
        className={cn(
          "absolute right-2.5 bottom-2.5 grid place-items-center size-11 rounded-full bg-slate-950/60 text-white cursor-pointer transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-brand",
          // Out of the way until wanted, but always there on touch screens
          playing && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-70"
        )}
      >
        {playing ? <Pause className="size-4" fill="currentColor" /> : <Play className="size-4" fill="currentColor" />}
      </button>
    </div>
  )
}

export default Film
