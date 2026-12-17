/**
 * Lithuanian road signs, batch A (KET Annex 1): danger warning 101–152, priority 201–206 and
 * prohibitory 301–341. Drawn on a 100×100 canvas after the official Annex 1 artwork, with the
 * thin white outer rim and hairline edge the real signs have. Self-contained: no imports from
 * LtSigns.tsx. `signGlyphA(no)` returns the drawing, or null when the number is not in this set.
 */
import type { ReactNode } from 'react'

const RED = '#d32f2f'
const BLUE = '#0059B3'
const INK = '#111'
const YEL = '#FFD400'
const GREY = '#9a9a9a'
const ORANGE = '#f39200'
const EDGE = '#b9bec6'
const FONT = 'Arial, Helvetica, sans-serif'

// ---------------------------------------------------------------- frames

/** Centre line of the red border; corners rounded by the round line join. */
const TRI = '50,11.75 94.15,88.25 5.85,88.25'
const TRI_DOWN = '5.85,11.75 94.15,11.75 50,88.25'

/**
 * Warning triangle: hairline edge, white rim, red border (drawn last so it trims the symbol).
 * Children are authored for a triangle with apex (50,6) and base y 88 and scaled into the frame.
 */
function Tri({ children }: { children?: ReactNode }) {
  return (
    <g>
      <polygon points={TRI} fill="none" stroke={EDGE} strokeWidth="9.7" strokeLinejoin="round" />
      <polygon points={TRI} fill="none" stroke="#fff" strokeWidth="8.7" strokeLinejoin="round" />
      <polygon points={TRI} fill="#fff" />
      <g transform="translate(50 62.75) scale(0.96) translate(-50 -60.67)">{children}</g>
      <polygon points={TRI} fill="none" stroke={RED} strokeWidth="5.5" strokeLinejoin="round" />
    </g>
  )
}

/**
 * Prohibitory disc (official proportions: red ring about 6.5 % of the diameter).
 * Children use a frame whose usable radius is 40.5 around (50,50). A coloured field
 * (blue for 332–335) sits inside a thin white gap, as on the official signs.
 */
function Ring({ children, fill = '#fff', clip }: { children?: ReactNode; fill?: string; clip?: string }) {
  return (
    <g>
      <circle cx="50" cy="50" r="48.8" fill={EDGE} />
      <circle cx="50" cy="50" r="48.3" fill="#fff" />
      {fill !== '#fff' && <circle cx="50" cy="50" r="39.3" fill={fill} />}
      {clip ? (
        <>
          <defs>
            <clipPath id={clip}>
              <circle cx="50" cy="50" r="41" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>{children}</g>
        </>
      ) : (
        children
      )}
      <circle cx="50" cy="50" r="43.75" fill="none" stroke={RED} strokeWidth="6.5" />
    </g>
  )
}

/** Red bar of a prohibitory sign, top-left to bottom-right, with the thin white edge of the original. */
function Slash({ flip = false }: { flip?: boolean }) {
  const [x1, x2] = flip ? [82, 18] : [18, 82]
  return (
    <g>
      <line x1={x1} y1="18" x2={x2} y2="82" stroke="#fff" strokeWidth="9.6" />
      <line x1={x1} y1="18" x2={x2} y2="82" stroke={RED} strokeWidth="6.4" />
    </g>
  )
}

/** End-of-restriction disc: white, thin black edge, grey symbol and five thin diagonal lines. */
function EndOf({ children }: { children?: ReactNode }) {
  const R = 45.6
  const lines = [-7, -3.5, 0, 3.5, 7].map((o) => {
    const L = Math.sqrt(R * R - o * o)
    const cx = 50 + o * 0.7071
    const cy = 50 + o * 0.7071
    return { x1: cx - L * 0.7071, y1: cy + L * 0.7071, x2: cx + L * 0.7071, y2: cy - L * 0.7071 }
  })
  return (
    <g>
      <circle cx="50" cy="50" r="48.8" fill={EDGE} />
      <circle cx="50" cy="50" r="48.3" fill="#fff" />
      <circle cx="50" cy="50" r="46.4" fill="none" stroke={INK} strokeWidth="1.4" />
      {children}
      <g stroke={INK} strokeWidth="1.45">
        {lines.map((l, i) => (
          <line key={i} {...l} />
        ))}
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- shared symbols

function Head({ x, y, rot, color = INK, w = 16, h = 14 }: { x: number; y: number; rot: number; color?: string; w?: number; h?: number }) {
  return <polygon points={`0,${-h} ${w / 2},0 ${-w / 2},0`} transform={`translate(${x} ${y}) rotate(${rot})`} fill={color} />
}
function Shaft({ d, color = INK, w = 7 }: { d: string; color?: string; w?: number }) {
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinejoin="round" />
}
function Txt({ v, x = 50, y = 50, size = 38, color = INK, weight = 700, ls }: { v: string; x?: number; y?: number; size?: number; color?: string; weight?: number; ls?: number }) {
  return (
    <text x={x} y={y} dominantBaseline="central" textAnchor="middle" fontSize={size} fontWeight={weight} fontFamily={FONT} fill={color} letterSpacing={ls}>
      {v}
    </text>
  )
}

/** Car seen from the front (or rear), centred, about 42 × 34. */
function FrontCar({ x = 50, y = 50, s = 1, color = INK, rot = 0, outline }: { x?: number; y?: number; s?: number; color?: string; rot?: number; outline?: boolean }) {
  const body = 'M -13 -14 Q -12 -18 -8 -18 L 8 -18 Q 12 -18 13 -14 L 15.5 -5 L 19 -5 Q 21 -5 21 -3 L 21 8 Q 21 10 19 10 L -19 10 Q -21 10 -21 8 L -21 -3 Q -21 -5 -19 -5 L -15.5 -5 Z'
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      {outline && (
        <g fill="#fff" stroke="#fff" strokeWidth="4" strokeLinejoin="round">
          <path d={body} />
          <rect x="-18" y="8" width="7" height="8.5" rx="2" />
          <rect x="11" y="8" width="7" height="8.5" rx="2" />
        </g>
      )}
      <path d={body} fill={color} />
      <rect x="-18" y="8" width="7" height="8.5" rx="2" fill={color} />
      <rect x="11" y="8" width="7" height="8.5" rx="2" fill={color} />
      <path d="M -10.2 -14.5 L 10.2 -14.5 L 12.4 -6.5 L -12.4 -6.5 Z" fill="#fff" />
      <circle cx="-13.5" cy="2" r="3.4" fill="#fff" />
      <circle cx="13.5" cy="2" r="3.4" fill="#fff" />
    </g>
  )
}

/** Car seen from the side, facing left, about 46 × 24 (wheels at y = 5). */
function SideCar({ x = 50, y = 50, s = 1, color = INK, rot = 0, flip = false }: { x?: number; y?: number; s?: number; color?: string; rot?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`}>
      <path d="M -23 4 L -23 -2 Q -23 -5.5 -19 -6.2 L -11 -7.5 L -4.5 -14.5 L 11 -14.5 L 17 -7.5 L 21 -6.5 Q 23 -6 23 -2 L 23 4 Z" fill={color} />
      <path d="M -8 -8.3 L -3.2 -12.6 L 3 -12.6 L 3 -8.3 Z M 5 -12.6 L 10 -12.6 L 14 -8.3 L 5 -8.3 Z" fill="#fff" />
      <circle cx="-12.5" cy="5" r="5.6" fill={color} stroke="#fff" strokeWidth="1.6" />
      <circle cx="12.5" cy="5" r="5.6" fill={color} stroke="#fff" strokeWidth="1.6" />
    </g>
  )
}

/** Goods vehicle from the side, cab on the left, about 50 × 32. */
function Lorry({ x = 50, y = 50, s = 1, color = INK }: { x?: number; y?: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      <path d="M -25 7 L -25 -2 L -21 -10 L -10 -10 L -10 7 Z" />
      <path d="M -22.3 -2.5 L -19.6 -7.6 L -13 -7.6 L -13 -2.5 Z" fill="#fff" />
      <rect x="-8" y="-19" width="33" height="24" rx="1" />
      <rect x="-25" y="4" width="50" height="5" />
      <circle cx="-16" cy="10" r="5.4" stroke="#fff" strokeWidth="1.6" />
      <circle cx="15" cy="10" r="5.4" stroke="#fff" strokeWidth="1.6" />
    </g>
  )
}

const LIMB = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Walking adult as on signs 127, 128 and 310: facing left, legs in a wide inverted V; about 30 × 54. */
function Walker({ x = 50, y = 50, s = 1, color = INK, flip = false }: { x?: number; y?: number; s?: number; color?: string; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} stroke={color} {...LIMB}>
      <ellipse cx="-3" cy="-24" rx="4.8" ry="5.4" fill={color} stroke="none" />
      <path d="M -0.5 -14.5 L 0.5 -1" strokeWidth="9" />
      <path d="M 3.5 -14 L 8.5 -7.5 L 8 0" strokeWidth="3.8" />
      <path d="M -4 -12 L -8.5 -5 L -12.5 -2" strokeWidth="3.8" />
      <path d="M -1.5 0 L -5 10 L -9 23" strokeWidth="5.6" />
      <path d="M 2 0 L 6 11 L 11 22" strokeWidth="5.6" />
    </g>
  )
}

/** Running child facing left (as on sign 105), about 26 × 44. */
function Runner({ x = 50, y = 50, s = 1, color = INK }: { x?: number; y?: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={color} {...LIMB}>
      <circle cx="-4" cy="-19" r="5" fill={color} stroke="none" />
      <path d="M -2 -11 L 2 3" strokeWidth="7.5" />
      <path d="M -2 -9 L -9 -5 L -13 -9" strokeWidth="4" />
      <path d="M -1 -9 L 6 -6 L 9 -1" strokeWidth="4" />
      <path d="M 2 3 L -6 9 L -10 19" strokeWidth="5" />
      <path d="M 2 3 L 9 10 L 15 9" strokeWidth="5" />
    </g>
  )
}

/** Bicycle, front wheel on the left as on the official signs; about 46 × 26 (wheel centres y = 6). */
function Bicycle({ x = 50, y = 50, s = 1, color = INK, w = 2.8 }: { x?: number; y?: number; s?: number; color?: string; w?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${-s} ${s})`} stroke={color} strokeWidth={w} {...LIMB}>
      <circle cx="-14" cy="6" r="9" />
      <circle cx="14" cy="6" r="9" />
      <path d="M -14 6 L -5 -7 L 10 -7 L 14 6 M -5 -7 L 0 6 L 10 -7 M 0 6 L -14 6 M -7 -10.5 L -2 -10.5 M 10 -7 L 8 -13 L 12 -14" />
    </g>
  )
}

/** Motorcycle with rider, facing left; about 46 × 44 (wheel centres y = 10). */
function MotoRider({ x = 50, y = 50, s = 1, color = INK, rider = true }: { x?: number; y?: number; s?: number; color?: string; rider?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g stroke={color} fill="none" strokeWidth="4.2">
        <circle cx="-15" cy="10" r="7.6" />
        <circle cx="15" cy="10" r="7.6" />
      </g>
      <path d="M -15 10 L -10 -6 L -14 -7" stroke={color} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M -9 -1 Q -2 -6 6 -5 L 14 -5 Q 19 -5 20 0 L 21 3 L 14 6 L 5 10 L -3 10 Q -7 4 -9 -1 Z" fill={color} />
      {rider && (
        <g stroke={color} {...LIMB}>
          <circle cx="6" cy="-26" r="5.2" fill={color} stroke="none" />
          <path d="M 7 -19 L 11 -6" strokeWidth="8" />
          <path d="M 6 -17 L -2 -10 L -10 -7" strokeWidth="4" />
          <path d="M 11 -6 L 0 -2 L 1 6" strokeWidth="5" />
        </g>
      )}
    </g>
  )
}

/** Moped without rider, facing left (sign 337): thin step-through frame, box body over the rear wheel. */
function Moped({ x = 50, y = 50, s = 1, color = INK }: { x?: number; y?: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g stroke={color} fill="none" strokeWidth="3.6">
        <circle cx="-16" cy="6" r="7.6" />
        <circle cx="16" cy="6" r="7.6" />
      </g>
      <circle cx="-16" cy="6" r="1.8" fill={color} />
      <circle cx="16" cy="6" r="1.8" fill={color} />
      <path d="M -16 6 L -11 -9 M -15 -10.5 L -7 -10.5 M -11 -6 L -1 6 L 10 6" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M 2 -7 L 20 -7 Q 22.5 -7 22.5 -4 L 22.5 -3 L 13 -3 Q 9 -3 8 2 L 7 7 L 2 7 Z" fill={color} />
      <rect x="4" y="-12" width="14" height="3" rx="1.2" fill={color} />
    </g>
  )
}

/** Tractor facing left: small front wheel, big rear wheel, cab at the back. */
function Tractor({ x = 50, y = 50, s = 1, color = INK }: { x?: number; y?: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      <rect x="-25" y="-6" width="34" height="13" rx="2" />
      <path d="M 2 -6 L 4 -23 L 22 -23 L 24 -6 Z" />
      <path d="M 7 -19.5 L 18.5 -19.5 L 19.5 -9 L 7 -9 Z" fill="#fff" />
      <rect x="-15" y="-15" width="3" height="10" />
      <circle cx="-17" cy="11" r="7" stroke="#fff" strokeWidth="1.6" />
      <circle cx="14" cy="7" r="11.5" stroke="#fff" strokeWidth="1.6" />
      <circle cx="-17" cy="11" r="2.4" fill="#fff" />
      <circle cx="14" cy="7" r="3.8" fill="#fff" />
    </g>
  )
}

/** Horse-drawn cart, horse on the left facing left. */
function HorseCart({ x = 50, y = 50, s = 1, color = INK }: { x?: number; y?: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g fill={color}>
        <path d="M -26 -14 L -20 -21 L -16 -20 L -12 -14 L -8 -6 L 8 -7 Q 12 -7 12 -3 L 11 4 L -12 4 Q -16 -4 -18 -10 L -24 -10 Z" />
      </g>
      <g stroke={color} {...LIMB} strokeWidth="2.8">
        <path d="M -10 2 L -16 9 L -15 16" />
        <path d="M -7 3 L -6 16" />
        <path d="M 6 3 L 4 16" />
        <path d="M 10 2 L 12 9 L 11 16" />
        <path d="M 12 -5 L 15 4" />
        <path d="M 8 -2 L 28 -2" strokeWidth="2.2" />
      </g>
      <rect x="26" y="-7" width="11" height="8" rx="1" fill={color} />
      <circle cx="31" cy="6" r="5" fill={color} stroke="#fff" strokeWidth="1.5" />
    </g>
  )
}

/** Truck axle seen from behind: two wheels, axle and differential. */
function Axle({ x = 50, y = 50, s = 1, color = INK }: { x?: number; y?: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      <rect x="-24" y="-9" width="6" height="18" rx="2" />
      <rect x="18" y="-9" width="6" height="18" rx="2" />
      <rect x="-19" y="-2" width="38" height="4" />
      <ellipse cx="0" cy="0" rx="5.5" ry="4.5" />
    </g>
  )
}

/** Thick bold arrows round a circle, running anticlockwise (sign 111). */
function RoundaboutArrows({ cx, cy, r, w, head }: { cx: number; cy: number; r: number; w: number; head: number }) {
  return (
    <g>
      {[90, 210, 330].map((a0) => {
        const rad = (d: number) => (d * Math.PI) / 180
        const a1 = a0 - 68
        const p0 = [cx + r * Math.cos(rad(a0)), cy + r * Math.sin(rad(a0))]
        const p1 = [cx + r * Math.cos(rad(a1)), cy + r * Math.sin(rad(a1))]
        // Anticlockwise on screen means decreasing SVG angle; tangent = (sin a, -cos a).
        const rot = a1 - 180 + 90 + 90 // head 'up' rotated to tangent direction
        return (
          <g key={a0}>
            <path d={`M ${p0[0]} ${p0[1]} A ${r} ${r} 0 0 0 ${p1[0]} ${p1[1]}`} fill="none" stroke={INK} strokeWidth={w} />
            <Head x={p1[0]} y={p1[1]} rot={rot} w={head} h={head * 0.85} />
          </g>
        )
      })}
    </g>
  )
}

/** Rail-crossing plate with red stripes (signs 140–145). */
function CountPlate({ n, rise }: { n: number; rise: 1 | -1 }) {
  // Plate 46 × 92; stripes about 7 thick with 7 gaps, sloping about 30°.
  const tops: Record<number, number[]> = { 3: [30, 49, 68], 2: [33, 52], 1: [40] }
  return (
    <g>
      <rect x="26.5" y="3.5" width="47" height="93" rx="4" fill="#fff" stroke={EDGE} strokeWidth="1" />
      <rect x="28" y="5" width="44" height="90" rx="3" fill="#fff" stroke="#555" strokeWidth="0.6" />
      {tops[n].map((cy) => {
        const d = 11.5 * rise
        return <polygon key={cy} points={`28,${cy + d} 72,${cy - d} 72,${cy - d + 9} 28,${cy + d + 9}`} fill={RED} />
      })}
    </g>
  )
}

/** One arm of the St Andrew's cross, with pointed ends. */
function crossArm(len: number, w: number, angle: number) {
  const h = w / 2
  const pts = [
    [-len / 2, 0],
    [-len / 2 + h, -h],
    [len / 2 - h, -h],
    [len / 2, 0],
    [len / 2 - h, h],
    [-len / 2 + h, h],
  ]
  const c = Math.cos((angle * Math.PI) / 180)
  const s = Math.sin((angle * Math.PI) / 180)
  return pts.map(([x, y]) => `${(x * c - y * s).toFixed(2)},${(x * s + y * c).toFixed(2)}`).join(' ')
}
function StAndrew({ x, y, s = 1, chevron = false }: { x: number; y: number; s?: number; chevron?: boolean }) {
  const arms = [crossArm(96, 13, 31), crossArm(96, 13, -31)]
  // Lower chevron (multi-track): two half-arms meeting at the top.
  const chev = 'M -40 21 L -34 25 L 0 4.5 L 34 25 L 40 21 L 0 -3 Z'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[EDGE, RED].map((c, i) => (
        <g key={c} fill={c} stroke={c} strokeWidth={i === 0 ? 9 : 7.6} strokeLinejoin="round">
          {arms.map((p) => (
            <polygon key={p} points={p} />
          ))}
          {chevron && <path d={chev} transform="translate(0 36)" />}
        </g>
      ))}
      <g fill="#fff">
        {arms.map((p) => (
          <polygon key={p} points={p} />
        ))}
        {chevron && <path d={chev} transform="translate(0 36)" />}
      </g>
    </g>
  )
}

/** Chevron plate (146/147): alternating red and white chevrons pointing in `dir`. */
function ChevronPlate({ dir }: { dir: 1 | -1 }) {
  const chevs = [0, 1, 2, 3, 4].map((i) => {
    const x0 = 8 + i * 17.5
    return `M ${x0} 36 L ${x0 + 9} 36 L ${x0 + 17} 50 L ${x0 + 9} 64 L ${x0} 64 L ${x0 + 8} 50 Z`
  })
  return (
    <g>
      <rect x="2" y="31" width="96" height="38" rx="2" fill="#fff" stroke={EDGE} strokeWidth="1" />
      <rect x="3.5" y="32.5" width="93" height="35" rx="1" fill="#fff" stroke="#555" strokeWidth="0.6" />
      <g transform={dir === 1 ? undefined : 'translate(100 0) scale(-1 1)'} fill={RED}>
        {chevs.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- the signs

export function signGlyphA(no: string): ReactNode | null {
  switch (no) {
    // ================================================= danger warning
    case '101':
      return (
        <Tri>
          {/* Picket fence: five pointed pickets on two rails. */}
          <g fill={INK}>
            {[35.5, 42.75, 50, 57.25, 64.5].map((x) => (
              <polygon key={x} points={`${x - 2.4},52 ${x},48.5 ${x + 2.4},52 ${x + 2.4},78 ${x - 2.4},78`} />
            ))}
            <rect x="30" y="56.5" width="40" height="4.2" />
            <rect x="30" y="68.5" width="40" height="4.2" />
          </g>
        </Tri>
      )
    case '102':
      return (
        <Tri>
          {/* Steam locomotive running left, smoke rising from the chimney. */}
          <g fill={INK}>
            <circle cx="39" cy="50" r="4.4" />
            <circle cx="42" cy="43.5" r="3.8" />
            <circle cx="46.5" cy="38.6" r="3.2" />
            <circle cx="51.5" cy="35.8" r="2.6" />
            <path d="M 35 54 L 43 54 L 42 62 L 36 62 Z" />
            <rect x="29" y="61" width="29" height="11.5" rx="1.5" />
            <circle cx="49" cy="61.5" r="3" />
            <rect x="57" y="51" width="15" height="21.5" />
            <rect x="26" y="71" width="47" height="3.5" />
            {[33, 43.5, 54, 64.5].map((x) => (
              <circle key={x} cx={x} cy="78.5" r="4.6" />
            ))}
          </g>
          <rect x="60.5" y="54.5" width="6.5" height="6" fill="#fff" />
          {[33, 43.5, 54, 64.5].map((x) => (
            <circle key={x} cx={x} cy="78.5" r="1.4" fill="#fff" />
          ))}
        </Tri>
      )
    case '103':
      return (
        <Tri>
          {/* Drawbridge: two abutments, the left leaf raised, water between. */}
          <g fill={INK}>
            <path d="M 10 84 L 23 61 L 38.5 61 L 38.5 84 Z" />
            <path d="M 90 84 L 77 61 L 61.5 61 L 61.5 84 Z" />
            <path d="M 37 61.5 L 55.5 37 L 60 40.2 L 41.5 64.5 Z" />
          </g>
          <g fill="none" stroke={INK} strokeWidth="2.2">
            {[69, 75, 81].map((y) => (
              <path key={y} d={`M 39 ${y} q 2.75 -2.4 5.5 0 t 5.5 0 t 5.5 0 t 5.5 0`} />
            ))}
          </g>
        </Tri>
      )
    case '104':
      return (
        <Tri>
          {/* Embankment: quay on the left, a car tipping over its edge, water on the right. */}
          <path d="M 10 84 L 23 61 L 45 61 L 45 84 Z" fill={INK} />
          <SideCar x={53} y={50} s={0.55} rot={22} flip />
          <g fill="none" stroke={INK} strokeWidth="2.2">
            {[69, 75, 81].map((y) => (
              <path key={y} d={`M 46 ${y} q 2.75 -2.4 5.5 0 t 5.5 0 t 5.5 0 t 5.5 0 t 5.5 0 t 5.5 0 t 5.5 0`} />
            ))}
          </g>
        </Tri>
      )
    case '105':
      return (
        <Tri>
          <g transform="translate(100 0) scale(-1 1)">
            <Runner x={60} y={63} s={0.78} />
            <Runner x={40} y={60} s={0.92} />
          </g>
        </Tri>
      )
    case '106':
      return (
        <Tri>
          {/* Worker bent over a shovel, heap of earth on the right. */}
          <g stroke={INK} {...LIMB}>
            <circle cx="43" cy="45" r="4.6" fill={INK} stroke="none" />
            <path d="M 39 51 L 35 65" strokeWidth="8" />
            <path d="M 35 65 L 30 74 L 29 82" strokeWidth="5.2" />
            <path d="M 35 65 L 42 72 L 42 82" strokeWidth="5.2" />
            <path d="M 39 53 L 47 60 L 53 63" strokeWidth="4" />
            <path d="M 46 53 L 64 75" strokeWidth="2.6" />
          </g>
          <polygon points="60,72 70,78 66,83 58,77" fill={INK} />
          <polygon points="58,84 72,73 88,84" fill={INK} />
        </Tri>
      )
    case '107':
      return (
        <Tri>
          <g stroke={INK} strokeWidth="7.5">
            <line x1="35" y1="44" x2="65" y2="80" />
            <line x1="65" y1="44" x2="35" y2="80" />
          </g>
        </Tri>
      )
    case '108':
    case '109':
    case '110': {
      const l = no !== '109'
      const r = no !== '110'
      return (
        <Tri>
          <polygon points="46.3,38 53.7,38 54.6,83 45.4,83" fill={INK} />
          <rect x={l ? 31 : 50} y="56.5" width={(l ? 19 : 0) + (r ? 19 : 0)} height="5.2" fill={INK} />
        </Tri>
      )
    }
    case '111':
      return (
        <Tri>
          <RoundaboutArrows cx={50} cy={63} r={14.5} w={5.6} head={14} />
        </Tri>
      )
    case '112':
      return (
        <Tri>
          {[
            [44, RED],
            [57, YEL],
            [70, '#1f9d47'],
          ].map(([y, c]) => (
            <circle key={y} cx="50" cy={y} r="5.6" fill={c as string} stroke={INK} strokeWidth="1.4" />
          ))}
        </Tri>
      )
    case '113':
    case '114': {
      const m = no === '113' ? 1 : -1
      return (
        <Tri>
          <path d={`M ${50 - m * 5} 84 L ${50 - m * 5} 63 Q ${50 - m * 5} 49 ${50 + m * 10} 40`} fill="none" stroke={INK} strokeWidth="8" />
        </Tri>
      )
    }
    case '115':
    case '116': {
      const m = no === '115' ? 1 : -1
      return (
        <Tri>
          <path
            d={`M ${50 - m * 9} 85 L ${50 - m * 9} 71 Q ${50 - m * 9} 64 ${50 - m * 3} 64 L ${50 + m * 2} 64 Q ${50 + m * 8} 64 ${50 + m * 8} 57 L ${50 + m * 8} 41`}
            fill="none"
            stroke={INK}
            strokeWidth="7.5"
          />
        </Tri>
      )
    }
    case '117':
    case '118':
      return (
        <Tri>
          <polygon points={no === '117' ? '21,60 87,84 13,84' : '13,84 79,60 87,84'} fill={INK} />
          <Txt v="6%" x={no === '117' ? 56 : 44} y={52} size={17} />
        </Tri>
      )
    case '119':
      return (
        <Tri>
          {/* Car with S-shaped skid marks behind it. */}
          <FrontCar x={50} y={49} s={0.62} />
          <g fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round">
            <path d="M 42 58 C 33 62 44 67 36 71 C 28 75 40 79 31 83" />
            <path d="M 58 58 C 49 62 60 67 52 71 C 44 75 56 79 47 83" />
          </g>
        </Tri>
      )
    case '120':
      return (
        <Tri>
          <path d="M 13 84 L 19 73 Q 25 73 28 67 Q 33 59 39 67 Q 43 72 50 72 Q 57 72 61 67 Q 67 59 72 67 Q 75 73 81 73 L 87 84 Z" fill={INK} />
        </Tri>
      )
    case '121':
      return (
        <Tri>
          {/* Car with stones flung from under its wheels. */}
          <SideCar x={36} y={65} s={0.7} />
          <g fill={INK}>
            <circle cx="58" cy="55" r="2" />
            <circle cx="64" cy="58" r="2.4" />
            <circle cx="70" cy="63" r="2.8" />
            <circle cx="62" cy="66" r="2.1" />
            <circle cx="70" cy="72" r="2.6" />
          </g>
          <g stroke={INK} strokeWidth="1.6" strokeLinecap="round">
            <line x1="51" y1="66" x2="57" y2="59" />
            <line x1="52" y1="69" x2="59" y2="67" />
            <line x1="52" y1="72" x2="64" y2="73" />
          </g>
        </Tri>
      )
    case '122':
      return (
        <Tri>
          {/* Dangerous shoulder: the car's right wheels slip off the broken edge. */}
          <path d="M 12 84 L 21 69 L 52 69 Q 55 69 56 72 L 59 74 L 63 73 L 66 76 L 71 75 L 75 78 L 80 77 L 86 81 L 88 84 Z" fill={INK} />
          <FrontCar x={46} y={57} s={0.55} rot={16} outline />
        </Tri>
      )
    case '123':
    case '124':
    case '125': {
      const l = no !== '124'
      const r = no !== '125'
      return (
        <Tri>
          <g fill="none" stroke={INK} strokeWidth="6">
            <path d={l ? 'M 36 84 L 36 70 Q 36 64 40.5 60 Q 44 57 44 52 L 44 40' : 'M 40 84 L 40 40'} />
            <path d={r ? 'M 64 84 L 64 70 Q 64 64 59.5 60 Q 56 57 56 52 L 56 40' : 'M 60 84 L 60 40'} />
          </g>
        </Tri>
      )
    }
    case '126':
      return (
        <Tri>
          <Shaft d="M 40.5 37 L 40.5 69" w={7} />
          <Head x={40.5} y={68} rot={180} w={17} h={15} />
          <Shaft d="M 59.5 86 L 59.5 54" w={7} />
          <Head x={59.5} y={55} rot={0} w={17} h={15} />
        </Tri>
      )
    case '127':
      return (
        <Tri>
          <Walker x={50} y={53} s={0.88} />
          <g fill={INK}>
            {[22, 35, 48, 61, 74].map((x) => (
              <rect key={x} x={x - 4} y="77" width="8" height="5.5" />
            ))}
          </g>
        </Tri>
      )
    case '128':
      return (
        <Tri>
          <Walker x={50} y={58} s={1.02} />
        </Tri>
      )
    case '129':
      return (
        <Tri>
          {/* Cyclist riding to the left, as on the official sign. */}
          <g transform="translate(50 69)">
            <Bicycle x={0} y={0} s={1} w={2.6} />
            <g stroke={INK} {...LIMB}>
              <circle cx="-1.2" cy="-33" r="5" fill={INK} stroke="none" />
              <path d="M 4.5 -13 L 0 -25" strokeWidth="8" />
              <path d="M 0 -23 L -6 -17 L -10.5 -14.5" strokeWidth="3.8" />
              <path d="M 4.5 -12 L -3.5 -5 L 0 5" strokeWidth="4.6" />
            </g>
          </g>
        </Tri>
      )
    case '130':
      return (
        <Tri>
          {/* Cow: body to the right, face towards the viewer at the upper left, horns up. */}
          <g fill={INK}>
            <path d="M 37 55 L 68 55 Q 72 55 72 59 L 72 69 Q 72 71 70 71 L 38 71 Z" />
            <path d="M 27 49 L 40 49 L 40 59 Q 40 65 33.5 65 Q 27 65 27 59 Z" />
            <polygon points="27,51 22,50 23,54 27,54" />
            <polygon points="40,51 45,50 44,54 40,54" />
          </g>
          <g stroke={INK} {...LIMB}>
            <path d="M 29 50 Q 27 46 28 43 M 38 50 Q 40 46 39 43" strokeWidth="2.2" />
            <path d="M 40 70 L 39.5 82 M 47 70 L 47 82 M 62 70 L 62 82 M 68.5 70 L 69.5 82" strokeWidth="4" />
            <path d="M 72 58 Q 75 64 74 71" strokeWidth="1.8" />
          </g>
          <circle cx="31" cy="55" r="1.4" fill="#fff" />
          <circle cx="36" cy="55" r="1.4" fill="#fff" />
        </Tri>
      )
    case '131':
      return (
        <Tri>
          {/* Leaping deer, head up to the left. */}
          <g stroke={INK} {...LIMB}>
            <path d="M 47 58 L 61 67" strokeWidth="9.5" />
            <path d="M 46 57 L 41 45" strokeWidth="5" />
            <path d="M 48 61 L 41 64 L 44 72 M 47 59 L 41 60 L 40 67" strokeWidth="3" />
            <path d="M 61 68 L 58 75 L 62 83 M 64 66 L 67 75 L 70 83" strokeWidth="3.2" />
            <path d="M 40 41 L 36 34 L 33 31 M 36 34 L 38 30 M 42 41 L 45 33 L 44 29 M 45 33 L 48 31" strokeWidth="1.9" />
          </g>
          <ellipse cx="38.5" cy="43.5" rx="4.4" ry="3" fill={INK} transform="rotate(25 38.5 43.5)" />
          <path d="M 65 64 L 69 62" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </Tri>
      )
    case '132':
      return (
        <Tri>
          <polygon points="48,84 70,46 88,84" fill={INK} />
          <g fill={INK}>
            <circle cx="64" cy="47" r="1.9" />
            <circle cx="58" cy="50" r="2.1" />
            <circle cx="59" cy="56" r="2.3" />
            <circle cx="52" cy="58" r="2.6" />
            <circle cx="49" cy="65" r="3.1" />
            <circle cx="40" cy="73" r="4.6" />
          </g>
        </Tri>
      )
    case '133': {
      // Windsock: white cone with black bands, on a pole at the left.
      const seg = 6
      const x0 = 34
      const x1 = 70
      const top = (x: number) => 48.5 + ((x - x0) / (x1 - x0)) * 4.5
      const bot = (x: number) => 63.5 - ((x - x0) / (x1 - x0)) * 4.5
      const bands = Array.from({ length: seg }, (_, i) => {
        const a = x0 + ((x1 - x0) * i) / seg
        const b = x0 + ((x1 - x0) * (i + 1)) / seg
        return { pts: `${a},${top(a)} ${b},${top(b)} ${b},${bot(b)} ${a},${bot(a)}`, black: i % 2 === 0 }
      })
      return (
        <Tri>
          <line x1="31.5" y1="46" x2="31.5" y2="83" stroke={INK} strokeWidth="3.6" />
          <polygon points={`${x0},${top(x0)} ${x1},${top(x1)} ${x1},${bot(x1)} ${x0},${bot(x0)}`} fill="#fff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          {bands.filter((b) => b.black).map((b) => (
            <polygon key={b.pts} points={b.pts} fill={INK} />
          ))}
        </Tri>
      )
    }
    case '134':
      return (
        <Tri>
          {/* Aircraft seen from below, climbing to the upper right. */}
          <g transform="translate(51 62) rotate(55)" fill={INK}>
            <ellipse cx="0" cy="0" rx="3.2" ry="21" />
            <polygon points="0,-6 20,4 20,8 0,3 -20,8 -20,4" />
            <polygon points="0,13 8,18 8,20.5 0,18 -8,20.5 -8,18" />
          </g>
        </Tri>
      )
    case '135':
      return (
        <Tri>
          <FrontCar x={37} y={55} s={0.5} outline />
          <FrontCar x={49} y={63} s={0.5} outline />
          <FrontCar x={61} y={71} s={0.5} outline />
        </Tri>
      )
    case '136':
      return (
        <Tri>
          <circle cx="50" cy="63" r="12.5" fill={INK} />
        </Tri>
      )
    case '137':
      return (
        <Tri>
          <path d="M 44.5 36 L 55.5 36 L 53 66 L 47 66 Z" fill={INK} />
          <circle cx="50" cy="74.5" r="5.2" fill={INK} />
        </Tri>
      )
    case '138':
      return <StAndrew x={50} y={50} s={0.98} />
    case '139':
      return <StAndrew x={50} y={30} s={0.8} chevron />
    case '140':
      return <CountPlate n={3} rise={1} />
    case '141':
      return <CountPlate n={2} rise={1} />
    case '142':
      return <CountPlate n={1} rise={1} />
    case '143':
      return <CountPlate n={3} rise={-1} />
    case '144':
      return <CountPlate n={2} rise={-1} />
    case '145':
      return <CountPlate n={1} rise={-1} />
    case '146':
      return <ChevronPlate dir={1} />
    case '147':
      return <ChevronPlate dir={-1} />
    case '148':
      return (
        <g>
          <rect x="2" y="38" width="96" height="24" rx="2" fill="#fff" stroke={EDGE} strokeWidth="1" />
          <rect x="3.5" y="39.5" width="93" height="21" rx="1" fill="#fff" stroke="#555" strokeWidth="0.6" />
          <g fill={RED}>
            <path d="M 5 50 L 11 41.5 L 20 41.5 L 14 50 L 20 58.5 L 11 58.5 Z" />
            <path d="M 21 50 L 27 41.5 L 36 41.5 L 30 50 L 36 58.5 L 27 58.5 Z" />
            <path d="M 37 50 L 43 41.5 L 57 41.5 L 63 50 L 57 58.5 L 43 58.5 Z" />
            <path d="M 95 50 L 89 41.5 L 80 41.5 L 86 50 L 80 58.5 L 89 58.5 Z" />
            <path d="M 79 50 L 73 41.5 L 64 41.5 L 70 50 L 64 58.5 L 73 58.5 Z" />
          </g>
        </g>
      )
    case '149': {
      // Official: a pair of striped boards (left/right of the passage) and a chevron post.
      const board = (x: number, dir: 1 | -1) => (
        <g>
          <rect x={x} y="6" width="20" height="88" fill="#fff" stroke="#555" strokeWidth="0.8" />
          {[0, 1, 2, 3, 4].map((i) => {
            const y = 2 + i * 19
            const d = 10 * dir
            return <polygon key={i} points={`${x},${y + 10 + d} ${x + 20},${y + 10 - d} ${x + 20},${y + 19 - d} ${x},${y + 19 + d}`} fill={RED} />
          })}
          <rect x={x} y="6" width="20" height="88" fill="none" stroke="#fff" strokeWidth="0" />
        </g>
      )
      return (
        <g>
          <defs>
            <clipPath id="ltA149l">
              <rect x="6" y="6" width="20" height="88" />
            </clipPath>
            <clipPath id="ltA149r">
              <rect x="40" y="6" width="20" height="88" />
            </clipPath>
            <clipPath id="ltA149p">
              <rect x="75" y="6" width="13" height="88" rx="2" />
            </clipPath>
          </defs>
          <g clipPath="url(#ltA149l)">{board(6, -1)}</g>
          <g clipPath="url(#ltA149r)">{board(40, 1)}</g>
          <rect x="6" y="6" width="20" height="88" fill="none" stroke="#555" strokeWidth="0.8" />
          <rect x="40" y="6" width="20" height="88" fill="none" stroke="#555" strokeWidth="0.8" />
          <g clipPath="url(#ltA149p)">
            <rect x="75" y="6" width="13" height="88" fill="#fff" />
            {[0, 1, 2, 3].map((i) => {
              const y = 14 + i * 22
              return <path key={i} d={`M 75 ${y + 12} L 81.5 ${y} L 88 ${y + 12} L 88 ${y + 22} L 81.5 ${y + 10} L 75 ${y + 22} Z`} fill={RED} />
            })}
            <rect x="75" y="6" width="13" height="9" fill={RED} />
          </g>
          <rect x="75" y="6" width="13" height="88" rx="2" fill="none" stroke="#555" strokeWidth="0.8" />
        </g>
      )
    }
    case '150':
      return (
        <Tri>
          <FrontCar x={50} y={58} s={0.7} />
          <path d="M 17 72 L 35.5 72 A 4.6 4.6 0 0 0 44.7 72 L 55.3 72 A 4.6 4.6 0 0 0 64.5 72 L 83 72 L 90 84 L 10 84 Z" fill={INK} />
        </Tri>
      )
    case '151':
      return (
        <Tri>
          <path d="M 27 85 Q 31 76.5 38 76.5 L 62 76.5 Q 69 76.5 73 85 Z" fill={INK} />
        </Tri>
      )
    case '152':
      return (
        <Tri>
          {/* Rider on a walking horse facing right. */}
          <g fill={INK}>
            <path d="M 34 60 Q 34 56 39 56 L 59 56 L 65 47 L 68 44 L 74 47 L 75 51 L 72 51 L 69 50 L 66 58 L 65 64 Q 63 68 58 68 L 39 68 Q 34 68 34 63 Z" />
            <circle cx="50" cy="40" r="3.4" />
          </g>
          <g stroke={INK} {...LIMB}>
            <path d="M 49.5 45 L 50 55" strokeWidth="5" />
            <path d="M 50 48 L 57 53" strokeWidth="2.6" />
            <path d="M 50 55 L 53 62" strokeWidth="3" />
            <path d="M 39 66 L 35 74 L 36 82 M 44 67 L 44 82 M 58 67 L 60 74 L 58 82 M 63 66 L 66 74 L 67 82" strokeWidth="3.2" />
            <path d="M 35 59 Q 30 64 31 74" strokeWidth="2.6" />
          </g>
        </Tri>
      )

    // ================================================= priority
    case '201':
    case '202':
      return (
        <g>
          <polygon points="50,2.5 97.5,50 50,97.5 2.5,50" fill="#fff" stroke={EDGE} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="50,4.5 95.5,50 50,95.5 4.5,50" fill="none" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
          <polygon points="50,18 82,50 50,82 18,50" fill={YEL} stroke={YEL} strokeWidth="2" strokeLinejoin="round" />
          {no === '202' && (
            <g stroke={INK} strokeWidth="1">
              {[-4.8, -2.4, 0, 2.4, 4.8].map((o) => {
                const cx = 50 + o * 0.7071
                const cy = 50 + o * 0.7071
                const L = 32.4
                return <line key={o} x1={cx - L * 0.7071} y1={cy + L * 0.7071} x2={cx + L * 0.7071} y2={cy - L * 0.7071} />
              })}
            </g>
          )}
        </g>
      )
    case '203':
      return (
        <g>
          <polygon points={TRI_DOWN} fill="none" stroke={EDGE} strokeWidth="9.7" strokeLinejoin="round" />
          <polygon points={TRI_DOWN} fill="#fff" stroke="#fff" strokeWidth="8.7" strokeLinejoin="round" />
          <polygon points={TRI_DOWN} fill="#fff" stroke={RED} strokeWidth="5.5" strokeLinejoin="round" />
        </g>
      )
    case '204':
      return (
        <g>
          <polygon points="29.5,2.5 70.5,2.5 97.5,29.5 97.5,70.5 70.5,97.5 29.5,97.5 2.5,70.5 2.5,29.5" fill="#fff" stroke={EDGE} strokeWidth="1" strokeLinejoin="round" />
          <polygon points="30.6,5 69.4,5 95,30.6 95,69.4 69.4,95 30.6,95 5,69.4 5,30.6" fill={RED} />
          <text x="50" y="51" dominantBaseline="central" textAnchor="middle" fontSize="31" fontWeight="700" fontFamily={FONT} fill="#fff" textLength="74" lengthAdjust="spacingAndGlyphs">
            STOP
          </text>
        </g>
      )
    case '205':
      return (
        <Ring>
          <Shaft d="M 39 10 L 39 49" w={7.5} />
          <Head x={39} y={48} rot={180} w={19} h={16} />
          <Shaft d="M 61 92 L 61 57" w={7.5} color={RED} />
          <Head x={61} y={58} rot={0} w={19} h={16} color={RED} />
        </Ring>
      )
    case '206':
      return (
        <g>
          <rect x="2.5" y="2.5" width="95" height="95" rx="6" fill="#fff" stroke={EDGE} strokeWidth="1" />
          <rect x="5" y="5" width="90" height="90" rx="4" fill={BLUE} />
          <Shaft d="M 39 5 L 39 30" w={6} color={RED} />
          <Head x={39} y={29} rot={180} w={18} h={16} color={RED} />
          <Shaft d="M 60 95 L 60 45" w={9} color="#fff" />
          <Head x={60} y={46} rot={0} w={22} h={19} color="#fff" />
        </g>
      )

    // ================================================= prohibitory
    case '301':
      return (
        <g>
          <circle cx="50" cy="50" r="48.8" fill={EDGE} />
          <circle cx="50" cy="50" r="48.3" fill="#fff" />
          <circle cx="50" cy="50" r="47" fill={RED} />
          <rect x="19" y="42" width="62" height="16" fill="#fff" />
        </g>
      )
    case '302':
      return <Ring />
    case '303':
      return (
        <Ring>
          <FrontCar x={50} y={50} s={1.3} />
        </Ring>
      )
    case '304':
      return (
        <Ring>
          <Lorry x={50} y={51} s={1.18} />
        </Ring>
      )
    case '305':
      return (
        <Ring>
          <MotoRider x={50} y={54} s={1.05} />
        </Ring>
      )
    case '306':
      return (
        <Ring>
          <Tractor x={50} y={52} s={1.15} />
        </Ring>
      )
    case '307':
      return (
        <Ring>
          <g fill={INK}>
            <path d="M 14 62 L 14 42 Q 14 36 20 36 L 39 36 L 39 62 Z" />
            <rect x="44" y="49" width="40" height="10" />
            <rect x="38" y="57" width="7" height="2.4" />
          </g>
          {[22, 33, 55, 75].map((x) => (
            <circle key={x} cx={x} cy="64" r="4.8" fill={INK} stroke="#fff" strokeWidth="1.5" />
          ))}
        </Ring>
      )
    case '308':
      return (
        <Ring>
          <HorseCart x={44} y={52} s={1.15} />
        </Ring>
      )
    case '309':
      return (
        <Ring>
          <Bicycle x={50} y={47} s={1.3} w={2.4} />
        </Ring>
      )
    case '310':
      return (
        <Ring>
          <Walker x={50} y={52} s={1.3} />
        </Ring>
      )
    case '311':
      return (
        <Ring>
          <rect x="30" y="25" width="40" height="32" rx="2" fill={ORANGE} stroke={INK} strokeWidth="2.4" />
          <rect x="44" y="57" width="12" height="4" fill={INK} />
          <Axle x={50} y={67} s={0.95} />
        </Ring>
      )
    case '312':
      return (
        <Ring>
          <line x1="6" y1="50" x2="94" y2="50" stroke={RED} strokeWidth="2.6" />
          <FrontCar x={50} y={31} s={0.68} />
          <MotoRider x={50} y={72} s={0.55} />
        </Ring>
      )
    case '313':
      return (
        <Ring>
          <g stroke={RED} strokeWidth="2.6">
            <line x1="50" y1="50" x2="50" y2="6" />
            <line x1="50" y1="50" x2="88" y2="72" />
            <line x1="50" y1="50" x2="12" y2="72" />
          </g>
          <HorseCart x={30} y={42} s={0.45} />
          <Tractor x={70} y={41} s={0.5} />
          <MotoRider x={50} y={75} s={0.48} />
        </Ring>
      )
    case '314':
      return (
        <Ring>
          <Txt v="7t" size={40} y={51} />
        </Ring>
      )
    case '315':
      return (
        <Ring>
          <Txt v="5t" size={28} y={32} />
          <Axle x={50} y={62} s={1.1} />
        </Ring>
      )
    case '316':
      return (
        <Ring>
          <polygon points="42,17 58,17 50,26" fill={INK} />
          <Txt v="3,5 m" size={25} y={51} ls={-0.5} />
          <polygon points="42,83 58,83 50,74" fill={INK} />
        </Ring>
      )
    case '317':
      return (
        <Ring>
          <polygon points="16,42 16,58 25,50" fill={INK} />
          <Txt v="2,5" size={27} y={40} />
          <Txt v="m" size={27} y={64} />
          <polygon points="84,42 84,58 75,50" fill={INK} />
        </Ring>
      )
    case '318':
      return (
        <Ring>
          <Lorry x={51} y={34} s={0.72} />
          <polygon points="22,64 30,58 30,70" fill={INK} />
          <Txt v="10" size={21} y={63} />
          <polygon points="78,64 70,58 70,70" fill={INK} />
          <Txt v="m" size={20} y={80} />
        </Ring>
      )
    case '319':
      return (
        <Ring clip="ltA-clip319">
          <Txt v="70 m" size={21} y={27} />
          <SideCar x={15} y={62} s={1.3} />
          <SideCar x={85} y={62} s={1.3} />
        </Ring>
      )
    case '320':
      return (
        <Ring>
          <Txt v="MUITINĖ" size={11.5} y={37} ls={0.4} />
          <rect x="22" y="47.5" width="56" height="5.5" rx="2.75" fill={INK} />
          <Txt v="ТАМОЖНЯ" size={11.5} y={64} ls={0.4} />
        </Ring>
      )
    case '321':
      return (
        <Ring>
          <Txt v="STOP" size={11} y={25} ls={0.5} />
          <Txt v="KONTROLĖ" size={11} y={37} ls={0.3} />
          <rect x="22" y="46" width="56" height="5" rx="2.5" fill={INK} />
          <Txt v="STOP" size={11} y={61} ls={0.5} />
          <Txt v="CONTROL" size={11} y={73} ls={0.3} />
        </Ring>
      )
    case '322':
    case '323': {
      const m = no === '322' ? 1 : -1
      return (
        <Ring>
          <Shaft d={`M ${50 - m * 8} 92 L ${50 - m * 8} 46 Q ${50 - m * 8} 38 ${50} 38 L ${50 + m * 10} 38`} w={8} />
          <Head x={50 + m * 9} y={38} rot={m * 90} w={21} h={16} />
          <Slash />
        </Ring>
      )
    }
    case '324':
      return (
        <Ring>
          <Shaft d="M 61 92 L 61 40 Q 61 27 49.5 27 Q 38 27 38 40 L 38 56" w={7.5} />
          <Head x={38} y={55} rot={180} w={19} h={16} />
          <Slash />
        </Ring>
      )
    case '325':
      return (
        <Ring>
          <FrontCar x={31} y={50} s={0.7} color={RED} />
          <FrontCar x={69} y={50} s={0.7} />
        </Ring>
      )
    case '326':
      return (
        <EndOf>
          <FrontCar x={31} y={50} s={0.7} color={GREY} />
          <FrontCar x={69} y={50} s={0.7} color={GREY} />
        </EndOf>
      )
    case '327':
    case '328': {
      const c1 = no === '327' ? RED : GREY
      const c2 = no === '327' ? INK : GREY
      const art = (
        <g>
          <rect x="14" y="27" width="33" height="33" rx="2" fill={c1} />
          <rect x="15" y="58" width="8" height="11" rx="2" fill={c1} />
          <rect x="38" y="58" width="8" height="11" rx="2" fill={c1} />
          <FrontCar x={69} y={54} s={0.74} color={c2} />
        </g>
      )
      return no === '327' ? <Ring>{art}</Ring> : <EndOf>{art}</EndOf>
    }
    case '329':
      return (
        <Ring>
          <Txt v="50" size={44} y={51} />
        </Ring>
      )
    case '330':
      return (
        <EndOf>
          <Txt v="50" size={44} y={51} color={GREY} />
        </EndOf>
      )
    case '331':
      return (
        <Ring>
          {/* Bugle horn: flared bell on the left, looped tube, mouthpiece on the right. */}
          <path d="M 21 39 Q 27 47 40 49 L 40 54 Q 27 56 21 64 Q 19 51.5 21 39 Z" fill={INK} />
          <path d="M 39 51.5 L 64 51.5 Q 70 51.5 70 57 Q 70 62.5 64 62.5 L 47 62.5 Q 42.5 62.5 42.5 59 Q 42.5 55.5 47 55.5 L 75 55.5" fill="none" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <circle cx="78.5" cy="55.5" r="4.5" fill={INK} />
          <Slash />
        </Ring>
      )
    case '332':
      return (
        <Ring fill={BLUE}>
          <Slash />
          <Slash flip />
        </Ring>
      )
    case '333':
      return (
        <Ring fill={BLUE}>
          <Slash />
        </Ring>
      )
    case '334':
      return (
        <Ring fill={BLUE}>
          {/* Official: one white bar just right of centre, the red bar crossing over it. */}
          <rect x="50" y="22" width="9" height="56" fill="#fff" />
          <Slash />
        </Ring>
      )
    case '335':
      return (
        <Ring fill={BLUE}>
          <rect x="37" y="21" width="9" height="58" fill="#fff" />
          <rect x="55" y="21" width="9" height="58" fill="#fff" />
          <Slash />
        </Ring>
      )
    case '336':
      return <EndOf />
    case '337':
      return (
        <Ring>
          <Moped x={50} y={51} s={1.2} />
        </Ring>
      )
    case '338':
      return (
        <Ring>
          {/* Car carrying explosives: orange blast cloud above the car. */}
          <g fill={ORANGE}>
            <circle cx="36" cy="29" r="7" />
            <circle cx="44" cy="22" r="8" />
            <circle cx="56" cy="22" r="8" />
            <circle cx="64" cy="29" r="7" />
            <rect x="36" y="26" width="28" height="11" />
          </g>
          <polygon points="50,19 52,26 59,23 54,29 61,33 50,31 39,33 46,29 41,23 48,26" fill={INK} />
          <FrontCar x={50} y={62} s={0.95} />
        </Ring>
      )
    case '339':
      return (
        <Ring>
          <path d="M 28 45 Q 28 24 50 24 Q 72 24 72 45 Z" fill={ORANGE} />
          <rect x="25" y="43" width="50" height="4" rx="1" fill={ORANGE} />
          <Axle x={50} y={57} s={1} />
          <g fill="none" stroke={BLUE} strokeWidth="2.8">
            {[69, 75.5, 82].map((y) => (
              <path key={y} d={`M 25 ${y} q 3.125 -2.6 6.25 0 t 6.25 0 t 6.25 0 t 6.25 0 t 6.25 0 t 6.25 0 t 6.25 0 t 6.25 0`} />
            ))}
          </g>
        </Ring>
      )
    case '340':
      return (
        <Ring>
          {/* Electric scooter facing left with a charging plug. */}
          <g stroke={INK} {...LIMB}>
            <circle cx="27" cy="68" r="6.5" strokeWidth="3.4" />
            <circle cx="72" cy="68" r="6.5" strokeWidth="3.4" />
            <path d="M 27 68 L 33 26 M 27 26 L 39 26" strokeWidth="3.6" />
            <path d="M 31 64 L 38 64 L 41 67 L 66 67" strokeWidth="4" />
            <path d="M 64 63 Q 60 56 66 52 Q 70 49 68 44" strokeWidth="1.8" />
          </g>
          <path d="M 63.5 44 L 72.5 44 L 71 39 L 65 39 Z" fill={INK} />
          <path d="M 66 39 L 66 35 M 70 39 L 70 35" stroke={INK} strokeWidth="1.6" />
        </Ring>
      )
    case '341':
      return (
        <Ring>
          {/* Caravan facing left: tow bar, windows, single axle. */}
          <path d="M 22 63 L 22 44 Q 22 36 31 36 L 74 36 Q 80 36 80 42 L 80 63 Z" fill={INK} />
          <rect x="29" y="42" width="8" height="7" fill="#fff" />
          <rect x="50" y="42" width="21" height="7" fill="#fff" />
          <path d="M 12 64 L 22 60" stroke={INK} strokeWidth="2.4" />
          <circle cx="58" cy="65" r="5.4" fill={INK} stroke="#fff" strokeWidth="1.6" />
          <line x1="16" y1="71" x2="84" y2="71" stroke={INK} strokeWidth="2" />
        </Ring>
      )
    default:
      return null
  }
}
