import PlanDrawing from './PlanDrawing.jsx';
import { PLAN_CSS } from './planStyles.js';
import { docBounds, normalizeDoc } from './planDoc.js';

const LAYERS = { labels: false, furniture: true, utilities: true, dimensions: false, notes: false };

// Read-only miniature of a plan (e.g. on the project page). `width` = rendered width in px.
export default function PlanThumbnail({ data, width = 260, height = 170, colors }) {
  const doc = normalizeDoc(data);
  const b = docBounds(doc);
  if (!b) return <div className="plan-thumb plan-thumb-empty" style={{ width, height }} />;
  const pad = Math.max(b.width, b.height) * 0.08 + 20;
  const vw = b.width + pad * 2;
  const vh = b.height + pad * 2;
  const px = Math.max(vw / width, vh / height);
  return (
    <svg className="plan-thumb" width={width} height={height} viewBox={`${b.minX - pad} ${b.minY - pad} ${vw} ${vh}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <style>{PLAN_CSS}</style>
      <PlanDrawing doc={doc} px={px} layers={LAYERS} colors={colors} />
    </svg>
  );
}
