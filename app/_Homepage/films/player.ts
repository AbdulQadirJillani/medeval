import { Script, Stage } from "./stage"

export type FilmOptions = {
  script: Script,
  // Seconds. still is the frame shown to people who prefer reduced motion.
  length: number,
  still: number,
  // For each bullet, the stretches of the film it describes
  parts: [from: number, to: number][][]
}

// Plays a film on its stage while it's on screen
export function createPlayer(film: HTMLElement, el: HTMLElement, { script, length, still, parts }: FilmOptions, playing: boolean, onPart: (part: number) => void) {
  const stage = new Stage(film, el)
  stage.fit()
  let draw = script(stage)
  let play = playing, seen = false, frame = 0, last = 0, clock = 0, part = -1
  let t = play ? 0 : still

  const paint = () => {
    draw(t, clock)
    // Dips to the backdrop where the loop joins
    el.style.opacity = play ? String(Math.min(1, t * 3.5, (length - t) * 3.5)) : "1"
    const now = parts.findIndex(p => p.some(([a, b]) => t >= a && t < b))
    if (now !== part) onPart(part = now)
  }
  const tick = (now: number) => {
    const passed = Math.min(0.1, Math.max(0, now - last) / 1000)
    last = now
    clock += passed
    t = (t + passed) % length
    paint()
    frame = requestAnimationFrame(tick)
  }
  // Off screen or paused, nothing runs
  const update = () => {
    cancelAnimationFrame(frame)
    paint()
    if (!play || !seen) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const visible = new IntersectionObserver(([e]) => { seen = e.isIntersecting; update() }, { threshold: 0.15 })
  visible.observe(film)
  const resized = new ResizeObserver(() => { stage.fit(); draw = script(stage); paint() })
  resized.observe(film)

  return {
    setPlaying: (p: boolean) => { play = p; update() },
    seek: (i: number) => { t = parts[i][0][0] + 0.01; update() },
    destroy: () => {
      cancelAnimationFrame(frame)
      visible.disconnect()
      resized.disconnect()
    },
  }
}

export type Player = ReturnType<typeof createPlayer>
