/**
 * Šviesa logo: a minimal traffic light whose lamps run yellow, green, red —
 * the Lithuanian flag, top to bottom.
 */
const FLAG = { yellow: '#FDB913', green: '#006A44', red: '#C1272D' } as const

/** The app mark. `compact` drops the housing for very small sizes (favicons, 24 px and below). */
export function LogoMark({ size = 32, compact = false, className = '' }: { size?: number; compact?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.5" fill="#0E1116" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
      {compact ? (
        <>
          <circle cx="32" cy="17" r="8" fill={FLAG.yellow} />
          <circle cx="32" cy="32" r="8" fill={FLAG.green} />
          <circle cx="32" cy="47" r="8" fill={FLAG.red} />
        </>
      ) : (
        <>
          <rect x="23" y="9" width="18" height="46" rx="9" fill="#1C2129" />
          <circle cx="32" cy="19" r="5.5" fill={FLAG.yellow} />
          <circle cx="32" cy="32" r="5.5" fill={FLAG.green} />
          <circle cx="32" cy="45" r="5.5" fill={FLAG.red} />
        </>
      )}
    </svg>
  )
}
