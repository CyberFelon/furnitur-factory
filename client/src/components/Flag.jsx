// Inline SVG flags. Emoji flags are not used because Windows renders them as plain letters ("GB", "RU").
// All flags are drawn into the same 3:2 box so they line up in the switcher.

const FLAGS = {
  en: (
    // United Kingdom
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice">
      <clipPath id="flag-uk-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#flag-uk-t)" stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  ),
  ru: (
    <svg viewBox="0 0 9 6" preserveAspectRatio="none">
      <rect width="9" height="2" fill="#fff" />
      <rect y="2" width="9" height="2" fill="#0039A6" />
      <rect y="4" width="9" height="2" fill="#D52B1E" />
    </svg>
  ),
  hy: (
    // Armenia
    <svg viewBox="0 0 12 6" preserveAspectRatio="none">
      <rect width="12" height="2" fill="#D90012" />
      <rect y="2" width="12" height="2" fill="#0033A0" />
      <rect y="4" width="12" height="2" fill="#F2A800" />
    </svg>
  ),
};

export default function Flag({ code }) {
  return <span className="flag" aria-hidden="true">{FLAGS[code]}</span>;
}
