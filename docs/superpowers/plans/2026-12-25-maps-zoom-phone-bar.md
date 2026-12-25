# Maps Zoom and Phone Bar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the hospital map follow the finger 1:1 and zoom where you point, and move its controls into a bar above the map on phones.

**Architecture:** Panzoom is attached to the root `<svg>` (treated like an HTML element, so its units are screen pixels) and becomes the only transform. `RoutePanel` is one component with responsive classes: a bar in the page flow below `md`, the corner box from `md` up.

**Tech Stack:** Next.js 16, React 19, `@panzoom/panzoom` 4.6.1, Tailwind v4.

**Spec:** `docs/superpowers/specs/2026-12-25-maps-zoom-phone-bar-design.md`

## Global Constraints

- No new dependencies. No changes to routes, wards or map artwork beyond the two small fixes.
- Desktop (from `md`, 768px) keeps the corner box exactly as it is.
- The project has no test suite: checks are a Playwright script kept in the session scratchpad, run against `npm run build && npx next start -p 3100`, never `next dev`.
- Lint stays at 16 errors, 2 warnings or fewer.
- No commits unless the user asks. Delete `.playwright-mcp/` afterwards.

## Review Focus

- Rotating the phone or resizing with a route picked: the route is framed again, not left off-screen. (Task 1)
- Dragging from blank space around the map: it still moves. (Task 1)
- Picking a second ward after panning and zooming: one red line, correctly framed. (Task 1)
- Double-tapping with a finger, not just a mouse: zooms in. (Task 1)
- A narrow 320px phone: menu and Reset stay on one row with no sideways scroll. (Task 2)

---

### Task 1: One transform for the map

**Files:**
- Modify: `app/Maps/Map.tsx`
- Test: `<scratchpad>/maps-check.js` (Playwright, not in the repo)

**Interfaces:**
- Produces: `#hospital-map` carries the only transform; `#map-content` has none. `#viewport` is the clipping parent. `RoutePanel`'s props are unchanged.

- [ ] **Step 1: Write the check script.** At 390×780 and 1366×768, measuring with `#map-content`'s `getScreenCTM()`:

```js
near(dragBy(100, 0), 100, 2)                 // on load, after a route, and starting on blank space
near(pointUnderCursor.after, pointUnderCursor.before, 2)  // map units, after 5 wheel steps in
near(pointUnderPinch.after, pointUnderPinch.before, 5)    // two touch pointers moving apart
scaleAfterDoubleTap > scaleBefore            // mouse dblclick and a touch double-tap
// for all 50 wards: route box grown by 26 units (the clock tower) lies inside #viewport's rect
// after pan + zoom + a second ward: '#map-content > path[stroke=red]' count === 1, still framed
// after resizing 390x780 -> 780x390 with Eye-1 picked: still framed
// after Reset View: transform is back to the opening one, no red path, menu shows "Select a Route..."
```

- [ ] **Step 2: Run it on the current build.** Expected: FAIL (drag 23 and 43, zoom drift, double-click zooms out).

- [ ] **Step 3: Rework `Map.tsx`.**
  - `Panzoom(svgRef.current, …)` with `canvas: true` (drags start anywhere in `#viewport`), keeping `maxScale: 50`, `minScale: 0.5`, `step: 0.2`, `duration: 400`, `easing`. Remove the hand-added `pointerdown` listener: Panzoom binds its own.
  - Wheel → `zoomWithWheel`, and `dblclick` → `zoomToPoint(getScale() * 2, event)`, both on the viewport div.
  - Remove the transform and transition classes from the `<svg>` and the transform classes from the `<g>`; a CSS transition would lag behind the finger.
  - `focusOnPath(path: SVGPathElement): void` replaces the old maths. With `unit = min(svg.clientWidth / 1691.6931, svg.clientHeight / 1635.8258)`:

```ts
const MARGIN = 70 // map units each side; the clock tower reaches 26 past the route's start
const scale = Math.min(width / ((bbox.width + 2 * MARGIN) * unit), height / ((bbox.height + 2 * MARGIN) * unit), 2.8)
// Panzoom writes scale() before translate(), so x and y are unscaled pixels from the centre
panzoom.zoom(scale); panzoom.pan((viewBoxCentreX - bboxCentreX) * unit, (viewBoxCentreY - bboxCentreY) * unit)
```

  - A `ResizeObserver` on the viewport div reframes the current route, or resets when there is none.
  - `resetView` uses `panzoom.reset()` only.

- [ ] **Step 4: Build and run the checks.** Expected: all pass at both sizes. Screenshot the map at scale 6 and confirm the labels are sharp.

### Task 2: Phone bar and small fixes

**Files:**
- Modify: `app/Maps/RoutePanel.tsx`, `app/Maps/Map.tsx` (outer layout), `app/Maps/routes.ts:60`, `app/Maps/HospitalMapSVG.tsx` ("University Entrance" path), `app/_Homepage/films/MapsFilm.tsx`, `CLAUDE.md` (Maps section)
- Test: `<scratchpad>/maps-check.js`

**Interfaces:**
- Consumes: Task 1's `#viewport` and `focusOnPath`, which measure the real map area, so the bar needs no special case.

- [ ] **Step 1: Add the checks.**

```js
// 320x640 and 390x780: menu and Reset share a row; the panel's bottom <= #viewport's top;
//   #viewport's bottom <= innerHeight; document.scrollingElement.scrollWidth <= innerWidth
// 1366x768: the panel's rect is the same as before the change
// the menu lists "Rehabilitation Center" and not "Rehabiliation Center"
// computed fill of [aria-label="University Entrance"] differs between light and dark theme
```

- [ ] **Step 2: Run them.** Expected: FAIL on the phone bar, spelling and fill.

- [ ] **Step 3: Implement.**
  - `Map.tsx`: the outer div is a flex column of height `calc(100svh - 68px)`; the viewport div is `flex-1 min-h-0`.
  - `RoutePanel`: below `md`, `relative`, full width, square corners, no shadow or ring, a bottom border, with the menu on the left (`flex-1`) and Reset View on the right, as in mockup A. From `md` up, today's classes. DOM order stays as it is; use `flex-row-reverse`.
  - `routes.ts`: key `"Rehabilitation Center"`.
  - `HospitalMapSVG.tsx`: that label's `fill` and `stroke` become `var(--foreground)`.
  - `MapsFilm.tsx`: wrap each panel so the two overlap at the top of the stage on phones; the dropdown keeps reading its position from the panel.
  - `CLAUDE.md`: the Maps section says Panzoom sits on the root `<svg>` and why, and describes the phone bar.

- [ ] **Step 4: Verify.** `npm run build`, `npm run lint` (16 errors, 2 warnings at most), all checks from both tasks. Screenshot `/Maps` at 390px in both themes against mockup A, and the homepage Maps film at 390px and 1366px at about 5.5s, 7.9s and 12s: the pointer lands on the menu, then on "OT-Complex", and the controls don't overlap each other.
