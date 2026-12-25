import * as T from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { createCampus } from './campus';
import { routes } from './routes';

// A view is a point on the ground, a distance from it and two angles
type View = { x: number, z: number, distance: number, tilt: number, turn: number };

const WIDTH = 1691.6931, HEIGHT = 1635.8258; // the SVG's viewBox
const CLOCK_TOWER = { x: 1342.5, z: 1369 };
const FLAT = 0.001; // straight down, but not quite, so the camera keeps its "up"
const FOV = 32;
const PANEL = 250; // the route panel and its margin, from md up
// The campus leaves its top right corner empty, so the panel can sit over it
const CORNERS = [[0, 0], [740, 0], [1690, 651], [1690, 1636], [0, 1636]].map(([x, z]) => new T.Vector3(x, 0, z));

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const ease = (t: number) => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;

// Reads the M, H and V commands routes.ts is written in, and rounds the corners
const routeCurve = (d: string) => {
  const points: T.Vector3[] = [];
  let x = 0, y = 0;
  for (const [, command, numbers] of d.matchAll(/([MHVhv])([^MHVhv]*)/g)) {
    const [a, b] = numbers.trim().split(/[\s,]+/).map(Number);
    if (command === 'M') [x, y] = [a, b];
    else if (command === 'H') x = a;
    else if (command === 'h') x += a;
    else if (command === 'V') y = a;
    else y += a;
    points.push(new T.Vector3(x, 6, y));
  }
  const curve = new T.CurvePath<T.Vector3>();
  let from = points[0];
  points.slice(1).forEach((corner, i) => {
    const before = points[i], after = points[i + 2];
    if (!after) return curve.add(new T.LineCurve3(from, corner));
    const toBefore = corner.distanceTo(before), toAfter = corner.distanceTo(after);
    const radius = Math.min(16, toBefore / 2, toAfter / 2);
    const start = corner.clone().lerp(before, radius / toBefore), end = corner.clone().lerp(after, radius / toAfter);
    if (from.distanceTo(start) > 0.01) curve.add(new T.LineCurve3(from, start));
    curve.add(new T.QuadraticBezierCurve3(start, corner, end));
    from = end;
  });
  return curve;
};

const createPin = (text: string, fontFamily: string) => {
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d')!;
  const font = `600 44px ${fontFamily}`;
  g.font = font;
  const width = canvas.width = Math.ceil(g.measureText(text).width + 56);
  canvas.height = 112;
  g.font = font;
  g.fillStyle = '#e81224';
  g.beginPath();
  g.roundRect(0, 0, width, 82, 20);
  g.fill();
  g.beginPath();
  g.moveTo(width / 2 - 18, 80);
  g.lineTo(width / 2 + 18, 80);
  g.lineTo(width / 2, 112);
  g.fill();
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, width / 2, 43);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const pin = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, sizeAttenuation: false }));
  pin.center.set(0.5, 0);
  pin.renderOrder = 20;
  return { pin, ratio: width / 112 };
};

// Throws when the browser has no WebGL; the flat map is then shown instead
export const createScene = (host: HTMLElement, svg: SVGSVGElement) => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fontFamily = getComputedStyle(svg).fontFamily;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false; // only while the buildings change height

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, 1, 20, 20000);
  const { root, materials, buildings } = createCampus(svg);
  const sky = new T.HemisphereLight('#ffffff', '#c8d6da');
  const sun = new T.DirectionalLight('#fff4e2');
  sun.position.set(-100, 1500, 2318);
  sun.target.position.set(WIDTH / 2, 0, HEIGHT / 2);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -1250, right: 1250, top: 1150, bottom: -1150, near: 100, far: 4000 });
  sun.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 2048 : 4096);
  sun.shadow.normalBias = 2;
  scene.add(root, sky, sun, sun.target);

  let dirty = true;
  const paint = () => {
    const dark = document.documentElement.classList.contains('dark');
    materials.paint(dark);
    sky.intensity = sun.intensity = dark ? 1.5 : 2.1;
    dirty = true;
  };

  // ---- Camera ----
  const controls = new MapControls(camera, canvas);
  controls.enableDamping = !calm;
  controls.dampingFactor = 0.12;
  controls.zoomToCursor = true;
  controls.maxPolarAngle = 1.3;
  controls.minDistance = 120;
  controls.maxDistance = 9000;

  let flat = false;
  const view: View = { x: WIDTH / 2, z: HEIGHT / 2, distance: 3000, tilt: FLAT, turn: 0 };
  let move: { from: View, to: View, start: number, ms: number } | null = null;
  // What the camera was last asked to fit, until the visitor moves it; refitted when the map's area changes size
  let fitted: (() => View) | null = null;

  const place = (target: T.Camera, { x, z, distance, tilt, turn }: View) => {
    const out = distance * Math.sin(tilt);
    target.position.set(x + out * Math.sin(turn), distance * Math.cos(tilt), z + out * Math.cos(turn));
    target.lookAt(x, 0, z);
    target.updateMatrixWorld();
  };
  const currentView = (): View => {
    const offset = camera.position.clone().sub(controls.target);
    const distance = offset.length();
    return { x: controls.target.x, z: controls.target.z, distance, tilt: Math.max(FLAT, Math.acos(clamp(offset.y / distance))), turn: Math.atan2(offset.x, offset.z) };
  };
  const groundAt = (from: T.Camera, x: number, y: number) => {
    const ray = new T.Vector3(x, y, 0.5).unproject(from).sub(from.position);
    return from.position.clone().addScaledVector(ray, -from.position.y / ray.y);
  };

  // The closest view that keeps every point on screen; `beside` keeps them clear of the route panel
  const fit = (points: T.Vector3[], tilt: number, beside: boolean): View => {
    const probe = camera.clone();
    const center = new T.Box3().setFromPoints(points).getCenter(new T.Vector3());
    const result: View = { x: center.x, z: center.z, distance: 0, tilt, turn: 0 };
    const wide = innerWidth >= 768;
    const right = beside && wide ? 1 - 2 * PANEL / host.clientWidth : 0.9;
    const width = beside && !wide ? 1.45 : right + 0.9; // on phones, room for the pin's name
    const box = new T.Box2();
    const measure = () => {
      place(probe, result);
      box.setFromPoints(points.map(point => {
        const { x, y } = point.clone().project(probe);
        return new T.Vector2(x, y);
      }));
    };
    for (let pass = 0; pass < 6; pass++) {
      let near = 300, far = controls.maxDistance;
      for (let i = 0; i < 18; i++) {
        result.distance = (near + far) / 2;
        measure();
        if (box.max.x - box.min.x < width && box.max.y - box.min.y < 1.68) far = result.distance;
        else near = result.distance;
      }
      const middle = box.getCenter(new T.Vector2());
      const wanted = groundAt(probe, middle.x - (right - 0.9) / 2, middle.y), now = groundAt(probe, 0, 0);
      result.x += wanted.x - now.x;
      result.z += wanted.z - now.z;
    }
    return result;
  };

  // Hands the camera from an animation to the visitor
  const settle = () => {
    move = null;
    controls.enabled = true;
    controls.enableRotate = !flat;
    controls.target.set(view.x, 0, view.z);
    // One undamped update, so what's left of an old drag doesn't carry on
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = !calm;
  };
  const go = (to: View, ms = 1100) => {
    const from = move ? { ...view } : currentView();
    // The short way round
    const turn = from.turn + Math.atan2(Math.sin(to.turn - from.turn), Math.cos(to.turn - from.turn));
    controls.enabled = false;
    move = { from, to: { ...to, turn }, start: performance.now(), ms: calm ? 1 : ms };
  };
  const goFit = (next: () => View, ms?: number) => {
    fitted = next;
    go(next(), ms);
  };
  const nudge = (change: (view: View) => void) => {
    const next = { ...(move ? move.to : currentView()) };
    change(next);
    next.distance = clamp(next.distance, 200, controls.maxDistance);
    fitted = null;
    go(next, 350);
  };

  // ---- Flat map to standing buildings ----
  let rise: { from: number, to: number, start: number, ms: number } | null = null;
  let risen = 0;
  const setRisen = (amount: number) => {
    risen = amount;
    for (const { group, x, z } of buildings) {
      // A wave outwards from the clock tower
      const wait = Math.hypot(x - CLOCK_TOWER.x, z - CLOCK_TOWER.z) / 1900;
      group.scale.y = Math.max(0.02, 1 - (1 - clamp(amount * 1.9 - wait)) ** 3);
    }
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
  };
  const stand = (up: boolean, ms: number) => {
    rise = { from: risen, to: up ? 1 : 0, start: performance.now(), ms: calm ? 1 : ms };
  };

  // ---- Route ----
  const walker = new T.Group();
  const dot = new T.Mesh(new T.SphereGeometry(7, 24, 16), new T.MeshBasicMaterial({ color: '#fff', transparent: true }));
  const ring = new T.Mesh(new T.SphereGeometry(9.5, 24, 16), new T.MeshBasicMaterial({ color: '#a10d18', side: T.BackSide, transparent: true }));
  dot.renderOrder = 12;
  ring.renderOrder = 11;
  walker.add(ring, dot);
  walker.visible = false;
  scene.add(walker);

  const fitRoute = (corners: T.Vector3[]) => fit(corners, flat ? FLAT : 0.72, true);
  const createRoute = (name: string) => {
    const curve = routeCurve(routes[name]);
    const length = curve.getLength();
    const segments = Math.round(length / 4);
    const points = curve.getSpacedPoints(60);
    const end = points.at(-1)!;
    const corners = [...points, end.clone().setY(90)]; // the pin stands above the end
    // At least 4 screen pixels wide when the whole route is in view, which on a phone takes a thicker line
    const unitsPerPixel = 2 * fitRoute(corners).distance * Math.tan(FOV * Math.PI / 360) / host.clientHeight;
    const radius = clamp(2 * unitsPerPixel, 3.6, 8);
    walker.scale.setScalar(radius / 3.6);
    const tube = new T.TubeGeometry(curve, segments, radius, 8);
    tube.setDrawRange(0, 0);
    const behind = new T.Mesh(tube, materials.routeBehind);
    behind.renderOrder = 10;
    const { pin, ratio } = createPin(name, fontFamily);
    pin.position.copy(end);
    pin.visible = false;
    const group = new T.Group();
    group.add(new T.Mesh(tube, materials.route), behind, pin);
    return {
      name, curve, length, segments, tube, pin, ratio, group, corners,
      start: performance.now() + (calm ? -1e5 : 500),
      ms: clamp(length / 700, 1.2, 2.8) * 1000,
    };
  };
  let route: ReturnType<typeof createRoute> | null = null;

  const sizePin = () => {
    if (!route) return;
    const height = 46 / host.clientHeight * 2 * Math.tan(FOV * Math.PI / 360);
    route.pin.scale.set(height * route.ratio, height, 1);
  };
  const clearRoute = () => {
    if (!route) return;
    scene.remove(route.group);
    route.tube.dispose();
    route.pin.material.map?.dispose();
    route.pin.material.dispose();
    route = null;
    walker.visible = false;
    dirty = true;
  };
  const showAll = (ms?: number) => goFit(() => fit(CORNERS, flat ? FLAT : 0.78, false), ms);
  const showRoute = (corners: T.Vector3[], ms?: number) => goFit(() => fitRoute(corners), ms);

  const drawRoute = (now: number) => {
    if (!route) return;
    const drawn = clamp((now - route.start) / route.ms);
    const since = now - route.start - route.ms;
    const amount = ease(drawn);
    route.tube.setDrawRange(0, Math.floor(amount * route.segments) * 48);
    route.pin.visible = drawn === 1;
    route.pin.position.y = 14 + (calm ? 0 : 36 * Math.max(0, 1 - since / 350) ** 2);
    // Leads the line as it's drawn, then keeps walking the way
    const at = drawn < 1 ? amount : calm ? 1 : since / (route.length * 5) % 1;
    walker.visible = drawn > 0;
    walker.position.copy(route.curve.getPointAt(at)).setY(9);
    if (!calm || drawn < 1) dirty = true;
  };

  // ---- Loop ----
  const tick = (now: number) => {
    if (rise) {
      const t = clamp((now - rise.start) / rise.ms);
      setRisen(rise.from + (rise.to - rise.from) * t);
      if (t === 1) rise = null;
    }
    drawRoute(now);
    if (move) {
      const { from, to } = move;
      const t = clamp((now - move.start) / move.ms), k = ease(t);
      for (const key of ['x', 'z', 'tilt', 'turn'] as const) view[key] = from[key] + (to[key] - from[key]) * k;
      view.distance = from.distance * (to.distance / from.distance) ** k;
      place(camera, view);
      dirty = true;
      if (t === 1) settle();
    } else controls.update();
    if (dirty) {
      dirty = false;
      renderer.render(scene, camera);
    }
  };

  // ---- Events ----
  const takeOver = () => {
    fitted = null;
    if (move) settle();
  };
  // Two quick clicks rather than `dblclick`, which some phones never send
  let last = { time: -Infinity, x: 0, y: 0 };
  const handleClick = (e: MouseEvent) => {
    const double = e.timeStamp - last.time < 350 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30;
    last = { time: double ? -Infinity : e.timeStamp, x: e.clientX, y: e.clientY };
    if (!double) return;
    const box = canvas.getBoundingClientRect();
    const spot = groundAt(camera, (e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2);
    nudge(next => {
      next.x = (next.x + spot.x) / 2;
      next.z = (next.z + spot.z) / 2;
      next.distance /= 2;
    });
  };
  const handleRestored = () => {
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
  };
  controls.addEventListener('change', () => { dirty = true; });
  // Capture, so the camera is free before the controls see the same event
  canvas.addEventListener('pointerdown', takeOver, { capture: true });
  canvas.addEventListener('wheel', takeOver, { capture: true, passive: true });
  canvas.addEventListener('click', handleClick);
  canvas.addEventListener('webglcontextrestored', handleRestored);

  let size = '';
  const resize = () => {
    const { clientWidth, clientHeight } = host;
    if (!clientWidth || !clientHeight || size === `${clientWidth}x${clientHeight}`) return;
    size = `${clientWidth}x${clientHeight}`;
    renderer.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    sizePin();
    if (fitted) go(fitted(), 300);
    // Now, not on the next frame: resizing a canvas blanks it
    renderer.render(scene, camera);
  };

  host.append(canvas);
  paint();
  resize();
  // Opens already tilted, and the buildings rise into it
  fitted = () => fit(CORNERS, flat ? FLAT : 0.78, false);
  Object.assign(view, fitted());
  place(camera, view);
  settle();
  setRisen(0);
  stand(true, 1400);
  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  const theme = new MutationObserver(paint);
  theme.observe(document.documentElement, { attributeFilter: ['class'] });
  renderer.setAnimationLoop(tick);

  const reset = () => {
    clearRoute();
    showAll();
  };
  return {
    reset,
    setRoute: (name: string) => {
      if (name === (route?.name ?? '')) return;
      if (!name) return reset();
      clearRoute();
      route = createRoute(name);
      scene.add(route.group);
      sizePin();
      showRoute(route.corners);
    },
    setFlat: (next: boolean) => {
      flat = next;
      stand(!flat, 1200);
      if (route) showRoute(route.corners, 1200);
      else showAll(1200);
    },
    turn: (quarters: number) => nudge(next => { next.turn += quarters * Math.PI / 2; }),
    zoom: (factor: number) => nudge(next => { next.distance /= factor; }),
    dispose: () => {
      sizes.disconnect();
      theme.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // browsers allow only a few live WebGL contexts
      canvas.remove();
    },
  };
};

export type MapScene = ReturnType<typeof createScene>;
