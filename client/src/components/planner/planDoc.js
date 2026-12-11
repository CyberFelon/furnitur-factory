import { OBJECT_TYPES, OPENING_TYPES } from './catalog.js';
import {
  add, boundsOf, dist, edges, inwardNormal, norm, objectCorners, offsetPolygon, projectOnSegment,
  raySegment, rotate, scale, sub, deg, dot,
} from './geometry.js';

// Plan document (saved as JSON in floor_plans.data). Units: centimetres. Shape:
// {
//   schema: 1,
//   ceilingHeight: 270,
//   rooms:      [{ id, name, points: [{ x, y }], wallThickness }]         interior outline; walls drawn outside
//   walls:      [{ id, x1, y1, x2, y2, thickness }]                        free-standing walls / partitions
//   openings:   [{ id, type: 'door'|'window'|'opening', roomId, edge, offset, width, hinge: 'start'|'end', swing: 'in'|'out' }]
//               offset = distance from the edge's start corner to the opening's centre
//   objects:    [{ id, type, x, y, w, d, rotation, label, itemId?, colorId? }]   furniture & utilities (catalog.js)
//   dimensions: [{ id, x1, y1, x2, y2 }]
//   notes:      [{ id, x, y, text }]
// }

export const SCHEMA = 1;

export const newId = (prefix) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function emptyDoc() {
  return { schema: SCHEMA, ceilingHeight: 270, rooms: [], walls: [], openings: [], objects: [], dimensions: [], notes: [] };
}

export function rectangleRoom(width, length, name = '', x = 0, y = 0, wallThickness = 15) {
  return {
    id: newId('r'),
    name,
    wallThickness,
    points: [{ x, y }, { x: x + width, y }, { x: x + width, y: y + length }, { x, y: y + length }],
  };
}

// Fills in lists missing from older/partial documents.
export function normalizeDoc(doc) {
  return { ...emptyDoc(), ...(doc ?? {}) };
}

export const roomEdge = (room, i) => [room.points[i], room.points[(i + 1) % room.points.length]];
export const edgeLength = (room, i) => dist(...roomEdge(room, i));

// Absolute geometry of an opening: centre point, direction along the wall, inward normal.
export function openingGeometry(doc, opening) {
  const room = doc.rooms.find((r) => r.id === opening.roomId);
  if (!room || opening.edge >= room.points.length) return null;
  const [a, b] = roomEdge(room, opening.edge);
  const dir = norm(sub(b, a));
  // Keep the opening inside its wall even if the wall was shortened after it was placed.
  const length = dist(a, b);
  const half = Math.min(opening.width, length) / 2;
  const offset = Math.max(half, Math.min(length - half, opening.offset));
  return {
    room,
    a,
    b,
    dir,
    normal: inwardNormal(room.points, opening.edge),
    center: add(a, scale(dir, offset)),
    thickness: room.wallThickness,
    angle: deg(Math.atan2(dir.y, dir.x)),
  };
}

// Finds the room edge nearest to p (within maxDist cm): { room, edge, t, offset, distance }.
export function nearestRoomEdge(doc, p, maxDist = Infinity) {
  let best = null;
  for (const room of doc.rooms) {
    edges(room.points).forEach(([a, b], i) => {
      const hit = projectOnSegment(p, a, b);
      if (hit.distance <= maxDist && (!best || hit.distance < best.distance)) {
        best = { room, edge: i, offset: hit.t * dist(a, b), distance: hit.distance, point: hit.point };
      }
    });
  }
  return best;
}

export function clampOpening(doc, opening) {
  const room = doc.rooms.find((r) => r.id === opening.roomId);
  if (!room) return opening;
  const length = edgeLength(room, opening.edge);
  const width = Math.min(opening.width, length);
  const offset = Math.max(width / 2, Math.min(length - width / 2, opening.offset));
  return { ...opening, width, offset };
}

export function newOpening(type, hit) {
  return {
    id: newId('o'),
    type,
    roomId: hit.room.id,
    edge: hit.edge,
    offset: hit.offset,
    width: OPENING_TYPES[type].width,
    hinge: 'start',
    swing: 'in',
  };
}

export function newObject(type, p, extra = {}) {
  const def = OBJECT_TYPES[type] ?? OBJECT_TYPES.box;
  return { id: newId('f'), type, x: p.x, y: p.y, w: def.w, d: def.d, rotation: 0, label: '', ...extra };
}

// Sets edge i of a room to `length` by moving everything "beyond" the edge's end along its direction
// (like a CAD stretch), so rectangles stay rectangles and neighbouring walls keep their angles.
export function stretchEdge(room, i, length) {
  const [a, b] = roomEdge(room, i);
  const dir = norm(sub(b, a));
  const delta = length - dist(a, b);
  const limit = dot(sub(b, a), dir) - 0.01;
  return {
    ...room,
    points: room.points.map((p) => (dot(sub(p, a), dir) >= limit ? add(p, scale(dir, delta)) : p)),
  };
}

// Adds a corner in the middle of edge i (to create L-shapes, niches…).
export function splitEdge(room, i) {
  const [a, b] = roomEdge(room, i);
  const points = [...room.points];
  points.splice(i + 1, 0, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  return { ...room, points };
}

// Splits edge i of a room in two; doors/windows on later edges are renumbered, and those on the
// split edge move to whichever half they are on.
export function splitRoomEdge(doc, roomId, i) {
  const room = doc.rooms.find((r) => r.id === roomId);
  if (!room) return doc;
  const half = edgeLength(room, i) / 2;
  return {
    ...doc,
    rooms: doc.rooms.map((r) => (r.id === roomId ? splitEdge(r, i) : r)),
    openings: doc.openings.map((o) => {
      if (o.roomId !== roomId) return o;
      if (o.edge > i) return { ...o, edge: o.edge + 1 };
      if (o.edge === i && o.offset > half) return { ...o, edge: i + 1, offset: o.offset - half };
      return o;
    }),
  };
}

// Where an object dropped at p should go if it is close to a wall: back flush against the inner
// wall face, facing into the room. Returns null when no wall is within `maxDist`.
export function snapObjectToWall(doc, obj, p, maxDist) {
  const hit = nearestRoomEdge(doc, p, maxDist);
  if (!hit) return null;
  const n = inwardNormal(hit.room.points, hit.edge);
  // Local +y (front) must point along the inward normal: rotation θ with (-sin θ, cos θ) = n.
  const rotation = Math.round(deg(Math.atan2(-n.x, n.y)) * 100) / 100;
  const [a, b] = roomEdge(hit.room, hit.edge);
  const length = dist(a, b);
  const along = Math.max(obj.w / 2, Math.min(length - obj.w / 2, hit.offset));
  const onWall = add(a, scale(norm(sub(b, a)), along));
  return { x: onWall.x + n.x * (obj.d / 2), y: onWall.y + n.y * (obj.d / 2), rotation };
}

// Free distance from each side of an object to the nearest wall face, measured along the object's own axes.
// Returns [{ from, to, distance }] for sides where a wall was found.
export function clearances(doc, obj) {
  const segments = [];
  for (const room of doc.rooms) segments.push(...edges(room.points));
  for (const w of doc.walls) segments.push([{ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }]);
  const sides = [
    { dir: { x: 0, y: -1 }, half: obj.d / 2 },
    { dir: { x: 1, y: 0 }, half: obj.w / 2 },
    { dir: { x: 0, y: 1 }, half: obj.d / 2 },
    { dir: { x: -1, y: 0 }, half: obj.w / 2 },
  ];
  const result = [];
  for (const { dir, half } of sides) {
    const worldDir = rotate(dir, obj.rotation ?? 0);
    const from = add(obj, scale(worldDir, half));
    let best = Infinity;
    for (const [a, b] of segments) best = Math.min(best, raySegment(from, worldDir, a, b));
    if (Number.isFinite(best) && best < 2000) result.push({ from, to: add(from, scale(worldDir, best)), distance: best });
  }
  return result;
}

// Bounding box of everything drawn (including wall thickness), or null for an empty plan.
export function docBounds(doc) {
  const pts = [];
  for (const r of doc.rooms) pts.push(...(r.points.length >= 3 ? offsetPolygon(r.points, r.wallThickness) : r.points));
  for (const w of doc.walls) pts.push({ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 });
  for (const o of doc.objects) pts.push(...objectCorners(o));
  for (const d of doc.dimensions) pts.push({ x: d.x1, y: d.y1 }, { x: d.x2, y: d.y2 });
  for (const n of doc.notes) pts.push({ x: n.x, y: n.y });
  return boundsOf(pts);
}

// Everything that can be selected, as { kind, id } pairs, with a helper to find the element.
export const LISTS = { room: 'rooms', wall: 'walls', opening: 'openings', object: 'objects', dimension: 'dimensions', note: 'notes' };
export const findElement = (doc, sel) => (sel ? doc[LISTS[sel.kind]]?.find((e) => e.id === sel.id) : null);

export function updateElement(doc, sel, patch) {
  const list = LISTS[sel.kind];
  return { ...doc, [list]: doc[list].map((e) => (e.id === sel.id ? { ...e, ...(typeof patch === 'function' ? patch(e) : patch) } : e)) };
}

export function removeElement(doc, sel) {
  const list = LISTS[sel.kind];
  const next = { ...doc, [list]: doc[list].filter((e) => e.id !== sel.id) };
  // A room takes its doors and windows with it.
  if (sel.kind === 'room') next.openings = next.openings.filter((o) => o.roomId !== sel.id);
  return next;
}

export function duplicateElement(doc, sel) {
  const el = findElement(doc, sel);
  if (!el) return { doc, sel };
  const list = LISTS[sel.kind];
  const shift = 30;
  const copy = { ...el, id: newId(sel.kind[0]) };
  if ('x' in copy) { copy.x += shift; copy.y += shift; }
  if ('x1' in copy) { copy.x1 += shift; copy.y1 += shift; copy.x2 += shift; copy.y2 += shift; }
  if (copy.points) copy.points = copy.points.map((p) => ({ x: p.x + shift, y: p.y + shift }));
  if (sel.kind === 'opening') copy.offset += copy.width;
  return { doc: { ...doc, [list]: [...doc[list], sel.kind === 'opening' ? clampOpening(doc, copy) : copy] }, sel: { kind: sel.kind, id: copy.id } };
}
