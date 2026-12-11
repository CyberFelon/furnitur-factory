// Plan symbols, drawn in local coordinates: centred on (0, 0), width w along x, depth d along y,
// back at -y and front at +y. Strokes use vector-effect so they stay thin at any zoom.

const S = { vectorEffect: 'non-scaling-stroke' };

function Rect({ x, y, w, h, rx = 0, className = 'sym-line', ...rest }) {
  return <rect x={x} y={y} width={Math.max(w, 0.1)} height={Math.max(h, 0.1)} rx={rx} className={className} {...S} {...rest} />;
}
const Line = ({ x1, y1, x2, y2, className = 'sym-line' }) => <line x1={x1} y1={y1} x2={x2} y2={y2} className={className} {...S} />;
const Circle = ({ cx, cy, r, className = 'sym-line' }) => <circle cx={cx} cy={cy} r={Math.max(r, 0.1)} className={className} {...S} />;

const SYMBOLS = {
  box: ({ w, d }) => <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />,

  sofa: ({ w, d }) => {
    const arm = Math.min(w * 0.14, 22);
    const back = Math.min(d * 0.25, 22);
    const seatW = w - arm * 2;
    const seats = Math.max(1, Math.round(seatW / 70));
    return (
      <>
        <Rect x={-w / 2} y={-d / 2} w={w} h={d} rx={6} className="sym-body" />
        <Rect x={-w / 2} y={-d / 2} w={w} h={back} rx={4} />
        <Rect x={-w / 2} y={-d / 2} w={arm} h={d} rx={4} />
        <Rect x={w / 2 - arm} y={-d / 2} w={arm} h={d} rx={4} />
        {Array.from({ length: seats - 1 }, (_, i) => {
          const x = -w / 2 + arm + (seatW / seats) * (i + 1);
          return <Line key={i} x1={x} y1={-d / 2 + back} x2={x} y2={d / 2 - 4} />;
        })}
      </>
    );
  },

  sofaCorner: ({ w, d }) => {
    const depth = Math.min(95, d * 0.55, w * 0.4);
    const back = Math.min(depth * 0.25, 22);
    const path = `M ${-w / 2} ${-d / 2} H ${w / 2} V ${-d / 2 + depth} H ${-w / 2 + depth} V ${d / 2} H ${-w / 2} Z`;
    return (
      <>
        <path d={path} className="sym-body" {...S} />
        <Rect x={-w / 2} y={-d / 2} w={w} h={back} />
        <Rect x={-w / 2} y={-d / 2} w={back} h={d} />
        <Line x1={-w / 2 + depth} y1={-d / 2 + back} x2={-w / 2 + depth} y2={-d / 2 + depth} />
      </>
    );
  },

  chair: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2 + d * 0.15} w={w} h={d * 0.85} rx={4} className="sym-body" />
      <Rect x={-w / 2} y={-d / 2} w={w} h={d * 0.18} rx={3} />
    </>
  ),

  bedDouble: ({ w, d }) => bed(w, d, 2),
  bedSingle: ({ w, d }) => bed(w, d, 1),

  table: ({ w, d }) => <Rect x={-w / 2} y={-d / 2} w={w} h={d} rx={3} className="sym-body" />,
  tableRound: ({ w, d }) => <ellipse cx={0} cy={0} rx={w / 2} ry={d / 2} className="sym-body" {...S} />,

  desk: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
      <Rect x={w / 2 - Math.min(45, w * 0.35)} y={-d / 2} w={Math.min(45, w * 0.35)} h={d} />
    </>
  ),

  wardrobe: ({ w, d }) => {
    const doors = Math.max(1, Math.round(w / 50));
    return (
      <>
        <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
        <Line x1={-w / 2} y1={0} x2={w / 2} y2={0} className="sym-thin" />
        {Array.from({ length: doors - 1 }, (_, i) => {
          const x = -w / 2 + (w / doors) * (i + 1);
          return <Line key={i} x1={x} y1={-d / 2} x2={x} y2={d / 2} />;
        })}
      </>
    );
  },

  drawers: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
      <Line x1={-w / 2 + 4} y1={d / 2 - 6} x2={w / 2 - 4} y2={d / 2 - 6} className="sym-thin" />
    </>
  ),

  shelving: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
      <Line x1={-w / 2} y1={-d / 2} x2={w / 2} y2={d / 2} className="sym-thin" />
      <Line x1={-w / 2} y1={d / 2} x2={w / 2} y2={-d / 2} className="sym-thin" />
    </>
  ),

  tvUnit: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
      <Rect x={-w * 0.35} y={-d / 2 + 3} w={w * 0.7} h={Math.min(6, d * 0.2)} className="sym-fill-dark" />
    </>
  ),

  baseCabinet: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
      <Line x1={-w / 2} y1={d / 2 - 4} x2={w / 2} y2={d / 2 - 4} className="sym-thin" />
    </>
  ),

  wallCabinet: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-dashed" />
      <Line x1={-w / 2} y1={-d / 2} x2={w / 2} y2={d / 2} className="sym-thin sym-dashed-line" />
    </>
  ),

  fridge: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
      <Rect x={-w / 2 + 4} y={-d / 2 + 4} w={w - 8} h={d - 12} className="sym-thin" />
    </>
  ),

  hob: ({ w, d }) => {
    const r = Math.min(w, d) * 0.16;
    return (
      <>
        <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => (
          <Circle key={`${sx}${sy}`} cx={(sx * w) / 4.2} cy={(sy * d) / 4.2} r={r} />
        ))}
      </>
    );
  },

  kitchenSink: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
      <Rect x={-w / 2 + 6} y={-d / 2 + 8} w={w * 0.55} h={d - 16} rx={5} />
      <Circle cx={-w / 2 + 6 + w * 0.275} cy={0} r={2.5} />
    </>
  ),

  dishwasher: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
      <Line x1={-w / 2} y1={-d / 2} x2={w / 2} y2={d / 2} className="sym-thin" />
      <Line x1={-w / 2} y1={d / 2} x2={w / 2} y2={-d / 2} className="sym-thin" />
    </>
  ),

  bathtub: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} rx={4} className="sym-body" />
      <Rect x={-w / 2 + 7} y={-d / 2 + 7} w={w - 14} h={d - 14} rx={Math.min(d, w) * 0.3} />
      <Circle cx={w / 2 - 20} cy={0} r={2.5} />
    </>
  ),

  shower: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-body" />
      <Line x1={-w / 2} y1={-d / 2} x2={w / 2} y2={d / 2} className="sym-thin" />
      <Line x1={-w / 2} y1={d / 2} x2={w / 2} y2={-d / 2} className="sym-thin" />
      <Circle cx={0} cy={0} r={3} />
    </>
  ),

  toilet: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d * 0.28} rx={3} className="sym-body" />
      <ellipse cx={0} cy={-d / 2 + d * 0.28 + (d * 0.72) / 2} rx={w * 0.42} ry={(d * 0.72) / 2} className="sym-body" {...S} />
    </>
  ),

  washbasin: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} rx={4} className="sym-body" />
      <ellipse cx={0} cy={d * 0.05} rx={w * 0.34} ry={d * 0.3} {...S} className="sym-line" />
    </>
  ),

  // --- Utilities ---
  socket: ({ w }) => (
    <>
      <Circle cx={0} cy={0} r={w / 2} className="sym-util sym-electric" />
      <Line x1={-w * 0.18} y1={-w * 0.2} x2={-w * 0.18} y2={w * 0.2} className="sym-electric-line" />
      <Line x1={w * 0.18} y1={-w * 0.2} x2={w * 0.18} y2={w * 0.2} className="sym-electric-line" />
    </>
  ),
  switch: ({ w }) => (
    <>
      <Circle cx={0} cy={0} r={w / 2} className="sym-util sym-electric" />
      <Line x1={0} y1={0} x2={w * 0.45} y2={-w * 0.45} className="sym-electric-line" />
    </>
  ),
  light: ({ w }) => (
    <>
      <Circle cx={0} cy={0} r={w / 2} className="sym-util sym-electric" />
      <Line x1={-w * 0.35} y1={-w * 0.35} x2={w * 0.35} y2={w * 0.35} className="sym-electric-line" />
      <Line x1={-w * 0.35} y1={w * 0.35} x2={w * 0.35} y2={-w * 0.35} className="sym-electric-line" />
    </>
  ),
  radiator: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-util sym-heat" />
      {Array.from({ length: Math.max(1, Math.floor(w / 10)) - 1 }, (_, i) => {
        const x = -w / 2 + 10 * (i + 1);
        return <Line key={i} x1={x} y1={-d / 2} x2={x} y2={d / 2} className="sym-heat-line" />;
      })}
    </>
  ),
  water: ({ w }) => <Circle cx={0} cy={0} r={w / 2} className="sym-util sym-water" />,
  drain: ({ w }) => (
    <>
      <Circle cx={0} cy={0} r={w / 2} className="sym-util sym-drain" />
      <Line x1={-w / 2} y1={0} x2={w / 2} y2={0} className="sym-drain-line" />
      <Line x1={0} y1={-w / 2} x2={0} y2={w / 2} className="sym-drain-line" />
    </>
  ),
  gas: ({ w }) => <path d={`M 0 ${-w / 2} L ${w / 2} ${w / 2} L ${-w / 2} ${w / 2} Z`} className="sym-util sym-gas" {...S} />,
  vent: ({ w, d }) => (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-util sym-vent" />
      {[-0.25, 0, 0.25].map((k) => <Line key={k} x1={-w / 2} y1={d * k} x2={w / 2} y2={d * k} className="sym-vent-line" />)}
    </>
  ),
  column: ({ w, d }) => <Rect x={-w / 2} y={-d / 2} w={w} h={d} className="sym-column" />,
};

function bed(w, d, pillows) {
  const pw = (w - 12 - (pillows - 1) * 6) / pillows;
  return (
    <>
      <Rect x={-w / 2} y={-d / 2} w={w} h={d} rx={3} className="sym-body" />
      <Rect x={-w / 2} y={-d / 2} w={w} h={Math.min(10, d * 0.06)} className="sym-fill-dark" />
      {Array.from({ length: pillows }, (_, i) => (
        <Rect key={i} x={-w / 2 + 6 + i * (pw + 6)} y={-d / 2 + 14} w={pw} h={Math.min(35, d * 0.17)} rx={6} />
      ))}
      <Line x1={-w / 2} y1={-d / 2 + d * 0.33} x2={w / 2} y2={-d / 2 + d * 0.33} />
      <Line x1={-w / 2} y1={-d / 2 + d * 0.33} x2={-w / 2 + w * 0.25} y2={-d / 2 + d * 0.45} className="sym-thin" />
    </>
  );
}

export default function Symbol({ name, w, d }) {
  const draw = SYMBOLS[name] ?? SYMBOLS.box;
  return draw({ w, d });
}
