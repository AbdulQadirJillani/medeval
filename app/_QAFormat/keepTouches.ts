// Wide tables scroll inside their box instead of widening the page. The quiz's
// swipe-to-move listens for native touches on an ancestor, so a touch that
// starts on a table that can scroll is kept from it: otherwise dragging the
// table sideways changes the question instead of scrolling the table.
// A ref callback with a cleanup (React 19): stable, so it's attached once.
// Its own module so the Bailey & Love explanation can use it without pulling
// in the Markdown libraries.
export function keepTouches(el: HTMLDivElement | null) {
  if (!el) return
  const keep = (e: TouchEvent) => {
    if (el.scrollWidth > el.clientWidth) e.stopPropagation()
  }
  const events = ["touchstart", "touchmove", "touchend"] as const
  events.forEach(type => el.addEventListener(type, keep, { passive: true }))
  return () => events.forEach(type => el.removeEventListener(type, keep))
}
