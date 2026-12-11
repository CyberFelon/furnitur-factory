import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PlanDrawing, { DimensionLine, PlacedObject } from './PlanDrawing.jsx';
import { PLAN_CSS } from './planStyles.js';
import { OBJECT_TYPES } from './catalog.js';
import {
  add, area, deg, dist, formatCm, formatM2, norm, orthoSnap, round, rotate, scale, snapToGrid, sub,
} from './geometry.js';
import {
  clampOpening, clearances, docBounds, duplicateElement, findElement, nearestRoomEdge, newId, newObject, newOpening,
  openingGeometry, removeElement, snapObjectToWall, updateElement,
} from './planDoc.js';
import { Palette, PropertiesPanel, LayersMenu } from './EditorPanels.jsx';
import { exportSvgElement, safeFilename } from './exportPlan.js';
import Icon from './PlannerIcons.jsx';
import { TOOLS } from './tools.js';

const MIN_SCALE = 0.05; // px per cm
const MAX_SCALE = 12;
const SNAP_PX = 10; // snap radius for corners, in screen px
const WALL_SNAP_PX = 28; // how close (px) furniture must be to a wall to snap onto it
const DEFAULT_LAYERS = { labels: true, furniture: true, utilities: true, dimensions: true, notes: true };

const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);


// Professional 2D floor-plan editor. Controlled by the page through `history` (useHistory) and `onSave`.
export default function PlanEditor({ history, planName, colors, projectItems, onSave }) {
  const { t } = useTranslation();
  const { doc, commit, preview, commitFrom, undo, redo } = history;
  const svgRef = useRef(null);
  const wrapRef = useRef(null);
  const exportRef = useRef(null);
  const drag = useRef(null);

  const [size, setSize] = useState({ w: 800, h: 600 });
  const [view, setView] = useState(null); // { x, y, scale } — top-left world point + px per cm
  const [tool, setTool] = useState('select');
  const [placing, setPlacing] = useState(null); // object template while placing from the palette
  const [selection, setSelection] = useState(null); // { kind, id, edge? }
  const [draft, setDraft] = useState(null); // in-progress drawing (room / rect / wall / dimension)
  const [cursor, setCursor] = useState(null);
  const [snapMark, setSnapMark] = useState(null);
  const [lengthInput, setLengthInput] = useState('');
  const [grid, setGrid] = useState(5);
  const [ortho, setOrtho] = useState(true);
  const [wallSnap, setWallSnap] = useState(true);
  const [layers, setLayers] = useState(DEFAULT_LAYERS);
  const [spaceDown, setSpaceDown] = useState(false);
  const [exporting, setExporting] = useState(null);

  const px = view ? 1 / view.scale : 1;
  const typeLabel = useCallback((type) => t(`planner.types.${type}`), [t]);

  // --- View ---

  useLayoutEffect(() => {
    const el = wrapRef.current;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = useCallback(() => {
    const b = docBounds(doc) ?? { minX: -50, minY: -50, width: 600, height: 450 };
    const pad = 80;
    const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.min((size.w - pad * 2) / Math.max(b.width, 100), (size.h - pad * 2) / Math.max(b.height, 100))));
    setView({ scale: s, x: b.minX + b.width / 2 - size.w / 2 / s, y: b.minY + b.height / 2 - size.h / 2 / s });
  }, [doc, size]);

  // First fit once the container has its size.
  useEffect(() => { if (!view && size.w > 0) fit(); }, [view, size, fit]);

  const zoomAt = useCallback((factor, sx = size.w / 2, sy = size.h / 2) => {
    setView((v) => {
      if (!v) return v;
      const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * factor));
      const wx = v.x + sx / v.scale;
      const wy = v.y + sy / v.scale;
      return { scale: s, x: wx - sx / s, y: wy - sy / s };
    });
  }, [size]);

  useEffect(() => {
    const svg = svgRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const toWorld = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    return { x: view.x + (e.clientX - r.left) / view.scale, y: view.y + (e.clientY - r.top) / view.scale };
  };

  // --- Snapping ---

  const corners = useMemo(() => {
    const list = [];
    for (const r of doc.rooms) list.push(...r.points);
    for (const w of doc.walls) list.push({ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 });
    return list;
  }, [doc]);

  // Snaps a point: to an existing corner, else keeps the segment from `from` straight (ortho), else to the grid.
  const snapPoint = (p, { from, free, extra = [] } = {}) => {
    if (free) return { p, mark: null };
    const r = SNAP_PX * px;
    let best = null;
    for (const c of [...corners, ...extra]) {
      const d = dist(c, p);
      if (d <= r && (!best || d < best.d)) best = { c, d };
    }
    if (best) return { p: best.c, mark: best.c };
    if (from && ortho) {
      const q = orthoSnap(from, p);
      if (grid) {
        if (q.y === from.y) q.x = from.x + round(q.x - from.x, grid);
        else q.y = from.y + round(q.y - from.y, grid);
      }
      return { p: q, mark: null };
    }
    return { p: snapToGrid(p, grid), mark: null };
  };

  // Where a new/moved object goes: flush against a nearby wall (if enabled), else on the grid.
  const placeObject = (obj, p, free) => {
    if (!free && wallSnap && !OBJECT_TYPES[obj.type]?.noWallSnap) {
      // Snap when the piece's back would be within WALL_SNAP_PX of the wall (measured from its centre).
      const hit = snapObjectToWall(doc, obj, p, obj.d / 2 + WALL_SNAP_PX * px);
      if (hit) return { ...obj, ...hit };
    }
    const q = free ? p : snapToGrid(p, grid);
    return { ...obj, x: q.x, y: q.y };
  };

  // --- Tools ---

  const cancelDraft = useCallback(() => { setDraft(null); setLengthInput(''); }, []);

  const chooseTool = useCallback((id) => {
    setTool(id);
    setPlacing(null);
    cancelDraft();
  }, [cancelDraft]);

  const startPlacing = (template) => {
    setPlacing(template);
    setTool('place');
    setSelection(null);
    cancelDraft();
  };

  const finishRoom = useCallback((points) => {
    if (points.length < 3) return;
    const room = { id: newId('r'), name: '', wallThickness: 15, points };
    commit((d) => ({ ...d, rooms: [...d.rooms, room] }));
    setSelection({ kind: 'room', id: room.id });
    cancelDraft();
  }, [commit, cancelDraft]);

  // Adds the next corner of a room / end of a wall at an exact typed length along the cursor direction.
  const applyTypedLength = () => {
    const value = parseFloat(lengthInput.replace(',', '.'));
    if (!draft || !cursor || !(value > 0)) return false;
    const last = draft.kind === 'room' ? draft.points[draft.points.length - 1] : draft.start;
    if (!last) return false;
    const target = ortho ? orthoSnap(last, cursor) : cursor;
    const dir = norm(sub(target, last));
    if (!dir.x && !dir.y) return false;
    const p = add(last, scale(dir, value));
    if (draft.kind === 'room') setDraft({ ...draft, points: [...draft.points, p] });
    if (draft.kind === 'wall') {
      const wall = { id: newId('w'), x1: last.x, y1: last.y, x2: p.x, y2: p.y, thickness: 10 };
      commit((d) => ({ ...d, walls: [...d.walls, wall] }));
      setDraft({ kind: 'wall', start: p });
    }
    setLengthInput('');
    return true;
  };

  // --- Pointer handling ---

  const onPointerDown = (e) => {
    if (!view) return;
    svgRef.current.setPointerCapture(e.pointerId);
    const p = toWorld(e);
    const free = e.altKey;

    if (e.button === 1 || tool === 'pan' || spaceDown) {
      drag.current = { type: 'pan', sx: e.clientX, sy: e.clientY, view };
      return;
    }
    if (e.button !== 0) return;

    if (tool === 'select') {
      const target = e.target.closest?.('[data-kind]');
      if (!target) {
        setSelection(null);
        drag.current = { type: 'pan', sx: e.clientX, sy: e.clientY, view };
        return;
      }
      const kind = target.dataset.kind;
      const id = target.dataset.id;
      const handle = e.target.dataset.handle;
      const edge = target.dataset.edge != null ? Number(target.dataset.edge) : undefined;
      const sel = { kind, id, ...(edge != null ? { edge } : {}) };
      setSelection(sel);
      const el = findElement(doc, sel);
      drag.current = { type: handle ? `handle-${handle}` : 'move', sel, start: p, base: doc, el, index: Number(e.target.dataset.index), moved: false };
      return;
    }

    if (tool === 'place' && placing) {
      const obj = placeObject({ ...placing, id: newId('f') }, p, free);
      commit((d) => ({ ...d, objects: [...d.objects, obj] }));
      setSelection({ kind: 'object', id: obj.id });
      if (placing.itemId) chooseTool('select'); // project pieces are placed once
      return;
    }

    if (tool === 'room') {
      const points = draft?.points ?? [];
      if (points.length >= 3 && dist(p, points[0]) <= SNAP_PX * px * 1.5) { finishRoom(points); return; }
      const { p: q } = snapPoint(p, { from: points[points.length - 1], free, extra: points });
      if (points.length && dist(q, points[points.length - 1]) < 0.5) return; // second click of a double-click
      setDraft({ kind: 'room', points: [...points, q] });
      setLengthInput('');
      return;
    }

    if (tool === 'rect') {
      const { p: q } = snapPoint(p, { free });
      drag.current = { type: 'rect', start: q };
      setDraft({ kind: 'rect', a: q, b: q });
      return;
    }

    if (tool === 'wall') {
      const { p: q } = snapPoint(p, { from: draft?.start, free });
      if (!draft) { setDraft({ kind: 'wall', start: q }); return; }
      if (dist(draft.start, q) < 1) return;
      const wall = { id: newId('w'), x1: draft.start.x, y1: draft.start.y, x2: q.x, y2: q.y, thickness: 10 };
      commit((d) => ({ ...d, walls: [...d.walls, wall] }));
      setDraft({ kind: 'wall', start: q });
      setLengthInput('');
      return;
    }

    if (tool === 'door' || tool === 'window' || tool === 'opening') {
      const hit = nearestRoomEdge(doc, p, 40 * px);
      if (!hit) return;
      const opening = clampOpening(doc, newOpening(tool, { ...hit, offset: grid ? round(hit.offset, grid) : hit.offset }));
      commit((d) => ({ ...d, openings: [...d.openings, opening] }));
      setSelection({ kind: 'opening', id: opening.id });
      return;
    }

    if (tool === 'dimension') {
      const { p: q } = snapPoint(p, { from: draft?.start, free });
      if (!draft) { setDraft({ kind: 'dimension', start: q }); return; }
      const dim = { id: newId('d'), x1: draft.start.x, y1: draft.start.y, x2: q.x, y2: q.y };
      commit((d) => ({ ...d, dimensions: [...d.dimensions, dim] }));
      setSelection({ kind: 'dimension', id: dim.id });
      setDraft(null);
      return;
    }

    if (tool === 'text') {
      const note = { id: newId('n'), x: p.x, y: p.y, text: t('planner.defaultNote') };
      commit((d) => ({ ...d, notes: [...d.notes, note] }));
      setSelection({ kind: 'note', id: note.id });
      chooseTool('select');
    }
  };

  const onPointerMove = (e) => {
    if (!view) return;
    const p = toWorld(e);
    const free = e.altKey;
    setCursor(p);
    const dr = drag.current;

    if (dr?.type === 'pan') {
      setView({ ...dr.view, x: dr.view.x - (e.clientX - dr.sx) / dr.view.scale, y: dr.view.y - (e.clientY - dr.sy) / dr.view.scale });
      return;
    }
    if (dr?.type === 'rect') {
      const { p: q } = snapPoint(p, { free });
      setDraft({ kind: 'rect', a: dr.start, b: q });
      return;
    }
    if (dr && dr.sel) {
      const delta = sub(p, dr.start);
      if (!dr.moved && Math.hypot(delta.x, delta.y) / px < 3) return; // ignore tiny jitter on click
      dr.moved = true;
      preview(applyDrag(dr, p, delta, free));
      return;
    }

    // Hover feedback while drawing
    if (tool === 'room' || tool === 'wall' || tool === 'dimension') {
      const from = tool === 'room' ? draft?.points?.[draft.points.length - 1] : draft?.start;
      const { mark } = snapPoint(p, { from, free, extra: draft?.points ?? [] });
      setSnapMark(mark);
    } else if (snapMark) {
      setSnapMark(null);
    }
  };

  // Computes the document for the current drag position.
  const applyDrag = (dr, p, delta, free) => {
    const { base, sel, el } = dr;
    const g = (v) => (free || !grid ? v : round(v, grid));
    switch (dr.type) {
      case 'move':
        if (sel.kind === 'object') return updateElement(base, sel, placeObject(el, add(el, delta), free));
        if (sel.kind === 'room') {
          const d = { x: g(delta.x), y: g(delta.y) };
          return updateElement(base, sel, { points: el.points.map((q) => add(q, d)) });
        }
        if (sel.kind === 'opening') {
          const og = openingGeometry(base, el);
          const offset = og ? g(Math.max(0, Math.min(dist(og.a, og.b), el.offset + delta.x * og.dir.x + delta.y * og.dir.y))) : el.offset;
          return updateElement(base, sel, clampOpening(base, { ...el, offset }));
        }
        if (sel.kind === 'wall' || sel.kind === 'dimension') {
          const d = { x: g(delta.x), y: g(delta.y) };
          return updateElement(base, sel, { x1: el.x1 + d.x, y1: el.y1 + d.y, x2: el.x2 + d.x, y2: el.y2 + d.y });
        }
        if (sel.kind === 'note') return updateElement(base, sel, { x: el.x + delta.x, y: el.y + delta.y });
        return base;
      case 'handle-vertex': {
        const others = el.points.filter((_, i) => i !== dr.index);
        const { p: q } = snapPoint(p, { free, extra: others });
        return updateElement(base, sel, { points: el.points.map((v, i) => (i === dr.index ? q : v)) });
      }
      case 'handle-end': {
        const fixed = dr.index === 0 ? { x: el.x2, y: el.y2 } : { x: el.x1, y: el.y1 };
        const { p: q } = snapPoint(p, { from: fixed, free });
        return updateElement(base, sel, dr.index === 0 ? { x1: q.x, y1: q.y } : { x2: q.x, y2: q.y });
      }
      case 'handle-rotate': {
        let angle = deg(Math.atan2(p.y - el.y, p.x - el.x)) + 90;
        if (!free) angle = round(angle, 15);
        return updateElement(base, sel, { rotation: ((angle % 360) + 360) % 360 });
      }
      case 'handle-resize': {
        const local = rotate(sub(p, el), -(el.rotation ?? 0));
        const step = free ? 1 : Math.max(1, grid);
        return updateElement(base, sel, {
          w: Math.max(step, round(Math.abs(local.x) * 2, step)),
          d: Math.max(step, round(Math.abs(local.y) * 2, step)),
        });
      }
      default:
        return base;
    }
  };

  const onPointerUp = () => {
    const dr = drag.current;
    drag.current = null;
    if (!dr) return;
    if (dr.type === 'rect') {
      const { a, b } = draft ?? {};
      cancelDraft();
      if (!a || Math.abs(b.x - a.x) < 20 || Math.abs(b.y - a.y) < 20) return;
      const x = Math.min(a.x, b.x);
      const y = Math.min(a.y, b.y);
      finishRoom([{ x, y }, { x: Math.max(a.x, b.x), y }, { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y) }, { x, y: Math.max(a.y, b.y) }]);
      return;
    }
    if (dr.sel && dr.moved) commitFrom(dr.base);
  };

  // --- Keyboard ---

  const deleteSelection = useCallback(() => {
    if (!selection) return;
    commit((d) => removeElement(d, selection));
    setSelection(null);
  }, [selection, commit]);

  const rotateSelection = useCallback((by) => {
    if (selection?.kind !== 'object') return;
    commit((d) => updateElement(d, selection, (o) => ({ rotation: (((o.rotation ?? 0) + by) % 360 + 360) % 360 })));
  }, [selection, commit]);

  const duplicate = useCallback(() => {
    if (!selection) return;
    const next = duplicateElement(doc, selection);
    commit(next.doc);
    setSelection(next.sel);
  }, [doc, selection, commit]);

  const nudge = useCallback((dx, dy) => {
    if (!selection) return;
    commit((d) => updateElement(d, selection, (el) => {
      if ('x1' in el) return { x1: el.x1 + dx, y1: el.y1 + dy, x2: el.x2 + dx, y2: el.y2 + dy };
      if (el.points) return { points: el.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) };
      if ('x' in el) return { x: el.x + dx, y: el.y + dy };
      if ('offset' in el) return clampOpening(d, { ...el, offset: el.offset + dx + dy });
      return {};
    }));
  }, [selection, commit]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (isTyping(document.activeElement)) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 's') { e.preventDefault(); onSave(); return; }
      if (mod && key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (mod && (key === 'y' || (key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); return; }
      if (mod && key === 'd') { e.preventDefault(); duplicate(); return; }
      if (mod) return;

      // Typing an exact length while drawing a room outline or a wall.
      if (draft && (draft.kind === 'room' || draft.kind === 'wall')) {
        if (/^[0-9.,]$/.test(e.key)) { setLengthInput((v) => v + e.key); e.preventDefault(); return; }
        if (e.key === 'Backspace') {
          e.preventDefault();
          if (lengthInput) setLengthInput((v) => v.slice(0, -1));
          else if (draft.kind === 'room') setDraft((d) => (d.points.length > 1 ? { ...d, points: d.points.slice(0, -1) } : null));
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          if (!applyTypedLength() && draft.kind === 'room') finishRoom(draft.points);
          return;
        }
      }

      if (e.key === 'Escape') {
        if (draft) cancelDraft();
        else if (tool !== 'select') chooseTool('select');
        else setSelection(null);
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelection(); return; }
      if (e.key === ' ') { e.preventDefault(); setSpaceDown(true); return; }
      if (e.key.startsWith('Arrow') && selection) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const [dx, dy] = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
        nudge(dx, dy);
        return;
      }
      if (key === 'r') { rotateSelection(e.shiftKey ? -90 : 90); return; }
      if (key === '[' || key === ']') { rotateSelection(key === ']' ? 15 : -15); return; }
      if (key === 'f') { fit(); return; }
      if (key === 'g') { setGrid((g) => (g ? 0 : 5)); return; }
      if (key === '+' || key === '=') { zoomAt(1.25); return; }
      if (key === '-') { zoomAt(0.8); return; }
      const toolDef = TOOLS.find((x) => x.key === key);
      if (toolDef) chooseTool(toolDef.id);
    };
    const onKeyUp = (e) => { if (e.key === ' ') setSpaceDown(false); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); };
  });

  // --- Export ---

  useEffect(() => {
    if (!exporting || !exportRef.current) return;
    exportSvgElement(exportRef.current, exporting, safeFilename(planName)).finally(() => setExporting(null));
  }, [exporting, planName]);

  // --- Render helpers ---

  const selected = findElement(doc, selection);
  const overlay = [];

  // Clearance distances around the selected piece of furniture.
  if (selection?.kind === 'object' && selected && layers.dimensions) {
    clearances(doc, selected).forEach((c, i) => {
      const mid = scale(add(c.from, c.to), 0.5);
      overlay.push(
        <g key={`cl${i}`} className="plan-clearance">
          <line x1={c.from.x} y1={c.from.y} x2={c.to.x} y2={c.to.y} />
          <text x={mid.x} y={mid.y} fontSize={11 * px} className="plan-clearance-label plan-halo" strokeWidth={3 * px} textAnchor="middle" dominantBaseline="central">
            {formatCm(c.distance)}
          </text>
        </g>,
      );
    });
  }

  if (draft?.kind === 'room' && draft.points.length) {
    const last = draft.points[draft.points.length - 1];
    const next = cursor ? snapPoint(cursor, { from: last, extra: draft.points }).p : last;
    const all = [...draft.points, next];
    overlay.push(
      <g key="draft-room">
        <polyline points={all.map((q) => `${q.x},${q.y}`).join(' ')} className="plan-draft" />
        {draft.points.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={4 * px} className="plan-draft-point" />)}
        <DimensionLine a={last} b={next} px={px} className="plan-dimension plan-draft-dim" />
      </g>,
    );
  }
  if (draft?.kind === 'rect') {
    const { a, b } = draft;
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    const w = Math.abs(b.x - a.x);
    const h = Math.abs(b.y - a.y);
    overlay.push(
      <g key="draft-rect">
        <rect x={x} y={y} width={w} height={h} className="plan-draft-fill" />
        <DimensionLine a={{ x, y: y - 20 * px }} b={{ x: x + w, y: y - 20 * px }} px={px} />
        <DimensionLine a={{ x: x - 20 * px, y }} b={{ x: x - 20 * px, y: y + h }} px={px} />
      </g>,
    );
  }
  if ((draft?.kind === 'wall' || draft?.kind === 'dimension') && cursor) {
    const b = snapPoint(cursor, { from: draft.start }).p;
    overlay.push(
      <g key="draft-line">
        {draft.kind === 'wall' && <line x1={draft.start.x} y1={draft.start.y} x2={b.x} y2={b.y} className="plan-draft" />}
        <DimensionLine a={draft.start} b={b} px={px} />
      </g>,
    );
  }
  if (tool === 'place' && placing && cursor) {
    overlay.push(
      <PlacedObject key="ghost" obj={placeObject({ ...placing, id: 'ghost' }, cursor, false)} px={px} typeLabel={typeLabel} colors={colors} ghost />,
    );
  }
  if ((tool === 'door' || tool === 'window' || tool === 'opening') && cursor) {
    const hit = nearestRoomEdge(doc, cursor, 40 * px);
    if (hit) overlay.push(<circle key="edge-hit" cx={hit.point.x} cy={hit.point.y} r={7 * px} className="plan-snap" />);
  }
  if (snapMark) overlay.push(<circle key="snap" cx={snapMark.x} cy={snapMark.y} r={8 * px} className="plan-snap" />);

  // Grid: minor lines every 10/50/100 cm depending on zoom, major every 1 m (or 5 m when far out).
  const minor = view && view.scale * 10 >= 7 ? 10 : view && view.scale * 50 >= 7 ? 50 : 100;
  const major = minor === 10 ? 100 : 500;
  const vb = view ? `${view.x} ${view.y} ${size.w / view.scale} ${size.h / view.scale}` : '0 0 100 100';

  const totalArea = doc.rooms.reduce((s, r) => s + (r.points.length >= 3 ? area(r.points) : 0), 0);
  const cursorClass = spaceDown || tool === 'pan' ? 'cursor-grab' : tool === 'select' ? 'cursor-default' : 'cursor-crosshair';

  // Export rendering (off-screen, only while exporting)
  let exportSvg = null;
  if (exporting) {
    const b = docBounds(doc) ?? { minX: 0, minY: 0, width: 100, height: 100 };
    const pad = 60;
    const vw = b.width + pad * 2;
    const vh = b.height + pad * 2;
    const pxPerCm = Math.min(4, 2400 / Math.max(vw, vh));
    exportSvg = (
      <svg ref={exportRef} xmlns="http://www.w3.org/2000/svg" width={Math.round(vw * pxPerCm)} height={Math.round(vh * pxPerCm)} viewBox={`${b.minX - pad} ${b.minY - pad} ${vw} ${vh}`} className="plan-export">
        <style>{PLAN_CSS}</style>
        <rect x={b.minX - pad} y={b.minY - pad} width={vw} height={vh} fill="#ffffff" />
        <PlanDrawing doc={doc} px={1 / pxPerCm} layers={layers} typeLabel={typeLabel} colors={colors} />
        <text x={b.minX - pad + 12 / pxPerCm} y={b.minY - pad + 20 / pxPerCm} fontSize={13 / pxPerCm} className="plan-label plan-room-name" fontFamily="Manrope, Arial, sans-serif">
          {planName} · {formatM2(totalArea)} m²
        </text>
      </svg>
    );
  }

  return (
    <div className="planner">
      <div className="planner-toolbar">
        <div className="tb-group">
          <button type="button" className="tb-btn" onClick={undo} disabled={!history.canUndo} title={`${t('planner.undo')} (Ctrl+Z)`}><Icon name="undo" /></button>
          <button type="button" className="tb-btn" onClick={redo} disabled={!history.canRedo} title={`${t('planner.redo')} (Ctrl+Y)`}><Icon name="redo" /></button>
        </div>
        <div className="tb-group">
          <button type="button" className="tb-btn" onClick={() => zoomAt(0.8)} title={t('planner.zoomOut')}><Icon name="zoomOut" /></button>
          <span className="tb-zoom">{view ? Math.round(view.scale * 100) : 100}%</span>
          <button type="button" className="tb-btn" onClick={() => zoomAt(1.25)} title={t('planner.zoomIn')}><Icon name="zoomIn" /></button>
          <button type="button" className="tb-btn" onClick={fit} title={`${t('planner.fit')} (F)`}><Icon name="fit" /></button>
        </div>
        <div className="tb-group">
          <label className="tb-field" title={`${t('planner.gridSnap')} (G)`}>
            <Icon name="grid" />
            <select value={grid} onChange={(e) => setGrid(Number(e.target.value))}>
              <option value={0}>{t('planner.snapOff')}</option>
              {[1, 5, 10, 50].map((g) => <option key={g} value={g}>{g} {t('admin.projects.cm')}</option>)}
            </select>
          </label>
          <button type="button" className={ortho ? 'tb-toggle on' : 'tb-toggle'} onClick={() => setOrtho(!ortho)} aria-pressed={ortho} title={t('planner.orthoHint')}>
            <Icon name="ortho" /> {t('planner.ortho')}
          </button>
          <button type="button" className={wallSnap ? 'tb-toggle on' : 'tb-toggle'} onClick={() => setWallSnap(!wallSnap)} aria-pressed={wallSnap} title={t('planner.wallSnapHint')}>
            <Icon name="magnet" /> {t('planner.wallSnap')}
          </button>
          <LayersMenu layers={layers} onChange={setLayers} />
        </div>
        <div className="tb-group tb-right">
          <button type="button" className="tb-toggle" onClick={() => setExporting('png')} disabled={!!exporting}><Icon name="download" /> PNG</button>
          <button type="button" className="tb-toggle" onClick={() => setExporting('svg')} disabled={!!exporting}><Icon name="download" /> SVG</button>
        </div>
      </div>

      <div className="planner-body">
        <Palette
          tool={tool}
          placing={placing}
          onTool={chooseTool}
          onPlace={startPlacing}
          projectItems={projectItems}
          placedItemIds={new Set(doc.objects.map((o) => o.itemId).filter(Boolean))}
        />

        <div className={`planner-canvas ${cursorClass}`} ref={wrapRef}>
          <svg
            ref={svgRef}
            width={size.w}
            height={size.h}
            viewBox={vb}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={() => setCursor(null)}
            onDoubleClick={() => draft?.kind === 'room' && finishRoom(draft.points)}
            onContextMenu={(e) => e.preventDefault()}
          >
            <style>{PLAN_CSS}</style>
            <defs>
              <pattern id="grid-minor" width={minor} height={minor} patternUnits="userSpaceOnUse">
                <path d={`M ${minor} 0 L 0 0 0 ${minor}`} fill="none" className="plan-grid-minor" />
              </pattern>
              <pattern id="grid-major" width={major} height={major} patternUnits="userSpaceOnUse">
                <rect width={major} height={major} fill="url(#grid-minor)" />
                <path d={`M ${major} 0 L 0 0 0 ${major}`} fill="none" className="plan-grid-major" />
              </pattern>
            </defs>
            {view && <rect x={view.x} y={view.y} width={size.w / view.scale} height={size.h / view.scale} fill="url(#grid-major)" />}
            <PlanDrawing
              doc={doc}
              px={px}
              layers={layers}
              selection={selection}
              interactive={tool === 'select'}
              typeLabel={typeLabel}
              colors={colors}
              overlay={overlay}
            />
          </svg>
          {doc.rooms.length === 0 && !draft && (
            <div className="planner-empty">
              <strong>{t('planner.emptyTitle')}</strong>
              <span>{t('planner.emptyText')}</span>
            </div>
          )}
        </div>

        <PropertiesPanel
          doc={doc}
          selection={selection}
          element={selected}
          colors={colors}
          projectItems={projectItems}
          onSelect={setSelection}
          onCommit={commit}
          onDelete={deleteSelection}
          onDuplicate={duplicate}
          onRotate={rotateSelection}
          totalArea={totalArea}
        />
      </div>

      <div className="planner-status">
        <span className="status-hint">{t(`planner.hints.${tool}`)}</span>
        {draft && (draft.kind === 'room' || draft.kind === 'wall') && (
          <span className="status-length">
            {t('planner.typedLength')}: <strong>{lengthInput || '—'}</strong> {t('admin.projects.cm')}
          </span>
        )}
        <span className="status-right">
          {cursor && <>X {formatCm(cursor.x)} · Y {formatCm(cursor.y)} {t('admin.projects.cm')}</>}
          <span>{t('planner.totalArea')}: {formatM2(totalArea)} m²</span>
        </span>
      </div>
      {exportSvg && <div className="plan-export-host" aria-hidden="true">{exportSvg}</div>}
    </div>
  );
}
