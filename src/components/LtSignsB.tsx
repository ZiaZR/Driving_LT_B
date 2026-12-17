/**
 * Lithuanian road signs, batch B (KET Annex 1): mandatory 401–416, special regulation 501–562,
 * information 6xx (the ones a learner meets), service 701/702 and additional panels 801–857.
 * Drawn on a 100×100 canvas, copied from the official Annex 1 drawings. Study illustrations,
 * not official artwork. Self-contained: helpers are local copies.
 */
import type { ReactNode } from 'react'

const RED = '#d32f2f'
const BLUE = '#0059B3'
const INK = '#111'
const GREEN = '#00843D'
const YELLOW = '#FFD400'
const ORANGE = '#F28C28'
const GREY = '#8a8f96'
const FONT = 'Arial, Helvetica, sans-serif'

type Pt = [number, number]

// ---------------------------------------------------------------- frames

/** Blue round mandatory sign with a thin white rim. */
function Disc({ children }: { children?: ReactNode }) {
  return (
    <g>
      <circle cx="50" cy="50" r="48" fill="#fff" stroke="#9aa3ad" strokeWidth="0.8" />
      <circle cx="50" cy="50" r="45.5" fill={BLUE} />
      {children}
    </g>
  )
}

/** Rectangular sign: white rim, coloured field, optional inner border line. */
function Plate({ x, y, w, h, fill = BLUE, r = 5, line, lineW = 1.8, children }: { x: number; y: number; w: number; h: number; fill?: string; r?: number; line?: string; lineW?: number; children?: ReactNode }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill="#fff" stroke="#9aa3ad" strokeWidth="0.8" />
      <rect x={x + 1.8} y={y + 1.8} width={w - 3.6} height={h - 3.6} rx={Math.max(r - 1.5, 1)} fill={fill} />
      {line && <rect x={x + 3.4} y={y + 3.4} width={w - 6.8} height={h - 6.8} rx={Math.max(r - 2.5, 1)} fill="none" stroke={line} strokeWidth={lineW} />}
      {children}
    </g>
  )
}
/** White additional panel with a black border. */
function Panel({ x = 3, y = 28, w = 94, h = 44, children }: { x?: number; y?: number; w?: number; h?: number; children?: ReactNode }) {
  return (
    <Plate x={x} y={y} w={w} h={h} fill="#fff" r={4} line={INK} lineW={2}>
      {children}
    </Plate>
  )
}
const SQ = { x: 4, y: 4, w: 92, h: 92 }
const TALL = { x: 20, y: 3, w: 60, h: 94 }
const WIDE = { x: 2, y: 24, w: 96, h: 52 }

/** Clip children to a rectangle (for slashes and end-of stripes). */
function Clip({ id, x, y, w, h, r = 4, children }: { id: string; x: number; y: number; w: number; h: number; r?: number; children?: ReactNode }) {
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <rect x={x} y={y} width={w} height={h} rx={r} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>{children}</g>
    </g>
  )
}
/** Red bar from bottom-left to top-right across a rectangle ("end of"). */
function RedBar({ id, x, y, w, h }: { id: string; x: number; y: number; w: number; h: number }) {
  return (
    <Clip id={id} x={x + 1.8} y={y + 1.8} w={w - 3.6} h={h - 3.6}>
      <line x1={x} y1={y + h} x2={x + w} y2={y} stroke={RED} strokeWidth="7" />
    </Clip>
  )
}
/** Five thin black parallel stripes bottom-left to top-right ("end of zone"). */
function EndStripes({ id, x, y, w, h }: { id: string; x: number; y: number; w: number; h: number }) {
  const cx = x + w / 2
  const cy = y + h / 2
  const L = Math.max(w, h)
  return (
    <Clip id={id} x={x + 1.8} y={y + 1.8} w={w - 3.6} h={h - 3.6}>
      <g stroke={INK} strokeWidth="1.6">
        {[-8, -4, 0, 4, 8].map((o) => (
          <line key={o} x1={cx - L + o} y1={cy + L + o} x2={cx + L + o} y2={cy - L + o} />
        ))}
      </g>
    </Clip>
  )
}

// ---------------------------------------------------------------- arrows

/** Arrow head polygon: base centre (bx,by), compass angle a (0 = up, clockwise). */
function headPts(bx: number, by: number, a: number, hw: number, hl: number) {
  const r = (a * Math.PI) / 180
  const dx = Math.sin(r)
  const dy = -Math.cos(r)
  const f = (n: number) => n.toFixed(2)
  return `${f(bx + dx * hl)},${f(by + dy * hl)} ${f(bx + dy * hw)},${f(by - dx * hw)} ${f(bx - dy * hw)},${f(by + dx * hw)}`
}
/** Polyline arrow; the head sits beyond the last point. */
function Ar({ p, w = 8, hw, hl, c = '#fff', cap = 'butt' }: { p: Pt[]; w?: number; hw?: number; hl?: number; c?: string; cap?: 'butt' | 'round' }) {
  const [x1, y1] = p[p.length - 2]
  const [x2, y2] = p[p.length - 1]
  const a = (Math.atan2(x2 - x1, -(y2 - y1)) * 180) / Math.PI
  return (
    <g>
      <path d={'M ' + p.map((q) => q.join(' ')).join(' L ')} fill="none" stroke={c} strokeWidth={w} strokeLinejoin="round" strokeLinecap={cap} />
      <polygon points={headPts(x2, y2, a, hw ?? w * 1.3, hl ?? w * 1.8)} fill={c} />
    </g>
  )
}
/** Free path arrow: path d ends at base (bx,by); head points along compass angle a. */
function ArD({ d, b, a, w = 8, hw, hl, c = '#fff' }: { d: string; b: Pt; a: number; w?: number; hw?: number; hl?: number; c?: string }) {
  return (
    <g>
      <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinejoin="round" />
      <polygon points={headPts(b[0], b[1], a, hw ?? w * 1.3, hl ?? w * 1.8)} fill={c} />
    </g>
  )
}
function Dash({ x1, y1, x2, y2, c = '#fff', w = 2.2, da = '5 4' }: { x1: number; y1: number; x2: number; y2: number; c?: string; w?: number; da?: string }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={w} strokeDasharray={da} />
}
function Ln({ x1, y1, x2, y2, c = '#fff', w = 2.2 }: { x1: number; y1: number; x2: number; y2: number; c?: string; w?: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={w} />
}
function T({ x = 50, y, s, c = INK, a = 'middle', w = 800, children, ls }: { x?: number; y: number; s: number; c?: string; a?: 'start' | 'middle' | 'end'; w?: number; children: ReactNode; ls?: number }) {
  return (
    <text x={x} y={y} dominantBaseline="central" textAnchor={a} fontSize={s} fontWeight={w} fontFamily={FONT} fill={c} letterSpacing={ls}>
      {children}
    </text>
  )
}

// ---------------------------------------------------------------- pictograms (local coords, ~60 wide)

/** Hatchback, side view, facing left. Wheels touch y = 12.5. */
function CarSide({ x, y, s = 1, c = INK, bg = '#fff', flip = false }: { x: number; y: number; s?: number; c?: string; bg?: string; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M -30 2 C -30 -4 -27 -6 -20 -7 L -12 -8 L -5 -16 Q -3 -17.5 0 -17.5 L 16 -17.5 Q 19.5 -17.5 21 -14 L 27 -6 Q 30 -5 30 0 L 30 4 Q 30 6 28 6 L -28 6 Q -30 6 -30 4 Z" fill={c} />
      <path d="M -8.5 -9.5 L -3 -15 L 6 -15 L 6 -9.5 Z M 9 -15 L 15.5 -15 Q 17.5 -15 18.5 -13 L 21 -9.5 L 9 -9.5 Z" fill={bg} />
      <circle cx="-17" cy="6" r="6.5" fill={c} stroke={bg} strokeWidth="1.2" />
      <circle cx="17" cy="6" r="6.5" fill={c} stroke={bg} strokeWidth="1.2" />
      <circle cx="-17" cy="6" r="2.6" fill={bg} />
      <circle cx="17" cy="6" r="2.6" fill={bg} />
    </g>
  )
}
/** Car, front view. Wheels touch y = 9. */
function CarFront({ x, y, s = 1, c = INK, bg = '#fff', rot = 0 }: { x: number; y: number; s?: number; c?: string; bg?: string; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x="-12.5" y="2" width="5" height="7" rx="1.2" fill={c} />
      <rect x="7.5" y="2" width="5" height="7" rx="1.2" fill={c} />
      <path d="M -15 4 L -15 -4 Q -15 -6.5 -12 -7.5 L -9 -15.5 Q -8 -17.5 -5 -17.5 L 5 -17.5 Q 8 -17.5 9 -15.5 L 12 -7.5 Q 15 -6.5 15 -4 L 15 4 Z" fill={c} />
      <path d="M -9 -8.5 L -6.5 -15 L 6.5 -15 L 9 -8.5 Z" fill={bg} />
      <rect x="-12.5" y="-4.5" width="5" height="3" rx="1.2" fill={bg} />
      <rect x="7.5" y="-4.5" width="5" height="3" rx="1.2" fill={bg} />
    </g>
  )
}
/** Lorry, side view, cab on the left. Wheels touch y = 12. */
function TruckSide({ x, y, s = 1, c = INK, bg = '#fff' }: { x: number; y: number; s?: number; c?: string; bg?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -30 6 L -30 -5 L -26 -14 L -15 -14 L -15 6 Z" fill={c} />
      <path d="M -27.5 -5 L -24.5 -11.5 L -18 -11.5 L -18 -5 Z" fill={bg} />
      <rect x="-13" y="-21" width="43" height="23" fill={c} />
      <rect x="-30" y="1" width="60" height="5" fill={c} />
      {[-22, 14, 23].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="6" r="5.8" fill={c} stroke={bg} strokeWidth="1.2" />
          <circle cx={cx} cy="6" r="2.2" fill={bg} />
        </g>
      ))}
    </g>
  )
}
/** Bus, side view, front on the left. Wheels touch y = 12. */
function BusSide({ x, y, s = 1, c = INK, bg = '#fff', flip = false }: { x: number; y: number; s?: number; c?: string; bg?: string; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M -30 5 L -30 -12 Q -30 -18 -24 -18 L 26 -18 Q 30 -18 30 -14 L 30 5 Z" fill={c} />
      {[-25, -14, -3, 8, 19].map((wx) => (
        <rect key={wx} x={wx} y="-14.5" width="8.5" height="8" rx="1.5" fill={bg} />
      ))}
      {[-18, 18].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="6" r="6" fill={c} stroke={bg} strokeWidth="1.2" />
          <circle cx={cx} cy="6" r="2.4" fill={bg} />
        </g>
      ))}
    </g>
  )
}
/** Bicycle, side view. Wheels touch y = 15. */
function Bicycle({ x, y, s = 1, c = INK, w = 2.6 }: { x: number; y: number; s?: number; c?: string; w?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={c} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round">
      <circle cx="-16" cy="6" r="9" />
      <circle cx="16" cy="6" r="9" />
      <path d="M -16 6 L -3 6 L -7 -8 Z M -3 6 L 10 -7 L -7 -8 M 16 6 L 9 -12 L 4 -12 M 9 -12 L 13 -13 M -11 -11 L -3 -11" />
    </g>
  )
}
/** Adult and child holding hands, front view (412). Drawn around the 100×100 centre. */
function Pair({ c = '#fff' }: { c?: string }) {
  return (
    <g fill={c}>
      <circle cx="40" cy="25" r="7" />
      <path d="M 31 36 Q 31 33.5 34 33.5 L 46 33.5 Q 49 33.5 49 36 L 49 58 L 31 58 Z" />
      <rect x="31.5" y="56" width="7.5" height="25" rx="3.6" />
      <rect x="41" y="56" width="7.5" height="25" rx="3.6" />
      <g stroke={c} strokeWidth="5.5" strokeLinecap="round" fill="none">
        <path d="M 32.5 37 L 26 55" />
        <path d="M 47.5 37 L 57 53" />
      </g>
      <circle cx="64" cy="46" r="4.8" />
      <path d="M 58 54 Q 58 52 60 52 L 68 52 Q 70 52 70 54 L 70 68 L 58 68 Z" />
      <rect x="58.5" y="66" width="5" height="15" rx="2.4" />
      <rect x="64.5" y="66" width="5" height="15" rx="2.4" />
      <g stroke={c} strokeWidth="3.6" strokeLinecap="round" fill="none">
        <path d="M 59 54.5 L 57 53" />
        <path d="M 69 54.5 L 73 65" />
      </g>
    </g>
  )
}
/** Walking pedestrian (side view, facing right). Feet at y ≈ 26. */
function Walker({ x, y, s = 1, c = INK, flip = false }: { x: number; y: number; s?: number; c?: string; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} fill={c}>
      <circle cx="2" cy="-20" r="5" />
      <g stroke={c} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M 1 -11 L -1 5" />
        <path d="M -1 5 L 5 14 L 8 25" />
        <path d="M -1 5 L -7 14 L -13 22" />
        <path d="M 1 -9 L 8 -2 L 13 1" />
        <path d="M 1 -9 L -6 -1 L -8 6" />
      </g>
    </g>
  )
}
/** Pedestrian climbing stairs (535–538): up = walking up to the right. */
function Stairs({ up, flip }: { up: boolean; flip: boolean }) {
  const steps = up ? 'M 8 90 L 8 82 L 26 82 L 26 74 L 44 74 L 44 66 L 62 66 L 62 58 L 92 58 L 92 90 Z' : 'M 8 58 L 38 58 L 38 66 L 56 66 L 56 74 L 74 74 L 74 82 L 92 82 L 92 90 L 8 90 Z'
  return (
    <g transform={flip ? 'translate(100 0) scale(-1 1)' : undefined}>
      <path d={steps} fill="#fff" />
      <path d={up ? 'M 6 86 L 26 86' : ''} />
      {up ? <Walker x={46} y={37} s={1.25} c="#fff" /> : <Walker x={52} y={30} s={1.25} c="#fff" />}
    </g>
  )
}
/** Small prohibitory disc with a lorry (520, 521). */
function NoTrucks({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#fff" stroke={RED} strokeWidth={r * 0.22} />
      <TruckSide x={x} y={y + r * 0.08} s={r / 48} />
    </g>
  )
}
/** Small blue bus plate (523, 524). */
function BusTag({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 9} y={y - 6} width="18" height="12" rx="2" fill={BLUE} />
      <BusSide x={x} y={y - 0.5} s={0.24} c="#fff" bg={BLUE} />
    </g>
  )
}
/** Tunnel portal pictogram on white (546/547). */
function Tunnel({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -16 16 L -16 -4 Q -16 -18 0 -18 Q 16 -18 16 -4 L 16 16 Z" fill="#fff" stroke={INK} strokeWidth="3" />
      <path d="M -10 16 L -10 -2 Q -10 -12 0 -12 Q 10 -12 10 -2 L 10 16 Z" fill={INK} />
      <g stroke={INK} strokeWidth="1.2">
        <line x1="-16" y1="4" x2="-10" y2="4" />
        <line x1="10" y1="4" x2="16" y2="4" />
        <line x1="-15" y1="-8" x2="-10" y2="-5" />
        <line x1="15" y1="-8" x2="10" y2="-5" />
        <line x1="0" y1="-18" x2="0" y2="-12" />
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- sign groups

function mandatory(no: string): ReactNode | null {
  switch (no) {
    case '410': {
      // Three thick arrows running counter-clockwise round the centre.
      const R = 26
      const pt = (f: number) => {
        const r = (f * Math.PI) / 180
        return [50 + R * Math.sin(r), 50 - R * Math.cos(r)] as Pt
      }
      return (
        <Disc>
          {[0, 1, 2].map((k) => {
            const tail = 105 + 120 * k
            const base = 38 + 120 * k
            const [tx, ty] = pt(tail)
            const [bx, by] = pt(base)
            return <ArD key={k} d={`M ${tx} ${ty} A ${R} ${R} 0 0 0 ${bx} ${by}`} b={[bx, by]} a={base - 90} w={11} hw={12.5} hl={15} />
          })}
        </Disc>
      )
    }
    case '412':
      return (
        <Disc>
          <Pair />
        </Disc>
      )
    case '413':
      return (
        <Disc>
          <g transform="translate(22 6) scale(0.56)">
            <Pair />
          </g>
          <Bicycle x={50} y={64} s={0.95} c="#fff" w={2.8} />
        </Disc>
      )
    case '416':
      return (
        <Plate x={24} y={2} w={52} h={96} fill="#fff" r={4} line={INK} lineW={1.6}>
          <rect x="35" y="10" width="30" height="24" fill={ORANGE} stroke={INK} strokeWidth="2.2" />
          <rect x="34" y="38" width="32" height="2.6" fill={INK} />
          <circle cx="38" cy="42" r="3.2" fill={INK} />
          <circle cx="62" cy="42" r="3.2" fill={INK} />
          <rect x="47" y="39" width="6" height="5" fill={INK} />
          <circle cx="50" cy="72" r="19" fill={BLUE} />
          <Ar p={[[50, 89], [50, 66]]} w={4.5} hw={6} hl={10} />
        </Plate>
      )
  }
  return null
}

function special(no: string): ReactNode | null {
  switch (no) {
    case '501':
    case '502':
      return (
        <g>
          <Plate x={16} y={3} w={68} h={94} fill={GREEN} r={5} />
          {/* overpass */}
          <rect x="18" y="17" width="64" height="6" fill="#fff" />
          <rect x="18" y="12" width="64" height="2" fill="#fff" />
          {/* two carriageways in perspective */}
          <polygon points="21,95 47.5,95 48.5,26 45,26" fill="#fff" />
          <polygon points="79,95 52.5,95 51.5,26 55,26" fill="#fff" />
          <line x1="36" y1="95" x2="47" y2="28" stroke={GREEN} strokeWidth="1.6" strokeDasharray="7 5" />
          <line x1="64" y1="95" x2="53" y2="28" stroke={GREEN} strokeWidth="1.6" strokeDasharray="7 5" />
          {no === '502' && <RedBar id="ltb-502" x={16} y={3} w={68} h={94} />}
        </g>
      )
    case '504':
      return (
        <Plate {...SQ}>
          <Ar p={[[30, 12], [30, 62]]} w={13} hw={16} hl={24} />
          <line x1="50" y1="10" x2="50" y2="90" stroke="#fff" strokeWidth="1.8" />
          <Ar p={[[70, 90], [70, 38]]} w={13} hw={16} hl={24} />
        </Plate>
      )
    case '506':
      return (
        <Plate x={3} y={30} w={94} h={40} r={4}>
          <Ar p={[[86, 50], [28, 50]]} w={7} hw={10} hl={15} />
        </Plate>
      )
    case '507':
      return (
        <Plate {...WIDE}>
          {/* left lane: left or straight; centre: straight; right: right */}
          <Ar p={[[26, 72], [26, 42]]} w={4.5} hw={6} hl={9} />
          <ArD d="M 26 58 Q 26 51 19 51 L 14 51" b={[14, 51]} a={-90} w={4.5} hw={6} hl={8} />
          <Ar p={[[52, 72], [52, 42]]} w={4.5} hw={6} hl={9} />
          <ArD d="M 78 72 L 78 58 Q 78 51 85 51 L 86 51" b={[86, 51]} a={90} w={4.5} hw={6} hl={8} />
          <Dash x1={39} y1={54} x2={39} y2={74} da="4 3" />
          <Dash x1={65} y1={54} x2={65} y2={74} da="4 3" />
        </Plate>
      )
    case '508':
      return (
        <Plate {...SQ}>
          <Ar p={[[50, 94], [50, 32]]} w={10} hw={13} hl={20} />
          <Dash x1={26} y1={52} x2={26} y2={94} w={3} da="9 6" />
          <Dash x1={74} y1={52} x2={74} y2={94} w={3} da="9 6" />
        </Plate>
      )
    case '509':
    case '510': {
      const m = no === '509' ? 1 : -1
      return (
        <Plate {...SQ}>
          <ArD d={`M ${50 - m * 14} 94 L ${50 - m * 14} 48 Q ${50 - m * 14} 32 ${50 + m * 2} 32 L ${50 + m * 16} 32`} b={[50 + m * 16, 32]} a={m * 90} w={10} hw={13} hl={20} />
          <Dash x1={50 - m * 34} y1={52} x2={50 - m * 34} y2={94} w={3} da="9 6" />
          <Dash x1={50 + m * 22} y1={52} x2={50 + m * 22} y2={94} w={3} da="9 6" />
        </Plate>
      )
    }
    case '511':
    case '512': {
      const m = no === '511' ? 1 : -1
      return (
        <Plate {...SQ}>
          <Ar p={[[50, 94], [50, 32]]} w={9} hw={12} hl={19} />
          <ArD d={`M 50 72 L 50 64 Q 50 54 ${50 + m * 10} 54 L ${50 + m * 18} 54`} b={[50 + m * 18, 54]} a={m * 90} w={9} hw={12} hl={18} />
          <Dash x1={50 - m * 26} y1={56} x2={50 - m * 26} y2={94} w={3} da="9 6" />
          <Dash x1={50 + m * 26} y1={68} x2={50 + m * 26} y2={94} w={3} da="9 6" />
        </Plate>
      )
    }
    case '513':
      return (
        <Plate {...SQ}>
          <Ar p={[[34, 94], [34, 30]]} w={9} hw={12} hl={18} />
          <ArD d="M 34 94 L 34 88 L 64 54 Q 68 49 68 44 L 68 30" b={[68, 30]} a={0} w={9} hw={12} hl={18} />
          <Dash x1={51} y1={6} x2={51} y2={42} w={3} da="8 5" />
        </Plate>
      )
    case '514':
      return (
        <Plate x={2} y={18} w={96} h={64}>
          <ArD d="M 50 80 L 50 76 L 26 54 Q 22 50 22 44 L 22 38" b={[22, 38]} a={0} w={6} hw={8} hl={12} />
          <Ar p={[[50, 80], [50, 38]]} w={6} hw={8} hl={12} />
          <Ar p={[[78, 80], [78, 38]]} w={6} hw={8} hl={12} />
          <Dash x1={36} y1={20} x2={36} y2={46} da="5 4" />
          <Dash x1={64} y1={20} x2={64} y2={46} da="5 4" />
          <Ln x1={64} y1={46} x2={64} y2={80} />
        </Plate>
      )
    case '515':
      return (
        <Plate x={2} y={18} w={96} h={64}>
          <Ar p={[[22, 80], [22, 38]]} w={6} hw={8} hl={12} />
          <ArD d="M 80 80 L 80 70 Q 80 64 74 60 L 58 50 Q 52 46 52 40 L 52 38" b={[52, 38]} a={0} w={6} hw={8} hl={12} />
          <Ar p={[[52, 80], [52, 38]]} w={6} hw={8} hl={12} />
          <Dash x1={37} y1={66} x2={37} y2={80} da="5 4" />
          <Dash x1={66} y1={68} x2={66} y2={80} da="5 4" />
        </Plate>
      )
    case '516':
      return (
        <Plate {...SQ}>
          <Ar p={[[72, 94], [72, 30]]} w={9} hw={12} hl={18} />
          <path d="M 26 94 L 26 80 Q 26 72 34 67 L 70 44" fill="none" stroke="#fff" strokeWidth="9" />
          <Dash x1={46} y1={74} x2={46} y2={94} w={3} da="7 5" />
        </Plate>
      )
    case '517':
    case '518': {
      const down = no === '517' ? [18, 50] : [18]
      const up = no === '517' ? [82] : [50, 82]
      return (
        <Plate x={2} y={26} w={96} h={48}>
          {down.map((x) => (
            <Ar key={x} p={[[x, 30], [x, 58]]} w={5} hw={7} hl={11} />
          ))}
          {up.map((x) => (
            <Ar key={x} p={[[x, 70], [x, 42]]} w={5} hw={7} hl={11} />
          ))}
          {no === '517' ? (
            <>
              <Dash x1={34} y1={28} x2={34} y2={72} da="4 3" />
              <Ln x1={66} y1={28} x2={66} y2={72} />
            </>
          ) : (
            <>
              <Ln x1={34} y1={28} x2={34} y2={72} />
              <Dash x1={66} y1={28} x2={66} y2={72} da="4 3" />
            </>
          )}
        </Plate>
      )
    }
    case '519':
      return (
        <Plate x={2} y={20} w={96} h={60}>
          <Ar p={[[16, 23], [16, 44]]} w={5} hw={7} hl={11} />
          <ArD d="M 34 78 L 34 72 Q 34 66 40 62 L 54 52 Q 60 48 60 42 L 60 40" b={[60, 40]} a={0} w={5} hw={7} hl={11} />
          <ArD d="M 64 78 L 64 72 Q 64 66 70 62 L 82 53 Q 88 49 88 43 L 88 40" b={[88, 40]} a={0} w={5} hw={7} hl={11} />
          <Ln x1={30} y1={22} x2={30} y2={40} />
          <Dash x1={74} y1={22} x2={74} y2={40} da="4 3" />
        </Plate>
      )
    case '520':
      return (
        <Plate x={2} y={26} w={96} h={48}>
          <Ar p={[[18, 30], [18, 58]]} w={5} hw={7} hl={11} />
          <Ar p={[[50, 70], [50, 42]]} w={5} hw={7} hl={11} />
          <NoTrucks x={50} y={57} r={9} />
          <Ar p={[[82, 70], [82, 42]]} w={5} hw={7} hl={11} />
          <Ln x1={34} y1={28} x2={34} y2={72} />
          <Dash x1={66} y1={28} x2={66} y2={72} da="4 3" />
        </Plate>
      )
    case '521':
      return (
        <Plate {...SQ}>
          <Ar p={[[34, 94], [34, 30]]} w={9} hw={12} hl={18} />
          <ArD d="M 34 94 L 34 88 L 64 54 Q 68 49 68 44 L 68 30" b={[68, 30]} a={0} w={9} hw={12} hl={18} />
          <NoTrucks x={34} y={58} r={14} />
          <Dash x1={51} y1={6} x2={51} y2={42} w={3} da="8 5" />
        </Plate>
      )
    case '522':
      return (
        <Plate x={2} y={26} w={96} h={48}>
          <Ar p={[[18, 72], [18, 42]]} w={5} hw={7} hl={11} />
          <Ar p={[[48, 72], [48, 42]]} w={5} hw={7} hl={11} />
          <ArD d="M 96 70 L 84 60 Q 78 55 78 49 L 78 42" b={[78, 42]} a={0} w={5} hw={7} hl={11} />
          <Dash x1={33} y1={28} x2={33} y2={72} da="4 3" />
          <Dash x1={63} y1={28} x2={63} y2={72} da="4 3" />
        </Plate>
      )
    case '523':
    case '524': {
      const bus = no === '523' ? 82 : 18
      return (
        <Plate x={2} y={26} w={96} h={48} fill="#fff" line={INK} lineW={1.6} r={4}>
          <Ar p={[[18, 30], [18, 60]]} w={4} hw={6} hl={10} c={INK} />
          <Ar p={[[50, 70], [50, 40]]} w={4} hw={6} hl={10} c={INK} />
          <Ar p={[[82, 70], [82, 40]]} w={4} hw={6} hl={10} c={INK} />
          <BusTag x={bus} y={no === '523' ? 62 : 38} />
        </Plate>
      )
    }
    case '525':
    case '526': {
      const top = no === '525'
      return (
        <Plate {...SQ}>
          <line x1="6" y1="50" x2="94" y2="50" stroke="#fff" strokeWidth="2.4" />
          {top ? (
            <>
              <Ar p={[[58, 28], [24, 28]]} w={6} hw={9} hl={13} />
              <BusSide x={78} y={28} s={0.42} c="#fff" bg={BLUE} />
              <Ar p={[[14, 72], [74, 72]]} w={6} hw={9} hl={13} />
            </>
          ) : (
            <>
              <Ar p={[[86, 28], [26, 28]]} w={6} hw={9} hl={13} />
              <BusSide x={24} y={72} s={0.42} c="#fff" bg={BLUE} />
              <Ar p={[[46, 72], [74, 72]]} w={6} hw={9} hl={13} />
            </>
          )}
        </Plate>
      )
    }
    case '529':
      return (
        <Plate {...SQ}>
          <T y={38} s={56} c="#fff">P</T>
          {/* parking clock disc */}
          <circle cx="50" cy="78" r="14" fill="#fff" stroke={INK} strokeWidth="1.2" />
          <g stroke={INK} strokeWidth="1.2">
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * 30 * Math.PI) / 180
              return <line key={i} x1={50 + 11 * Math.sin(a)} y1={78 - 11 * Math.cos(a)} x2={50 + 13 * Math.sin(a)} y2={78 - 13 * Math.cos(a)} />
            })}
          </g>
          <T y={78.5} s={12} w={800}>2h</T>
        </Plate>
      )
    case '530':
      return (
        <Plate {...TALL}>
          <T y={34} s={52} c="#fff">P</T>
          <rect x="27" y="70" width="46" height="18" rx="2" fill="#fff" />
          <T y={79.5} s={13}>8-20h</T>
        </Plate>
      )
    case '531':
      return (
        <Plate {...TALL}>
          <T y={30} s={48} c="#fff">P</T>
          <T y={67} s={8.6} c="#fff">REZERVUOTA</T>
          <T y={81} s={11} c="#fff">30 m</T>
          <polygon points="28,77 32,83 24,83" fill="#fff" />
          <polygon points="72,77 76,83 68,83" fill="#fff" />
          <rect x="27" y="83" width="2" height="4" fill="#fff" />
          <rect x="71" y="83" width="2" height="4" fill="#fff" />
        </Plate>
      )
    case '532':
      return (
        <Plate {...TALL}>
          <T x={44} y={30} s={46} c="#fff">P</T>
          <path d="M 66 38 L 66 52 M 59 45 L 73 45" stroke="#fff" strokeWidth="3.6" />
          <rect x="24" y="64" width="52" height="28" rx="3" fill="#fff" />
          <BusSide x={50} y={78} s={0.66} c={BLUE} bg="#fff" />
        </Plate>
      )
    case '534':
      // Mirror image of 533: pedestrian walks to the left.
      return (
        <Plate {...SQ}>
          <polygon points="50,12 90,86 10,86" fill="#fff" />
          <g fill={INK}>
            <rect x="26" y="78" width="8" height="5" />
            <rect x="40" y="78" width="8" height="5" />
            <rect x="54" y="78" width="8" height="5" />
            <rect x="68" y="78" width="8" height="5" />
          </g>
          <Walker x={50} y={50} s={0.95} flip />
        </Plate>
      )
    case '535':
    case '536':
    case '537':
    case '538':
      return (
        <Plate {...SQ}>
          <Stairs up={no === '537' || no === '538'} flip={no === '536' || no === '538'} />
        </Plate>
      )
    case '540':
    case '541':
    case '542':
    case '543':
    case '544':
    case '545': {
      const end = ['543', '544', '545'].includes(no)
      const kind = { '540': 'np', '543': 'np', '541': 'p', '544': 'p', '542': 'sp', '545': 'sp' }[no]
      const c = end ? GREY : undefined
      return (
        <g>
          <Plate {...TALL} fill="#fff" line={INK} lineW={1.6} r={4}>
            <T y={15} s={13} w={800} c={INK}>ZONA</T>
            {kind === 'np' && (
              <g>
                <circle cx="50" cy="48" r="18" fill={end ? '#c9ced4' : BLUE} stroke={c ?? RED} strokeWidth="5" />
                <line x1="37" y1="35" x2="63" y2="61" stroke={c ?? RED} strokeWidth="4.5" />
                <T y={80} s={12} c={INK}>8-18 h</T>
              </g>
            )}
            {kind === 'p' && (
              <g>
                <rect x="30" y="34" width="40" height="40" rx="3" fill={end ? '#c9ced4' : BLUE} />
                <T y={55} s={34} c={end ? '#fff' : '#fff'}>P</T>
              </g>
            )}
            {kind === 'sp' && (
              <g>
                <circle cx="50" cy="54" r="19" fill="#fff" stroke={c ?? RED} strokeWidth="5" />
                <T y={55} s={20} c={c ?? INK}>40</T>
              </g>
            )}
          </Plate>
          {end && <EndStripes id={`ltb-${no}`} {...TALL} />}
        </g>
      )
    }
    case '547':
      return (
        <g>
          <Plate {...TALL}>
            <rect x="26" y="12" width="48" height="48" rx="2" fill="#fff" />
            <Tunnel x={50} y={38} s={1.1} />
          </Plate>
          <RedBar id="ltb-547" {...TALL} />
        </g>
      )
    case '548':
      return (
        <Plate {...TALL}>
          <rect x="26" y="12" width="48" height="48" rx="2" fill="#fff" />
          <BusSide x={50} y={36} s={0.68} c={INK} />
          <rect x="26" y="70" width="48" height="13" rx="1.5" fill="none" stroke="#fff" strokeWidth="2" />
        </Plate>
      )
    case '549':
      return (
        <Plate {...TALL}>
          <rect x="26" y="20" width="48" height="50" rx="2" fill="#fff" />
          <T y={31} s={10} c={INK}>TAKSI</T>
          <CarFront x={50} y={52} s={0.95} />
        </Plate>
      )
    case '554':
      return (
        <Panel x={3} y={32} w={94} h={36}>
          <T y={51} s={26} ls={1}>STOP</T>
        </Panel>
      )
    case '555':
    case '556':
      return (
        <g>
          <Plate {...TALL}>
            <CarFront x={50} y={50} s={1.35} c="#fff" bg={BLUE} />
          </Plate>
          {no === '556' && <RedBar id="ltb-556" {...TALL} />}
        </g>
      )
    case '557':
      return (
        <Plate {...TALL} fill="#fff" line={INK} lineW={1.6} r={4}>
          <Ar p={[[31, 10], [31, 80]]} w={4.5} hw={6} hl={10} c={INK} />
          <path d="M 50 92 L 50 50 Q 50 30 53 14" fill="none" stroke={INK} strokeWidth="1.6" strokeDasharray="3 3" />
          <path d="M 46 22 Q 50 34 50 50 Q 50 70 46 90 L 54 90 Q 58 70 58 50 Q 58 34 54 22 Z" fill={INK} />
          <g stroke="#fff" strokeWidth="1.3">
            {[32, 42, 52, 62, 72, 82].map((yy) => (
              <line key={yy} x1="44" y1={yy + 4} x2="60" y2={yy - 4} />
            ))}
          </g>
          <ArD d="M 68 90 L 68 70 Q 68 50 64 34 L 64 30" b={[64, 30]} a={0} w={4.5} hw={6} hl={10} c={INK} />
        </Plate>
      )
    case '558':
      return (
        <Plate {...SQ}>
          <Dash x1={22} y1={6} x2={22} y2={94} w={4} da="10 7" />
          <path d="M 52 6 L 52 22 Q 52 32 62 36 L 74 40 Q 82 43 82 50 Q 82 57 74 60 L 62 64 Q 52 68 52 78 L 52 94" fill="none" stroke="#fff" strokeWidth="5" />
        </Plate>
      )
    case '559':
    case '560':
      return (
        <g>
          <Plate {...TALL}>
            <rect x="23" y="6" width="54" height="14" rx="2" fill="#fff" />
            <T y={13.5} s={7.4} c={BLUE}>Dviračių gatvė</T>
            <circle cx="68" cy="30" r="7" fill="#fff" stroke={RED} strokeWidth="2" />
            <T x={68} y={30.5} s={7}>30</T>
            <CarFront x={32} y={78} s={0.62} c={RED} bg={BLUE} />
            <CarFront x={68} y={78} s={0.62} c={RED} bg={BLUE} />
            {/* cyclist, front view */}
            <g fill="#fff">
              <circle cx="50" cy="34" r="5" />
              <path d="M 43 42 Q 43 40 46 40 L 54 40 Q 57 40 57 42 L 57 60 L 43 60 Z" />
              <rect x="38" y="46" width="24" height="3" rx="1.5" />
              <rect x="47" y="58" width="6" height="30" rx="3" />
            </g>
          </Plate>
          {no === '560' && <RedBar id="ltb-560" {...TALL} />}
        </g>
      )
    case '561':
    case '562': {
      const end = no === '562'
      const c = end ? GREY : RED
      return (
        <g>
          <Plate {...TALL} fill="#fff" line={INK} lineW={1.6} r={4}>
            <T y={15} s={13}>ZONA</T>
            <circle cx="50" cy="52" r="19" fill="#fff" stroke={c} strokeWidth="5" />
            <g opacity={end ? 0.55 : 1}>
              <CarSide x={56} y={53} s={0.38} flip />
              <circle cx="39" cy="55" r="3.2" fill="none" stroke={INK} strokeWidth="1.3" />
              <circle cx="35" cy="51" r="4" fill="none" stroke={INK} strokeWidth="1.3" />
            </g>
            <line x1="37" y1="39" x2="63" y2="65" stroke={c} strokeWidth="4.5" />
          </Plate>
          {end && <EndStripes id="ltb-562" {...TALL} />}
        </g>
      )
    }
  }
  return null
}

function information(no: string): ReactNode | null {
  void no
  return null
}

function panels(no: string): ReactNode | null {
  void no
  return null
}

export function signGlyphB(no: string): ReactNode | null {
  return mandatory(no) ?? special(no) ?? information(no) ?? panels(no)
}

/** Every sign number this module draws. */
export const SIGNS_B: string[] = []
