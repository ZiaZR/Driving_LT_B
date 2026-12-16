/** Top-down road section showing one KET Annex 3 road marking. Your car drives up the right lane. */
import { Car, SceneDefs } from './TrafficSceneRenderer'

const ASPHALT = '#2b303b'
const W = '#e5e7eb'
const Y = '#facc15'

type Kind =
  | 'solid' | 'double-solid' | 'dashed' | 'approach' | 'solid-dashed' | 'yellow-solid' | 'yellow-dashed' | 'zigzag'
  | 'stop-line' | 'give-way-line' | 'zebra' | 'controlled-crossing' | 'cycle-crossing' | 'hatched' | 'box' | 'bus-lane' | 'speed-bump'

function Centre({ kind, nearLine }: { kind: Kind; nearLine?: 'solid' | 'dashed' }) {
  switch (kind) {
    case 'double-solid':
      return (
        <g stroke={W} strokeWidth="3">
          <line x1="195" y1="0" x2="195" y2="400" />
          <line x1="205" y1="0" x2="205" y2="400" />
        </g>
      )
    case 'dashed':
      return <line x1="200" y1="0" x2="200" y2="400" stroke={W} strokeWidth="3" strokeDasharray="12 36" />
    case 'approach':
      return <line x1="200" y1="0" x2="200" y2="400" stroke={W} strokeWidth="3" strokeDasharray="36 12" />
    case 'solid-dashed': {
      const near = nearLine ?? 'dashed'
      return (
        <g stroke={W} strokeWidth="3">
          <line x1="195" y1="0" x2="195" y2="400" strokeDasharray={near === 'dashed' ? undefined : '16 16'} />
          <line x1="205" y1="0" x2="205" y2="400" strokeDasharray={near === 'dashed' ? '16 16' : undefined} />
        </g>
      )
    }
    case 'bus-lane':
    case 'yellow-solid':
    case 'yellow-dashed':
    case 'zigzag':
      return <line x1="200" y1="0" x2="200" y2="400" stroke={W} strokeWidth="3" strokeDasharray="20 20" />
    default:
      return kind === 'solid' ? <line x1="200" y1="0" x2="200" y2="400" stroke={W} strokeWidth="3" /> : <line x1="200" y1="0" x2="200" y2="400" stroke={W} strokeWidth="3" strokeDasharray="20 20" />
  }
}

function Across({ kind }: { kind: Kind }) {
  switch (kind) {
    case 'stop-line':
      return (
        <g>
          <rect x="202" y="150" width="96" height="10" fill={W} />
          <text x="250" y="200" textAnchor="middle" fontSize="22" fontWeight="800" fill={W} fontFamily="Arial, Helvetica, sans-serif" transform="rotate(180 250 193)">
            STOP
          </text>
        </g>
      )
    case 'give-way-line':
      return (
        <g fill={W}>
          {Array.from({ length: 6 }, (_, i) => (
            <polygon key={i} points={`${206 + i * 16},150 ${218 + i * 16},150 ${212 + i * 16},164`} />
          ))}
        </g>
      )
    case 'zebra':
      return (
        <g fill={W}>
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={104 + i * 22} y="140" width="12" height="50" />
          ))}
        </g>
      )
    case 'controlled-crossing':
      return (
        <g fill={W}>
          {Array.from({ length: 16 }, (_, i) => (
            <g key={i}>
              <rect x={104 + i * 12} y="140" width="7" height="4" />
              <rect x={104 + i * 12} y="186" width="7" height="4" />
            </g>
          ))}
        </g>
      )
    case 'cycle-crossing':
      return (
        <g fill={W}>
          {Array.from({ length: 16 }, (_, i) => (
            <g key={i}>
              <rect x={104 + i * 12} y="146" width="7" height="7" />
              <rect x={104 + i * 12} y="176" width="7" height="7" />
            </g>
          ))}
        </g>
      )
    case 'hatched':
      return (
        <g>
          <path d="M 200 90 L 228 160 L 200 230 L 172 160 Z" fill="none" stroke={W} strokeWidth="3" />
          <clipPath id="hatchclip">
            <path d="M 200 90 L 228 160 L 200 230 L 172 160 Z" />
          </clipPath>
          <g clipPath="url(#hatchclip)" stroke={W} strokeWidth="3">
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1="160" y1={70 + i * 16} x2="240" y2={110 + i * 16} />
            ))}
          </g>
        </g>
      )
    case 'box':
      return (
        <g stroke={Y} strokeWidth="3" fill="none">
          <rect x="104" y="120" width="192" height="90" />
          <path d="M 104 120 L 296 210 M 296 120 L 104 210 M 152 120 L 296 188 M 248 120 L 104 188 M 104 142 L 248 210 M 296 142 L 152 210" />
        </g>
      )
    case 'speed-bump':
      return (
        <g fill={W}>
          {Array.from({ length: 8 }, (_, c) =>
            Array.from({ length: 2 }, (_, r) => ((c + r) % 2 === 0 ? <rect key={`${c}-${r}`} x={104 + c * 24} y={150 + r * 12} width="24" height="12" /> : null)),
          )}
        </g>
      )
    default:
      return null
  }
}

function RightEdge({ kind }: { kind: Kind }) {
  if (kind === 'yellow-solid') return <line x1="296" y1="0" x2="296" y2="400" stroke={Y} strokeWidth="4" />
  if (kind === 'yellow-dashed') return <line x1="296" y1="0" x2="296" y2="400" stroke={Y} strokeWidth="4" strokeDasharray="16 16" />
  if (kind === 'zigzag') return <path d={`M 292 30 ${Array.from({ length: 12 }, (_, i) => `L ${i % 2 ? 292 : 278} ${44 + i * 14}`).join(' ')}`} fill="none" stroke={Y} strokeWidth="4" />
  if (kind === 'bus-lane')
    return (
      <g>
        <line x1="250" y1="0" x2="250" y2="400" stroke={W} strokeWidth="7" />
        <text x="275" y="120" textAnchor="middle" fontSize="30" fontWeight="800" fill={W} fontFamily="Arial, Helvetica, sans-serif" transform="rotate(180 275 110)">
          A
        </text>
      </g>
    )
  return null
}

export default function MarkingScene({ kind, nearLine }: { kind: Kind; nearLine?: 'solid' | 'dashed' }) {
  const youX = kind === 'bus-lane' ? 222 : 250
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label={`Road marking: ${kind}`}>
      <SceneDefs />
      <rect width="400" height="400" fill="url(#grass)" />
      <rect x="86" y="0" width="228" height="400" fill="#3f4654" />
      <rect x="100" y="0" width="200" height="400" fill={ASPHALT} />
      <line x1="102" y1="0" x2="102" y2="400" stroke={W} strokeOpacity="0.7" strokeWidth="2" />
      <line x1="298" y1="0" x2="298" y2="400" stroke={W} strokeOpacity="0.7" strokeWidth="2" />
      <Centre kind={kind} nearLine={nearLine} />
      <RightEdge kind={kind} />
      <Across kind={kind} />
      <g transform={`translate(${youX} 320)`}>
        <Car color="#0ea5e9" you label="A" />
      </g>
      <g transform="translate(150 80) rotate(180)">
        <Car color="#94a3b8" beam />
      </g>
    </svg>
  )
}
