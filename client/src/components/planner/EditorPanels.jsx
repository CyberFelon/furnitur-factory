import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Symbol from './Symbols.jsx';
import Icon from './PlannerIcons.jsx';
import { CATEGORIES, OBJECT_TYPES, typesIn } from './catalog.js';
import { area, dist, edges, formatCm, formatM2, norm, scale, sub, add } from './geometry.js';
import { edgeLength, newObject, splitRoomEdge, stretchEdge, updateElement } from './planDoc.js';
import { TOOLS } from './tools.js';
import ColorPicker from '../admin/ColorPicker.jsx';

// --- Small inputs that commit on blur / Enter (one undo step per edit, not per keystroke) ---

function NumField({ label, value, onCommit, min = 0, step = 1, suffix, disabled }) {
  const [text, setText] = useState(formatCm(value ?? 0));
  useEffect(() => setText(formatCm(value ?? 0)), [value]);
  const commit = () => {
    const v = parseFloat(String(text).replace(',', '.'));
    if (Number.isFinite(v) && v >= min && Math.abs(v - value) > 1e-9) onCommit(v);
    else setText(formatCm(value ?? 0));
  };
  return (
    <label className="pp-field">
      <span>{label}</span>
      <span className="pp-input">
        <input
          type="number"
          value={text}
          min={min}
          step={step}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setText(formatCm(value)); e.currentTarget.blur(); } }}
        />
        {suffix && <em>{suffix}</em>}
      </span>
    </label>
  );
}

function TextField({ label, value, onCommit, multiline, placeholder }) {
  const [text, setText] = useState(value ?? '');
  useEffect(() => setText(value ?? ''), [value]);
  const Input = multiline ? 'textarea' : 'input';
  return (
    <label className="pp-field pp-field-block">
      <span>{label}</span>
      <Input
        value={text}
        rows={multiline ? 3 : undefined}
        placeholder={placeholder}
        maxLength={300}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => text !== (value ?? '') && onCommit(text)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !multiline) e.currentTarget.blur(); }}
      />
    </label>
  );
}

// --- Left: tools + library ---

function SymbolPreview({ type }) {
  const def = OBJECT_TYPES[type];
  const k = 30 / Math.max(def.w, def.d);
  return (
    <svg viewBox={`${-def.w / 2 - 4} ${-def.d / 2 - 4} ${def.w + 8} ${def.d + 8}`} width={Math.max(18, def.w * k + 4)} height={Math.max(14, def.d * k + 4)} className="palette-symbol" aria-hidden="true">
      <Symbol name={def.symbol} w={def.w} d={def.d} />
    </svg>
  );
}

export function Palette({ tool, placing, onTool, onPlace, projectItems, placedItemIds, categories = CATEGORIES }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(() => new Set(['seating', 'kitchen', 'utilities']));
  const toggle = (c) => setOpen((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); return n; });

  return (
    <aside className="planner-palette">
      <div className="palette-section">
        <h3>{t('planner.toolsTitle')}</h3>
        <div className="tool-grid">
          {TOOLS.map((tl) => (
            <button
              key={tl.id}
              type="button"
              className={tool === tl.id ? 'tool-btn active' : 'tool-btn'}
              onClick={() => onTool(tl.id)}
              title={`${t(`planner.tools.${tl.id}`)} (${tl.key.toUpperCase()})`}
            >
              <Icon name={tl.icon} />
              <span>{t(`planner.tools.${tl.id}`)}</span>
              <kbd>{tl.key.toUpperCase()}</kbd>
            </button>
          ))}
        </div>
      </div>

      {projectItems.length > 0 && (
        <div className="palette-section">
          <h3>{t('planner.projectPieces')}</h3>
          <p className="palette-hint">{t('planner.projectPiecesHint')}</p>
          {projectItems.map((item) => {
            const active = tool === 'place' && placing?.itemId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={active ? 'palette-item active' : 'palette-item'}
                onClick={() => onPlace(newObject('box', { x: 0, y: 0 }, {
                  w: item.width || 100, d: item.depth || 60, label: item.name, itemId: item.id, colorId: item.colorId ?? null,
                }))}
              >
                <span className="palette-item-name">{item.name}</span>
                <span className="palette-item-size">
                  {item.width && item.depth ? `${formatCm(item.width)}×${formatCm(item.depth)}` : t('planner.noSize')}
                  {placedItemIds.has(item.id) && ' ✓'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="palette-section">
        <h3>{t('planner.library')}</h3>
        {categories.map((c) => (
          <div key={c} className="palette-category">
            <button type="button" className="palette-cat-toggle" onClick={() => toggle(c)} aria-expanded={open.has(c)}>
              <span>{open.has(c) ? '▾' : '▸'}</span> {t(`planner.categories.${c}`)}
            </button>
            {open.has(c) && (
              <div className="palette-types">
                {typesIn(c).map((type) => {
                  const active = tool === 'place' && placing?.type === type && !placing?.itemId;
                  return (
                    <button
                      key={type}
                      type="button"
                      className={active ? 'palette-type active' : 'palette-type'}
                      onClick={() => onPlace(newObject(type, { x: 0, y: 0 }))}
                      title={t(`planner.types.${type}`)}
                    >
                      <span className="palette-type-icon"><SymbolPreview type={type} /></span>
                      <span>{t(`planner.types.${type}`)}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}

// --- Top: layer visibility ---

export function LayersMenu({ layers, onChange }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  return (
    <div className="tb-menu" ref={ref}>
      <button type="button" className="tb-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name="layers" /> {t('planner.layers.title')}
      </button>
      {open && (
        <div className="tb-popover">
          {Object.keys(layers).map((k) => (
            <label key={k} className="tb-check">
              <input type="checkbox" checked={layers[k]} onChange={(e) => onChange({ ...layers, [k]: e.target.checked })} />
              {t(`planner.layers.${k}`)}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Right: properties of the selection (or of the plan) ---

export function PropertiesPanel({
  doc, selection, element, colors, projectItems, onSelect, onCommit, onDelete, onDuplicate, onRotate, totalArea,
}) {
  const { t } = useTranslation();
  const cm = t('admin.projects.cm');
  const set = (patch) => onCommit((d) => updateElement(d, selection, patch));

  let body;
  if (!element) {
    body = (
      <>
        <h3>{t('planner.props.plan')}</h3>
        <NumField label={t('planner.props.ceilingHeight')} value={doc.ceilingHeight ?? 270} suffix={cm} onCommit={(v) => onCommit((d) => ({ ...d, ceilingHeight: v }))} />
        <dl className="pp-stats">
          <div><dt>{t('planner.totalArea')}</dt><dd>{formatM2(totalArea)} m²</dd></div>
          <div><dt>{t('planner.props.rooms')}</dt><dd>{doc.rooms.length}</dd></div>
          <div><dt>{t('planner.props.pieces')}</dt><dd>{doc.objects.length}</dd></div>
          <div><dt>{t('planner.props.openings')}</dt><dd>{doc.openings.length}</dd></div>
        </dl>
        {doc.rooms.map((r) => (
          <button key={r.id} type="button" className="pp-link" onClick={() => onSelect({ kind: 'room', id: r.id })}>
            {r.name || t('planner.props.unnamedRoom')} · {formatM2(area(r.points))} m²
          </button>
        ))}
        <h3 className="pp-sub"><Icon name="keyboard" /> {t('planner.shortcuts.title')}</h3>
        <ul className="pp-shortcuts">
          {['draw', 'type', 'finish', 'snap', 'rotate', 'nudge', 'duplicate', 'delete', 'undo', 'pan', 'zoom', 'save'].map((k) => (
            <li key={k}>{t(`planner.shortcuts.${k}`)}</li>
          ))}
        </ul>
      </>
    );
  } else if (selection.kind === 'room') {
    const room = element;
    const edgeIndex = selection.edge;
    const perimeter = edges(room.points).reduce((s, [a, b]) => s + dist(a, b), 0);
    body = (
      <>
        <h3>{t('planner.props.room')}</h3>
        <TextField label={t('planner.props.name')} value={room.name} placeholder={t('planner.props.roomNamePlaceholder')} onCommit={(name) => set({ name })} />
        <NumField label={t('planner.props.wallThickness')} value={room.wallThickness} min={1} suffix={cm} onCommit={(v) => set({ wallThickness: v })} />
        <dl className="pp-stats">
          <div><dt>{t('planner.props.area')}</dt><dd>{formatM2(area(room.points))} m²</dd></div>
          <div><dt>{t('planner.props.perimeter')}</dt><dd>{formatCm(perimeter)} {cm}</dd></div>
          <div><dt>{t('planner.props.volume')}</dt><dd>{((area(room.points) * (doc.ceilingHeight ?? 270)) / 1e6).toFixed(1)} m³</dd></div>
        </dl>
        <h4 className="pp-sub">{t('planner.props.walls')}</h4>
        <p className="pp-hint">{t('planner.props.wallsHint')}</p>
        <ol className="pp-walls">
          {room.points.map((_, i) => (
            <li key={i} className={edgeIndex === i ? 'active' : undefined}>
              <button type="button" className="pp-wall-no" onClick={() => onSelect({ kind: 'room', id: room.id, edge: i })}>{i + 1}</button>
              <NumField label="" value={edgeLength(room, i)} min={1} suffix={cm} onCommit={(v) => onCommit((d) => updateElement(d, selection, stretchEdge(room, i, v)))} />
            </li>
          ))}
        </ol>
        {edgeIndex != null && (
          <button type="button" className="pp-btn" onClick={() => onCommit((d) => splitRoomEdge(d, room.id, edgeIndex))}>
            <Icon name="split" /> {t('planner.props.splitWall', { n: edgeIndex + 1 })}
          </button>
        )}
      </>
    );
  } else if (selection.kind === 'wall') {
    const w = element;
    const a = { x: w.x1, y: w.y1 };
    const b = { x: w.x2, y: w.y2 };
    body = (
      <>
        <h3>{t('planner.props.wall')}</h3>
        <NumField label={t('planner.props.length')} value={dist(a, b)} min={1} suffix={cm} onCommit={(v) => { const e = add(a, scale(norm(sub(b, a)), v)); set({ x2: e.x, y2: e.y }); }} />
        <NumField label={t('planner.props.thickness')} value={w.thickness} min={1} suffix={cm} onCommit={(v) => set({ thickness: v })} />
      </>
    );
  } else if (selection.kind === 'opening') {
    const o = element;
    const room = doc.rooms.find((r) => r.id === o.roomId);
    const wallLen = room ? edgeLength(room, o.edge) : 0;
    const fromStart = o.offset - o.width / 2;
    body = (
      <>
        <h3>{t(`planner.tools.${o.type}`)}</h3>
        <label className="pp-field">
          <span>{t('planner.props.type')}</span>
          <select value={o.type} onChange={(e) => set({ type: e.target.value })}>
            {['door', 'window', 'opening'].map((k) => <option key={k} value={k}>{t(`planner.tools.${k}`)}</option>)}
          </select>
        </label>
        <NumField label={t('planner.props.width')} value={o.width} min={10} suffix={cm} onCommit={(v) => set({ width: Math.min(v, wallLen) })} />
        <NumField label={t('planner.props.fromCorner')} value={fromStart} suffix={cm} onCommit={(v) => set({ offset: Math.min(wallLen - o.width / 2, v + o.width / 2) })} />
        <NumField label={t('planner.props.fromOtherCorner')} value={wallLen - o.offset - o.width / 2} suffix={cm} onCommit={(v) => set({ offset: Math.max(o.width / 2, wallLen - v - o.width / 2) })} />
        <p className="pp-hint">{t('planner.props.onWall', { n: o.edge + 1, length: formatCm(wallLen) })}</p>
        {o.type === 'door' && (
          <div className="pp-buttons">
            <button type="button" className="pp-btn" onClick={() => set({ hinge: o.hinge === 'end' ? 'start' : 'end' })}><Icon name="flip" /> {t('planner.props.flipHinge')}</button>
            <button type="button" className="pp-btn" onClick={() => set({ swing: o.swing === 'out' ? 'in' : 'out' })}><Icon name="door" /> {o.swing === 'out' ? t('planner.props.swingIn') : t('planner.props.swingOut')}</button>
          </div>
        )}
      </>
    );
  } else if (selection.kind === 'object') {
    const o = element;
    const def = OBJECT_TYPES[o.type] ?? OBJECT_TYPES.box;
    const linked = o.itemId ? projectItems.find((i) => i.id === o.itemId) : null;
    body = (
      <>
        <h3>{o.label || t(`planner.types.${o.type}`)}</h3>
        {linked && <p className="pp-hint">{t('planner.props.linkedPiece', { name: linked.name })}</p>}
        <TextField label={t('planner.props.label')} value={o.label} placeholder={t(`planner.types.${o.type}`)} onCommit={(label) => set({ label })} />
        <div className="pp-row">
          <NumField label={t('planner.props.width')} value={o.w} min={1} suffix={cm} onCommit={(v) => set({ w: v })} />
          <NumField label={t('planner.props.depth')} value={o.d} min={1} suffix={cm} onCommit={(v) => set({ d: v })} />
        </div>
        <NumField label={t('planner.props.rotation')} value={o.rotation ?? 0} step={15} suffix="°" onCommit={(v) => set({ rotation: ((v % 360) + 360) % 360 })} />
        <div className="pp-buttons">
          <button type="button" className="pp-btn" onClick={() => onRotate(90)}><Icon name="rotate" /> 90°</button>
          <button type="button" className="pp-btn" onClick={onDuplicate}><Icon name="duplicate" /> {t('planner.props.duplicate')}</button>
        </div>
        {def.category !== 'utilities' && colors.length > 0 && (
          <div className="pp-field pp-field-block">
            <span>{t('planner.props.finish')}</span>
            <ColorPicker colors={colors} value={o.colorId ?? null} onChange={(colorId) => set({ colorId })} />
          </div>
        )}
      </>
    );
  } else if (selection.kind === 'dimension') {
    const d = element;
    body = (
      <>
        <h3>{t('planner.tools.dimension')}</h3>
        <dl className="pp-stats"><div><dt>{t('planner.props.length')}</dt><dd>{formatCm(dist({ x: d.x1, y: d.y1 }, { x: d.x2, y: d.y2 }))} {cm}</dd></div></dl>
      </>
    );
  } else if (selection.kind === 'note') {
    body = (
      <>
        <h3>{t('planner.tools.text')}</h3>
        <TextField label={t('planner.props.text')} value={element.text} multiline onCommit={(text) => set({ text })} />
      </>
    );
  }

  return (
    <aside className="planner-props">
      {body}
      {element && (
        <button type="button" className="pp-btn pp-danger" onClick={onDelete}>
          <Icon name="trash" /> {t('admin.common.delete')} <kbd>Del</kbd>
        </button>
      )}
    </aside>
  );
}
