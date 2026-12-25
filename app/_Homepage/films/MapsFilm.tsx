import { ChevronDownIcon } from "lucide-react"
import RoutePanel, { routeLabel } from "@/app/Maps/RoutePanel"
import { routes } from "@/app/Maps/routes"
import { selectContentClass, selectItemClass } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import Film from "./Film"
import picture from "./mapPicture.json"
import { ease, lerp, out, Point, pulse, Rect, Script, seg, show } from "./stage"
import styles from "./films.module.css"

const ROUTE = "OT-Complex"
// Blank page above and below the picture, for tall screens
const MARGIN = 800
const shifted = (r: Rect): Rect => ({ ...r, y: r.y + MARGIN })
const ALL = shifted({ x: 200, y: 170, w: 2300, h: 1340 })
const CENTER = shifted({ x: picture.tower[0] - 520, y: picture.tower[1] - 400, w: 800, h: 620 })
const { route, close } = picture
const WAY = shifted({ x: route.x - 40, y: route.y - 70, w: route.w + 120, h: route.h + 110 })
const END: Rect = shifted({ x: picture.end[0], y: picture.end[1], w: 0, h: 0 })

const PARTS: [number, number][][] = [[[0, 2.8]], [[2.8, 5.2]], [[5.2, 8.1]], [[8.1, 14.5]]]

const script: Script = stage => {
  const sheet = stage.get("map"), pin = stage.get("pin")
  const line = sheet.querySelector<SVGPathElement>("mask path")!, dot = sheet.querySelector<SVGCircleElement>("[data-dot]")!
  const length = line.getTotalLength()
  const panels = [stage.get("panel-empty"), stage.get("panel-chosen")]
  const box = panels[0].firstElementChild as HTMLElement, trigger = box.querySelector<HTMLElement>('[role="combobox"]')
  const list = stage.get("list"), view = stage.get("list-view"), item = view.querySelector<HTMLElement>("[data-chosen]")!
  const scroll = Math.max(0, item.offsetTop - 150)
  list.style.left = `${box.offsetLeft + 6}px`
  list.style.top = `${box.offsetTop + box.offsetHeight - 6}px`

  return t => {
    const pose = stage.camera(sheet, t, [
      [0, 0, CENTER, { pad: 0, zoom: 1.2 }],
      [0, 4.2, ALL, { pad: 8 }],
      [8.1, 9.3, WAY, { pad: 10 }],
    ])

    const p = out(seg(t, 3.7, 4.3)), chosen = t > 8
    show(panels[0], chosen ? 0 : p)
    show(panels[1], chosen ? 1 : 0)
    panels[0].style.transform = `translateY(${(1 - p) * -30}px)`
    const open = pulse(t, 5.7, 8.05, 0.15)
    show(list, open)
    list.style.transform = `scale(${lerp(0.95, 1, open)})`
    view.scrollTop = scroll * ease(seg(t, 6.1, 7.1))
    item.classList.toggle("bg-accent", t > 7.35)

    // The route draws itself behind a dot, which then keeps walking it
    const drawn = ease(seg(t, 9.2, 11.2))
    line.style.strokeDashoffset = String(1 - drawn)
    const { x, y } = line.getPointAtLength(length * (drawn < 1 ? drawn : (t - 11.2) / 2.6 % 1))
    dot.setAttribute("transform", `translate(${x} ${y})`)
    dot.style.visibility = drawn > 0 ? "visible" : "hidden"
    const [left, top] = stage.at(END, sheet, pose)
    show(pin, drawn === 1 ? 1 : 0)
    pin.style.transform = `translate(${left}px,${top - 40 * (1 - out(seg(t, 11.2, 11.55)))}px) translate(-50%,-100%)`

    const onTrigger: Point = trigger ? [box.offsetLeft + trigger.offsetLeft + trigger.offsetWidth * 0.7, box.offsetTop + trigger.offsetTop + trigger.offsetHeight * 0.6] : [stage.w / 2, 0]
    const onItem: Point = [list.offsetLeft + 80, list.offsetTop + view.offsetTop + item.offsetTop - scroll + item.offsetHeight * 0.6]
    stage.pointer(t, [
      [4.4, [stage.w * 0.5, stage.h * 1.05]],
      [5.4, onTrigger], [6, onTrigger],
      [7.4, onItem], [8.3, onItem],
    ], [5.65, 7.9], pulse(t, 4.5, 8.5, 0.3))
  }
}

const frame = { x: route.x, y: route.y, width: route.w, height: route.h }

// Lazy, so only the picture for the current theme is downloaded
const Themed = ({ name }: { name: string }) => <>
  {/* eslint-disable-next-line @next/next/no-img-element -- pre-converted WebP; next/image would spend the Hobby transform quota */}
  <img src={`/homepage/${name}-light.webp`} alt="" loading="lazy" className="size-full max-w-none dark:hidden" />
  {/* eslint-disable-next-line @next/next/no-img-element -- same */}
  <img src={`/homepage/${name}-dark.webp`} alt="" loading="lazy" className="size-full max-w-none hidden dark:block" />
</>

const MapsFilm = () => (
  <Film script={script} length={14.5} still={12} parts={PARTS} label={`Film: ${ROUTE} is picked from the list and the route to it is drawn on the 3D map`}>
    <div data-f="map" className={styles.sheet} style={{ width: picture.width, height: picture.height + 2 * MARGIN }}>
      {/* Pictures of the real 3D map; scripts/map-film.js remakes them when the map changes */}
      <div className="absolute inset-x-0" style={{ top: MARGIN, height: picture.height }}>
        <Themed name="map" />
        {/* A sharper picture where the film goes close. Its background hides the one below: shadows are see-through, and two would be darker */}
        <div className="absolute bg-background" style={{ left: close.x, top: close.y, width: close.w, height: close.h }}><Themed name="map-close" /></div>
        <svg viewBox={`0 0 ${picture.width} ${picture.height}`} className="absolute inset-0">
          <mask id="map-film-route" maskUnits="userSpaceOnUse" {...frame}>
            <path d={picture.line} pathLength={1} strokeDasharray="1 1" fill="none" stroke="#fff" strokeWidth={40} />
          </mask>
          <g mask="url(#map-film-route)">
            <image href="/homepage/map-route-light.webp" {...frame} className="dark:hidden" />
            <image href="/homepage/map-route-dark.webp" {...frame} className="hidden dark:inline" />
          </g>
          <circle data-dot r={9} fill="#fff" stroke="#a10d18" strokeWidth={4} />
        </svg>
      </div>
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element -- pre-converted WebP; next/image would spend the Hobby transform quota */}
    <img data-f="pin" src="/homepage/map-pin.webp" alt="" className="absolute left-0 top-0 max-w-none h-9" />
    <div data-f="panel-empty" className="absolute inset-x-0 top-0"><RoutePanel value="" /></div>
    <div data-f="panel-chosen" className="absolute inset-x-0 top-0"><RoutePanel value={ROUTE} /></div>
    {/* The open dropdown, drawn in place: a real one would lock the homepage's scrolling */}
    <div data-f="list" className={cn(selectContentClass, "absolute flex flex-col w-[193px] h-[300px] overflow-hidden")}>
      <div data-f="list-view" className="relative flex-1 min-h-0 overflow-hidden p-1">
        {Object.keys(routes).map(key => (
          <div key={key} data-chosen={key === ROUTE || undefined} className={selectItemClass}><span>{routeLabel(key)}</span></div>
        ))}
      </div>
      <div className="flex items-center justify-center py-1"><ChevronDownIcon className="size-4" /></div>
    </div>
  </Film>
)

export default MapsFilm
