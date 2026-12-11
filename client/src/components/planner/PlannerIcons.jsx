// Line icons for the planner toolbar and tools (24×24, currentColor).
const P = {
  select: <path d="M5 3l14 7-6 2-2 6z" />,
  pan: <path d="M8 11V5.5a1.5 1.5 0 013 0V10m0-5.5a1.5 1.5 0 013 0V10m0-3.5a1.5 1.5 0 013 0V14a6 6 0 01-6 6h-1a6 6 0 01-5-2.7L3.6 13a1.5 1.5 0 012.5-1.7L8 14" />,
  room: <path d="M4 5h10v5h6v9H4z" />,
  rect: <rect x="4" y="6" width="16" height="12" />,
  wall: <path d="M3 14l18-6M3 17l18-6" />,
  door: <><path d="M5 20V4" /><path d="M5 4a14 14 0 0114 14" strokeDasharray="2 2" /><path d="M5 4l12 14" /></>,
  window: <><rect x="3" y="9" width="18" height="6" /><path d="M3 11h18M3 13h18" /></>,
  opening: <path d="M3 9h6v6H3M21 9h-6v6h6" />,
  dimension: <><path d="M4 12h16" /><path d="M4 8v8M20 8v8" /><path d="M7 10l-3 2 3 2M17 10l3 2-3 2" /></>,
  text: <path d="M5 5h14M12 5v14M9 19h6" />,
  undo: <path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3" />,
  redo: <path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3" />,
  zoomIn: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-5-5M11 8v6M8 11h6" /></>,
  zoomOut: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-5-5M8 11h6" /></>,
  fit: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  grid: <path d="M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16" />,
  ortho: <path d="M5 4v15h15" />,
  magnet: <path d="M6 4v8a6 6 0 0012 0V4h-4v8a2 2 0 01-4 0V4zM6 8h4M14 8h4" />,
  download: <path d="M12 4v11m-5-5l5 5 5-5M5 20h14" />,
  layers: <path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" />,
  rotate: <path d="M20 12a8 8 0 11-2.3-5.7M20 4v5h-5" />,
  duplicate: <><rect x="8" y="8" width="12" height="12" rx="1" /><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3" /></>,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  flip: <path d="M12 3v18M8 7L4 12l4 5M16 7l4 5-4 5" />,
  split: <><path d="M4 12h16" /><circle cx="12" cy="12" r="2.5" /></>,
  keyboard: <><rect x="3" y="6" width="18" height="12" rx="1" /><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10" /></>,
};

export default function Icon({ name, className = 'pl-icon' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  );
}
