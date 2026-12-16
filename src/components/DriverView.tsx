/**
 * Driver's-eye scene: a perspective view through the windscreen.
 *
 * Positions use road coordinates: `z` = metres ahead (0–80), `u` = lateral position where
 * -1 is the left edge of the carriageway, 0 the centre line and +1 the right edge.
 * Your car drives in the right lane (u ≈ 0.5).
 */
import { useEffect, useState, type ReactNode } from 'react'
import { SignGlyph } from './TrafficSceneRenderer'

export type ViewActorKind = 'car' | 'car-oncoming' | 'bus' | 'school-bus' | 'truck' | 'tractor' | 'pedestrian' | 'child' | 'cyclist' | 'ball' | 'ambulance'

export interface ViewActor {
  kind: ViewActorKind
  u: number
  z: number
  brake?: boolean
  indicate?: 'left' | 'right' | 'hazard'
  label?: string
}

export interface ViewProps {
  time?: 'day' | 'night' | 'fog' | 'snow'
  area?: 'town' | 'rural' | 'motorway'
  centre?: 'solid' | 'dashed' | 'double' | 'none'
  /** Lanes in your direction (1 or 2). With 2 the road is one-way-pair: both lanes go your way. */
  lanes?: 1 | 2
  signs?: { sign: string; z: number; side?: 'right' | 'left' }[]
  light?: { state: 'red' | 'yellow' | 'green' | 'red-yellow' | 'flashing-yellow' | 'off'; z: number; arrowPlate?: boolean }
  actors?: ViewActor[]
  crossing?: { z: number }
  rails?: { z: number; flashing?: boolean; barrier?: 'up' | 'down' | 'none' }
  stopLine?: { z: number }
  box?: { z: number }
  parked?: boolean
  mirror?: 'ambulance' | 'car' | 'empty'
}

const W = 640
const H = 400
const HORIZON = 150
const VX = 320

const s = (z: number) => 12 / (z + 12)
const Y = (z: number) => HORIZON + (H - HORIZON) * s(z)
const halfW = (z: number) => 300 * s(z)
const X = (u: number, z: number) => VX + u * halfW(z)

function Lane({ u, dashed, color = '#e5e7eb', width = 5 }: { u: number; dashed?: boolean; color?: string; width?: number }) {
  if (!dashed) {
    return <polygon points={`${X(u, 0) - width / 2},${H} ${X(u, 0) + width / 2},${H} ${X(u, 200)},${Y(200)}`} fill={color} />
  }
  const segs = []
  for (let z = 0; z < 120; z += 12) {
    const a = z
    const b = z + 4
    segs.push(<polygon key={z} points={`${X(u, a) - (width / 2) * s(a)},${Y(a)} ${X(u, a) + (width / 2) * s(a)},${Y(a)} ${X(u, b) + (width / 2) * s(b)},${Y(b)} ${X(u, b) - (width / 2) * s(b)},${Y(b)}`} fill={color} />)
  }
  return <g>{segs}</g>
}

function Across({ z, depth, children }: { z: number; depth: number; children: (l: number, r: number, y1: number, y2: number) => ReactNode }) {
  return <>{children(X(-1, z), X(1, z), Y(z), Y(z + depth))}</>
}

function CarRear({ color = '#64748b', brake, indicate, w = 70, h = 46, label, t }: { color?: string; brake?: boolean; indicate?: string; w?: number; h?: number; label?: string; t: number }) {
  const blink = Math.floor(t / 450) % 2 === 0
  const ind = (side: 'left' | 'right') => (indicate === side || indicate === 'hazard') && blink
  return (
    <g>
      <rect x={-w / 2} y={-h} width={w} height={h * 0.62} rx="6" fill={color} />
      <rect x={-w / 2 + 6} y={-h + 4} width={w - 12} height={h * 0.25} rx="3" fill="#0b1220" opacity="0.75" />
      <rect x={-w / 2} y={-h * 0.42} width={w} height={h * 0.32} rx="4" fill={color} />
      <rect x={-w / 2 + 3} y={-h * 0.38} width={w * 0.2} height={h * 0.14} rx="2" fill={brake ? '#ff2d2d' : '#7f1d1d'} />
      <rect x={w / 2 - 3 - w * 0.2} y={-h * 0.38} width={w * 0.2} height={h * 0.14} rx="2" fill={brake ? '#ff2d2d' : '#7f1d1d'} />
      {ind('left') && <circle cx={-w / 2 + 2} cy={-h * 0.3} r={h * 0.08} fill="#fbbf24" />}
      {ind('right') && <circle cx={w / 2 - 2} cy={-h * 0.3} r={h * 0.08} fill="#fbbf24" />}
      <rect x={-w / 2 + 4} y={-h * 0.12} width={w * 0.18} height={h * 0.14} fill="#111" />
      <rect x={w / 2 - 4 - w * 0.18} y={-h * 0.12} width={w * 0.18} height={h * 0.14} fill="#111" />
      {label && <Tag label={label} y={-h - 14} />}
    </g>
  )
}

function Tag({ label, y }: { label: string; y: number }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <circle r="11" fill="#0b1220" stroke="#fff" strokeWidth="2" />
      <text dominantBaseline="central" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff" fontFamily="Inter, Arial, sans-serif">
        {label}
      </text>
    </g>
  )
}

function Person({ color = '#f472b6', child, label }: { color?: string; child?: boolean; label?: string }) {
  const k = child ? 0.65 : 1
  return (
    <g transform={`scale(${k})`}>
      <circle cx="0" cy="-78" r="9" fill="#fde68a" />
      <rect x="-10" y="-68" width="20" height="34" rx="6" fill={color} />
      <rect x="-9" y="-36" width="7" height="36" rx="3" fill="#1f2937" />
      <rect x="2" y="-36" width="7" height="36" rx="3" fill="#1f2937" />
      {label && <Tag label={label} y={-104} />}
    </g>
  )
}

function Actor({ a, t }: { a: ViewActor; t: number }) {
  const k = s(a.z)
  const x = X(a.u, a.z)
  const y = Y(a.z)
  let body: ReactNode
  switch (a.kind) {
    case 'car':
      body = <CarRear brake={a.brake} indicate={a.indicate} label={a.label} t={t} />
      break
    case 'truck':
      body = <CarRear color="#475569" w={86} h={92} brake={a.brake} indicate={a.indicate} label={a.label} t={t} />
      break
    case 'bus':
      body = <CarRear color="#0f766e" w={86} h={96} brake={a.brake} indicate={a.indicate} label={a.label} t={t} />
      break
    case 'school-bus':
      body = (
        <g>
          <CarRear color="#facc15" w={86} h={96} brake={a.brake} indicate={a.indicate} label={a.label} t={t} />
          {Math.floor(t / 400) % 2 === 0 && (
            <>
              <circle cx="-34" cy="-92" r="6" fill="#fb923c" />
              <circle cx="34" cy="-92" r="6" fill="#fb923c" />
            </>
          )}
          <rect x="-22" y="-60" width="44" height="12" fill="#111" />
          <text y="-51" textAnchor="middle" fontSize="9" fontWeight="800" fill="#facc15" fontFamily="Arial, Helvetica, sans-serif">
            CHILDREN
          </text>
        </g>
      )
      break
    case 'tractor':
      body = (
        <g>
          <rect x="-24" y="-60" width="48" height="34" rx="4" fill="#15803d" />
          <circle cx="-24" cy="-16" r="18" fill="#111" />
          <circle cx="24" cy="-16" r="18" fill="#111" />
          <polygon points="-10,-74 10,-74 0,-88" fill="#fb923c" />
          {a.label && <Tag label={a.label} y={-100} />}
        </g>
      )
      break
    case 'car-oncoming':
      body = (
        <g>
          <rect x="-35" y="-46" width="70" height="36" rx="6" fill="#94a3b8" />
          <rect x="-29" y="-42" width="58" height="12" rx="3" fill="#0b1220" opacity="0.75" />
          <circle cx="-24" cy="-20" r="7" fill="#fef9c3" />
          <circle cx="24" cy="-20" r="7" fill="#fef9c3" />
          <rect x="-32" y="-10" width="12" height="10" fill="#111" />
          <rect x="20" y="-10" width="12" height="10" fill="#111" />
          {a.label && <Tag label={a.label} y={-60} />}
        </g>
      )
      break
    case 'ambulance':
      body = (
        <g>
          <CarRear color="#f8fafc" w={74} h={64} label={a.label} t={t} />
          <rect x="-20" y="-70" width="18" height="7" fill={Math.floor(t / 250) % 2 ? '#3b82f6' : '#1e3a8a'} />
          <rect x="2" y="-70" width="18" height="7" fill={Math.floor(t / 250) % 2 ? '#1e3a8a' : '#3b82f6'} />
        </g>
      )
      break
    case 'pedestrian':
      body = <Person label={a.label} />
      break
    case 'child':
      body = <Person child color="#fb923c" label={a.label} />
      break
    case 'cyclist':
      body = (
        <g>
          <circle cx="0" cy="-74" r="8" fill="#fde68a" />
          <rect x="-9" y="-66" width="18" height="30" rx="6" fill="#22c55e" />
          <rect x="-3" y="-36" width="6" height="36" rx="2" fill="#111" />
          <circle cx="0" cy="-6" r="6" fill="#ef4444" />
          {a.label && <Tag label={a.label} y={-98} />}
        </g>
      )
      break
    case 'ball':
      body = <circle cy="-10" r="10" fill="#f8fafc" stroke="#ef4444" strokeWidth="4" />
      break
  }
  return <g transform={`translate(${x} ${y}) scale(${k * 2.6})`}>{body}</g>
}

function TrafficLight({ state, z, arrowPlate, t }: { state: NonNullable<ViewProps['light']>['state']; z: number; arrowPlate?: boolean; t: number }) {
  const k = s(z) * 2.6
  const x = X(1.25, z)
  const y = Y(z)
  const flash = Math.floor(t / 500) % 2 === 0
  const on = (c: 'red' | 'yellow' | 'green') =>
    (c === 'red' && (state === 'red' || state === 'red-yellow')) ||
    (c === 'yellow' && (state === 'yellow' || state === 'red-yellow' || (state === 'flashing-yellow' && flash))) ||
    (c === 'green' && state === 'green')
  const col = { red: '#ef4444', yellow: '#facc15', green: '#22c55e' }
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x="-2" y="-120" width="4" height="120" fill="#4b5563" />
      <rect x="-12" y="-150" width="24" height="62" rx="5" fill="#111827" />
      {(['red', 'yellow', 'green'] as const).map((c, i) => (
        <circle key={c} cx="0" cy={-139 + i * 19} r="7" fill={on(c) ? col[c] : '#374151'} />
      ))}
      {arrowPlate && (
        <g>
          <rect x="14" y="-150" width="20" height="20" rx="2" fill="#fff" />
          <path d="M 19 -136 L 28 -136 M 24 -141 L 29 -136 L 24 -131" stroke="#16a34a" strokeWidth="3" fill="none" />
        </g>
      )}
    </g>
  )
}

function Rails({ z, flashing, barrier, t }: { z: number; flashing?: boolean; barrier?: 'up' | 'down' | 'none'; t: number }) {
  const k = s(z) * 2.6
  const flash = Math.floor(t / 450) % 2 === 0
  return (
    <g>
      <polygon points={`${X(-1.3, z - 0.6)},${Y(z - 0.6)} ${X(1.3, z - 0.6)},${Y(z - 0.6)} ${X(1.3, z + 2.2)},${Y(z + 2.2)} ${X(-1.3, z + 2.2)},${Y(z + 2.2)}`} fill="#57534e" />
      {[0, 1.5].map((d) => (
        <polygon key={d} points={`${X(-1.3, z + d)},${Y(z + d)} ${X(1.3, z + d)},${Y(z + d)} ${X(1.3, z + d + 0.35)},${Y(z + d + 0.35)} ${X(-1.3, z + d + 0.35)},${Y(z + d + 0.35)}`} fill="#d6d3d1" />
      ))}
      <g transform={`translate(${X(1.2, z - 2)} ${Y(z - 2)}) scale(${k})`}>
        <rect x="-2" y="-100" width="4" height="100" fill="#e5e7eb" />
        <g transform="translate(0 -92)">
          <rect x="-22" y="-3" width="44" height="6" fill="#fff" stroke={'#d32f2f'} strokeWidth="1.5" transform="rotate(30)" />
          <rect x="-22" y="-3" width="44" height="6" fill="#fff" stroke={'#d32f2f'} strokeWidth="1.5" transform="rotate(-30)" />
        </g>
        {flashing && (
          <>
            <circle cx="-9" cy="-68" r="6" fill={flash ? '#ef4444' : '#450a0a'} />
            <circle cx="9" cy="-68" r="6" fill={flash ? '#450a0a' : '#ef4444'} />
          </>
        )}
        {barrier && barrier !== 'none' && (
          <g transform={`translate(-4 -40) rotate(${barrier === 'down' ? 0 : -80})`}>
            <rect x="-140" y="-3" width="140" height="6" fill="#fff" />
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={-130 + i * 28} y="-3" width="12" height="6" fill="#d32f2f" />
            ))}
          </g>
        )}
      </g>
    </g>
  )
}

function Mirror({ what, t }: { what: 'ambulance' | 'car' | 'empty'; t: number }) {
  return (
    <g transform="translate(320 26)">
      <rect x="-80" y="-20" width="160" height="44" rx="14" fill="#0b1220" stroke="#4b5563" strokeWidth="3" />
      <clipPath id="mirrorclip">
        <rect x="-76" y="-16" width="152" height="36" rx="11" />
      </clipPath>
      <g clipPath="url(#mirrorclip)">
        <rect x="-76" y="-16" width="152" height="36" fill="#7aa7c7" />
        <polygon points="-76,20 76,20 10,-4 -10,-4" fill="#3b4250" />
        {what !== 'empty' && (
          <g transform="translate(0 6)">
            <rect x="-16" y="-12" width="32" height="20" rx="3" fill={what === 'ambulance' ? '#f8fafc' : '#94a3b8'} />
            <circle cx="-9" cy="3" r="3" fill="#fef9c3" />
            <circle cx="9" cy="3" r="3" fill="#fef9c3" />
            {what === 'ambulance' && (
              <>
                <rect x="-12" y="-16" width="11" height="5" fill={Math.floor(t / 250) % 2 ? '#3b82f6' : '#1e3a8a'} />
                <rect x="1" y="-16" width="11" height="5" fill={Math.floor(t / 250) % 2 ? '#1e3a8a' : '#3b82f6'} />
              </>
            )}
          </g>
        )}
      </g>
    </g>
  )
}

/** Ticks every 125 ms so blinkers, flashing lights and snow move; still with reduced motion. */
function useTicker(): number {
  const [t, setT] = useState(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const start = performance.now()
    const id = setInterval(() => setT(performance.now() - start), 125)
    return () => clearInterval(id)
  }, [])
  return t
}

export default function DriverView(p: ViewProps) {
  const t = useTicker()
  const time = p.time ?? 'day'
  const area = p.area ?? 'town'
  const night = time === 'night'
  const sky = night ? '#0b1120' : time === 'fog' ? '#cbd5e1' : time === 'snow' ? '#dbe3ec' : '#9cc7e8'
  const ground = night ? '#0f1a12' : time === 'snow' ? '#eef2f6' : '#3f6b3a'
  const lanes = p.lanes ?? 1
  const signs = [...(p.signs ?? [])].sort((a, b) => b.z - a.z)
  const actors = [...(p.actors ?? [])].sort((a, b) => b.z - a.z)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="View through the windscreen">
      <rect width={W} height={HORIZON} fill={sky} />
      <rect y={HORIZON} width={W} height={H - HORIZON} fill={ground} />
      {area === 'town' &&
        [40, 110, 170, 470, 530, 600].map((x, i) => (
          <rect key={x} x={x - 30} y={HORIZON - 40 - (i % 3) * 18} width="56" height={40 + (i % 3) * 18} fill={night ? '#111827' : '#94a3b8'} opacity="0.8" />
        ))}
      {area !== 'town' && <path d={`M 0 ${HORIZON} Q 120 ${HORIZON - 30} 240 ${HORIZON - 6} Q 420 ${HORIZON - 34} 640 ${HORIZON - 8} L 640 ${HORIZON} Z`} fill={night ? '#0b1a10' : '#2f5d2f'} />}

      {/* pavements and road */}
      {area === 'town' && <polygon points={`${X(-1.35, 0)},${H} ${X(1.35, 0)},${H} ${X(1.35, 200)},${Y(200)} ${X(-1.35, 200)},${Y(200)}`} fill={night ? '#1f2937' : '#9ca3af'} />}
      <polygon points={`${X(-1, 0)},${H} ${X(1, 0)},${H} ${X(1, 200)},${Y(200)} ${X(-1, 200)},${Y(200)}`} fill={night ? '#1a1d24' : '#3a3f4a'} />
      <Lane u={-1} width={4} />
      <Lane u={1} width={4} />
      {p.centre !== 'none' &&
        (p.centre === 'double' ? (
          <>
            <Lane u={-0.03} />
            <Lane u={0.03} />
          </>
        ) : (
          <Lane u={0} dashed={(p.centre ?? 'dashed') === 'dashed' || lanes === 2} />
        ))}

      {p.crossing &&
        Array.from({ length: 9 }, (_, i) => {
          const u1 = -1 + i * 0.225
          const u2 = u1 + 0.12
          const z1 = p.crossing!.z
          const z2 = z1 + 4
          return <polygon key={i} points={`${X(u1, z1)},${Y(z1)} ${X(u2, z1)},${Y(z1)} ${X(u2, z2)},${Y(z2)} ${X(u1, z2)},${Y(z2)}`} fill="#e5e7eb" />
        })}
      {p.stopLine && <Across z={p.stopLine.z} depth={0.6}>{(_l, r, y1, y2) => <polygon points={`${X(0, p.stopLine!.z)},${y1} ${r},${y1} ${X(1, p.stopLine!.z + 0.6)},${y2} ${X(0, p.stopLine!.z + 0.6)},${y2}`} fill="#e5e7eb" />}</Across>}
      {p.box && (
        <g stroke="#facc15" strokeWidth="3" fill="none">
          <polygon points={`${X(-1, p.box.z)},${Y(p.box.z)} ${X(1, p.box.z)},${Y(p.box.z)} ${X(1, p.box.z + 14)},${Y(p.box.z + 14)} ${X(-1, p.box.z + 14)},${Y(p.box.z + 14)}`} />
          <path d={`M ${X(-1, p.box.z)} ${Y(p.box.z)} L ${X(1, p.box.z + 14)} ${Y(p.box.z + 14)} M ${X(1, p.box.z)} ${Y(p.box.z)} L ${X(-1, p.box.z + 14)} ${Y(p.box.z + 14)}`} />
        </g>
      )}
      {p.rails && <Rails {...p.rails} t={t} />}

      {p.parked &&
        [10, 18, 26, 34, 42].map((z) => (
          <g key={z} transform={`translate(${X(1.18, z)} ${Y(z)}) scale(${s(z) * 2.6})`}>
            <CarRear color={['#64748b', '#78716c', '#475569'][z % 3]} t={0} />
          </g>
        ))}

      {signs.map((sg, i) => {
        const side = sg.side === 'left' ? -1.3 : 1.3
        const k = s(sg.z) * 2.6
        return (
          <g key={i} transform={`translate(${X(side, sg.z)} ${Y(sg.z)}) scale(${k})`}>
            <rect x="-1.5" y="-110" width="3" height="110" fill="#6b7280" />
            <svg x="-24" y="-148" width="48" height="48" viewBox="0 0 100 100">
              <SignGlyph type={sg.sign} />
            </svg>
          </g>
        )
      })}
      {p.light && <TrafficLight {...p.light} t={t} />}
      {actors.map((a, i) => (
        <Actor key={i} a={a} t={t} />
      ))}

      {time === 'fog' && <rect width={W} height={H} fill="#e2e8f0" opacity="0.55" />}
      {time === 'snow' &&
        Array.from({ length: 60 }, (_, i) => <circle key={i} cx={(i * 97 + t / 20) % W} cy={(i * 53 + t / 12) % H} r="2" fill="#fff" opacity="0.8" />)}
      {night && <polygon points={`${X(0.05, 0)},${H} ${X(0.95, 0)},${H} ${X(0.75, 40)},${Y(40)} ${X(0.25, 40)},${Y(40)}`} fill="#fef9c3" opacity="0.12" />}

      {/* bonnet */}
      <path d={`M 120 ${H} Q 320 ${H - 46} 520 ${H} Z`} fill="#0b1220" />
      <path d={`M 170 ${H} Q 320 ${H - 34} 470 ${H}`} fill="none" stroke="#1f2937" strokeWidth="2" />
      {p.mirror && <Mirror what={p.mirror} t={t} />}
    </svg>
  )
}
