// The films' engine. A stage is a small fixed-size screen scaled to the room its
// section gives it. Sheets on it hold the site's own components, and a camera frames
// parts of a sheet. Everything is drawn from a time in seconds, so a film can loop,
// pause or jump anywhere.

export type Rect = { x: number, y: number, w: number, h: number }
// null: the element wasn't found (the page it belongs to was redesigned). The film then
// points at the middle of the sheet instead of crashing the homepage.
export type Target = HTMLElement | Rect | null | undefined
export type Pose = { x: number, y: number, k: number, rx: number, rz: number }
export type ShotOptions = { pad?: number, zoom?: number, fitWidth?: boolean, rx?: number, rz?: number }
// The camera eases into the target between from and to, then holds it
export type Shot = [from: number, to: number, target: Target | Target[], options?: ShotOptions]
export type Point = [number, number]

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const ease = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
export const out = (t: number) => 1 - (1 - t) ** 3
// 0 → 1 → 0 across a..b, fading for f seconds at each end
export const pulse = (t: number, a: number, b: number, f = 0.35) => Math.min(seg(t, a, a + f), 1 - seg(t, b - f, b))

export function show(e: HTMLElement | null | undefined, opacity: number) {
  if (!e) return
  e.style.opacity = String(opacity)
  e.style.visibility = opacity > 0.004 ? "visible" : "hidden"
}

export class Stage {
  w = 720
  h = 540
  // The film itself is phone-sized, so it uses a taller, closer frame and a touch dot
  narrow = false
  // The site's own breakpoints follow the window, so sheets do too
  window = 1280
  private rects = new Map<HTMLElement, Rect>()

  constructor(private film: HTMLElement, readonly el: HTMLElement) {}

  fit() {
    const w = this.film.clientWidth
    this.narrow = w < 420
    this.window = window.innerWidth
    this.w = this.narrow ? 390 : 720
    this.h = this.w * this.film.clientHeight / w
    this.el.toggleAttribute("data-narrow", this.narrow)
    this.el.style.width = `${this.w}px`
    this.el.style.height = `${this.h}px`
    this.el.style.transform = `scale(${w / this.w})`
    this.rects.clear()
  }

  get(name: string) {
    return this.el.querySelector<HTMLElement>(`[data-f="${name}"]`)!
  }

  // Where an element sits inside its sheet, ignoring any motion applied to it
  rect(target: Target, sheet: HTMLElement): Rect {
    if (!target) return { x: 0, y: 0, w: sheet.offsetWidth, h: Math.min(sheet.offsetHeight, sheet.offsetWidth) }
    if (!(target instanceof HTMLElement)) return target
    const known = this.rects.get(target)
    if (known) return known
    let x = 0, y = 0
    for (let n: HTMLElement | null = target; n && n !== sheet; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft
      y += n.offsetTop
    }
    const r = { x, y, w: target.offsetWidth, h: target.offsetHeight }
    this.rects.set(target, r)
    return r
  }

  private pose(sheet: HTMLElement, target: Target | Target[], { pad = 24, zoom = 1, fitWidth = false, rx = 0, rz = 0 }: ShotOptions = {}): Pose {
    const rs = (Array.isArray(target) ? target : [target]).map(t => this.rect(t, sheet))
    const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y))
    const w = Math.max(...rs.map(r => r.x + r.w)) - x, h = Math.max(...rs.map(r => r.y + r.h)) - y
    const across = (this.w - 2 * pad) / Math.max(w, 1), down = (this.h - 2 * pad) / Math.max(h, 1)
    return { x: x + w / 2, y: y + h / 2, k: (fitWidth ? across : Math.min(across, down)) * zoom, rx, rz }
  }

  camera(sheet: HTMLElement, t: number, shots: Shot[]): Pose {
    let c = this.pose(sheet, shots[0][2], shots[0][3])
    for (const [from, to, target, options] of shots.slice(1)) {
      if (t <= from) break
      const p = this.pose(sheet, target, options), f = ease(seg(t, from, to))
      c = { x: lerp(c.x, p.x, f), y: lerp(c.y, p.y, f), k: c.k * (p.k / c.k) ** f, rx: lerp(c.rx, p.rx, f), rz: lerp(c.rz, p.rz, f) }
    }
    sheet.style.transform = `translate(${this.w / 2}px,${this.h / 2}px) perspective(1500px) rotateX(${c.rx}deg) rotateZ(${c.rz}deg) scale(${c.k}) translate(${-c.x}px,${-c.y}px)`
    return c
  }

  // Where part of an element lands on the stage under a (flat) camera
  at(target: Target, sheet: HTMLElement, c: Pose, fx = 0.5, fy = 0.5): Point {
    const r = this.rect(target, sheet)
    return [this.w / 2 + (r.x + r.w * fx - c.x) * c.k, this.h / 2 + (r.y + r.h * fy - c.y) * c.k]
  }

  // The cursor (a touch dot on phones): glides between timed points and ripples on each tap
  pointer(t: number, path: [number, Point][], taps: number[], opacity: number) {
    const [ripple, dot, arrow] = this.get("pointer").children as unknown as HTMLElement[]
    let i = 1
    while (i < path.length - 1 && path[i][0] < t) i++
    const [t0, a] = path[i - 1], [t1, b] = path[i], f = ease(seg(t, t0, t1))
    const p = this.get("pointer")
    p.style.transform = `translate(${lerp(a[0], b[0], f)}px,${lerp(a[1], b[1], f)}px)`
    p.style.opacity = String(opacity)
    const tap = taps.find(x => t >= x - 0.12 && t < x + 0.5)
    const since = tap === undefined ? 1 : t - tap
    dot.style.transform = arrow.style.transform = `scale(${Math.abs(since) < 0.12 ? 0.8 : 1})`
    ripple.style.opacity = since >= 0 && since < 0.5 ? String(1 - since * 2) : "0"
    ripple.style.transform = `scale(${0.3 + clamp(since) * 2.4})`
  }
}

// Set up on the stage's elements, then draw any moment. clock keeps running across loops.
// Runs again whenever the film changes size, so it must only read the DOM, not add to it.
export type Script = (stage: Stage) => (t: number, clock: number) => void
