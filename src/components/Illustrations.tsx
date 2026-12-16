/**
 * Spot illustrations in one flat, rounded, two-tone style (brand green + flag yellow, a touch of red).
 * Used for celebrations and empty states so those moments feel designed, not blank.
 */
const G = '#0A7D4F'
const G2 = '#34C486'
const Y = '#FDB913'
const Y2 = '#FFE08A'
const R = '#E8572F'
const INK = '#0F1A14'

/** Trophy with sparkles: session end, passed exam. */
export function TrophyArt({ size = 132 }: { size?: number }) {
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} aria-hidden="true">
      <circle cx="80" cy="84" r="62" fill={G} opacity="0.12" />
      <path d="M52 40h56v18c0 22-12 38-28 38S52 80 52 58z" fill={Y} />
      <path d="M52 40h56v8H52z" fill={Y2} />
      <path d="M52 50H38a4 4 0 0 0-4 4c0 14 8 24 22 26M108 50h14a4 4 0 0 1 4 4c0 14-8 24-22 26" fill="none" stroke={Y} strokeWidth="8" strokeLinecap="round" />
      <rect x="72" y="94" width="16" height="20" rx="3" fill="#E5A300" />
      <rect x="56" y="112" width="48" height="14" rx="5" fill={G} />
      <rect x="64" y="126" width="32" height="8" rx="3" fill={G2} />
      <path d="M80 54l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L80 77.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5z" fill="#fff" opacity="0.9" />
      <g fill={Y}>
        <path d="M30 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
        <path d="M134 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        <path d="M136 108l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z" />
      </g>
      <circle cx="24" cy="100" r="4" fill={R} />
      <circle cx="142" cy="70" r="3.5" fill={G2} />
    </svg>
  )
}

/** A car on a road with a check badge: all caught up. */
export function CaughtUpArt({ size = 120 }: { size?: number }) {
  return (
    <svg viewBox="0 0 160 130" width={size} height={size * 0.8125} aria-hidden="true">
      <ellipse cx="80" cy="112" rx="70" ry="10" fill={G} opacity="0.12" />
      <path d="M10 104h140" stroke={INK} strokeOpacity="0.15" strokeWidth="6" strokeLinecap="round" />
      <path d="M24 104h14M60 104h14M96 104h14M132 104h8" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M36 86l10-22c2-5 6-8 12-8h40c6 0 10 3 12 8l10 22" fill={G} />
      <rect x="28" y="80" width="104" height="22" rx="10" fill={G} />
      <path d="M56 64h48l6 16H50z" fill="#CDEBDD" />
      <circle cx="52" cy="102" r="11" fill={INK} />
      <circle cx="52" cy="102" r="4.5" fill="#CBD1CD" />
      <circle cx="108" cy="102" r="11" fill={INK} />
      <circle cx="108" cy="102" r="4.5" fill="#CBD1CD" />
      <rect x="30" y="86" width="10" height="6" rx="3" fill={Y} />
      <rect x="120" y="86" width="10" height="6" rx="3" fill={R} />
      <circle cx="126" cy="34" r="20" fill={Y} />
      <path d="M116 34l7 7 13-14" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A magnifying glass over a sign: no search results. */
export function SearchEmptyArt({ size = 110 }: { size?: number }) {
  return (
    <svg viewBox="0 0 140 120" width={size} height={size * 0.857} aria-hidden="true">
      <circle cx="64" cy="60" r="50" fill={G} opacity="0.1" />
      <path d="M50 22l30 52H20z" fill="#fff" stroke="#C1272D" strokeWidth="7" strokeLinejoin="round" />
      <text x="50" y="66" textAnchor="middle" fontSize="26" fontWeight="900" fill={INK} fontFamily="Arial">?</text>
      <circle cx="86" cy="62" r="22" fill="#fff" fillOpacity="0.6" stroke={G} strokeWidth="8" />
      <path d="M102 78l18 18" stroke={G} strokeWidth="10" strokeLinecap="round" />
    </svg>
  )
}

/** Clipboard with a traffic light: exam start. */
export function ExamArt({ size = 112 }: { size?: number }) {
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} aria-hidden="true">
      <circle cx="70" cy="74" r="56" fill={G} opacity="0.12" />
      <rect x="34" y="22" width="72" height="96" rx="12" fill="#fff" stroke={G} strokeWidth="6" />
      <rect x="52" y="14" width="36" height="16" rx="6" fill={G} />
      <path d="M48 56h20M48 76h20M48 96h20" stroke="#CBD1CD" strokeWidth="6" strokeLinecap="round" />
      <path d="M78 54l5 5 9-10M78 74l5 5 9-10" fill="none" stroke={G} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M80 92l10 10M90 92l-10 10" stroke={R} strokeWidth="5" strokeLinecap="round" />
      <rect x="104" y="58" width="22" height="54" rx="9" fill={INK} />
      <circle cx="115" cy="71" r="6" fill={R} />
      <circle cx="115" cy="85" r="6" fill={Y} />
      <circle cx="115" cy="99" r="6" fill={G2} />
    </svg>
  )
}

/** A car heading up a winding road towards a flag: keep going. */
export function KeepGoingArt({ size = 132 }: { size?: number }) {
  return (
    <svg viewBox="0 0 160 150" width={size} height={size * 0.9375} aria-hidden="true">
      <circle cx="80" cy="80" r="62" fill={G} opacity="0.12" />
      <path d="M30 142 C 30 100, 120 108, 110 66 C 104 40, 70 44, 76 22" fill="none" stroke={INK} strokeOpacity="0.18" strokeWidth="18" strokeLinecap="round" />
      <path d="M30 142 C 30 100, 120 108, 110 66 C 104 40, 70 44, 76 22" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="7 9" strokeLinecap="round" />
      <path d="M76 22V2" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M77 3h22l-6 7 6 7H77z" fill={Y} />
      <g transform="translate(48 104) rotate(-28)">
        <rect x="-18" y="-9" width="36" height="18" rx="7" fill={R} />
        <rect x="-8" y="-15" width="18" height="10" rx="4" fill="#FFB4A0" />
        <circle cx="-10" cy="9" r="5" fill={INK} />
        <circle cx="10" cy="9" r="5" fill={INK} />
      </g>
      <g fill={Y}>
        <path d="M132 30l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z" />
        <path d="M24 52l2 4.6 4.6 2-4.6 2-2 4.6-2-4.6-4.6-2 4.6-2z" />
      </g>
    </svg>
  )
}
