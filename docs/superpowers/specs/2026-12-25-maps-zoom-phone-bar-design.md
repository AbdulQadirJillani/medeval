# Maps: dragging, zooming and the phone bar

## Why

Measured on the production build (2026-12-25): dragging 100px moves the map 23px on a 390px phone and
43px on a 1366px desktop, wheel zoom drifts away from the cursor, and double-click zooms out. On phones
the controls box covers the top-right of the map.

## Goals

1. The map follows the finger or mouse 1:1 at any zoom, before and after picking a route.
2. Wheel, pinch and double-tap/double-click zoom in on the point under the pointer.
3. Below `md`, the ward menu and Reset View share one row under the header (mockup A). The map starts
   below it, so nothing is covered. From `md` up the corner box stays.
4. A picked route is centred in the visible map with enough margin that the clock tower isn't cut off.
5. "University Entrance" is readable in dark mode, and "Rehabiliation Center" is spelled correctly.

## Not doing

Floor info and menu search (offered 2026-12-25, declined). Ward links and turning the drawn labels into
real text (mentioned, not decided). Zoom buttons. New places or routes.

## Approaches

The bug: Panzoom moves the `<g>` inside the SVG, treating one map unit as one screen pixel, while
`focusOnPath` scales the outer `<svg>` separately, so there are two transforms that don't know about
each other.

- **Chosen: attach Panzoom to the `<svg>` itself.** The library treats a root `<svg>` like an HTML
  element, so its numbers become screen pixels, and there is one transform instead of two. Least code.
- Keep the `<g>` and convert units on every event: works around the library in several places.
- Write our own viewBox pan/zoom: full control, but it replaces a working library.

This was Claude's call; the user picked the behaviour and the layout.

## Changes

- `app/Maps/Map.tsx`: Panzoom on `svgRef`; `focusOnPath` and `resetView` go through Panzoom only;
  double-click calls `zoomToPoint` inwards; the map's height leaves room for the bar on phones.
- `app/Maps/RoutePanel.tsx`: responsive classes for the bar below `md`.
- `app/Maps/routes.ts`: the spelling. `app/Maps/HospitalMapSVG.tsx`: the entrance label follows the
  theme's text colour.
- `app/_Homepage/films/MapsFilm.tsx` uses the real `RoutePanel`, so the homepage film shows the bar on
  phones too. Its pointer and dropdown positions need checking there, and adjusting if they're off.

## Checks

Build and lint (16 errors, 2 warnings before). Then on the production build at 390px and 1366px: a 100px
drag moves the map 100px before and after a route; the point under the cursor stays put when zooming;
pinch and double-tap with touch emulation; the whole route visible for all 50 wards; labels still sharp
when zoomed in; Reset; both themes; the homepage Maps film on a phone.
