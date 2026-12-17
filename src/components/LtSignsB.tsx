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
const GREEN = '#009A44'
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
function Panel({ x = 3, y = 26, w = 94, h = 48, children }: { x?: number; y?: number; w?: number; h?: number; children?: ReactNode }) {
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
function T({ x = 50, y, s, c = INK, a = 'middle', w = 700, children, ls, fit }: { x?: number; y: number; s: number; c?: string; a?: 'start' | 'middle' | 'end'; w?: number; children: ReactNode; ls?: number; fit?: number }) {
  return (
    <text x={x} y={y} dominantBaseline="central" textAnchor={a} fontSize={s} fontWeight={w} fontFamily={FONT} fill={c} letterSpacing={ls} textLength={fit} lengthAdjust={fit ? 'spacingAndGlyphs' : undefined}>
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
/** Pedestrian on stairs (535–538): up = climbing to the right, otherwise walking down to the right. */
function Stairs({ up, flip }: { up: boolean; flip: boolean }) {
  const band = up ? 'M 6 88 H 30 V 80 H 46 V 72 H 62 V 64 H 94' : 'M 6 62 H 22 V 70 H 38 V 78 H 54 V 86 H 94'
  const body = up
    ? 'M 50 30 L 48 50 M 48 50 L 60 55 L 60 68 M 48 50 L 44 64 L 41 77 M 50 33 L 43 41 L 41 49 M 50 33 L 57 40 L 64 38'
    : 'M 49 30 L 47 50 M 47 50 L 43 62 L 44 74 M 47 50 L 55 64 L 60 83 M 49 33 L 42 42 L 43 51 M 49 33 L 57 41 L 62 46'
  return (
    <g transform={flip ? 'translate(100 0) scale(-1 1)' : undefined}>
      <path d={band} fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="miter" />
      <circle cx={up ? 52 : 51} cy="21" r="6.2" fill="#fff" />
      <path d={body} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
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
            const tail = 100 + 120 * k
            const base = 48 + 120 * k
            const [tx, ty] = pt(tail)
            const [bx, by] = pt(base)
            return <ArD key={k} d={`M ${tx} ${ty} A ${R} ${R} 0 0 0 ${bx} ${by}`} b={[bx, by]} a={base - 90} w={12} hw={14} hl={18} />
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
          <g transform="translate(27.5 3) scale(0.45)">
            <Pair />
          </g>
          <Bicycle x={50} y={66} s={0.9} c="#fff" w={2.8} />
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
            <Ar key={x} p={[[x, 30], [x, 58]]} w={6} hw={8} hl={12} />
          ))}
          {up.map((x) => (
            <Ar key={x} p={[[x, 70], [x, 42]]} w={6} hw={8} hl={12} />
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
          <Ar p={[[16, 23], [16, 44]]} w={6} hw={8} hl={12} />
          <ArD d="M 34 78 L 34 72 Q 34 66 40 62 L 54 52 Q 60 48 60 42 L 60 40" b={[60, 40]} a={0} w={6} hw={8} hl={12} />
          <ArD d="M 64 78 L 64 72 Q 64 66 70 62 L 82 53 Q 88 49 88 43 L 88 40" b={[88, 40]} a={0} w={6} hw={8} hl={12} />
          <Ln x1={30} y1={22} x2={30} y2={40} />
          <Dash x1={74} y1={22} x2={74} y2={40} da="4 3" />
        </Plate>
      )
    case '520':
      return (
        <Plate x={2} y={26} w={96} h={48}>
          <Ar p={[[18, 30], [18, 58]]} w={6} hw={8} hl={12} />
          <Ar p={[[50, 70], [50, 42]]} w={6} hw={8} hl={12} />
          <NoTrucks x={50} y={57} r={9} />
          <Ar p={[[82, 70], [82, 42]]} w={6} hw={8} hl={12} />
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
          <Ar p={[[18, 72], [18, 42]]} w={6} hw={8} hl={12} />
          <Ar p={[[48, 72], [48, 42]]} w={6} hw={8} hl={12} />
          <ArD d="M 96 70 L 84 60 Q 78 55 78 49 L 78 42" b={[78, 42]} a={0} w={6} hw={8} hl={12} />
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
        <g>
          <Plate {...SQ}>
            <line x1="6" y1="50" x2="94" y2="50" stroke="#fff" strokeWidth="2.6" />
            {top ? (
              <>
                <Ar p={[[56, 28], [22, 28]]} w={7} hw={10} hl={15} />
                <Ar p={[[12, 72], [72, 72]]} w={7} hw={10} hl={15} />
              </>
            ) : (
              <>
                <Ar p={[[88, 28], [28, 28]]} w={7} hw={10} hl={15} />
                <Ar p={[[52, 72], [74, 72]]} w={7} hw={10} hl={15} />
              </>
            )}
          </Plate>
          <Clip id={`ltb-${no}`} x={5.8} y={5.8} w={88.4} h={88.4}>
            {top ? <BusSide x={84} y={30} s={0.78} c="#fff" bg={BLUE} /> : <BusSide x={16} y={74} s={0.78} c="#fff" bg={BLUE} flip />}
          </Clip>
        </g>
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
          <T y={67} s={7} w={700} c="#fff" fit={46}>REZERVUOTA</T>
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
            <T y={15} s={13} w={700} c={INK} ls={0.5} fit={36}>ZONA</T>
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
          <T y={51} s={26} w={700} ls={1} fit={72}>STOP</T>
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
          <Ar p={[[30, 9], [30, 76]]} w={6} hw={8} hl={12} c={INK} />
          <path d="M 42 26 L 42 14 Q 42 8 50 8 Q 58 8 58 14 L 58 26 Z" fill={INK} />
          <polygon points="42,26 58,26 50,66" fill="#fff" />
          <Clip id="ltb-557" x={42} y={26} w={16} h={42} r={0}>
            <g stroke={INK} strokeWidth="2">
              {[30, 38, 46, 54, 62].map((yy) => (
                <line key={yy} x1="40" y1={yy + 6} x2="60" y2={yy - 4} />
              ))}
            </g>
          </Clip>
          <polygon points="42,26 58,26 50,66" fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <Dash x1={50} y1={68} x2={50} y2={92} c={INK} w={2} da="4 3" />
          <ArD d="M 58 92 L 58 78 Q 58 70 64 64 Q 70 58 70 48 L 70 24" b={[70, 24]} a={0} w={6} hw={8} hl={12} c={INK} />
        </Plate>
      )
    case '558':
      return (
        <Plate {...SQ}>
          <Dash x1={20} y1={6} x2={20} y2={94} w={5} da="10 7" />
          <path d="M 46 6 L 46 26 L 74 40 L 74 60 L 46 74 L 46 94" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="miter" />
        </Plate>
      )
    case '559':
    case '560':
      return (
        <g>
          <Plate {...TALL}>
            <T y={12} s={7.2} c="#fff" w={700} fit={50}>Dviračių gatvė</T>
            <circle cx="67" cy="26" r="7" fill="#fff" stroke={RED} strokeWidth="2" />
            <T x={67} y={26.5} s={7}>30</T>
            <CarFront x={33} y={80} s={0.72} c={RED} bg={BLUE} />
            <CarFront x={67} y={80} s={0.72} c={RED} bg={BLUE} />
            <g fill="#fff">
              <circle cx="50" cy="31" r="5.5" />
              <path d="M 42.5 41 Q 42.5 38 46 38 L 54 38 Q 57.5 38 57.5 41 L 57.5 62 L 42.5 62 Z" />
              <path d="M 42.5 42 L 38 52 M 57.5 42 L 62 52" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
              <rect x="36" y="50" width="28" height="3" rx="1.5" />
              <rect x="47" y="60" width="6" height="32" rx="3" />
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
            <T y={15} s={13} w={700} ls={0.5} fit={36}>ZONA</T>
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

/** Tractor, side view, facing left. Wheels touch y ≈ 13. */
function Tractor({ x, y, s = 1, c = INK, bg = '#fff' }: { x: number; y: number; s?: number; c?: string; bg?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -28 4 L -28 -6 L -6 -6 L -6 -20 L 12 -20 L 14 -4 L 18 2 L 18 4 Z" fill={c} />
      <path d="M -3 -17 L 9 -17 L 10.5 -7 L -3 -7 Z" fill={bg} />
      <rect x="-22" y="-14" width="2.6" height="8" fill={c} />
      <circle cx="-19" cy="7" r="6" fill={c} stroke={bg} strokeWidth="1.2" />
      <circle cx="-19" cy="7" r="2.2" fill={bg} />
      <circle cx="12" cy="3" r="10" fill={c} stroke={bg} strokeWidth="1.4" />
      <circle cx="12" cy="3" r="3.6" fill={bg} />
    </g>
  )
}
/** Moped (no rider), side view facing right. */
function Moped({ x, y, s = 1, c = INK, bg = '#fff' }: { x: number; y: number; s?: number; c?: string; bg?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="-17" cy="6" r="8" fill="none" stroke={c} strokeWidth="3.2" />
      <circle cx="17" cy="6" r="8" fill="none" stroke={c} strokeWidth="3.2" />
      <path d="M -17 6 L -8 -6 L 6 -6 L 12 -2 L 18 -4 L 20 0 L 8 6 L -4 6 Z" fill={c} />
      <path d="M 6 -4 L 1 -1 L 1 3 L 8 3 Z" fill={bg} />
      <path d="M 17 6 L 12 -10 L 8 -12 M 12 -10 L 16 -12" fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M -12 -9 L -2 -9" stroke={c} strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}
/** Rider on a two-wheeler (820), facing right. */
function Rider({ x, y, s = 1, c = INK }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="-15" cy="8" r="7.5" fill="none" stroke={c} strokeWidth="3" />
      <circle cx="15" cy="8" r="7.5" fill="none" stroke={c} strokeWidth="3" />
      <path d="M -15 8 L -6 -2 L 8 -2 L 15 8" fill="none" stroke={c} strokeWidth="3" strokeLinejoin="round" />
      <path d="M -8 -4 L 4 -4 L 6 4 L -4 6 Z" fill={c} />
      <path d="M 15 8 L 10 -10" stroke={c} strokeWidth="3" />
      <circle cx="2" cy="-22" r="4.5" fill={c} />
      <path d="M 0 -16 L -4 -4 M -4 -4 L 6 -4 L 7 4 M 0 -14 L 9 -9" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}
/** Wheelchair user (ISO 7001), facing right. */
function Wheelchair({ x, y, s = 1, c = INK }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="-4" cy="-19" r="3.8" fill={c} />
      <path d="M -4 -12 L -4 1 L 7 1 L 11 11 L 14 11" fill="none" stroke={c} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M -4 -6 L 4 -6" stroke={c} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M -9 -4 A 10 10 0 1 0 6 9" fill="none" stroke={c} strokeWidth="2.8" />
    </g>
  )
}
/** Electric car outline with a plug (854/855). */
function ECar({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round">
      <path d="M -14 4 L -16 0 Q -16 -12 0 -12 Q 10 -12 16 -4 Q 22 -3 22 2 Q 22 4 20 4" />
      <path d="M -6 4 L 8 4" />
      <circle cx="-10" cy="5" r="3.6" />
      <circle cx="13" cy="5" r="3.6" />
      <path d="M -16 0 Q -20 4 -24 0" />
      <rect x="-31" y="-3.5" width="7" height="7" rx="1" fill={INK} stroke="none" />
      <path d="M -31 -2 L -34 -2 M -31 2 L -34 2" strokeWidth="1.6" />
    </g>
  )
}
/** Caravan (857). */
function Caravan({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -22 4 L -22 -10 Q -22 -14 -16 -15 L 18 -15 Q 24 -14 24 -8 L 24 4 Z" fill={INK} />
      <rect x="-15" y="-10" width="7" height="6" fill="#fff" />
      <rect x="4" y="-10" width="12" height="6" fill="#fff" />
      <rect x="-4" y="-10" width="5" height="12" fill="#fff" />
      <path d="M -22 2 L -30 4 M -30 6 L 30 6" stroke={INK} strokeWidth="1.6" />
      <circle cx="4" cy="5" r="5" fill={INK} stroke="#fff" strokeWidth="1.2" />
      <circle cx="4" cy="5" r="2" fill="#fff" />
      <rect x="-31" y="3" width="2" height="4" fill={INK} />
    </g>
  )
}
/** Crossed hammers: working days (823). */
function Hammers({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={INK}>
      {[45, -45].map((r) => (
        <g key={r} transform={`rotate(${r})`}>
          <rect x="-1.8" y="-13" width="3.6" height="27" />
          <path d="M -7 -17 L 6 -17 L 8 -14 L 6 -11 L -7 -11 Z" />
        </g>
      ))}
    </g>
  )
}
function Asterisk({ x, y, r = 8 }: { x: number; y: number; r?: number }) {
  return (
    <g stroke={RED} strokeWidth={r * 0.42}>
      {[0, 60, 120].map((a) => (
        <line key={a} x1={x} y1={y - r} x2={x} y2={y + r} transform={`rotate(${a} ${x} ${y})`} />
      ))}
    </g>
  )
}
/** Ground for the way-of-parking panels: road on the left, raised sidewalk from xk to the right. */
function Kerb({ xk }: { xk: number }) {
  return <path d={`M 5 72 L 5 63 L ${xk} 63 L ${xk} 57 L 95 57 L 95 72 Z`} fill={INK} />
}
function Star({ x, y, r }: { x: number; y: number; r: number }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (i * 36 * Math.PI) / 180
    const rr = i % 2 ? r * 0.4 : r
    return `${(x + rr * Math.sin(a)).toFixed(2)},${(y - rr * Math.cos(a)).toFixed(2)}`
  }).join(' ')
  return <polygon points={pts} fill={YELLOW} />
}
const TOWN = 'M -10 4 L -10 -2 L -7 -5 L -4 -2 L -4 -6 L 0 -9 L 4 -6 L 4 -1 L 7 -4 L 10 -1 L 10 4 Z'

function information(no: string): ReactNode | null {
  switch (no) {
    case '605':
      return (
        <Plate x={2} y={34} w={96} h={32} fill={GREEN} r={3}>
          <rect x="7" y="40" width="14" height="20" rx="1" fill="#fff" />
          <polygon points="9,59 13.5,59 14,44 13,44" fill={GREEN} />
          <polygon points="19,59 14.5,59 15,44 16,44" fill={GREEN} />
          <rect x="7" y="43" width="14" height="1.6" fill={GREEN} />
          <T x={25} y={50.5} s={11} a="start" c="#fff" fit={56}>KLAIPĖDA 15</T>
          <Ar p={[[84, 50], [88, 50]]} w={3} hw={5} hl={6} />
        </Plate>
      )
    case '606':
      return (
        <Plate x={2} y={34} w={96} h={32} r={3}>
          <T x={8} y={50.5} s={10} a="start" c="#fff" fit={64}>RADVILIŠKIS 8</T>
          <Ar p={[[80, 50], [87, 50]]} w={3} hw={5} hl={6} />
        </Plate>
      )
    case '607':
      return (
        <Plate x={2} y={34} w={96} h={32} fill="#fff" r={3} line={INK} lineW={1.4}>
          <Ar p={[[22, 50], [14, 50]]} w={3.2} hw={5} hl={6} c={INK} />
          <T x={60} y={50.5} s={12} fit={56}>CENTRAS 1</T>
        </Plate>
      )
    case '608':
      return (
        <Plate x={2} y={20} w={96} h={60} r={3}>
          <Ar p={[[11, 39], [11, 30]]} w={3} hw={4.5} hl={6} />
          <T x={20} y={33} s={10} a="start" c="#fff" fit={46}>ŠIAULIAI</T>
          <T x={90} y={33} s={10} a="end" c="#fff">71</T>
          <Ar p={[[16, 50], [9, 50]]} w={3} hw={4.5} hl={6} />
          <T x={20} y={50} s={10} a="start" c="#fff" fit={34}>KELMĖ</T>
          <T x={90} y={50} s={10} a="end" c="#fff">20</T>
          <rect x="5" y="60" width="90" height="16" rx="1.5" fill="#fff" />
          <T x={46} y={68.5} s={9.5} fit={50}>CENTRAS 1</T>
          <Ar p={[[78, 68], [84, 68]]} w={2.6} hw={4.5} hl={5} c={INK} />
        </Plate>
      )
    case '609':
      return (
        <Plate {...SQ} r={5}>
          <rect x="38" y="5.8" width="24" height="88.4" fill="#fff" />
          <rect x="5.8" y="38" width="88.4" height="24" fill="#fff" />
          <path d="M 50 94 L 50 30 Q 50 22 58 22 L 76 22 Q 84 22 84 30 L 84 42 Q 84 50 76 50 L 22 50" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <polygon points={headPts(22, 50, -90, 7, 12)} fill={INK} />
          <circle cx="30" cy="76" r="12" fill="#fff" stroke={RED} strokeWidth="3" />
          <ArD d="M 33 85 L 33 74 Q 33 70 29 70 L 27 70" b={[27, 70]} a={-90} w={2.6} hw={4} hl={5} c={INK} />
          <line x1="22" y1="68" x2="38" y2="84" stroke={RED} strokeWidth="2.6" />
        </Plate>
      )
    case '610':
      return (
        <Plate x={2} y={32} w={96} h={36} r={3}>
          <Ar p={[[20, 66], [20, 46]]} w={7} hw={9} hl={12} />
          <TruckSide x={64} y={50} s={0.72} c="#fff" bg={BLUE} />
        </Plate>
      )
    case '611':
      return (
        <Plate {...SQ}>
          <rect x="43" y="30" width="14" height="64" fill="#fff" />
          <rect x="24" y="16" width="52" height="16" fill={RED} stroke="#fff" strokeWidth="2.5" />
        </Plate>
      )
    case '612':
      return (
        <Plate x={2} y={32} w={96} h={36} r={4} line="#fff" lineW={1.6}>
          <T y={50.5} s={15} c="#fff" ls={0.5} fit={76}>KURŠĖNAI</T>
        </Plate>
      )
    case '613':
      return (
        <Plate x={2} y={26} w={96} h={48} r={4}>
          <rect x="3.8" y="50" width="92.4" height="22.2" fill="#fff" />
          <T y={38.5} s={12} c="#fff" fit={70}>KAUNAS 100</T>
          <T y={61.5} s={12} c={INK} fit={44}>ALSIAI</T>
          <line x1="12" y1="70" x2="88" y2="52" stroke={RED} strokeWidth="3" />
        </Plate>
      )
    case '619': {
      const rows: [string, ReactNode][] = [
        ['50', <path key="t" d={TOWN} fill={INK} />],
        ['90', <g key="t"><path d={TOWN} fill={INK} /><line x1="-11" y1="5" x2="11" y2="-8" stroke={RED} strokeWidth="2" /></g>],
        ['130', <g key="t"><rect x="-6" y="-8" width="12" height="14" fill={GREEN} /><polygon points="-4,6 -0.5,6 -0.3,-4 -1,-4" fill="#fff" /><polygon points="4,6 0.5,6 0.3,-4 1,-4" fill="#fff" /></g>],
        ['120', <g key="t"><rect x="-6" y="-8" width="12" height="14" fill={BLUE} /><CarFront x={0} y={0} s={0.3} c="#fff" bg={BLUE} /></g>],
        ['70', <CarSide key="t" x={0} y={-1} s={0.3} />],
      ]
      return (
        <Plate x={24} y={2} w={52} h={96} r={3}>
          <rect x="29" y="6" width="14" height="9" rx="4.5" fill="#fff" />
          <T x={36} y={10.8} s={6.5}>LT</T>
          <rect x="47" y="6" width="24" height="9" rx="2" fill="#fff" />
          <CarSide x={59} y={10} s={0.28} />
          {rows.map(([v, pic], i) => {
            const yy = 25 + i * 14.5
            return (
              <g key={v}>
                <rect x="28" y={yy - 6} width="44" height="12.5" rx="1.5" fill="#fff" />
                <circle cx="35" cy={yy + 0.2} r="5.2" fill="#fff" stroke={RED} strokeWidth="1.6" />
                <T x={35} y={yy + 0.5} s={v.length > 2 ? 4.2 : 5}>{v}</T>
                <g transform={`translate(58 ${yy + 1})`}>{pic}</g>
              </g>
            )
          })}
          <T x={33} y={93} s={5.5} c="#fff">24h</T>
          <CarSide x={58} y={92} s={0.24} c="#fff" bg={BLUE} />
        </Plate>
      )
    }
    case '624':
      return (
        <Plate x={14} y={3} w={72} h={94} fill={YELLOW} r={3}>
          <T y={13} s={9.5} fit={52}>PALOMENĖ</T>
          <path d="M 60 88 L 60 22" stroke={INK} strokeWidth="2.4" />
          <polygon points={headPts(60, 24, 0, 4, 6)} fill={INK} />
          <path d="M 60 36 L 30 36 L 30 74 L 60 74" fill="none" stroke={INK} strokeWidth="2.4" />
          <circle cx="60" cy="55" r="11" fill="#fff" stroke={RED} strokeWidth="3.4" />
          <circle cx="30" cy="80" r="3.4" fill="#fff" stroke={INK} strokeWidth="2" />
          <T y={90} s={8} fit={44}>LOMENIAI</T>
        </Plate>
      )
    case '625':
    case '626':
      return (
        <Plate x={2} y={36} w={96} h={28} fill={YELLOW} r={3} line={INK} lineW={1.2}>
          <Ar p={[[13, 59], [13, 46]]} w={3.6} hw={5.5} hl={7} c={INK} />
          <T x={no === '625' ? 47 : 52} y={50.5} s={13} w={700} fit={50}>Apylanka</T>
          {no === '625' && (
            <g>
              <rect x="78" y="40" width="15" height="20" rx="1.5" fill={BLUE} />
              <rect x="84" y="46" width="3.4" height="12" fill="#fff" />
              <rect x="80.5" y="43" width="10" height="4" fill={RED} stroke="#fff" strokeWidth="0.8" />
            </g>
          )}
        </Plate>
      )
    case '627':
      return (
        <Plate x={22} y={3} w={56} h={94} fill={YELLOW} r={2}>
          <Ar p={[[38, 90], [38, 22]]} w={4} hw={5.5} hl={10} c={INK} />
          <ArD d="M 62 90 L 62 50 Q 62 40 54 34" b={[54, 34]} a={-52} w={4} hw={5.5} hl={10} c={INK} />
        </Plate>
      )
    case '635':
      return (
        <Plate {...SQ} r={2}>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * 30 * Math.PI) / 180
            return <Star key={i} x={50 + 36 * Math.sin(a)} y={50 - 36 * Math.cos(a)} r={5} />
          })}
          <T y={44} s={10.5} c="#fff" w={700} fit={46}>Lietuvos</T>
          <T y={57} s={10.5} c="#fff" w={700} fit={60}>Respublika</T>
        </Plate>
      )
    case '636':
      return (
        <Plate x={10} y={16} w={80} h={68} fill="#fff" r={3} line={INK} lineW={2}>
          <rect x="24" y="28" width="32" height="44" rx="5" fill={INK} />
          <circle cx="40" cy="57" r="9" fill="#fff" />
          <circle cx="40" cy="57" r="5.5" fill={INK} />
          <circle cx="50" cy="34" r="2.6" fill="#fff" />
          <path d="M 58 34 L 64 34 L 64 66 L 58 66 Z M 66 40 L 70 40 L 70 60 L 66 60 Z M 72 44 L 78 44 L 78 56 L 72 56 Z" fill={INK} />
        </Plate>
      )
    case '637':
      return (
        <Plate x={18} y={3} w={64} h={94} fill={YELLOW} r={4}>
          <Ar p={[[29, 10], [29, 78]]} w={4} hw={6} hl={11} c={INK} />
          <Ar p={[[43, 10], [43, 78]]} w={4} hw={6} hl={11} c={INK} />
          <Ar p={[[57, 90], [57, 22]]} w={4} hw={6} hl={11} c={INK} />
          <Ar p={[[71, 90], [71, 22]]} w={4} hw={6} hl={11} c={INK} />
        </Plate>
      )
    case '701':
    case '702':
      return (
        <Plate {...TALL} r={3}>
          <rect x="26" y="12" width="48" height="48" rx="2" fill="#fff" />
          {no === '701' ? (
            <path d="M 44 22 L 56 22 L 56 30 L 64 30 L 64 42 L 56 42 L 56 50 L 44 50 L 44 42 L 36 42 L 36 30 L 44 30 Z" fill={RED} />
          ) : (
            <g>
              <path d="M 53 17 L 59 17 L 59 22 L 64 22 L 64 28 L 59 28 L 59 33 L 53 33 L 53 28 L 48 28 L 48 22 L 53 22 Z" fill={RED} />
              <rect x="31" y="34" width="3.4" height="21" fill={INK} />
              <rect x="31" y="44" width="38" height="4" fill={INK} />
              <rect x="66" y="44" width="3.4" height="11" fill={INK} />
              <circle cx="40" cy="39.5" r="3.6" fill={INK} />
              <path d="M 45 36 L 66 36 Q 68 36 68 38 L 68 43 L 45 43 Z" fill={INK} />
            </g>
          )}
        </Plate>
      )
  }
  return null
}

function panels(no: string): ReactNode | null {
  const k = INK
  switch (no) {
    case '801':
      return <Panel><T y={50.5} s={25} fit={72}>400 m</T></Panel>
    case '802':
      return (
        <Panel>
          <T x={35} y={50.5} s={22} fit={52}>100 m</T>
          <Ar p={[[68, 50], [78, 50]]} w={6.5} hw={9} hl={11} c={k} />
        </Panel>
      )
    case '803':
      return (
        <Panel>
          <Ar p={[[32, 50], [22, 50]]} w={6.5} hw={9} hl={11} c={k} />
          <T x={64} y={50.5} s={22} fit={44}>25 m</T>
        </Panel>
      )
    case '804':
      return (
        <Panel x={12} y={14} w={76} h={72}>
          <T y={36} s={20} ls={1} fit={52}>STOP</T>
          <T y={64} s={20} fit={56}>250 m</T>
        </Panel>
      )
    case '805':
      return (
        <Panel>
          <Ar p={[[14, 63], [14, 48]]} w={4.2} hw={6} hl={9} c={k} />
          <T y={51} s={20} fit={52}>100 m</T>
          <Ar p={[[86, 63], [86, 48]]} w={4.2} hw={6} hl={9} c={k} />
        </Panel>
      )
    case '806':
      return (
        <Panel x={30} y={6} w={40} h={88}>
          <Ar p={[[50, 35], [50, 20]]} w={4.6} hw={7} hl={10} c={k} />
          <T y={54} s={22}>20</T>
          <T y={76} s={22}>m</T>
        </Panel>
      )
    case '807':
      return (
        <Panel x={30} y={6} w={40} h={88}>
          <Ar p={[[50, 50], [50, 26]]} w={8} hw={12} hl={16} c={k} />
          <Ar p={[[50, 50], [50, 74]]} w={8} hw={12} hl={16} c={k} />
        </Panel>
      )
    case '808':
      return (
        <Panel x={30} y={6} w={40} h={88}>
          <Ar p={[[50, 9], [50, 74]]} w={8} hw={12} hl={16} c={k} />
        </Panel>
      )
    case '809':
      return (
        <Panel>
          <T x={42} y={39} s={17}>20 m</T>
          <Ar p={[[8, 60], [76, 60]]} w={7} hw={10} hl={14} c={k} />
        </Panel>
      )
    case '810':
      return (
        <Panel>
          <T x={58} y={39} s={17}>40 m</T>
          <Ar p={[[92, 60], [24, 60]]} w={7} hw={10} hl={14} c={k} />
        </Panel>
      )
    case '811':
      return (
        <Panel>
          <T y={39} s={17}>20 m</T>
          <Ar p={[[50, 60], [22, 60]]} w={7} hw={10} hl={14} c={k} />
          <Ar p={[[50, 60], [78, 60]]} w={7} hw={10} hl={14} c={k} />
        </Panel>
      )
    case '812':
      return <Panel><Ar p={[[8, 50], [74, 50]]} w={8} hw={12} hl={17} c={k} /></Panel>
    case '813':
      return <Panel><Ar p={[[92, 50], [26, 50]]} w={8} hw={12} hl={17} c={k} /></Panel>
    case '814':
      return (
        <Panel>
          <Ar p={[[50, 50], [26, 50]]} w={8} hw={12} hl={17} c={k} />
          <Ar p={[[50, 50], [74, 50]]} w={8} hw={12} hl={17} c={k} />
        </Panel>
      )
    case '815':
      return <Panel><TruckSide x={50} y={51} s={1.12} /></Panel>
    case '816':
      return (
        <Panel>
          <TruckSide x={30} y={51} s={0.68} />
          <path d="M 50 54 L 56 54" stroke={k} strokeWidth="2" />
          <rect x="56" y="45" width="36" height="9" fill={k} />
          <circle cx="66" cy="55" r="4.2" fill={k} stroke="#fff" strokeWidth="1" />
          <circle cx="66" cy="55" r="1.7" fill="#fff" />
          <circle cx="84" cy="55" r="4.2" fill={k} stroke="#fff" strokeWidth="1" />
          <circle cx="84" cy="55" r="1.7" fill="#fff" />
        </Panel>
      )
    case '817':
      return <Panel><CarSide x={50} y={50} s={1.15} /></Panel>
    case '818':
      return <Panel><BusSide x={50} y={52} s={1.1} /></Panel>
    case '819':
      return <Panel><Tractor x={52} y={51} s={1.1} /></Panel>
    case '820':
      return <Panel><Rider x={50} y={54} s={1.0} /></Panel>
    case '821':
      return <Panel><Bicycle x={50} y={48} s={1.15} w={2.8} /></Panel>
    case '822':
      return <Panel><Asterisk x={50} y={50} r={16} /></Panel>
    case '823':
      return <Panel><Hammers x={50} y={50} s={1.25} /></Panel>
    case '824':
      return <Panel><T y={51} s={30} fit={72}>III-VI</T></Panel>
    case '825':
      return <Panel><T y={51} s={30}>VI</T></Panel>
    case '826':
      return <Panel><T y={51} s={28} fit={80}>17-20h</T></Panel>
    case '827':
      return (
        <Panel>
          <Asterisk x={50} y={36} r={6} />
          <T y={58} s={24} fit={72}>17-20h</T>
        </Panel>
      )
    case '828':
      return (
        <Panel>
          <Hammers x={50} y={37} s={0.45} />
          <T y={58} s={24} fit={60}>9-11h</T>
        </Panel>
      )
    case '829':
      return (
        <Panel>
          <T x={37} y={51} s={28} fit={56}>III-VI</T>
          <T x={81} y={57} s={11} fit={24}>6-13h</T>
        </Panel>
      )
    case '830':
      return (
        <Panel>
          <Kerb xk={64} />
          <CarFront x={50} y={54} s={1} />
        </Panel>
      )
    case '831':
      return (
        <Panel>
          <Kerb xk={62} />
          <CarFront x={62} y={51} s={1} rot={-14} />
        </Panel>
      )
    case '832':
      return (
        <Panel>
          <Kerb xk={46} />
          <CarFront x={72} y={48} s={1} />
        </Panel>
      )
    case '833':
    case '836':
      return (
        <Panel>
          <Kerb xk={no === '833' ? 62 : 70} />
          <CarSide x={no === '833' ? 36 : 38} y={52} s={0.88} flip={no === '836'} />
        </Panel>
      )
    case '834':
    case '837':
      return (
        <Panel>
          <Kerb xk={no === '834' ? 50 : 48} />
          <g transform="rotate(-8 50 56)">
            <CarSide x={50} y={49} s={0.88} flip={no === '837'} />
          </g>
        </Panel>
      )
    case '835':
    case '838':
      return (
        <Panel>
          <Kerb xk={no === '835' ? 32 : 40} />
          <CarSide x={64} y={46} s={0.88} flip={no === '838'} />
        </Panel>
      )
    case '839':
      return (
        <Panel>
          <Clip id="ltb-839" x={5} y={30} w={90} h={40}>
            <CarSide x={18} y={52} s={0.78} flip />
          </Clip>
          <g fill="#fff" stroke={k} strokeWidth="1.6">
            <circle cx="46" cy="58" r="4" />
            <circle cx="54" cy="55" r="6" />
            <circle cx="66" cy="51" r="9" />
            <circle cx="80" cy="50" r="11" />
          </g>
          <line x1="40" y1="70" x2="82" y2="30" stroke={RED} strokeWidth="4.5" />
        </Panel>
      )
    case '840':
      return (
        <Panel>
          {([
            [22, 9, '10', 7],
            [40, 11, '20', 8.5],
            [66, 15, '50', 13],
          ] as [number, number, string, number][]).map(([x, r, v, s]) => (
            <g key={v}>
              <circle cx={x} cy="50" r={r} fill="#fff" stroke={k} strokeWidth="1.6" />
              <circle cx={x} cy="50" r={r - 2.4} fill="none" stroke={k} strokeWidth="0.8" />
              <T x={x} y={50.5} s={s}>{v}</T>
            </g>
          ))}
        </Panel>
      )
    case '841':
      return (
        <Panel>
          <path d="M 5 70 L 5 60 L 48 60 Q 52 58 56 62 Q 62 66 68 61 Q 74 57 80 62 Q 86 66 95 62 L 95 70 Z" fill={k} />
          <CarFront x={40} y={46} s={0.9} rot={14} />
        </Panel>
      )
    case '842':
    case '843': {
      const thick = no === '842' ? 'M 50 86 L 50 62 Q 50 50 62 50 L 86 50' : 'M 50 14 L 50 38 Q 50 50 38 50 L 14 50'
      const thin = no === '842' ? 'M 50 14 L 50 46 M 14 50 L 46 50' : 'M 50 86 L 50 54 M 86 50 L 54 50'
      return (
        <Panel x={12} y={12} w={76} h={76}>
          <path d={thin} stroke={k} strokeWidth="2.2" fill="none" />
          <path d={thick} stroke={k} strokeWidth="7" fill="none" />
        </Panel>
      )
    }
    case '844':
      return (
        <Panel>
          <circle cx="32" cy="52" r="9" fill={k} />
          <circle cx="62" cy="52" r="9" fill={k} />
          <path d="M 41 50 Q 47 46 53 50 M 23 50 L 14 44 M 71 50 L 86 40 Q 89 39 88 42" fill="none" stroke={k} strokeWidth="2.2" strokeLinecap="round" />
        </Panel>
      )
    case '845':
      return (
        <Panel>
          <path d="M 34 52 Q 28 52 28 46 Q 28 40 35 40 Q 37 32 46 33 Q 52 28 59 34 Q 68 33 68 42 Q 72 44 71 48 Q 70 52 65 52 Z" fill="none" stroke={k} strokeWidth="2.2" strokeLinejoin="round" />
          <g stroke={k} strokeWidth="2" strokeLinecap="round">
            {[36, 44, 52, 60].map((x) => (
              <line key={x} x1={x} y1="56" x2={x - 3} y2="65" />
            ))}
          </g>
        </Panel>
      )
    case '846':
      return <Panel><Wheelchair x={50} y={52} s={1.25} /></Panel>
    case '847':
      return (
        <Panel>
          <T x={30} y={40} s={9.5} fit={36}>IŠSKYRUS</T>
          <Wheelchair x={74} y={52} s={0.95} />
        </Panel>
      )
    case '848':
      return (
        <Panel>
          <g stroke={k} strokeWidth="2.6" strokeLinecap="round" fill="none">
            {[0, 60, 120].map((a) => (
              <g key={a} transform={`rotate(${a} 50 50)`}>
                <line x1="50" y1="37" x2="50" y2="63" />
                <path d="M 45 39 L 50 43 L 55 39 M 45 61 L 50 57 L 55 61" />
              </g>
            ))}
          </g>
        </Panel>
      )
    case '849':
    case '850':
      return (
        <Panel>
          <g transform="rotate(-32 34 52)">
            <rect x="16" y="45" width="40" height="13" rx="6.5" fill="#fff" stroke={k} strokeWidth="2" />
            {no === '850' && <path d="M 22.5 58 L 30 58 L 30 45 L 22.5 45 A 6.5 6.5 0 0 0 22.5 58 Z" fill="#555" />}
            <rect x="56" y="48.5" width="5" height="6" fill={k} />
          </g>
          <T x={78} y={58} s={14}>{no === '849' ? 'CNG' : 'LPG'}</T>
        </Panel>
      )
    case '851':
      return (
        <Panel>
          <T x={70} y={39} s={10.5}>CNG</T>
          <T x={70} y={51} s={10.5}>LNG</T>
          <T x={70} y={63} s={10.5}>LPG</T>
          <path d="M 14 42 L 22 42 M 14 46 L 22 46" stroke={k} strokeWidth="1.6" />
          <rect x="22" y="38" width="7" height="12" rx="1.5" fill={k} />
          <path d="M 29 44 L 36 44" stroke={k} strokeWidth="2" />
          <T x={24} y={61} s={11}>H₂</T>
        </Panel>
      )
    case '852':
      return <Panel><Moped x={50} y={50} s={1.15} /></Panel>
    case '853':
      return (
        <Panel>
          <T y={38} s={9.5} fit={40}>IŠSKYRUS</T>
          <Bicycle x={50} y={56} s={0.6} w={2.4} />
        </Panel>
      )
    case '854':
      return <Panel><ECar x={55} y={51} s={1.25} /></Panel>
    case '855':
      return (
        <Panel>
          <T x={38} y={38} s={9.5} fit={40}>IŠSKYRUS</T>
          <ECar x={56} y={58} s={0.72} />
        </Panel>
      )
    case '856':
      return (
        <Panel x={16} y={10} w={68} h={80}>
          <Bicycle x={50} y={30} s={0.85} w={2.8} />
          <Ar p={[[74, 58], [30, 58]]} w={4} hw={6} hl={10} c={k} />
          <Ar p={[[26, 74], [70, 74]]} w={4} hw={6} hl={10} c={k} />
        </Panel>
      )
    case '857':
      return <Panel><Caravan x={50} y={51} s={1.3} /></Panel>
  }
  return null
}

export function signGlyphB(no: string): ReactNode | null {
  return mandatory(no) ?? special(no) ?? information(no) ?? panels(no)
}

/** Every sign number this module draws. */
export const SIGNS_B: string[] = [
  '410', '412', '413', '416', '501', '502', '504', '506', '507', '508', '509', '510',
  '511', '512', '513', '514', '515', '516', '517', '518', '519', '520', '521', '522',
  '523', '524', '525', '526', '529', '530', '531', '532', '534', '535', '536', '537',
  '538', '540', '541', '542', '543', '544', '545', '547', '548', '549', '554', '555',
  '556', '557', '558', '559', '560', '561', '562', '605', '606', '607', '608', '609',
  '610', '611', '612', '613', '619', '624', '625', '626', '627', '635', '636', '637',
  '701', '702', '801', '802', '803', '804', '805', '806', '807', '808', '809', '810',
  '811', '812', '813', '814', '815', '816', '817', '818', '819', '820', '821', '822',
  '823', '824', '825', '826', '827', '828', '829', '830', '831', '832', '833', '834',
  '835', '836', '837', '838', '839', '840', '841', '842', '843', '844', '845', '846',
  '847', '848', '849', '850', '851', '852', '853', '854', '855', '856', '857',
]
