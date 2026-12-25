import * as T from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { mapLabels, MapLabel } from './labels';

// The 3D campus, read from the flat map's own SVG so there's one drawing to maintain.
// The map's x and y become x and z; heights are y.

const FLOOR = 15;
const DEFAULT_FLOORS = 2;
const LINE = 1.2;
const TEXT_SCALE = 7;

type Point = { x: number, y: number };

// Set back a touch, so the outlines drawn along their edges aren't half buried in them
const lambert = (options: T.MeshLambertMaterialParameters = {}) =>
  new T.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...options });

const canvasTexture = (width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  draw(canvas.getContext('2d')!);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

const LIGHT = {
  roof: '#61e6eb', trim: '#f4fbfc', grass: '#8fd694', leaf: '#4fae63', trunk: '#8a6a48', gold: '#e2a72e',
  edge: '#17616a', university: '#fac5f3', outsideText: '#020618', route: '#e81224',
  wall: '#d9f3f5', window: '#5fa9b6', ledge: '#a9d5da',
};
const DARK: typeof LIGHT = {
  roof: '#2fa9b8', trim: '#cfe9ee', grass: '#2f7d4f', leaf: '#3f9a5f', trunk: '#6b5138', gold: '#e9b949',
  edge: '#04262d', university: '#7c4a78', outsideText: '#f8fafc', route: '#ff4b4b',
  wall: '#23606c', window: '#ffd98a', ledge: '#123f49',
};

const createMaterials = () => {
  // One tile is one window on one floor
  const tile = canvasTexture(64, 64, () => { });
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.repeat.set(1 / 13, 1 / FLOOR);
  tile.offset.y = -1 / FLOOR;

  const materials = {
    roof: lambert(), trim: lambert(), grass: lambert(), leaf: lambert({ flatShading: true }), trunk: lambert(), gold: lambert(),
    edge: new T.LineBasicMaterial(),
    university: lambert(),
    outsideText: new T.MeshBasicMaterial(),
    route: new T.MeshBasicMaterial(),
  };
  const wall = lambert({ map: tile });
  const shadow = new T.ShadowMaterial();
  // What a building hides still shows through it, faintly
  const routeBehind = new T.MeshBasicMaterial({ transparent: true, opacity: 0.32, depthTest: false });
  const entranceBehind = new T.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthTest: false });

  const paint = (dark: boolean) => {
    const colors = dark ? DARK : LIGHT;
    for (const key of Object.keys(materials) as (keyof typeof materials)[]) materials[key].color.set(colors[key]);
    routeBehind.color.set(colors.route);
    entranceBehind.color.set(colors.outsideText);
    shadow.color.set(dark ? '#000' : '#1d3a44');
    shadow.opacity = dark ? 0.5 : 0.22;
    const g = (tile.image as HTMLCanvasElement).getContext('2d')!;
    g.fillStyle = colors.wall;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = colors.window;
    g.fillRect(17, 18, 30, 28);
    g.fillStyle = colors.ledge;
    g.fillRect(0, 60, 64, 4);
    tile.needsUpdate = true;
  };

  return { ...materials, wall, shadow, routeBehind, entranceBehind, paint };
};
type Materials = ReturnType<typeof createMaterials>;

const toShape = (points: Point[]) => new T.Shape(points.map(({ x, y }) => new T.Vector2(x, -y)));

const bounds = (points: Point[]) => {
  const box = new T.Box2().setFromPoints(points.map(({ x, y }) => new T.Vector2(x, y)));
  const { x: width, y: depth } = box.getSize(new T.Vector2());
  const { x, y: z } = box.getCenter(new T.Vector2());
  return { left: box.min.x, right: box.max.x, back: box.min.y, width, depth, x, z };
};

const isInside = (points: Point[], x: number, y: number) => {
  let inside = false;
  points.forEach((a, i) => {
    const b = points.at(i - 1)!;
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  });
  return inside;
};

const area = (points: Point[]) => Math.abs(T.ShapeUtils.area(points.map(({ x, y }) => new T.Vector2(x, y))));

// "Ground floor: … 2nd floor: …" is a building of three floors
const floorsNamed = (text: string) =>
  /floor/.test(text) ? Math.max(0, ...Array.from(text.matchAll(/(\d)(?:st|nd|rd|th)(?=[^\n:]*floor)/g), m => +m[1])) + 1 : 0;

const createLabel = ({ x, y, size, text, start, turn, outside }: MapLabel, fontFamily: string, materials: Materials) => {
  const lines = text.split('\n');
  const height = (line: string) => (line ? LINE : LINE / 2) * size;
  const font = `${size * TEXT_SCALE}px ${fontFamily}`;
  const measure = document.createElement('canvas').getContext('2d')!;
  measure.font = font;
  const width = Math.max(...lines.map(line => measure.measureText(line).width)) / TEXT_SCALE + 4;
  const depth = lines.reduce((sum, line) => sum + height(line), 0) + 4;

  const texture = canvasTexture(width * TEXT_SCALE, depth * TEXT_SCALE, g => {
    g.scale(TEXT_SCALE, TEXT_SCALE);
    g.font = `${size}px ${fontFamily}`;
    g.fillStyle = outside ? '#fff' : '#0b1f24';
    g.textBaseline = 'middle';
    g.textAlign = start ? 'left' : 'center';
    let top = 2;
    for (const line of lines) {
      g.fillText(line, start ? 2 : width / 2, top + height(line) / 2);
      top += height(line);
    }
  });
  const material = outside ? materials.outsideText : new T.MeshBasicMaterial();
  Object.assign(material, { map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });

  const label = new T.Mesh(new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), material);
  label.position.set(start ? x + width / 2 - 2 : x, 1, y);
  if (turn) label.rotation.y = Math.PI / 2;
  label.renderOrder = 2;
  return label;
};

const solid = (geometry: T.BufferGeometry, material: T.Material | T.Material[], x = 0, y = 0, z = 0) => {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

const addMasjid = (group: T.Group, points: Point[], height: number, m: Materials) => {
  const { left, right, back, width, depth, x } = bounds(points);
  const radius = Math.min(width, depth) * 0.17;
  const z = back + radius * 1.5;
  group.add(
    solid(new T.CylinderGeometry(radius, radius, 5, 32), m.trim, x, height + 2.5, z),
    solid(new T.SphereGeometry(radius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.gold, x, height + 5, z),
  );
  for (const side of [left + 8, right - 8]) group.add(
    solid(new T.CylinderGeometry(3, 3.6, 52, 16), m.trim, side, height + 26, back + 8),
    solid(new T.ConeGeometry(4.4, 11, 16), m.gold, side, height + 57, back + 8),
  );
};

const addClockTower = (group: T.Group, points: Point[], height: number, m: Materials) => {
  const { x, z } = bounds(points);
  const top = height + 80;
  group.add(
    solid(new T.BoxGeometry(20, 80, 20), m.trim, x, height + 40, z),
    solid(new T.BoxGeometry(24, 4, 24), m.gold, x, top, z),
    solid(new T.ConeGeometry(16, 22, 4).rotateY(Math.PI / 4), m.roof, x, top + 13, z),
  );
  const face = new T.MeshBasicMaterial({
    map: canvasTexture(128, 128, g => {
      g.fillStyle = '#fff';
      g.strokeStyle = '#0b1f24';
      g.lineWidth = 9;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(64, 64, 57, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(40, 50);
      g.lineTo(64, 64);
      g.lineTo(98, 44);
      g.stroke();
    }),
  });
  for (const angle of [0, 1, 2, 3].map(i => i * Math.PI / 2)) {
    const clock = new T.Mesh(new T.CircleGeometry(8, 32), face);
    clock.position.set(x + Math.sin(angle) * 10.2, top - 14, z + Math.cos(angle) * 10.2);
    clock.rotation.y = angle;
    group.add(clock);
  }
};

const addTrees = (group: T.Group, points: Point[], label: MapLabel, height: number, m: Materials) => {
  const { left, back, width, depth } = bounds(points);
  // Seeded, so the trees stand in the same places on every visit
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let planted = 0;
  for (let i = 0; i < 300 && planted < 16; i++) {
    const x = left + random() * width, z = back + random() * depth, r = 5 + random() * 4;
    const fits = [[r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => isInside(points, x + dx, z + dz));
    if (!fits || Math.abs(x - label.x) < 42 && Math.abs(z - label.y) < 24) continue;
    planted++;
    group.add(
      solid(new T.CylinderGeometry(1.2, 1.6, 9, 6), m.trunk, x, height + 4, z),
      solid(new T.IcosahedronGeometry(r, 1), m.leaf, x, height + 7 + r * 0.7, z),
    );
  }
};

const flatMesh = (shapes: T.Shape | T.Shape[], material: T.Material, y: number) => {
  const mesh = new T.Mesh(new T.ShapeGeometry(shapes).rotateX(-Math.PI / 2), material);
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return mesh;
};

// The dotted arrow from the university entrance to the clock tower
const entranceArrow = ([from, to]: Point[]) => {
  const { x } = from;
  const [top, bottom] = [from.y, to.y].sort((a, b) => a - b);
  const rect = (y: number, h: number) => toShape([{ x: x - 1.2, y }, { x: x + 1.2, y }, { x: x + 1.2, y: y + h }, { x: x - 1.2, y: y + h }]);
  const dashes = Array.from({ length: Math.floor((bottom - top - 8) / 7) }, (_, i) => rect(top + 9 + i * 7, 4));
  return [toShape([{ x, y: top }, { x: x + 6, y: top + 9 }, { x: x - 6, y: top + 9 }]), ...dashes];
};

export const createCampus = (svg: SVGSVGElement) => {
  const materials = createMaterials();
  const root = new T.Group();
  const fontFamily = getComputedStyle(svg).fontFamily;

  const outlines: Point[][] = [];
  for (const path of new SVGLoader().parse(new XMLSerializer().serializeToString(svg)).paths) {
    const fill = `#${path.color.getHexString()}`;
    for (const sub of path.subPaths) {
      const points = sub.getPoints(24).filter((p, i, all) => !p.equals(all.at(i - 1)!));
      if (fill === '#fac5f3') root.add(flatMesh(toShape(points), materials.university, 0.5));
      else if (fill === '#61e6eb') outlines.push(points);
      else if (fill === '#1a1a1a') {
        const arrow = entranceArrow(points);
        const behind = flatMesh(arrow, materials.entranceBehind, 1);
        behind.renderOrder = 3;
        root.add(behind);
      }
    }
  }
  root.add(flatMesh(toShape([{ x: -3000, y: -3000 }, { x: 5000, y: -3000 }, { x: 5000, y: 5000 }, { x: -3000, y: 5000 }]), materials.shadow, 0));

  // A name belongs to the smallest shape around it (UBL bank stands inside the Admin block)
  const labelsOf = outlines.map((): MapLabel[] => []);
  const loose: MapLabel[] = [];
  for (const label of mapLabels) {
    const x = label.start ? label.x + 1 : label.x;
    const around = label.outside ? [] : outlines.flatMap((points, i) => isInside(points, x, label.y) ? [i] : []);
    if (around.length) labelsOf[around.reduce((a, b) => area(outlines[b]) < area(outlines[a]) ? b : a)].push(label);
    else loose.push(label);
  }
  root.add(...loose.map(label => createLabel(label, fontFamily, materials)));

  const buildings = outlines.map((points, i) => {
    const labels = labelsOf[i];
    const kind = labels.find(label => label.kind)?.kind;
    const floors = labels.find(label => label.floors)?.floors
      || Math.max(0, ...labels.map(label => floorsNamed(label.text)))
      || (kind ? 1 : DEFAULT_FLOORS);
    // The sliver per building stops touching roofs from flickering
    const height = (kind === 'garden' ? 3 : kind === 'roundabout' ? 4 : floors * FLOOR) + i * 0.02;

    const group = new T.Group();
    const geometry = new T.ExtrudeGeometry(toShape(points), { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2);
    const low = kind === 'garden' || kind === 'roundabout';
    group.add(
      solid(geometry, [kind === 'garden' ? materials.grass : materials.roof, low ? materials.trim : materials.wall]),
      new T.LineSegments(new T.EdgesGeometry(geometry, 30), materials.edge),
    );
    if (kind === 'masjid') addMasjid(group, points, height, materials);
    if (kind === 'clock tower') addClockTower(group, points, height, materials);
    if (kind === 'garden') addTrees(group, points, labels[0], height, materials);

    for (const label of labels) {
      // The tower stands where its name would be, so that goes on the ground beside it, in one line
      // far enough back that the Admin block doesn't hide it
      if (kind === 'clock tower') {
        const { right, z } = bounds(points);
        root.add(createLabel({ ...label, text: label.text.replace('\n', ' '), x: right + 6, y: z - 10, start: true }, fontFamily, materials));
        continue;
      }
      const mesh = createLabel(label, fontFamily, materials);
      mesh.position.y = height + 0.4;
      if (kind === 'masjid') mesh.position.z += bounds(points).depth * 0.17; // clear of the dome
      group.add(mesh);
    }
    group.position.y = 0.6; // above the university's ground even when flattened
    root.add(group);
    const { x, z } = bounds(points);
    return { group, x, z };
  });

  return { root, materials, buildings };
};
