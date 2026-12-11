import Symbol from './Symbols.jsx';
import { OBJECT_TYPES } from './catalog.js';
import {
  add, area, centroid, cross, deg, dist, edges, formatCm, formatM2, inwardNormal, norm, offsetPolygon, perp, scale, sub,
} from './geometry.js';
import { openingGeometry } from './planDoc.js';

// Renders a plan document as SVG content (no <svg> wrapper). Used by the editor, the thumbnails and the exports.
// `px` = centimetres per screen pixel, so labels and handles keep a constant on-screen size at any zoom.
// Interactive elements carry data-kind / data-id / data-handle attributes; the editor uses them for hit testing.

const pts = (points) => points.map((p) => `${p.x},${p.y}`).join(' ');
const readable = (angle) => (angle > 90 || angle < -90 ? angle + 180 : angle);

function Label({ at, angle = 0, px, size = 11, children, className = '', halo = true }) {
  return (
    <text
      x={at.x}
      y={at.y}
      transform={angle ? `rotate(${readable(angle)} ${at.x} ${at.y})` : undefined}
      fontSize={size * px}
      className={`plan-label ${className}${halo ? ' plan-halo' : ''}`}
      strokeWidth={3 * px}
      textAnchor="middle"
      dominantBaseline="central"
    >
      {children}
    </text>
  );
}

function Room({ room, px, layers, selected, selectedEdge, interactive }) {
  if (room.points.length < 3) return null;
  const outer = offsetPolygon(room.points, room.wallThickness);
  const c = centroid(room.points);
  return (
    <g>
      <polygon points={pts(room.points)} className="plan-floor" data-kind={interactive ? 'room' : undefined} data-id={room.id} />
      <path
        d={`M ${pts(outer)} Z M ${pts(room.points)} Z`}
        fillRule="evenodd"
        className="plan-wall"
        data-kind={interactive ? 'room' : undefined}
        data-id={room.id}
      />
      {layers.labels && edges(room.points).map(([a, b], i) => {
        const n = inwardNormal(room.points, i);
        const mid = add(scale(add(a, b), 0.5), scale(n, 14 * px));
        return (
          <Label key={i} at={mid} angle={deg(Math.atan2(b.y - a.y, b.x - a.x))} px={px} size={11}>
            {formatCm(dist(a, b))}
          </Label>
        );
      })}
      {layers.labels && (
        <>
          {room.name && <Label at={{ x: c.x, y: c.y - 9 * px }} px={px} size={13} className="plan-room-name">{room.name}</Label>}
          <Label at={{ x: c.x, y: c.y + (room.name ? 9 : 0) * px }} px={px} size={11} className="plan-room-area">
            {formatM2(area(room.points))} m²
          </Label>
        </>
      )}
      {interactive && edges(room.points).map(([a, b], i) => (
        <line
          key={`hit${i}`}
          x1={a.x} y1={a.y} x2={b.x} y2={b.y}
          className="plan-hit"
          strokeWidth={12 * px}
          data-kind="room"
          data-id={room.id}
          data-edge={i}
        />
      ))}
      {selected && (
        <>
          <polygon points={pts(room.points)} className="plan-selected-outline" />
          {selectedEdge != null && (() => {
            const [a, b] = [room.points[selectedEdge], room.points[(selectedEdge + 1) % room.points.length]];
            return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="plan-selected-edge" strokeWidth={4 * px} />;
          })()}
          {room.points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={5 * px} className="plan-handle" data-kind="room" data-id={room.id} data-handle="vertex" data-index={i} />
          ))}
        </>
      )}
    </g>
  );
}

function Opening({ doc, opening, px, selected, interactive }) {
  const g = openingGeometry(doc, opening);
  if (!g) return null;
  const { dir, normal, center, thickness } = g;
  const half = opening.width / 2;
  const j1 = add(center, scale(dir, -half));
  const j2 = add(center, scale(dir, half));
  const out = scale(normal, -(thickness + 1));
  const inn = scale(normal, 1);
  const cut = [add(j1, inn), add(j2, inn), add(j2, out), add(j1, out)];
  const data = interactive ? { 'data-kind': 'opening', 'data-id': opening.id } : {};

  let symbol = null;
  if (opening.type === 'door') {
    const hinge = opening.hinge === 'end' ? j2 : j1;
    const other = opening.hinge === 'end' ? j1 : j2;
    const swingDir = opening.swing === 'out' ? scale(normal, -1) : normal;
    const leafEnd = add(hinge, scale(swingDir, opening.width));
    const sweep = cross(sub(leafEnd, hinge), sub(other, hinge)) > 0 ? 1 : 0;
    symbol = (
      <>
        <line x1={hinge.x} y1={hinge.y} x2={leafEnd.x} y2={leafEnd.y} className="plan-door-leaf" />
        <path d={`M ${leafEnd.x} ${leafEnd.y} A ${opening.width} ${opening.width} 0 0 ${sweep} ${other.x} ${other.y}`} className="plan-door-arc" />
      </>
    );
  } else if (opening.type === 'window') {
    const lines = [0.33, 0.67].map((k) => {
      const o = scale(normal, -thickness * k);
      return <line key={k} x1={j1.x + o.x} y1={j1.y + o.y} x2={j2.x + o.x} y2={j2.y + o.y} className="plan-window-line" />;
    });
    symbol = (
      <>
        <polygon points={pts(cut)} className="plan-window-glass" />
        {lines}
      </>
    );
  }

  return (
    <g {...data}>
      <polygon points={pts(cut)} className="plan-opening-cut" />
      {[j1, j2].map((j, i) => {
        const o = add(j, scale(normal, -thickness));
        return <line key={i} x1={j.x} y1={j.y} x2={o.x} y2={o.y} className={opening.type === 'opening' ? 'plan-jamb-dashed' : 'plan-jamb'} />;
      })}
      {symbol}
      {selected && <polygon points={pts(cut)} className="plan-selected-outline" strokeWidth={2 * px} />}
      {interactive && <polygon points={pts(cut)} className="plan-hit-fill" />}
    </g>
  );
}

function PlacedObject({ obj, px, typeLabel, colors, selected, interactive, ghost }) {
  const def = OBJECT_TYPES[obj.type] ?? OBJECT_TYPES.box;
  const fill = obj.colorId ? colors?.find((c) => c.id === obj.colorId)?.hex : null;
  const utility = def.category === 'utilities';
  const text = obj.label || (utility ? '' : typeLabel(obj.type));
  const data = interactive && !ghost ? { 'data-kind': 'object', 'data-id': obj.id } : {};
  // Only label a piece when the text fits across it (roughly 0.55 em per character); the full name is in the properties panel.
  const across = Math.abs(Math.sin(((obj.rotation ?? 0) * Math.PI) / 180)) > 0.7 ? obj.d : obj.w;
  const fits = (str, size) => str.length * size * 0.55 * px <= across * 0.95;
  return (
    <g className={`${ghost ? 'plan-ghost' : ''} ${utility ? 'plan-utility' : 'plan-furniture'}`} {...data}>
      <g transform={`translate(${obj.x} ${obj.y}) rotate(${obj.rotation ?? 0})`} style={fill ? { '--obj-fill': fill } : undefined}>
        <Symbol name={def.symbol} w={obj.w} d={obj.d} />
        {interactive && <rect x={-obj.w / 2} y={-obj.d / 2} width={obj.w} height={obj.d} className="plan-hit-fill" />}
        {selected && (
          <>
            <rect x={-obj.w / 2} y={-obj.d / 2} width={obj.w} height={obj.d} className="plan-selected-outline" />
            <line x1={0} y1={-obj.d / 2} x2={0} y2={-obj.d / 2 - 22 * px} className="plan-handle-stem" />
            <circle cx={0} cy={-obj.d / 2 - 22 * px} r={6 * px} className="plan-handle plan-handle-rotate" data-kind="object" data-id={obj.id} data-handle="rotate" />
            <rect x={obj.w / 2 - 5 * px} y={obj.d / 2 - 5 * px} width={10 * px} height={10 * px} className="plan-handle" data-kind="object" data-id={obj.id} data-handle="resize" />
          </>
        )}
      </g>
      {text && (!utility || obj.label) && Math.min(obj.w, obj.d) / px > 26 && fits(text, 10) && (
        <Label at={{ x: obj.x, y: obj.y - (utility ? 0 : 6 * px) }} px={px} size={10} className="plan-object-label">{text}</Label>
      )}
      {!utility && Math.min(obj.w, obj.d) / px > 40 && fits(`${formatCm(obj.w)}×${formatCm(obj.d)}`, 9) && (
        <Label at={{ x: obj.x, y: obj.y + 7 * px }} px={px} size={9} className="plan-object-size">
          {formatCm(obj.w)}×{formatCm(obj.d)}
        </Label>
      )}
    </g>
  );
}

export function DimensionLine({ a, b, px, className = 'plan-dimension', data, selected }) {
  const length = dist(a, b);
  if (length < 0.5) return null;
  const n = norm(perp(sub(b, a)));
  const tick = scale(n, 6 * px);
  const angle = deg(Math.atan2(b.y - a.y, b.x - a.x));
  const flip = angle > 90 || angle < -90 ? -1 : 1;
  const labelAt = add(scale(add(a, b), 0.5), scale(n, -9 * px * flip));
  return (
    <g className={className} {...data}>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      <line x1={a.x - tick.x} y1={a.y - tick.y} x2={a.x + tick.x} y2={a.y + tick.y} />
      <line x1={b.x - tick.x} y1={b.y - tick.y} x2={b.x + tick.x} y2={b.y + tick.y} />
      <Label at={labelAt} angle={angle} px={px} size={11} className="plan-dimension-label">{formatCm(length)}</Label>
      {data && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="plan-hit" strokeWidth={10 * px} />}
      {selected && data && [a, b].map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={5 * px} className="plan-handle" data-kind="dimension" data-id={data['data-id']} data-handle="end" data-index={i} />
      ))}
    </g>
  );
}

export default function PlanDrawing({
  doc, px, layers, selection, interactive = false, typeLabel = (t) => t, colors, overlay = null,
}) {
  const isSel = (kind, id) => selection?.kind === kind && selection.id === id;
  return (
    <g className="plan">
      {doc.rooms.map((room) => (
        <Room
          key={room.id}
          room={room}
          px={px}
          layers={layers}
          interactive={interactive}
          selected={isSel('room', room.id)}
          selectedEdge={isSel('room', room.id) ? selection.edge : null}
        />
      ))}
      {doc.walls.map((w) => (
        <g key={w.id} data-kind={interactive ? 'wall' : undefined} data-id={w.id}>
          <line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} className="plan-free-wall" strokeWidth={w.thickness} />
          {layers.labels && (
            <Label at={add(scale(add({ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }), 0.5), scale(norm(perp(sub({ x: w.x2, y: w.y2 }, { x: w.x1, y: w.y1 }))), (w.thickness / 2) + 10 * px))} angle={deg(Math.atan2(w.y2 - w.y1, w.x2 - w.x1))} px={px}>
              {formatCm(dist({ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }))}
            </Label>
          )}
          {interactive && <line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} className="plan-hit" strokeWidth={Math.max(w.thickness, 12 * px)} />}
          {isSel('wall', w.id) && (
            <>
              <line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} className="plan-selected-edge" strokeWidth={3 * px} />
              {[[w.x1, w.y1], [w.x2, w.y2]].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={5 * px} className="plan-handle" data-kind="wall" data-id={w.id} data-handle="end" data-index={i} />
              ))}
            </>
          )}
        </g>
      ))}
      {doc.openings.map((o) => (
        <Opening key={o.id} doc={doc} opening={o} px={px} interactive={interactive} selected={isSel('opening', o.id)} />
      ))}
      {doc.objects
        .filter((o) => (OBJECT_TYPES[o.type]?.category === 'utilities' ? layers.utilities : layers.furniture))
        .map((o) => (
          <PlacedObject key={o.id} obj={o} px={px} typeLabel={typeLabel} colors={colors} interactive={interactive} selected={isSel('object', o.id)} />
        ))}
      {layers.dimensions && doc.dimensions.map((d) => (
        <DimensionLine
          key={d.id}
          a={{ x: d.x1, y: d.y1 }}
          b={{ x: d.x2, y: d.y2 }}
          px={px}
          selected={isSel('dimension', d.id)}
          data={interactive ? { 'data-kind': 'dimension', 'data-id': d.id } : undefined}
        />
      ))}
      {layers.notes && doc.notes.map((n) => (
        <g key={n.id} data-kind={interactive ? 'note' : undefined} data-id={n.id}>
          <Label at={n} px={px} size={12} className={`plan-note${isSel('note', n.id) ? ' plan-note-selected' : ''}`}>{n.text}</Label>
        </g>
      ))}
      {overlay}
    </g>
  );
}

export { PlacedObject };
