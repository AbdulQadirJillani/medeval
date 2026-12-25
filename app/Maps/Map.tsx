'use client';

import React, { useEffect, useRef, useState } from 'react';
import Panzoom, { PanzoomObject } from '@panzoom/panzoom';
import RoutePanel from './RoutePanel';
import ViewControls from './ViewControls';
import { routes } from './routes';
import type { MapScene } from './scene';

interface HospitalMapProps {
  children?: React.ReactNode;
  showControls?: boolean;
}

// Map units kept clear around a route; the clock tower reaches 26 past its start
const MARGIN = 70;

// Screen pixels per map unit before zooming
const fit = (svg: SVGSVGElement) =>
  Math.min(svg.clientWidth / svg.viewBox.baseVal.width, svg.clientHeight / svg.viewBox.baseVal.height);

const focusOnPath = (panzoom: PanzoomObject, svg: SVGSVGElement, path: SVGPathElement) => {
  const { x, y, width, height } = path.getBBox();
  const viewBox = svg.viewBox.baseVal;
  const { clientWidth, clientHeight } = svg;
  const unit = fit(svg);

  panzoom.zoom(Math.min(
    clientWidth / ((width + 2 * MARGIN) * unit),
    clientHeight / ((height + 2 * MARGIN) * unit),
    2.8,
  ), { animate: true });
  panzoom.pan(
    (viewBox.x + viewBox.width / 2 - x - width / 2) * unit,
    (viewBox.y + viewBox.height / 2 - y - height / 2) * unit,
    { animate: true },
  );
};

// Opens in 3D. The flat SVG map is prerendered but hidden, and only shown where 3D can't start
// (no WebGL, or the download fails); there it works on its own.
const Map: React.FC<HospitalMapProps> = ({
  children,
  showControls = true
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const routeRef = useRef<SVGPathElement>(null);
  const panzoomRef = useRef<PanzoomObject | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [selectedRoute, setSelectedRoute] = useState<string>('');
  const [scene, setScene] = useState<MapScene | null>(null);
  const [flatOnly, setFlatOnly] = useState(false);

  useEffect(() => {
    let left = false;
    let created: MapScene | null = null;
    import('./scene').then(({ createScene }) => {
      if (left || !hostRef.current || !svgRef.current) return;
      created = createScene(hostRef.current, svgRef.current);
      setScene(created);
    }).catch(() => {
      if (!left) setFlatOnly(true);
    });
    return () => {
      left = true;
      created?.dispose();
    };
  }, []);

  useEffect(() => scene?.setRoute(selectedRoute), [scene, selectedRoute]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const svg = svgRef.current;
    if (!flatOnly || !viewport || !svg) return;

    // On the root <svg>, not a <g>: Panzoom counts in screen pixels, and inside the SVG one unit isn't one pixel
    const panzoom = Panzoom(svg, {
      canvas: true, // drags can start on the blank space around the map
      maxScale: 50,
      minScale: 0.5,
      duration: 400,
      easing: 'ease-in-out',
    });
    panzoomRef.current = panzoom;

    // Panzoom adds `step` per 80px of pinch; this makes the size follow the distance between the fingers
    const handleTouch = ({ touches: [a, b] }: TouchEvent) => {
      if (b) panzoom.setOptions({ step: 80 * panzoom.getScale() / Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) });
    };
    const handleWheel = (e: WheelEvent) => panzoom.zoomWithWheel(e, { step: 0.2 });

    // Two quick clicks rather than `dblclick`, which some phones never send
    let last = { time: -Infinity, x: 0, y: 0 };
    const handleClick = (e: MouseEvent) => {
      const double = e.timeStamp - last.time < 350 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30;
      last = { time: double ? -Infinity : e.timeStamp, x: e.clientX, y: e.clientY };
      if (double) panzoom.zoomToPoint(panzoom.getScale() * 2, e);
    };

    viewport.addEventListener('touchstart', handleTouch, { passive: true });
    viewport.addEventListener('wheel', handleWheel, { passive: false });
    viewport.addEventListener('click', handleClick);

    return () => {
      viewport.removeEventListener('touchstart', handleTouch);
      viewport.removeEventListener('wheel', handleWheel);
      viewport.removeEventListener('click', handleClick);
      panzoom.destroy();
    };
  }, [flatOnly]);

  // Runs when a ward is picked, and again when the map's area changes size (rotating a phone)
  useEffect(() => {
    const viewport = viewportRef.current;
    const svg = svgRef.current;
    if (!flatOnly || !viewport || !svg) return;
    let unit = fit(svg);
    const observer = new ResizeObserver(() => {
      const panzoom = panzoomRef.current;
      if (!panzoom) return;
      const before = unit;
      unit = fit(svg);
      if (routeRef.current) return focusOnPath(panzoom, svg, routeRef.current);
      // No route: keep the same spot in the middle
      const { x, y } = panzoom.getPan();
      panzoom.pan(x * unit / before, y * unit / before, { animate: false });
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [flatOnly, selectedRoute]);

  const resetView = () => {
    setSelectedRoute('');
    if (scene) scene.reset();
    else panzoomRef.current?.reset();
  };

  return (
    <div className="relative flex flex-col w-full h-[calc(100svh-68px)]">
      {showControls && <RoutePanel value={selectedRoute} onChange={setSelectedRoute} onReset={resetView} />}
      <div id="viewport" ref={viewportRef} className="relative w-full flex-1 min-h-0 overflow-hidden touch-none">
        <svg
          id="hospital-map"
          viewBox="0 0 1691.6931 1635.8258"
          preserveAspectRatio="xMidYMid meet"
          width="100%"
          height="100%"
          xmlns="http://www.w3.org/2000/svg"
          ref={svgRef}
          // Hidden from sight only: the 3D map reads its shapes, and screen readers its names
          className={flatOnly ? undefined : "opacity-0"}
        >
          <g id="map-content">
            {children}
            {selectedRoute && (
              <path ref={routeRef} d={routes[selectedRoute]} stroke="red" strokeWidth={5} fill="none" opacity={0.8}>
                <animate attributeName="stroke-width" values="5;8;5" dur="2s" repeatCount="indefinite" />
              </path>
            )}
          </g>
        </svg>
        <div ref={hostRef} aria-hidden className="absolute inset-0" />
        {!scene && !flatOnly && (
          <p className="absolute inset-0 grid place-items-center text-muted-foreground">Loading the map…</p>
        )}
        {scene && showControls && <ViewControls scene={scene} />}
      </div>
    </div>
  );
};

export default Map;
