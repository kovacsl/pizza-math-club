import { armElbow, BOX_HALF, ease, mix, restHand, type deliveryLayout, type Point } from "./delivery-motion.ts";

type Area = { x: number; y: number; width: number; height: number };
type Layout = ReturnType<typeof deliveryLayout>;
type Rect = { left: number; right: number; top: number; bottom: number };
type Capsule = { a: Point; b: Point; radius: number };
export type Obstacle = Rect | Capsule;
type Cubic = { start: Point; c1: Point; c2: Point; end: Point };
export type FlightPath = { curves: Cubic[]; samples: { distance: number; curve: number; t: number }[]; length: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pad = (r: Rect, n: number): Rect => ({ left: r.left - n, right: r.right + n, top: r.top - n, bottom: r.bottom + n });
const contains = (r: Rect, p: Point) => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom;

function linkBounds(a: Point, b: Point, width: number): Capsule {
  return { a, b, radius: width };
}

export function sceneryObstacles(area: Area, layout: Layout, sweep = false): Obstacle[] {
  const center = area.x + area.width / 2;
  const s = layout.portrait ? 0.26 : 0.36 * layout.unit;
  const y = area.y + (layout.portrait ? 0 : 20 * layout.unit);
  const obstacles: Obstacle[] = [layout.bounds,
    { left: center - 430 * s, right: center + 430 * s, top: y + 232 * s, bottom: y + 636 * s },
    { left: area.x, right: area.x + area.width, top: area.y, bottom: area.y + 82 },
    { left: area.x, right: area.x + area.width, top: area.y + area.height - 55, bottom: area.y + area.height },
  ];
  for (let dock = 0; dock < 2; dock++) {
    const side = dock === 0 ? -1 : 1;
    const rest = restHand(layout, dock);
    const grab = { x: layout.box.x + side * BOX_HALF * layout.boxScale, y: layout.box.y };
    const steps = sweep ? 12 : 1;
    for (let step = 0; step < steps; step++) {
      const t = sweep ? step / (steps - 1) : 0;
      const hand = { x: mix(rest.x, grab.x, t), y: mix(rest.y, grab.y, t) - 22 * layout.unit * Math.sin(Math.PI * t) };
      const elbow = armElbow(layout.shoulders[dock], hand, side, layout.armScale);
      obstacles.push(linkBounds(layout.shoulders[dock], elbow, 24 * layout.armScale), linkBounds(elbow, hand, 21 * layout.armScale));
      if (sweep) {
        obstacles.push(linkBounds(hand, { x: hand.x + side * 30 * layout.armScale, y: hand.y }, 29 * layout.armScale));
        const boxScale = mix(layout.carryScale, layout.boxScale, t);
        const box = { x: hand.x - side * BOX_HALF * boxScale, y: hand.y };
        obstacles.push(pad({ left: box.x, right: box.x, top: box.y, bottom: box.y }, BOX_HALF * boxScale + 8));
      }
    }
  }
  return obstacles;
}

export function clearOfScenery(point: Point, radius: number, obstacles: Obstacle[]) {
  return obstacles.every(r => "a" in r ? segmentDistance(r.a, r.b, point) >= r.radius + radius : !contains(pad(r, radius), point));
}

/** Even rows below the pizza box, with a centered final row on portrait screens. */
export function gridUfos(area: Area, layout: Layout): Point[] {
  const columns = layout.portrait ? 3 : 5;
  const rows = Math.ceil(10 / columns);
  const radius = 58 * layout.shipScale;
  const top = layout.portrait ? Math.max(layout.bounds.bottom + 110 * layout.shipScale, area.y + area.height * 0.58)
    : layout.bounds.bottom + radius + 12;
  const bottom = area.y + area.height - 55 - radius;
  const spacing = Math.min((area.width - 2 * radius - 24) / (columns - 1), layout.portrait ? 160 : 210);
  return Array.from({ length: 10 }, (_, index) => {
    const row = Math.floor(index / columns);
    const count = Math.min(columns, 10 - row * columns);
    return {
      x: area.x + area.width / 2 + (index % columns - (count - 1) / 2) * spacing,
      y: mix(top, bottom, row / (rows - 1)),
    };
  });
}

export function exitPoint(area: Area, layout: Layout, dock: number): Point {
  return { x: dock === 0 ? area.x - 100 : area.x + area.width + 100, y: layout.docks[dock].y };
}

export const pathLength = (path: FlightPath) => path.length;

/** Distance fraction where the flight first enters the arm's swept area. */
export function safeApproachFraction(path: FlightPath, swept: Obstacle[], scale: number) {
  const steps = Math.max(100, Math.ceil(pathLength(path) / (3 * scale)));
  for (let step = 1; step <= steps; step++) {
    if (!clearOfScenery(pointOnPath(path, step / steps), 49 * scale, swept)) return (step - 1) / steps;
  }
  return 1;
}

function segmentHitsRect(a: Point, b: Point, r: Rect) {
  let lo = 0, hi = 1;
  for (const [start, delta, min, max] of [[a.x, b.x - a.x, r.left, r.right], [a.y, b.y - a.y, r.top, r.bottom]]) {
    if (Math.abs(delta) < 1e-8) { if (start <= min || start >= max) return false; }
    else {
      const t1 = (min - start) / delta, t2 = (max - start) / delta;
      lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
      if (lo >= hi) return false;
    }
  }
  return hi > 0 && lo < 1;
}

function segmentDistance(a: Point, b: Point, p: Point) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return distance(p, { x: a.x + dx * t, y: a.y + dy * t });
}

function segmentGap(a: Point, b: Point, c: Point, d: Point) {
  const dx = b.x - a.x, dy = b.y - a.y, ex = d.x - c.x, ey = d.y - c.y;
  const determinant = dx * ey - dy * ex;
  if (Math.abs(determinant) > 1e-8) {
    const t = ((c.x - a.x) * ey - (c.y - a.y) * ex) / determinant;
    const u = ((c.x - a.x) * dy - (c.y - a.y) * dx) / determinant;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return 0;
  }
  return Math.min(segmentDistance(a, b, c), segmentDistance(a, b, d), segmentDistance(c, d, a), segmentDistance(c, d, b));
}

/** Route around scenery, then round the route into tangent-continuous Bézier curves. */
export function flightPath(start: Point, end: Point, obstacles: Obstacle[], others: Point[], scale: number, area?: Area, bendRoom = 20 * scale): FlightPath | null {
  const radius = 49 * scale;
  const rectangles = obstacles.filter((r): r is Rect => !("a" in r)).map(r => pad(r, radius));
  const capsules = obstacles.filter((r): r is Capsule => "a" in r).map(r => ({ ...r, radius: r.radius + radius }));
  const clearance = 98 * scale;
  const clear = (a: Point, b: Point) => rectangles.every(r => !segmentHitsRect(a, b, r)) && capsules.every(r => segmentGap(a, b, r.a, r.b) >= r.radius) && others.every(p => segmentDistance(a, b, p) >= clearance);
  const curveClear = (a: Point, b: Point) => clear(a, b) && (!area || [a, b].every(p =>
    p.x >= Math.min(start.x, end.x, area.x + radius) - 0.001 && p.x <= Math.max(start.x, end.x, area.x + area.width - radius) + 0.001 &&
    p.y >= Math.min(start.y, end.y, area.y + radius) - 0.001 && p.y <= Math.max(start.y, end.y, area.y + area.height - radius) + 0.001));
  if (clear(start, end)) return curvedPath([start, end], curveClear, scale);
  const nodes: Point[] = [start, end];
  if (area) for (const x of [area.x + radius + 1, area.x + area.width - radius - 1]) {
    for (const y of [area.y + 82 + radius + 1, area.y + area.height - 55 - radius - 1]) nodes.push({ x, y });
  }
  for (const r of rectangles) for (const x of [r.left - bendRoom, r.right + bendRoom]) for (const y of [r.top - bendRoom, r.bottom + bendRoom]) nodes.push({ x, y });
  for (const r of capsules) for (const p of [r.a, r.b]) for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    nodes.push({ x: p.x + Math.cos(a) * (r.radius / Math.cos(Math.PI / 12) + bendRoom), y: p.y + Math.sin(a) * (r.radius / Math.cos(Math.PI / 12) + bendRoom) });
  }
  for (const p of others) for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    nodes.push({ x: p.x + Math.cos(a) * (clearance / Math.cos(Math.PI / 12) + 2), y: p.y + Math.sin(a) * (clearance / Math.cos(Math.PI / 12) + 2) });
  }
  const usable = nodes.filter((p, i) => i < 2 || (!area || p.x >= area.x + radius && p.x <= area.x + area.width - radius && p.y >= area.y + radius && p.y <= area.y + area.height - radius)
    && rectangles.every(r => !contains(r, p)) && capsules.every(r => segmentDistance(r.a, r.b, p) >= r.radius) && others.every(other => distance(p, other) >= clearance));
  const costs = usable.map(() => Infinity), previous = usable.map(() => -1), visited = new Set<number>();
  costs[0] = 0;
  for (let step = 0; step < usable.length; step++) {
    let best = -1;
    for (let i = 0; i < usable.length; i++) if (!visited.has(i) && (best < 0 || costs[i] < costs[best])) best = i;
    if (best < 0 || !Number.isFinite(costs[best])) break;
    if (best === 1) {
      const path: Point[] = [];
      for (let i = 1; i >= 0; i = previous[i]) path.unshift(usable[i]);
      return curvedPath(path, curveClear, scale);
    }
    visited.add(best);
    for (let i = 0; i < usable.length; i++) {
      if (visited.has(i)) continue;
      const cost = costs[best] + distance(usable[best], usable[i]);
      if (cost < costs[i] && clear(usable[best], usable[i])) { costs[i] = cost; previous[i] = best; }
    }
  }
  return bendRoom > 2 ? flightPath(start, end, obstacles, others, scale, area, 2) : null;
}

const lerpPoint = (a: Point, b: Point, t: number): Point => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });

function bezier(c: Cubic, t: number): Point {
  const u = 1 - t;
  return {
    x: u ** 3 * c.start.x + 3 * u * u * t * c.c1.x + 3 * u * t * t * c.c2.x + t ** 3 * c.end.x,
    y: u ** 3 * c.start.y + 3 * u * u * t * c.c1.y + 3 * u * t * t * c.c2.y + t ** 3 * c.end.y,
  };
}

function curvedPath(points: Point[], clear: (a: Point, b: Point) => boolean, scale: number): FlightPath {
  const curves: Cubic[] = [];
  const line = (a: Point, b: Point) => {
    if (distance(a, b) > 0.001) curves.push({ start: a, c1: lerpPoint(a, b, 1 / 3), c2: lerpPoint(a, b, 2 / 3), end: b });
  };
  const safe = (curve: Cubic) => {
    let previous = curve.start;
    for (let step = 1; step <= 40; step++) {
      const p = bezier(curve, step / 40);
      if (!clear(previous, p)) return false;
      previous = p;
    }
    return true;
  };
  if (points.length === 2) {
    const [start, end] = points, length = distance(start, end) || 1;
    let bow = Math.min(36 * scale, length * 0.18);
    for (;;) {
      const c1 = lerpPoint(start, end, 1 / 3), c2 = lerpPoint(start, end, 2 / 3);
      const offset = { x: -(end.y - start.y) / length * bow, y: (end.x - start.x) / length * bow };
      const curve = { start, c1: { x: c1.x + offset.x, y: c1.y + offset.y }, c2: { x: c2.x + offset.x, y: c2.y + offset.y }, end };
      if (safe(curve) || bow === 0) { curves.push(curve); break; }
      bow = bow > 0.1 ? bow / 2 : 0;
    }
  } else {
    let cursor = points[0];
    for (let i = 1; i < points.length - 1; i++) {
      const previous = points[i - 1], corner = points[i], next = points[i + 1];
      const before = distance(previous, corner), after = distance(corner, next);
      let trim = Math.min(64 * scale, before * 0.45, after * 0.45);
      for (;;) {
        const start = lerpPoint(corner, previous, trim / before), end = lerpPoint(corner, next, trim / after);
        const curve = { start, c1: lerpPoint(start, corner, 2 / 3), c2: lerpPoint(end, corner, 2 / 3), end };
        if (safe(curve) || trim < 0.001) {
          line(cursor, start); curves.push(curve); cursor = end; break;
        }
        trim /= 2;
      }
    }
    line(cursor, points.at(-1)!);
  }
  // Cached arc lengths prevent speed pulses when control-point spacing varies.
  const samples: FlightPath["samples"] = [{ distance: 0, curve: 0, t: 0 }];
  let length = 0, previous = curves[0].start;
  curves.forEach((curve, index) => {
    for (let step = 1; step <= 64; step++) {
      const p = bezier(curve, step / 64);
      length += distance(previous, p);
      samples.push({ distance: length, curve: index, t: step / 64 });
      previous = p;
    }
  });
  return { curves, samples, length };
}

function pointOnPath(path: FlightPath, fraction: number): Point {
  const target = Math.max(0, Math.min(1, fraction)) * path.length;
  let low = 1, high = path.samples.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (path.samples[mid].distance < target) low = mid + 1; else high = mid;
  }
  const a = path.samples[low - 1], b = path.samples[low];
  const t = mix(a.curve === b.curve ? a.t : 0, b.t, (target - a.distance) / (b.distance - a.distance || 1));
  return bezier(path.curves[b.curve], t);
}

/** Ease once across the whole route, preserving speed through every curved bend. */
export function followPath(path: FlightPath, t: number): Point {
  return pointOnPath(path, ease(Math.max(0, Math.min(1, t))));
}
