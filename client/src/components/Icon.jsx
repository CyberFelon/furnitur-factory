// Thin line icons (24×24, stroke = currentColor) used across the public site.
const PATHS = {
  arrowRight: <path d="M4 12h15m-5-5 5 5-5 5" />,
  arrowLeft: <path d="M20 12H5m5-5-5 5 5 5" />,
  arrowDown: <path d="M12 4v15m-5-5 5 5 5-5" />,
  // Timeless design: compass
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  // Premium materials: stacked layers
  layers: <><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></>,
  // Precision craft: ruler + pencil
  craft: <><path d="m4 20 3.5-1 11-11-2.5-2.5-11 11z" /><path d="m14.5 6.5 2.5 2.5" /><path d="M3 9h5M3 5h7" /></>,
  // Made to measure: tape measure
  measure: <><rect x="3" y="7" width="18" height="10" rx="1" /><path d="M7 7v3m4-3v4m4-4v3m4-3v4" /></>,
};

export default function Icon({ name, className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
