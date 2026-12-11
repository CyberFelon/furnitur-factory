// Styles of the plan drawing. Embedded as <style> in every plan SVG (editor, thumbnails, exported files),
// so an exported SVG/PNG looks exactly like the editor. Colours follow architectural drawing conventions.
export const PLAN_CSS = `
.plan { font-family: 'Manrope', 'Noto Sans Armenian', Arial, sans-serif; }
.plan-floor { fill: #fbf8f3; }
.plan-wall { fill: #3d3833; }
.plan-free-wall { stroke: #3d3833; stroke-linecap: square; }
.plan-hit { stroke: transparent; fill: none; pointer-events: stroke; }
.plan-hit-fill { fill: transparent; stroke: none; }
.plan-label { fill: #5a4f45; font-weight: 500; pointer-events: none; } /* clicks go to what is underneath */
.plan-halo { paint-order: stroke; stroke: #fbf8f3; stroke-linejoin: round; }
.plan-room-name { fill: #2b2118; font-weight: 700; }
.plan-room-area { fill: #7a6e63; }
.plan-opening-cut { fill: #fbf8f3; stroke: none; }
.plan-jamb, .plan-jamb-dashed { stroke: #3d3833; stroke-width: 1.2; vector-effect: non-scaling-stroke; }
.plan-jamb-dashed { stroke-dasharray: 3 3; }
.plan-door-leaf { stroke: #3d3833; stroke-width: 2; vector-effect: non-scaling-stroke; }
.plan-door-arc { stroke: #8a7f74; stroke-width: 1; stroke-dasharray: 4 3; fill: none; vector-effect: non-scaling-stroke; }
.plan-window-glass { fill: #e3eefc; stroke: none; }
.plan-window-line { stroke: #2f6fd6; stroke-width: 1.2; vector-effect: non-scaling-stroke; }
.sym-body { fill: var(--obj-fill, #ffffff); fill-opacity: 1; stroke: #5c4a3a; stroke-width: 1.2; }
.sym-line { fill: none; stroke: #5c4a3a; stroke-width: 1; }
.sym-thin { fill: none; stroke: #9c8b7a; stroke-width: 0.7; }
.sym-dashed { fill: none; stroke: #5c4a3a; stroke-width: 1; stroke-dasharray: 5 3; }
.sym-dashed-line { stroke-dasharray: 5 3; }
.sym-fill-dark { fill: #a08f7e; stroke: #5c4a3a; stroke-width: 0.8; }
.sym-util { stroke-width: 1.2; }
.sym-electric { fill: #fff7e6; stroke: #d97706; }
.sym-electric-line { stroke: #d97706; stroke-width: 1.2; }
.sym-heat { fill: #fff1ea; stroke: #ea580c; }
.sym-heat-line { stroke: #ea580c; stroke-width: 0.8; }
.sym-water { fill: #2f6fd6; stroke: #1e4fa0; }
.sym-drain { fill: #e8f0fb; stroke: #1e4fa0; }
.sym-drain-line { stroke: #1e4fa0; stroke-width: 1; }
.sym-gas { fill: #fde047; stroke: #b91c1c; }
.sym-vent { fill: #f3f4f6; stroke: #6b7280; }
.sym-vent-line { stroke: #6b7280; stroke-width: 0.8; }
.sym-column { fill: #57534e; stroke: #292524; stroke-width: 1; }
.plan-object-label { fill: #2b2118; font-weight: 600; }
.plan-object-size { fill: #7a6e63; }
.plan-dimension line { stroke: #b45309; stroke-width: 1; vector-effect: non-scaling-stroke; }
.plan-dimension .plan-hit { stroke: transparent; }
.plan-dimension-label { fill: #b45309; font-weight: 600; }
.plan-note { fill: #1f4fa8; font-weight: 600; pointer-events: auto; cursor: move; }
.plan-note-selected { fill: #2563eb; text-decoration: underline; }
.plan-selected-outline { fill: none; stroke: #2563eb; stroke-width: 1.5; stroke-dasharray: 6 4; vector-effect: non-scaling-stroke; }
.plan-selected-edge { stroke: #2563eb; stroke-linecap: round; opacity: 0.85; }
.plan-handle { fill: #ffffff; stroke: #2563eb; stroke-width: 1.5; vector-effect: non-scaling-stroke; cursor: pointer; }
.plan-handle-rotate { fill: #2563eb; cursor: grab; }
.plan-handle-stem { stroke: #2563eb; stroke-width: 1; vector-effect: non-scaling-stroke; }
.plan-ghost { opacity: 0.55; pointer-events: none; }
.plan-draft { fill: none; stroke: #2563eb; stroke-width: 1.5; stroke-dasharray: 6 4; vector-effect: non-scaling-stroke; }
.plan-draft-fill { fill: rgba(37, 99, 235, 0.08); stroke: #2563eb; stroke-width: 1.5; vector-effect: non-scaling-stroke; }
.plan-draft-point { fill: #2563eb; }
.plan-draft-label { fill: #2563eb; font-weight: 700; }
.plan-snap { fill: none; stroke: #16a34a; stroke-width: 2; vector-effect: non-scaling-stroke; }
.plan-clearance, .plan-draft, .plan-draft-fill, .plan-draft-point, .plan-snap { pointer-events: none; }
.plan-clearance line { stroke: #059669; stroke-width: 1; stroke-dasharray: 3 3; vector-effect: non-scaling-stroke; }
.plan-clearance-label { fill: #059669; font-weight: 700; }
.plan-grid-minor { stroke: #ece5da; stroke-width: 1; vector-effect: non-scaling-stroke; }
.plan-grid-major { stroke: #dccfbe; stroke-width: 1; vector-effect: non-scaling-stroke; }
`;
