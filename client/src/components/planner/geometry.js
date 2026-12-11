// 2D geometry for the planner. All coordinates are in centimetres, y grows downwards (screen/SVG convention).

export const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
export const scale = (a, k) => ({ x: a.x * k, y: a.y * k });
export const dot = (a, b) => a.x * b.x + a.y * b.y;
export const cross = (a, b) => a.x * b.y - a.y * b.x;
export const len = (a) => Math.hypot(a.x, a.y);
export const norm = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l }; };
export const perp = (a) => ({ x: -a.y, y: a.x });
export const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const round = (n, step = 1) => Math.round(n / step) * step;
export const deg = (rad) => (rad * 180) / Math.PI;
export const rad = (d) => (d * Math.PI) / 180;
export const normAngle = (a) => ((a % 360) + 360) % 360;

export function rotate(p, angleDeg, origin = { x: 0, y: 0 }) {
  const r = rad(angleDeg);
  const c = Math.cos(r);
  const s = Math.sin(r);
  const d = sub(p, origin);
  return { x: origin.x + d.x * c - d.y * s, y: origin.y + d.x * s + d.y * c };
}

export const snapToGrid = (p, step) => (step ? { x: round(p.x, step), y: round(p.y, step) } : p);

// Keeps the segment from `from` horizontal or vertical (whichever is closer).
export function orthoSnap(from, p) {
  const d = sub(p, from);
  return Math.abs(d.x) >= Math.abs(d.y) ? { x: p.x, y: from.y } : { x: from.x, y: p.y };
}

// Signed area (positive = clockwise on screen, since y points down).
export function signedArea(points) {
  let a = 0;
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

export const area = (points) => Math.abs(signedArea(points));

export function centroid(points) {
  const a = signedArea(points);
  if (Math.abs(a) < 1e-6) {
    const n = points.length || 1;
    return points.reduce((acc, p) => ({ x: acc.x + p.x / n, y: acc.y + p.y / n }), { x: 0, y: 0 });
  }
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    const f = p.x * q.y - q.x * p.y;
    cx += (p.x + q.x) * f;
    cy += (p.y + q.y) * f;
  }
  return { x: cx / (6 * a), y: cy / (6 * a) };
}

export function pointInPolygon(p, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const a = points[i];
    const b = points[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

// Closest point on segment ab to p, with t in [0, 1] along the segment.
export function projectOnSegment(p, a, b) {
  const ab = sub(b, a);
  const l2 = dot(ab, ab) || 1;
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2));
  const point = lerp(a, b, t);
  return { point, t, distance: dist(p, point) };
}

export const edges = (points) => points.map((p, i) => [p, points[(i + 1) % points.length]]);

// Unit normal of edge i pointing into the room.
export function inwardNormal(points, i) {
  const [a, b] = [points[i], points[(i + 1) % points.length]];
  const n = norm(perp(sub(b, a))); // left of a->b
  return signedArea(points) > 0 ? n : scale(n, -1);
}

// Room outline pushed outwards by `offset` (mitred corners): the outer face of the walls.
export function offsetPolygon(points, offset) {
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const prev = (i - 1 + n) % n;
    const nPrev = scale(inwardNormal(points, prev), -offset);
    const nNext = scale(inwardNormal(points, i), -offset);
    const a1 = add(points[prev], nPrev);
    const a2 = add(points[i], nPrev);
    const b1 = add(points[i], nNext);
    const b2 = add(points[(i + 1) % n], nNext);
    out.push(lineIntersection(a1, a2, b1, b2) ?? add(points[i], nNext));
  }
  return out;
}

export function lineIntersection(a1, a2, b1, b2) {
  const r = sub(a2, a1);
  const s = sub(b2, b1);
  const denom = cross(r, s);
  if (Math.abs(denom) < 1e-9) return null;
  const t = cross(sub(b1, a1), s) / denom;
  return add(a1, scale(r, t));
}

// Distance along a ray from `origin` in direction `dir` to segment ab (or Infinity).
export function raySegment(origin, dir, a, b) {
  const s = sub(b, a);
  const denom = cross(dir, s);
  if (Math.abs(denom) < 1e-9) return Infinity;
  const d = sub(a, origin);
  const t = cross(d, s) / denom;
  const u = cross(d, dir) / denom;
  return t > 1e-6 && u >= -1e-6 && u <= 1 + 1e-6 ? t : Infinity;
}

// The four corners of a rotated rectangle object {x, y, w, d, rotation}.
export function objectCorners(o) {
  const hw = o.w / 2;
  const hd = o.d / 2;
  return [
    { x: -hw, y: -hd }, { x: hw, y: -hd }, { x: hw, y: hd }, { x: -hw, y: hd },
  ].map((c) => add(rotate(c, o.rotation ?? 0), o));
}

export function pointInObject(p, o) {
  const local = rotate(sub(p, o), -(o.rotation ?? 0));
  return Math.abs(local.x) <= o.w / 2 && Math.abs(local.y) <= o.d / 2;
}

export function boundsOf(points) {
  if (!points.length) return null;
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

// "320" / "3.2 m" style formatting for labels (the planner works in cm).
export function formatCm(value) {
  const v = Math.round(value * 10) / 10;
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

export const formatM2 = (cm2) => (cm2 / 10000).toFixed(2);
