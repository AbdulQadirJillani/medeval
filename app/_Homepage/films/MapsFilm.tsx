import { ChevronDownIcon } from "lucide-react"
import RoutePanel, { routeLabel } from "@/app/Maps/RoutePanel"
import { routes } from "@/app/Maps/routes"
import { selectContentClass, selectItemClass } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import Film from "./Film"
import { ease, lerp, out, Point, pulse, Script, seg, show } from "./stage"
import styles from "./films.module.css"

const ROUTE = "OT-Complex"
// The map (1692 × 1636) sits in the middle of a wider sheet, so there's page around it
const LEFT = 454, TOP = 40, WIDTH = 1692, HEIGHT = 1636

const PARTS: [number, number][][] = [[[0, 2.8]], [[2.8, 5.2]], [[5.2, 8.1]], [[8.1, 14.5]]]

const script: Script = stage => {
  const sheet = stage.get("map"), path = sheet.querySelector("path")!
  const panels = [stage.get("panel-empty"), stage.get("panel-chosen")]
  const box = panels[0].firstElementChild as HTMLElement, trigger = box.querySelector<HTMLElement>('[role="combobox"]')
  const list = stage.get("list"), view = stage.get("list-view"), item = view.querySelector<HTMLElement>("[data-chosen]")!
  const scroll = Math.max(0, item.offsetTop - 150)
  list.style.left = `${box.offsetLeft + 6}px`
  list.style.top = `${box.offsetTop + box.offsetHeight - 6}px`

  const all = { x: LEFT, y: TOP - 10, w: WIDTH, h: HEIGHT + 24 }
  const b = path.getBBox(), route = { x: LEFT + b.x - 28, y: TOP + b.y - 31, w: b.width + 58, h: b.height + 62 }

  return (t, clock) => {
    stage.camera(sheet, t, [
      [0, 0, all, { rx: 58, rz: -34, zoom: stage.narrow ? 1.5 : 1.25, pad: 0 }],
      [0, 3.2, { x: 700, y: 300, w: 1300, h: 1300 }, { rx: 44, rz: -12, zoom: 1.25, pad: 0 }],
      [2.8, 4.3, all, { pad: 8 }],
      [4.3, 5.6, all, { pad: 0 }],
      [8.1, 9.3, route, { pad: 30 }],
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

    // The real map shows the route at once; here it draws itself from the clock tower
    const drawn = ease(seg(t, 9, 11.2))
    path.style.strokeDashoffset = String(1 - drawn)
    path.style.opacity = drawn > 0.002 ? "0.8" : "0"
    path.style.strokeWidth = String(5 + 3 * (0.5 - 0.5 * Math.cos(clock * Math.PI)))

    const onTrigger: Point = trigger ? [box.offsetLeft + trigger.offsetLeft + trigger.offsetWidth * 0.7, box.offsetTop + trigger.offsetTop + trigger.offsetHeight * 0.6] : [stage.w / 2, 0]
    const onItem: Point = [list.offsetLeft + 80, list.offsetTop + view.offsetTop + item.offsetTop - scroll + item.offsetHeight * 0.6]
    stage.pointer(t, [
      [4.4, [stage.w * 0.5, stage.h * 1.05]],
      [5.4, onTrigger], [6, onTrigger],
      [7.4, onItem], [8.3, onItem],
    ], [5.65, 7.9], pulse(t, 4.5, 8.5, 0.3))
  }
}

const MapsFilm = () => (
  <Film script={script} length={14.5} still={12} parts={PARTS} label={`Film: ${ROUTE} is picked from the list and the route to it is drawn on the map`}>
    <div data-f="map" className={styles.sheet} style={{ width: 2600, height: 1720 }}>
      {/* A picture of HospitalMapSVG; remake it when the map or its labels change */}
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-converted WebP; next/image would spend the Hobby transform quota */}
      <img src="/homepage/map.webp" alt="" className="absolute max-w-none" style={{ left: LEFT, top: TOP, width: WIDTH }} />
      <svg viewBox="0 0 1691.6931 1635.8258" className="absolute overflow-visible" style={{ left: LEFT, top: TOP, width: WIDTH, height: HEIGHT }}>
        <path d={routes[ROUTE]} pathLength={1} strokeDasharray="1 1" fill="none" stroke="red" />
      </svg>
    </div>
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
