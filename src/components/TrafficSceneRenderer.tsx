/**
 * TrafficSceneRenderer — pure SVG scene engine (no external images).
 *
 * <TrafficSceneRenderer scene={...} />  dispatches on scene.type:
 *   junction    { vehicles[], signs{N,E,S,W}, main[], tram:'NS'|'EW', arms[], pedestrians[] }
 *   roundabout  { vehicles[], ring[{label, angle, color}] }
 *   crossing    { hidden }
 *   corridor    { lanes, highlight }
 *   sign        { signs[] }
 *   controller  { pose: 'arms-side'|'arm-forward'|'arm-up', view: 'left'|'front' }
 *   dashboard   { lights[] }
 *
 * Also exports RoadSign, DashLight and ControllerFigure for reuse.
 */
import { useId, type ReactNode } from 'react'
import type { Approach, Move, Scene, SceneVehicle } from '../content/schema'
import { DASH_COLORS } from './dashColors'
import { LtSignGlyph } from './LtSigns'
import MarkingScene from './MarkingScene'
import DriverView from './DriverView'
import { pointOnPath, useReplay, type ReplayMove } from './replay'

const C = 200 // centre of the 400×400 junction canvas
const APPROACH_ANGLE: Record<Approach, number> = { S: 0, W: 90, N: 180, E: 270 }
const YOU = '#0ea5e9'
const ASPHALT = '#2b303b'
const GRASS = '#15281f'
const MARK = '#e5e7eb'

function rot(x: number, y: number, deg: number): [number, number] {
  const r = (deg * Math.PI) / 180
  const dx = x - C
  const dy = y - C
  return [C + dx * Math.cos(r) - dy * Math.sin(r), C + dx * Math.sin(r) + dy * Math.cos(r)]
}

/* ================================================================== */
/*  Road signs (100×100 glyphs)                                       */
/* ================================================================== */

function WarningTriangle({ children }: { children?: ReactNode }) {
  return (
    <g>
      <polygon points="50,6 96,88 4,88" fill="#fff" stroke="#d32f2f" strokeWidth="9" strokeLinejoin="round" />
      {children}
    </g>
  )
}

function RoundSign({ ring = '#d32f2f', fill = '#fff', children }: { ring?: string; fill?: string; children?: ReactNode }) {
  return (
    <g>
      <circle cx="50" cy="50" r="45" fill={fill} stroke={ring} strokeWidth="9" />
      {children}
    </g>
  )
}

export function SignGlyph({ type }: { type: string }) {
  if (/^n\d{3}$/.test(type)) return <LtSignGlyph no={type.slice(1)} />
  if (type?.startsWith('speed-')) {
    const n = type.split('-')[1]
    return (
      <RoundSign>
        <text x="50" y="50" dominantBaseline="central" textAnchor="middle" fontSize={n.length > 2 ? 34 : 42} fontWeight="800" fontFamily="Arial, Helvetica, sans-serif" fill="#111">
          {n}
        </text>
      </RoundSign>
    )
  }
  switch (type) {
    case 'priority':
      return (
        <g>
          <rect x="18" y="18" width="64" height="64" transform="rotate(45 50 50)" fill="#fff" stroke="#111" strokeWidth="1.5" />
          <rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" fill="#f5b301" />
        </g>
      )
    case 'priority-end':
      return (
        <g>
          <rect x="18" y="18" width="64" height="64" transform="rotate(45 50 50)" fill="#fff" stroke="#111" strokeWidth="1.5" />
          <rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" fill="#f5b301" opacity="0.55" />
          <g stroke="#111" strokeWidth="3">
            <line x1="30" y1="76" x2="76" y2="30" />
            <line x1="24" y1="70" x2="70" y2="24" />
            <line x1="36" y1="82" x2="82" y2="36" />
          </g>
        </g>
      )
    case 'giveway':
      return <polygon points="6,14 94,14 50,92" fill="#fff" stroke="#d32f2f" strokeWidth="9" strokeLinejoin="round" />
    case 'stop':
      return (
        <g>
          <polygon points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30" fill="#d32f2f" stroke="#fff" strokeWidth="4" />
          <text x="50" y="52" dominantBaseline="central" textAnchor="middle" fontSize="27" fontWeight="800" fontFamily="Arial, Helvetica, sans-serif" fill="#fff">
            STOP
          </text>
        </g>
      )
    case 'crossroads':
      return (
        <WarningTriangle>
          <g stroke="#111" strokeWidth="7" strokeLinecap="round">
            <line x1="38" y1="44" x2="62" y2="74" />
            <line x1="62" y1="44" x2="38" y2="74" />
          </g>
        </WarningTriangle>
      )
    case 'noentry':
      return (
        <g>
          <circle cx="50" cy="50" r="46" fill="#d32f2f" />
          <rect x="18" y="41" width="64" height="18" fill="#fff" />
        </g>
      )
    case 'no-overtaking':
      return (
        <RoundSign>
          <CarIcon x={26} y={34} color="#d32f2f" />
          <CarIcon x={52} y={34} color="#111" />
        </RoundSign>
      )
    case 'no-stopping':
      return (
        <RoundSign fill="#1d4ed8">
          <g stroke="#d32f2f" strokeWidth="8">
            <line x1="20" y1="20" x2="80" y2="80" />
            <line x1="80" y1="20" x2="20" y2="80" />
          </g>
        </RoundSign>
      )
    case 'no-parking':
      return (
        <RoundSign fill="#1d4ed8">
          <line x1="20" y1="20" x2="80" y2="80" stroke="#d32f2f" strokeWidth="8" />
        </RoundSign>
      )
    case 'roundabout':
      return (
        <g>
          <circle cx="50" cy="50" r="46" fill="#1d4ed8" />
          {[0, 120, 240].map((a) => (
            <g key={a} transform={`rotate(${a} 50 50)`}>
              <path d="M 50 20 A 30 30 0 0 0 26 33" fill="none" stroke="#fff" strokeWidth="7" />
              <polygon points="18,30 32,26 30,42" fill="#fff" />
            </g>
          ))}
        </g>
      )
    case 'chains':
      return (
        <g>
          <circle cx="50" cy="50" r="46" fill="#1d4ed8" />
          <rect x="34" y="20" width="32" height="60" rx="10" fill="#fff" />
          <g stroke="#1d4ed8" strokeWidth="3">
            <line x1="34" y1="32" x2="66" y2="44" />
            <line x1="34" y1="44" x2="66" y2="32" />
            <line x1="34" y1="56" x2="66" y2="68" />
            <line x1="34" y1="68" x2="66" y2="56" />
          </g>
        </g>
      )
    case 'motorway':
      return (
        <g>
          <rect x="4" y="4" width="92" height="92" rx="10" fill="#15803d" stroke="#fff" strokeWidth="3" />
          <path d="M 22 86 L 40 40 M 78 86 L 60 40" stroke="#fff" strokeWidth="7" fill="none" />
          <line x1="50" y1="86" x2="50" y2="60" stroke="#fff" strokeWidth="5" />
          <path d="M 16 34 Q 50 18 84 34 L 84 42 Q 50 26 16 42 Z" fill="#fff" />
        </g>
      )
    case 'builtup':
    case 'builtup-end':
      return (
        <g>
          <rect x="3" y="22" width="94" height="56" rx="4" fill="#fff" stroke="#111" strokeWidth="3" />
          <path d="M 12 60 L 12 46 L 18 40 L 24 46 L 24 36 L 30 30 L 36 36 L 36 48 L 44 48 L 44 40 L 52 34 L 60 40 L 60 50 L 66 50 L 66 42 L 72 38 L 78 42 L 78 52 L 88 52 L 88 60 Z" fill={type === 'builtup' ? '#111' : '#6b7280'} />
          <text x="50" y="70" textAnchor="middle" fontSize="11" fontWeight="800" fontFamily="Arial, Helvetica, sans-serif" fill={type === 'builtup' ? '#111' : '#6b7280'}>
            VILNIUS
          </text>
          {type === 'builtup-end' && <line x1="8" y1="74" x2="92" y2="26" stroke="#d32f2f" strokeWidth="6" />}
        </g>
      )
    case 'ped-crossing':
      return (
        <g>
          <rect x="4" y="4" width="92" height="92" rx="8" fill="#1d4ed8" />
          <polygon points="50,12 90,86 10,86" fill="#fff" />
          <g fill="#111">
            <circle cx="52" cy="36" r="5" />
            <path d="M 50 43 L 44 60 L 36 72 L 41 74 L 49 63 L 54 70 L 56 80 L 61 79 L 59 66 L 55 56 L 58 50 L 64 56 L 67 53 L 58 43 Z" />
            <rect x="24" y="78" width="8" height="5" />
            <rect x="38" y="78" width="8" height="5" />
            <rect x="66" y="78" width="8" height="5" />
          </g>
        </g>
      )
    case 'residential':
      return (
        <g>
          <rect x="2" y="12" width="96" height="76" rx="6" fill="#1d4ed8" />
          <rect x="7" y="17" width="86" height="66" rx="3" fill="#fff" />
          <path d="M 14 54 L 30 40 L 46 54 L 46 74 L 14 74 Z" fill="#111" />
          <rect x="26" y="62" width="8" height="12" fill="#fff" />
          <circle cx="62" cy="44" r="4" fill="#111" />
          <path d="M 59 50 L 65 50 L 66 64 L 63 74 L 61 74 L 62 64 Z" fill="#111" />
          <circle cx="78" cy="54" r="3.5" fill="#111" />
          <path d="M 76 59 L 81 59 L 82 70 L 79 74 L 77 74 Z" fill="#111" />
          <circle cx="86" cy="72" r="3" fill="#111" />
        </g>
      )
    case 'tram':
      return (
        <WarningTriangle>
          <rect x="32" y="42" width="36" height="30" rx="5" fill="#111" />
          <rect x="36" y="47" width="12" height="10" fill="#fff" />
          <rect x="52" y="47" width="12" height="10" fill="#fff" />
          <line x1="50" y1="42" x2="44" y2="30" stroke="#111" strokeWidth="2.5" />
          <line x1="38" y1="30" x2="54" y2="30" stroke="#111" strokeWidth="2.5" />
          <line x1="26" y1="77" x2="74" y2="77" stroke="#111" strokeWidth="3" />
        </WarningTriangle>
      )
    case 'snow':
      return (
        <WarningTriangle>
          <g stroke="#111" strokeWidth="3.5" strokeLinecap="round" transform="translate(50 60)">
            {[0, 60, 120].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <line x1="0" y1="-18" x2="0" y2="18" />
                <line x1="0" y1="-12" x2="-5" y2="-17" />
                <line x1="0" y1="-12" x2="5" y2="-17" />
                <line x1="0" y1="12" x2="-5" y2="17" />
                <line x1="0" y1="12" x2="5" y2="17" />
              </g>
            ))}
          </g>
        </WarningTriangle>
      )
    case 'children':
      return (
        <WarningTriangle>
          <g fill="#111">
            <circle cx="42" cy="38" r="5" />
            <path d="M 38 45 L 46 45 L 50 58 L 46 59 L 45 54 L 44 66 L 48 78 L 43 78 L 40 68 L 36 78 L 31 78 L 36 64 L 36 54 L 32 60 L 29 58 Z" />
            <circle cx="60" cy="46" r="4" />
            <path d="M 57 52 L 63 52 L 67 62 L 64 63 L 63 60 L 63 70 L 66 78 L 62 78 L 60 71 L 57 78 L 53 78 L 57 68 L 57 60 L 55 64 L 52 62 Z" />
          </g>
        </WarningTriangle>
      )
    default:
      return <circle cx="50" cy="50" r="40" fill="#6b7280" />
  }
}

function CarIcon({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={color}>
      <rect x="2" y="6" width="18" height="24" rx="4" />
      <rect x="0" y="9" width="3" height="6" rx="1" />
      <rect x="19" y="9" width="3" height="6" rx="1" />
      <rect x="0" y="21" width="3" height="6" rx="1" />
      <rect x="19" y="21" width="3" height="6" rx="1" />
      <rect x="5" y="9" width="12" height="6" rx="1.5" fill="#fff" />
    </g>
  )
}

export function RoadSign({ type, size = 72, className = '', title }: { type: string; size?: number; className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label={title || type}>
      <SignGlyph type={type} />
    </svg>
  )
}

/* ================================================================== */
/*  Dashboard warning lights (100×100 glyphs)                          */
/* ================================================================== */

function Lamp() {
  return <path d="M 46 30 Q 74 30 74 50 Q 74 70 46 70 Z" />
}

export function DashGlyph({ type, color }: { type: string; color: string }) {
  const s = { stroke: color, fill: 'none', strokeWidth: 5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (type) {
    case 'oil':
      return (
        <g {...s}>
          <path d="M 18 46 L 30 46 L 34 40 L 46 40 L 50 46 L 74 40 L 60 64 L 30 64 Z" />
          <path d="M 18 46 L 10 40" />
          <path d="M 38 40 L 38 34 M 32 34 L 44 34" />
          <path d="M 82 52 Q 86 60 82 64 Q 78 60 82 52" fill={color} />
        </g>
      )
    case 'battery':
      return (
        <g {...s}>
          <rect x="16" y="34" width="68" height="40" rx="3" />
          <path d="M 28 34 L 28 26 L 38 26 L 38 34 M 62 34 L 62 26 L 72 26 L 72 34" />
          <path d="M 28 54 L 40 54 M 34 48 L 34 60 M 60 54 L 72 54" />
        </g>
      )
    case 'coolant':
      return (
        <g {...s}>
          <path d="M 50 18 L 50 58" />
          <circle cx="50" cy="64" r="7" fill={color} />
          <path d="M 50 26 L 60 26 M 50 36 L 60 36 M 50 46 L 60 46" />
          <path d="M 18 76 Q 26 70 34 76 T 50 76 T 66 76 T 82 76" />
          <path d="M 18 86 Q 26 80 34 86 T 50 86 T 66 86 T 82 86" />
        </g>
      )
    case 'brake':
      return (
        <g {...s}>
          <circle cx="50" cy="50" r="22" />
          <path d="M 20 30 A 34 34 0 0 0 20 70 M 80 30 A 34 34 0 0 1 80 70" />
          <path d="M 50 38 L 50 52" />
          <circle cx="50" cy="61" r="2" fill={color} />
        </g>
      )
    case 'abs':
      return (
        <g {...s}>
          <circle cx="50" cy="50" r="24" />
          <path d="M 18 30 A 36 36 0 0 0 18 70 M 82 30 A 36 36 0 0 1 82 70" />
          <text x="50" y="51" dominantBaseline="central" textAnchor="middle" fontSize="16" fontWeight="800" fontFamily="Arial, Helvetica, sans-serif" fill={color} stroke="none">
            ABS
          </text>
        </g>
      )
    case 'airbag':
      return (
        <g {...s}>
          <circle cx="36" cy="24" r="7" fill={color} />
          <path d="M 34 34 L 30 58 L 52 58 L 58 80" />
          <path d="M 30 44 L 48 50" />
          <circle cx="68" cy="40" r="14" fill={color} opacity="0.85" />
        </g>
      )
    case 'seatbelt':
      return (
        <g {...s}>
          <circle cx="50" cy="20" r="8" fill={color} />
          <path d="M 36 82 L 36 40 Q 50 32 64 40 L 64 82" />
          <path d="M 40 38 L 62 70" strokeWidth="7" />
        </g>
      )
    case 'engine':
      return (
        <g {...s}>
          <path d="M 22 40 L 30 40 L 30 34 L 56 34 L 62 40 L 74 40 L 74 46 L 84 46 L 84 66 L 74 66 L 74 72 L 40 72 L 32 64 L 22 64 Z" />
          <path d="M 12 48 L 12 60 M 12 54 L 22 54" />
          <path d="M 40 34 L 40 26 M 34 26 L 48 26" />
        </g>
      )
    case 'esp':
      return (
        <g {...s}>
          <path d="M 24 50 L 30 34 L 70 34 L 76 50 L 76 62 L 24 62 Z" />
          <path d="M 30 62 L 30 68 M 70 62 L 70 68" />
          <path d="M 22 80 Q 30 72 38 80 T 54 80" />
          <path d="M 50 88 Q 58 80 66 88 T 82 88" />
        </g>
      )
    case 'tpms':
      return (
        <g {...s}>
          <path d="M 26 74 Q 16 50 28 26 L 72 26 Q 84 50 74 74" />
          <path d="M 22 82 L 30 74 M 78 82 L 70 74 M 26 82 L 74 82" />
          <path d="M 50 36 L 50 56" />
          <circle cx="50" cy="66" r="2" fill={color} />
        </g>
      )
    case 'glow':
      return (
        <g {...s}>
          <path d="M 22 40 Q 22 30 32 30 Q 42 30 42 40 Q 42 50 50 50 Q 58 50 58 40 Q 58 30 68 30 Q 78 30 78 40" />
          <path d="M 22 40 L 22 70 M 78 40 L 78 70 M 36 70 L 64 70" />
        </g>
      )
    case 'fuel':
      return (
        <g {...s}>
          <rect x="24" y="22" width="32" height="58" rx="3" />
          <rect x="30" y="30" width="20" height="16" fill={color} />
          <path d="M 56 40 L 68 46 L 68 70 Q 68 76 74 74 L 74 34 L 66 26" />
          <path d="M 18 80 L 62 80" />
        </g>
      )
    case 'rearfog':
      return (
        <g {...s}>
          <path d="M 54 30 Q 26 30 26 50 Q 26 70 54 70 Z" />
          <path d="M 62 36 L 84 36 M 62 50 L 84 50 M 62 64 L 84 64" />
          <path d="M 72 28 Q 66 40 72 50 Q 78 60 72 72" strokeWidth="4" />
        </g>
      )
    case 'frontfog':
      return (
        <g {...s}>
          <Lamp />
          <path d="M 38 36 L 16 42 M 38 50 L 16 56 M 38 64 L 16 70" />
          <path d="M 28 28 Q 22 40 28 50 Q 34 60 28 74" strokeWidth="4" />
        </g>
      )
    case 'dipped':
      return (
        <g {...s}>
          <Lamp />
          <path d="M 38 34 L 16 42 M 38 46 L 16 54 M 38 58 L 16 66 M 38 70 L 16 78" />
        </g>
      )
    case 'highbeam':
      return (
        <g {...s}>
          <Lamp />
          <path d="M 38 34 L 14 34 M 38 46 L 14 46 M 38 58 L 14 58 M 38 70 L 14 70" />
        </g>
      )
    default:
      return <circle cx="50" cy="50" r="30" stroke={color} fill="none" strokeWidth={5} />
  }
}

export function DashLight({ type, size = 64, on = true, className = '' }: { type: string; size?: number; on?: boolean; className?: string }) {
  const color = DASH_COLORS[type] || '#f59e0b'
  const fid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label={type}>
      <defs>
        <filter id={`glow-${fid}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="2" y="2" width="96" height="96" rx="18" fill="#05070c" />
      <g filter={on ? `url(#glow-${fid})` : undefined} opacity={on ? 1 : 0.18}>
        <DashGlyph type={type} color={on ? color : '#94a3b8'} />
      </g>
    </svg>
  )
}

/* ================================================================== */
/*  Vehicles                                                          */
/* ================================================================== */

interface CarProps {
  color?: string
  move?: Move
  you?: boolean
  label?: string
  counterRotate?: number
  emergency?: boolean
  /** Headlight beams; off for parked cars. */
  beam?: boolean
}

export function Car({ color = '#94a3b8', move, you, label, counterRotate = 0, emergency, beam = true }: CarProps) {
  const left = move === 'left'
  const right = move === 'right'
  return (
    <g>
      {/* headlight beams */}
      {beam && <polygon points="-10,-23 10,-23 24,-66 -24,-66" fill="url(#beam)" />}
      <rect x="-14" y="-22" width="28" height="47" rx="7" fill="#000" opacity="0.35" transform="translate(2 3)" />
      <rect x="-13" y="-23" width="26" height="46" rx="7" fill={color} stroke={you ? '#fff' : 'rgba(0,0,0,0.35)'} strokeWidth={you ? 2 : 1} />
      <path d="M -10 -11 Q 0 -16 10 -11 L 9 -4 L -9 -4 Z" fill="#0b1220" opacity="0.85" />
      <rect x="-9" y="-3" width="18" height="13" rx="3" fill="rgba(255,255,255,0.12)" />
      <path d="M -9 12 L 9 12 L 8 17 L -8 17 Z" fill="#0b1220" opacity="0.8" />
      {/* headlights */}
      <rect x="-11" y="-23" width="6" height="3" rx="1" fill="#fef9c3" />
      <rect x="5" y="-23" width="6" height="3" rx="1" fill="#fef9c3" />
      {/* brake lights */}
      <rect x="-11" y="20" width="6" height="3" rx="1" fill="#ef4444" />
      <rect x="5" y="20" width="6" height="3" rx="1" fill="#ef4444" />
      {/* turn signals */}
      {left && (
        <g className="animate-blink" fill="#fbbf24">
          <circle cx="-12" cy="-20" r="3" />
          <circle cx="-12" cy="20" r="3" />
        </g>
      )}
      {right && (
        <g className="animate-blink" fill="#fbbf24">
          <circle cx="12" cy="-20" r="3" />
          <circle cx="12" cy="20" r="3" />
        </g>
      )}
      {emergency && (
        <g>
          <rect x="-11" y="-6" width="11" height="5" rx="1" fill="#ef4444" className="animate-flash" />
          <rect x="0" y="-6" width="11" height="5" rx="1" fill="#3b82f6" className="animate-flash" style={{ animationDelay: '0.25s' }} />
          <rect x="-6" y="3" width="12" height="3" fill="#ef4444" />
          <rect x="-1.5" y="-1.5" width="3" height="12" fill="#ef4444" transform="translate(0 2)" />
        </g>
      )}
      {label && <VehicleLabel label={label} you={you} counterRotate={counterRotate} />}
    </g>
  )
}

function Tram({ label, counterRotate = 0 }: { label?: string; counterRotate?: number }) {
  return (
    <g>
      <rect x="-15" y="-60" width="30" height="120" rx="8" fill="#000" opacity="0.35" transform="translate(2 3)" />
      <rect x="-15" y="-60" width="30" height="120" rx="8" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
      <rect x="-12" y="-56" width="24" height="9" rx="3" fill="#0b1220" opacity="0.85" />
      <line x1="-15" y1="-20" x2="15" y2="-20" stroke="#7f1d1d" strokeWidth="2" />
      <line x1="-15" y1="20" x2="15" y2="20" stroke="#7f1d1d" strokeWidth="2" />
      <rect x="-4" y="-12" width="8" height="24" rx="2" fill="#fca5a5" opacity="0.6" />
      <rect x="-11" y="-60" width="5" height="3" fill="#fef9c3" />
      <rect x="6" y="-60" width="5" height="3" fill="#fef9c3" />
      {label && <VehicleLabel label={label} counterRotate={counterRotate} />}
    </g>
  )
}

function VehicleLabel({ label, you, counterRotate }: { label: string; you?: boolean; counterRotate: number }) {
  return (
    <g transform={`rotate(${counterRotate})`}>
      <circle r="10" fill={you ? YOU : '#0b1220'} stroke="#fff" strokeWidth="2" />
      <text dominantBaseline="central" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff" fontFamily="Inter, Arial, sans-serif">
        {label}
      </text>
    </g>
  )
}

export function Pedestrian({ x, y, ghost }: { x: number; y: number; ghost?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={ghost ? 0.55 : 1}>
      <ellipse rx="8" ry="5" fill="#f472b6" stroke={ghost ? '#fff' : 'none'} strokeDasharray="2 2" />
      <circle r="4" fill="#fde68a" />
    </g>
  )
}

const ARROWS: Record<string, { d: string; head: [number, number, number] }> = {
  straight: { d: 'M 0 -30 L 0 -205', head: [0, -215, 0] },
  right: { d: 'M 0 -30 Q 0 -75 70 -75', head: [80, -75, 90] },
  left: { d: 'M 0 -30 Q 0 -125 -90 -125', head: [-100, -125, -90] },
}

function MoveArrow({ move, color }: { move?: Move; color: string }) {
  const a = move ? ARROWS[move] : undefined
  if (!a) return null
  const [hx, hy, ang] = a.head
  return (
    <g opacity="0.9">
      <path d={a.d} fill="none" stroke={color} strokeWidth="4" strokeDasharray="8 6" strokeLinecap="round" />
      <polygon points="0,-10 8,6 -8,6" fill={color} transform={`translate(${hx} ${hy}) rotate(${ang})`} />
    </g>
  )
}

export function SceneDefs() {
  return (
    <defs>
      <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#fef9c3" stopOpacity="0.45" />
        <stop offset="1" stopColor="#fef9c3" stopOpacity="0" />
      </linearGradient>
      <pattern id="grass" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill={GRASS} />
        <circle cx="3" cy="4" r="0.8" fill="#1f3a2b" />
        <circle cx="9" cy="9" r="0.8" fill="#1f3a2b" />
      </pattern>
    </defs>
  )
}

/* ================================================================== */
/*  Junction scene                                                    */
/* ================================================================== */

interface VehicleNodeProps {
  v: SceneVehicle
  progress?: number
  badge?: string | number
  badgeTone?: 'neutral' | 'good' | 'bad'
  onClick?: (label: string) => void
  hideArrow?: boolean
}

function VehicleNode({ v, progress, badge, badgeTone = 'neutral', onClick, hideArrow }: VehicleNodeProps) {
  const angle = APPROACH_ANGLE[v.from] ?? 0
  const isTram = v.kind === 'tram'
  const y = 300 + (v.offset ?? (isTram ? 40 : 0))
  const color = v.you ? YOU : v.color || '#94a3b8'
  const moving = progress !== undefined && v.move && v.move !== 'stop'
  const pos = moving ? pointOnPath(v.move as ReplayMove, y, progress) : { x: 0, y: 0, heading: 0 }
  if (moving && progress >= 1) return null
  const counter = -(angle + pos.heading)
  const badgeFill = badgeTone === 'good' ? '#10b981' : badgeTone === 'bad' ? '#f43f5e' : '#0ea5e9'
  return (
    <g transform={`rotate(${angle} ${C} ${C}) translate(225 ${y})`}>
      {!hideArrow && !moving && !isTram && v.move !== 'stop' && <MoveArrow move={v.move} color={color} />}
      {!hideArrow && !moving && isTram && v.move === 'straight' && <MoveArrow move="straight" color="#f87171" />}
      <g
        transform={`translate(${pos.x} ${pos.y}) rotate(${pos.heading})`}
        onClick={onClick ? () => onClick(v.label) : undefined}
        style={onClick ? { cursor: 'pointer' } : undefined}
        role={onClick ? 'button' : undefined}
        aria-label={onClick ? `Vehicle ${v.label}` : undefined}
      >
        {onClick && <circle r={isTram ? 40 : 30} fill="transparent" />}
        {isTram ? <Tram label={v.label} counterRotate={counter} /> : <Car color={color} move={v.move} you={v.you} label={v.label} counterRotate={counter} emergency={v.emergency} />}
        {badge !== undefined && (
          <g transform={`rotate(${counter}) translate(17 -17)`}>
            <circle r="10" fill={badgeFill} stroke="#fff" strokeWidth="2" />
            <text dominantBaseline="central" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff" fontFamily="Inter, Arial, sans-serif">
              {badge}
            </text>
          </g>
        )}
      </g>
    </g>
  )
}

function MainRoadPlate({ arms, main }: { arms: Approach[]; main: Approach[] }) {
  const dir: Record<Approach, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }
  return (
    <g>
      <rect x="-15" y="-15" width="30" height="30" rx="3" fill="#fff" stroke="#111" strokeWidth="1.5" />
      {arms.map((a) => (
        <line key={a} x1="0" y1="0" x2={dir[a][0] * 11} y2={dir[a][1] * 11} stroke="#111" strokeWidth={main.includes(a) ? 4.5 : 1.8} strokeLinecap="round" />
      ))}
    </g>
  )
}

export interface JunctionInteraction {
  /** Passing order to animate; replays whenever `replayToken` changes (0 = idle). */
  stages?: string[][]
  replayToken?: number
  onVehicleClick?: (label: string) => void
  badges?: Record<string, string | number>
  badgeTones?: Record<string, 'neutral' | 'good' | 'bad'>
}

type JunctionProps = Omit<Extract<Scene, { type: 'junction' }>, 'type'> & JunctionInteraction

export function JunctionScene({
  vehicles = [],
  signs = {},
  main = [],
  tram,
  arms = ['N', 'E', 'S', 'W'],
  pedestrians = [],
  stages,
  replayToken = 0,
  onVehicleClick,
  badges,
  badgeTones,
}: JunctionProps) {
  const progress = useReplay(stages, replayToken)
  const armRects: Record<Approach, { x: number; y: number; w: number; h: number }> = {
    N: { x: 150, y: 0, w: 100, h: 150 },
    S: { x: 150, y: 250, w: 100, h: 150 },
    W: { x: 0, y: 150, w: 150, h: 100 },
    E: { x: 250, y: 150, w: 150, h: 100 },
  }
  const straightRoad = arms.length === 2 && arms.includes('N') && arms.includes('S')
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label="Intersection diagram">
      <SceneDefs />
      <rect width="400" height="400" fill="url(#grass)" />
      {/* pavements */}
      {arms.map((a) => {
        const r = armRects[a]
        return <rect key={`pv-${a}`} x={r.x - (r.w === 100 ? 14 : 0)} y={r.y - (r.h === 100 ? 14 : 0)} width={r.w + (r.w === 100 ? 28 : 0)} height={r.h + (r.h === 100 ? 28 : 0)} fill="#3f4654" />
      })}
      {!straightRoad && <rect x="136" y="136" width="128" height="128" fill="#3f4654" />}
      {/* asphalt */}
      {arms.map((a) => {
        const r = armRects[a]
        return <rect key={`as-${a}`} x={r.x} y={r.y} width={r.w} height={r.h} fill={ASPHALT} />
      })}
      <rect x="150" y="150" width="100" height="100" fill={ASPHALT} />
      {/* main-road hint */}
      {main.length === 2 && (
        <path
          d={`M ${main.map((m) => ({ N: '200 0', S: '200 400', E: '400 200', W: '0 200' })[m]).join(' L 200 200 L ')}`}
          stroke="#f5b301"
          strokeOpacity="0.07"
          strokeWidth="100"
          fill="none"
        />
      )}
      {/* centre lines + give-way lines */}
      {arms.map((a) => {
        const angle = APPROACH_ANGLE[a]
        const sign = signs[a]
        const [x1, y1] = rot(200, straightRoad ? 0 : 258, angle)
        const [x2, y2] = rot(200, 400, angle)
        return (
          <g key={`ln-${a}`}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={MARK} strokeWidth="3" strokeDasharray={a && main.includes(a) ? '0' : '14 10'} opacity="0.85" />
            {(sign === 'giveway' || sign === 'stop') && (
              <g transform={`rotate(${angle} ${C} ${C})`}>
                <line x1="202" y1="256" x2="250" y2="256" stroke={MARK} strokeWidth="5" strokeDasharray={sign === 'stop' ? '0' : '8 6'} />
              </g>
            )}
          </g>
        )
      })}
      {/* tram tracks */}
      {tram && (
        <g stroke="#b6bcc6" strokeWidth="3" opacity="0.95">
          {[170, 180, 220, 230].map((p) =>
            tram === 'NS' ? <line key={p} x1={p} y1="0" x2={p} y2="400" /> : <line key={p} x1="0" y1={p} x2="400" y2={p} />,
          )}
        </g>
      )}
      {/* pedestrians */}
      {pedestrians.map((p, i) => (
        <Pedestrian key={i} x={p.x} y={p.y} />
      ))}
      {/* vehicles */}
      {vehicles.map((v, i) => (
        <VehicleNode
          key={`${v.label}-${i}`}
          v={v}
          progress={progress ? (progress[v.label] ?? 0) : undefined}
          badge={badges?.[v.label]}
          badgeTone={badgeTones?.[v.label]}
          onClick={onVehicleClick}
          hideArrow={!!progress}
        />
      ))}
      {/* signs */}
      {Object.entries(signs).map(([a, type]) => {
        const [x, y] = rot(282, 286, APPROACH_ANGLE[a as Approach])
        return (
          <g key={`sg-${a}`}>
            <line x1={x} y1={y} x2={x} y2={y + 26} stroke="#9ca3af" strokeWidth="2" />
            <svg x={x - 15} y={y - 15} width="30" height="30" viewBox="0 0 100 100">
              <SignGlyph type={type} />
            </svg>
            {type === 'priority' && main.length > 0 && (
              <g transform={`translate(${x} ${y + 30})`}>
                <MainRoadPlate arms={arms} main={main} />
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/* ================================================================== */
/*  Roundabout                                                        */
/* ================================================================== */

export function RoundaboutScene({ vehicles = [], ring = [] }: Omit<Extract<Scene, { type: 'roundabout' }>, 'type'>) {
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label="Roundabout diagram">
      <SceneDefs />
      <rect width="400" height="400" fill="url(#grass)" />
      <rect x="150" y="0" width="100" height="400" fill={ASPHALT} />
      <rect x="0" y="150" width="400" height="100" fill={ASPHALT} />
      <circle cx="200" cy="200" r="122" fill="#3f4654" />
      <circle cx="200" cy="200" r="115" fill={ASPHALT} />
      <circle cx="200" cy="200" r="58" fill="#3f4654" />
      <circle cx="200" cy="200" r="52" fill="url(#grass)" />
      <circle cx="200" cy="200" r="86" fill="none" stroke={MARK} strokeOpacity="0.35" strokeWidth="2" strokeDasharray="10 12" />
      {[0, 90, 180, 270].map((a) => {
        const [x1, y1] = rot(200, 318, a)
        const [x2, y2] = rot(200, 400, a)
        return (
          <g key={a}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={MARK} strokeWidth="3" />
            <g transform={`rotate(${a} 200 200)`}>
              <line x1="203" y1="318" x2="250" y2="318" stroke={MARK} strokeWidth="4" strokeDasharray="7 5" />
            </g>
            {(() => {
              const [sx, sy] = rot(276, 336, a)
              return (
                <svg x={sx - 13} y={sy - 13} width="26" height="26" viewBox="0 0 100 100">
                  <SignGlyph type="giveway" />
                </svg>
              )
            })()}
          </g>
        )
      })}
      {[45, 135, 225, 315].map((a) => (
        <g key={a} transform={`rotate(${-a} 200 200)`}>
          <path d="M 286 200 A 86 86 0 0 0 274 156" fill="none" stroke={MARK} strokeOpacity="0.6" strokeWidth="3" />
          <polygon points="268,146 282,150 270,160" fill={MARK} fillOpacity="0.6" />
        </g>
      ))}
      <svg x="176" y="176" width="48" height="48" viewBox="0 0 100 100">
        <SignGlyph type="roundabout" />
      </svg>
      {ring.map((v, i) => {
        const th = (v.angle * Math.PI) / 180
        const x = 200 + 86 * Math.cos(th)
        const y = 200 + 86 * Math.sin(th)
        return (
          <g key={`r-${i}`} transform={`translate(${x} ${y}) rotate(${v.angle})`}>
            <Car color={v.color || '#94a3b8'} label={v.label} counterRotate={-v.angle} />
          </g>
        )
      })}
      {vehicles.map((v, i) => {
        const angle = APPROACH_ANGLE[v.from] ?? 0
        return (
          <g key={`v-${i}`} transform={`rotate(${angle} ${C} ${C}) translate(225 352)`}>
            <Car color={v.you ? YOU : v.color} you={v.you} label={v.label} counterRotate={-angle} move={v.move} />
          </g>
        )
      })}
    </svg>
  )
}

/* ================================================================== */
/*  Pedestrian crossing                                               */
/* ================================================================== */

export function CrossingScene({ hidden = true, revealed = true }: { hidden?: boolean; revealed?: boolean }) {
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label="Pedestrian crossing diagram">
      <SceneDefs />
      <rect width="400" height="400" fill="url(#grass)" />
      <rect x="100" y="0" width="200" height="400" fill="#3f4654" />
      <rect x="114" y="0" width="172" height="400" fill={ASPHALT} />
      <line x1="200" y1="0" x2="200" y2="400" stroke={MARK} strokeWidth="3" strokeDasharray="16 12" opacity="0.8" />
      {Array.from({ length: 8 }).map((_, i) => (
        <rect key={i} x={120 + i * 21} y="130" width="12" height="46" fill={MARK} opacity="0.9" />
      ))}
      {[
        [80, 190],
        [320, 112],
      ].map(([x, y], i) => (
        <g key={i}>
          <line x1={x} y1={y} x2={x} y2={y + 30} stroke="#9ca3af" strokeWidth="2" />
          <svg x={x - 16} y={y - 16} width="32" height="32" viewBox="0 0 100 100">
            <SignGlyph type="ped-crossing" />
          </svg>
        </g>
      ))}
      <g transform="translate(240 222)">
        <Car color="#64748b" label="B" />
      </g>
      {revealed && <Pedestrian x={284} y={158} ghost={hidden} />}
      <g transform="translate(157 330)">
        <MoveArrow move="straight" color={YOU} />
        <Car color={YOU} you label="A" />
      </g>
      {hidden && revealed && (
        <g>
          <line x1="157" y1="306" x2="284" y2="158" stroke="#ef4444" strokeWidth="2" strokeDasharray="5 5" />
          <circle cx="230" cy="221" r="7" fill="#0b1220" stroke="#ef4444" strokeWidth="2" />
          <line x1="225" y1="216" x2="235" y2="226" stroke="#ef4444" strokeWidth="2" />
          <text x="300" y="196" fontSize="12" fill="#fca5a5" fontFamily="Inter, Arial, sans-serif" fontWeight="600">
            hidden
          </text>
          <text x="300" y="211" fontSize="12" fill="#fca5a5" fontFamily="Inter, Arial, sans-serif" fontWeight="600">
            pedestrian
          </text>
        </g>
      )}
    </svg>
  )
}

/* ================================================================== */
/*  Emergency corridor                                                */
/* ================================================================== */

export function CorridorScene({ lanes = 3, highlight = -1, revealed = true }: { lanes?: number; highlight?: number; revealed?: boolean }) {
  const laneW = 80
  const left = 200 - (lanes * laneW) / 2
  const centres = Array.from({ length: lanes }, (_, i) => left + laneW / 2 + i * laneW)
  const formed = centres.map((x, i) => (i === 0 ? x - 18 : x + 18))
  const shifted = revealed ? formed : centres
  const gapX = (formed[0] + 13 + formed[1] - 13) / 2
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label="Emergency corridor diagram">
      <SceneDefs />
      <rect width="400" height="400" fill="url(#grass)" />
      <rect x={left - 26} y="0" width={lanes * laneW + 52} height="400" fill="#3f4654" />
      <rect x={left - 20} y="0" width={lanes * laneW + 40} height="400" fill={ASPHALT} />
      <line x1={left} y1="0" x2={left} y2="400" stroke={MARK} strokeWidth="3" />
      <line x1={left + lanes * laneW} y1="0" x2={left + lanes * laneW} y2="400" stroke={MARK} strokeWidth="3" />
      {centres.slice(1).map((_, i) => (
        <line key={i} x1={left + (i + 1) * laneW} y1="0" x2={left + (i + 1) * laneW} y2="400" stroke={MARK} strokeWidth="3" strokeDasharray="18 14" opacity="0.7" />
      ))}
      {revealed && <rect x={gapX - 13} y="20" width="26" height="300" rx="13" fill="#22c55e" opacity="0.14" />}
      {revealed && <text x={gapX} y="44" textAnchor="middle" fontSize="10" fontWeight="700" fill="#86efac" fontFamily="Inter, Arial, sans-serif" letterSpacing="1">
        CORRIDOR
      </text>}
      {[110, 200].map((y) =>
        shifted.map((x, i) => (
          <g key={`${y}-${i}`} transform={`translate(${x} ${y})`}>
            <Car color={i === highlight && y === 200 ? YOU : ['#64748b', '#94a3b8', '#78716c'][i % 3]} you={i === highlight && y === 200} label={i === highlight && y === 200 ? 'A' : undefined} />
          </g>
        )),
      )}
      {revealed && shifted.map((_, i) => (
        <g key={`arr-${i}`} transform={`translate(${centres[i]} 255)`}>
          <path d={i === 0 ? 'M 6 0 L -12 0' : 'M -6 0 L 12 0'} stroke="#86efac" strokeWidth="3" />
          <polygon points={i === 0 ? '-18,0 -10,-5 -10,5' : '18,0 10,-5 10,5'} fill="#86efac" />
        </g>
      ))}
      <g transform={`translate(${revealed ? gapX : centres[0] + 40} 340)`}>
        <rect x="-16" y="-30" width="32" height="62" rx="6" fill="#000" opacity="0.35" transform="translate(2 3)" />
        <rect x="-15" y="-30" width="30" height="60" rx="6" fill="#f8fafc" stroke="#cbd5e1" />
        <rect x="-15" y="2" width="30" height="5" fill="#facc15" />
        <rect x="-11" y="-24" width="22" height="9" rx="2" fill="#0b1220" />
        <rect x="-13" y="-12" width="12" height="6" rx="1" fill="#ef4444" className="animate-flash" />
        <rect x="1" y="-12" width="12" height="6" rx="1" fill="#3b82f6" className="animate-flash" style={{ animationDelay: '0.25s' }} />
        <rect x="-2" y="12" width="4" height="12" fill="#ef4444" />
        <rect x="-6" y="16" width="12" height="4" fill="#ef4444" />
        <circle r="26" cy="-12" fill="#3b82f6" opacity="0.12" className="animate-flash" />
      </g>
    </svg>
  )
}

/* ================================================================== */
/*  Traffic controller                                                */
/* ================================================================== */

const CONTROLLER_ALLOWED: Record<string, Record<Approach, Move[]>> = {
  'arms-side': { E: ['straight', 'right'], W: ['straight', 'right'], N: [], S: [] },
  'arm-forward': { E: ['straight', 'left', 'right'], S: ['right'], W: [], N: [] },
  'arm-up': { E: [], W: [], N: [], S: [] },
}

export function ControllerFigure({ pose = 'arms-side' }: { pose?: string }) {
  const uniform = '#1e3a5f'
  return (
    <svg viewBox="0 0 200 240" className="h-full w-full" role="img" aria-label={`Traffic controller: ${pose}`}>
      <ellipse cx="100" cy="228" rx="46" ry="7" fill="#000" opacity="0.3" />
      {/* legs */}
      <rect x="80" y="150" width="17" height="72" rx="5" fill="#13263f" />
      <rect x="103" y="150" width="17" height="72" rx="5" fill="#13263f" />
      {/* torso */}
      <path d="M 74 76 Q 100 66 126 76 L 124 156 L 76 156 Z" fill={uniform} />
      <path d="M 80 92 L 120 92 L 120 104 L 80 104 Z" fill="#d9f99d" opacity="0.9" />
      <path d="M 80 128 L 120 128 L 120 138 L 80 138 Z" fill="#d9f99d" opacity="0.9" />
      {/* head + cap */}
      <circle cx="100" cy="52" r="15" fill="#f1c9a5" />
      <path d="M 82 44 Q 100 22 118 44 Z" fill="#f8fafc" />
      <rect x="82" y="42" width="36" height="5" fill={uniform} />
      <path d="M 86 47 Q 100 54 114 47 L 112 50 Q 100 56 88 50 Z" fill="#111" />
      {/* arms */}
      {pose === 'arms-side' && (
        <g>
          <rect x="16" y="80" width="62" height="14" rx="7" fill={uniform} />
          <rect x="122" y="80" width="62" height="14" rx="7" fill={uniform} />
          <circle cx="16" cy="87" r="7" fill="#f8fafc" />
          <circle cx="184" cy="87" r="7" fill="#f8fafc" />
          <rect x="-4" y="83" width="16" height="8" rx="3" fill="#f8fafc" stroke="#111" strokeWidth="1" />
        </g>
      )}
      {pose === 'arm-forward' && (
        <g>
          {/* right arm (viewer's left) foreshortened towards the viewer */}
          <rect x="62" y="80" width="18" height="30" rx="8" fill={uniform} />
          <circle cx="71" cy="112" r="10" fill="#f8fafc" />
          <g>
            <circle cx="71" cy="112" r="16" fill="none" stroke="#f8fafc" strokeWidth="3" />
            <circle cx="71" cy="112" r="16" fill="none" stroke="#111" strokeWidth="1" strokeDasharray="4 4" />
          </g>
          <rect x="122" y="80" width="14" height="64" rx="7" fill={uniform} />
          <circle cx="129" cy="148" r="6" fill="#f1c9a5" />
        </g>
      )}
      {pose === 'arm-up' && (
        <g>
          <rect x="56" y="14" width="14" height="70" rx="7" fill={uniform} />
          <circle cx="63" cy="12" r="7" fill="#f1c9a5" />
          <rect x="59" y="-6" width="8" height="16" rx="3" fill="#f8fafc" stroke="#111" strokeWidth="1" />
          <rect x="122" y="80" width="14" height="64" rx="7" fill={uniform} />
          <circle cx="129" cy="148" r="6" fill="#f1c9a5" />
        </g>
      )}
    </svg>
  )
}

function ControllerTopDown({ pose, view, revealed = true }: { pose: string; view?: string; revealed?: boolean }) {
  const allowed = CONTROLLER_ALLOWED[pose] || CONTROLLER_ALLOWED['arm-up']
  const youFrom = view === 'left' ? 'E' : 'S'
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label="Permitted directions">
      <SceneDefs />
      <rect width="400" height="400" fill="url(#grass)" />
      <rect x="150" y="0" width="100" height="400" fill={ASPHALT} />
      <rect x="0" y="150" width="400" height="100" fill={ASPHALT} />
      {/* controller, chest facing south (towards the viewer of the figure) */}
      <g transform="translate(200 200)">
        <circle r="16" fill="#1e3a5f" stroke="#f8fafc" strokeWidth="2" />
        <path d="M -9 6 L 0 15 L 9 6" fill="none" stroke="#d9f99d" strokeWidth="3" />
        {pose === 'arms-side' && <line x1="-30" y1="0" x2="30" y2="0" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round" />}
        {pose === 'arm-forward' && <line x1="-8" y1="0" x2="-8" y2="34" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round" />}
        <text y="-24" textAnchor="middle" fontSize="10" fill="#cbd5e1" fontFamily="Inter, Arial, sans-serif">back</text>
        <text y="44" textAnchor="middle" fontSize="10" fill="#cbd5e1" fontFamily="Inter, Arial, sans-serif">chest</text>
      </g>
      {(['N', 'E', 'S', 'W'] as const).map((a) => {
        const angle = APPROACH_ANGLE[a]
        const moves = allowed[a] || []
        const you = a === youFrom
        return (
          <g key={a} transform={`rotate(${angle} ${C} ${C}) translate(225 300)`}>
            {!revealed ? (
              you ? (
                <text x="0" y="-48" textAnchor="middle" fontSize="22" fontWeight="800" fill="#94a3b8" transform={`rotate(${-angle} 0 -55)`}>
                  ?
                </text>
              ) : null
            ) : moves.length === 0 ? (
              <g>
                <line x1="-22" y1="-38" x2="22" y2="-38" stroke="#ef4444" strokeWidth="6" strokeLinecap="round" />
              </g>
            ) : (
              moves.map((m) => <MoveArrow key={m} move={m} color="#22c55e" />)
            )}
            <Car color={you ? YOU : '#64748b'} you={you} label={you ? 'A' : undefined} counterRotate={-angle} />
          </g>
        )
      })}
    </svg>
  )
}

/* ================================================================== */
/*  Instrument cluster                                                */
/* ================================================================== */

const CLUSTER_ORDER = ['highbeam', 'dipped', 'frontfog', 'rearfog', 'oil', 'battery', 'coolant', 'brake', 'abs', 'engine', 'airbag', 'seatbelt']

function Gauge({ cx, label, value, max, unit }: { cx: number; label: string; value: number; max: number; unit: string }) {
  const start = 135
  const sweep = 270
  const ang = start + (value / max) * sweep
  const r = 62
  const pt = (a: number, rr = r): [number, number] => [cx + rr * Math.cos((a * Math.PI) / 180), 100 + rr * Math.sin((a * Math.PI) / 180)]
  const [sx, sy] = pt(start)
  const [ex, ey] = pt(start + sweep)
  const [nx, ny] = pt(ang, 52)
  return (
    <g>
      <circle cx={cx} cy="100" r="74" fill="#080b12" stroke="#1f2a3d" strokeWidth="2" />
      <path d={`M ${sx} ${sy} A ${r} ${r} 0 1 1 ${ex} ${ey}`} fill="none" stroke="#1f2a3d" strokeWidth="6" strokeLinecap="round" />
      <path d={`M ${sx} ${sy} A ${r} ${r} 0 ${ang - start > 180 ? 1 : 0} 1 ${pt(ang)[0]} ${pt(ang)[1]}`} fill="none" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
      <line x1={cx} y1="100" x2={nx} y2={ny} stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
      <circle cx={cx} cy="100" r="5" fill="#f97316" />
      <text x={cx} y="132" textAnchor="middle" fontSize="20" fontWeight="700" fill="#e2e8f0" fontFamily="'JetBrains Mono', monospace">
        {value}
      </text>
      <text x={cx} y="148" textAnchor="middle" fontSize="9" fill="#64748b" fontFamily="Inter, Arial, sans-serif" letterSpacing="1.5">
        {label} · {unit}
      </text>
    </g>
  )
}

export function DashboardScene({ lights = [] }: { lights?: string[] }) {
  return (
    <svg viewBox="0 0 520 260" className="h-full w-full" role="img" aria-label="Instrument cluster">
      <defs>
        <filter id="clusterGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="4" y="4" width="512" height="252" rx="40" fill="#05070c" stroke="#1f2a3d" strokeWidth="2" />
      <Gauge cx={120} label="KM/H" value={lights.length ? 64 : 0} max={240} unit="speed" />
      <Gauge cx={400} label="RPM×1000" value={2} max={8} unit="engine" />
      <g>
        {CLUSTER_ORDER.map((t, i) => {
          const col = i % 3
          const row = Math.floor(i / 3)
          const on = lights.includes(t)
          return (
            <svg key={t} x={214 + col * 32} y={40 + row * 34} width="28" height="28" viewBox="0 0 100 100">
              <g filter={on ? 'url(#clusterGlow)' : undefined} opacity={on ? 1 : 0.12}>
                <DashGlyph type={t} color={on ? DASH_COLORS[t] : '#94a3b8'} />
              </g>
            </svg>
          )
        })}
      </g>
      {lights.length > 0 && (
        <g>
          <rect x="196" y="200" width="128" height="30" rx="8" fill="#111827" stroke="#1f2a3d" />
          <svg x="202" y="203" width="24" height="24" viewBox="0 0 100 100">
            <g filter="url(#clusterGlow)">
              <DashGlyph type={lights[0]} color={DASH_COLORS[lights[0]]} />
            </g>
          </svg>
          <text x="232" y="219" fontSize="10" fontWeight="600" fill="#e2e8f0" fontFamily="Inter, Arial, sans-serif">
            {DASH_COLORS[lights[0]] === '#ef4444' ? 'STOP SAFELY' : 'CHECK SOON'}
          </text>
        </g>
      )}
    </svg>
  )
}

/* ================================================================== */
/*  Dispatcher                                                        */
/* ================================================================== */

export default function TrafficSceneRenderer({
  scene,
  revealed = true,
  className = '',
  interaction,
}: {
  scene?: Scene
  revealed?: boolean
  className?: string
  interaction?: JunctionInteraction
}) {
  if (!scene) return null
  let body = null
  let aspect = 'aspect-square'
  switch (scene.type) {
    case 'junction':
      body = <JunctionScene {...scene} {...interaction} />
      break
    case 'roundabout':
      body = <RoundaboutScene {...scene} />
      break
    case 'crossing':
      body = <CrossingScene {...scene} revealed={revealed} />
      break
    case 'corridor':
      body = <CorridorScene {...scene} revealed={revealed} />
      break
    case 'view': {
      const { type: _type, ...view } = scene
      aspect = 'aspect-[8/5]'
      body = <DriverView {...view} />
      break
    }
    case 'marking':
      body = <MarkingScene kind={scene.kind} nearLine={scene.nearLine} />
      break
    case 'dashboard':
      aspect = 'aspect-[2/1]'
      body = <DashboardScene {...scene} />
      break
    case 'controller':
      aspect = 'aspect-[2/1]'
      body = (
        <div className="grid h-full grid-cols-2 gap-2 bg-[#0d1320] p-2">
          <ControllerFigure pose={scene.pose} />
          <ControllerTopDown pose={scene.pose} view={scene.view} revealed={revealed} />
        </div>
      )
      break
    case 'sign':
      aspect = ''
      body = (
        <div className="flex flex-wrap items-center justify-center gap-6 bg-gradient-to-b from-sky-900/30 to-transparent px-6 py-6">
          {scene.signs.map((s) => (
            <RoadSign key={s} type={s} size={96} />
          ))}
        </div>
      )
      break
    default:
      return null
  }
  return <div className={`overflow-hidden rounded-xl border border-slate-200 bg-[#0d1320] dark:border-cockpit-line ${aspect} ${className}`}>{body}</div>
}
