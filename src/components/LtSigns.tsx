/**
 * Lithuanian road signs (KET Annex 1), drawn as simplified SVG on a 100×100 canvas.
 * Keys are `n` + the official sign number, e.g. `n325`. These are study illustrations,
 * not official artwork.
 */
import type { ReactNode } from 'react'
import { signGlyphA } from './LtSignsA'
import { signGlyphB } from './LtSignsB'

const RED = '#d32f2f'
const BLUE = '#0059B3'
const INK = '#111'

function Tri({ children }: { children?: ReactNode }) {
  return (
    <g>
      <polygon points="50,6 96,88 4,88" fill="#fff" stroke={RED} strokeWidth="9" strokeLinejoin="round" />
      {children}
    </g>
  )
}
function Ring({ children, fill = '#fff' }: { children?: ReactNode; fill?: string }) {
  return (
    <g>
      <circle cx="50" cy="50" r="45" fill={fill} stroke={RED} strokeWidth="9" />
      {children}
    </g>
  )
}
function Slash({ color = RED, flip = false }: { color?: string; flip?: boolean }) {
  return flip ? <line x1="80" y1="20" x2="20" y2="80" stroke={color} strokeWidth="8" /> : <line x1="20" y1="20" x2="80" y2="80" stroke={color} strokeWidth="8" />
}
function Blue({ children }: { children?: ReactNode }) {
  return (
    <g>
      <circle cx="50" cy="50" r="46" fill={BLUE} />
      {children}
    </g>
  )
}
function BlueSq({ children }: { children?: ReactNode }) {
  return (
    <g>
      <rect x="4" y="4" width="92" height="92" rx="8" fill={BLUE} />
      {children}
    </g>
  )
}
/** White disc with thin black rim and grey diagonal stripes: end of a restriction. */
function EndOf({ children }: { children?: ReactNode }) {
  return (
    <g>
      <circle cx="50" cy="50" r="45" fill="#fff" stroke="#222" strokeWidth="2" />
      <g opacity="0.75">{children}</g>
      <g stroke="#222" strokeWidth="1.8">
        <line x1="22" y1="72" x2="72" y2="22" />
        <line x1="28" y1="78" x2="78" y2="28" />
        <line x1="16" y1="66" x2="66" y2="16" />
      </g>
    </g>
  )
}
function Arrow({ d, color = '#fff', w = 9 }: { d: string; color?: string; w?: number }) {
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
}
function Head({ x, y, rot, color = '#fff', s = 1 }: { x: number; y: number; rot: number; color?: string; s?: number }) {
  return <polygon points="0,-11 10,4 -10,4" transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} fill={color} />
}
function Num({ v, size = 38, color = INK, y = 50 }: { v: string; size?: number; color?: string; y?: number }) {
  return (
    <text x="50" y={y} dominantBaseline="central" textAnchor="middle" fontSize={size} fontWeight="800" fontFamily="Arial, Helvetica, sans-serif" fill={color}>
      {v}
    </text>
  )
}
function Car({ x = 50, y = 50, color = INK, s = 1 }: { x?: number; y?: number; color?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      <path d="M -16 2 L -12 -8 L 12 -8 L 16 2 L 18 2 L 18 10 L -18 10 L -18 2 Z" />
      <circle cx="-10" cy="11" r="4" />
      <circle cx="10" cy="11" r="4" />
    </g>
  )
}
function Truck({ x = 50, y = 50, color = INK }: { x?: number; y?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={color}>
      <rect x="-22" y="-12" width="28" height="20" />
      <path d="M 8 -6 L 17 -6 L 22 2 L 22 8 L 8 8 Z" />
      <circle cx="-14" cy="11" r="4" />
      <circle cx="14" cy="11" r="4" />
    </g>
  )
}
function Person({ x = 50, y = 50, color = INK, s = 1 }: { x?: number; y?: number; color?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      <circle cx="2" cy="-18" r="5" />
      <path d="M -1 -11 L -6 6 L -14 18 L -9 20 L -1 9 L 4 16 L 6 26 L 11 25 L 9 12 L 5 2 L 8 -4 L 14 2 L 17 -1 L 8 -11 Z" />
    </g>
  )
}
function Bike({ x = 50, y = 52, color = INK, s = 1 }: { x?: number; y?: number; color?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={color} strokeWidth="3.5">
      <circle cx="-14" cy="8" r="9" />
      <circle cx="14" cy="8" r="9" />
      <path d="M -14 8 L -4 -8 L 8 -8 L 14 8 M -4 -8 L 2 8 L 8 -8 M 6 -14 L 10 -14" strokeLinejoin="round" />
      <circle cx="-6" cy="-16" r="3.5" fill={color} stroke="none" />
    </g>
  )
}
function Train({ y = 58 }: { y?: number }) {
  return (
    <g transform={`translate(50 ${y})`} fill={INK}>
      <rect x="-20" y="-10" width="30" height="16" />
      <rect x="6" y="-20" width="12" height="26" />
      <rect x="-16" y="-18" width="6" height="8" />
      <circle cx="-12" cy="9" r="4" />
      <circle cx="0" cy="9" r="4" />
      <circle cx="12" cy="9" r="4" />
    </g>
  )
}

const ARROW_UP = 'M 50 80 L 50 26'

export function LtSignGlyph({ no }: { no: string }) {
  // Signs redrawn from the official KET Annex 1 artwork take precedence over the older drawings below.
  const traced = signGlyphA(no) ?? signGlyphB(no)
  if (traced) return traced
  switch (no) {
    // ---------------- danger warning
    case '101':
      return (
        <Tri>
          <g stroke={INK} strokeWidth="3" fill="none">
            <rect x="30" y="50" width="40" height="22" />
            <path d="M 30 50 L 50 72 L 70 50 M 30 72 L 50 50 L 70 72" />
          </g>
        </Tri>
      )
    case '102':
      return (
        <Tri>
          <Train />
        </Tri>
      )
    case '105':
      return (
        <Tri>
          <Person x={42} y={60} s={0.75} />
          <Person x={60} y={64} s={0.6} />
        </Tri>
      )
    case '106':
      return (
        <Tri>
          <Person x={46} y={60} s={0.75} />
          <path d="M 56 56 L 64 74 M 58 74 L 72 74 L 66 66 Z" stroke={INK} strokeWidth="3" fill={INK} />
        </Tri>
      )
    case '107':
      return (
        <Tri>
          <g stroke={INK} strokeWidth="7" strokeLinecap="round">
            <line x1="38" y1="44" x2="62" y2="74" />
            <line x1="62" y1="44" x2="38" y2="74" />
          </g>
        </Tri>
      )
    case '108':
      return (
        <Tri>
          <line x1="50" y1="40" x2="50" y2="80" stroke={INK} strokeWidth="9" />
          <line x1="32" y1="60" x2="68" y2="60" stroke={INK} strokeWidth="4" />
        </Tri>
      )
    case '109':
    case '110': {
      const dir = no === '109' ? 1 : -1
      return (
        <Tri>
          <line x1="50" y1="40" x2="50" y2="80" stroke={INK} strokeWidth="9" />
          <line x1="50" y1="58" x2={50 + dir * 18} y2="58" stroke={INK} strokeWidth="4" />
        </Tri>
      )
    }
    case '111':
      return (
        <Tri>
          <g transform="translate(50 62)">
            {[0, 120, 240].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <path d="M 0 -14 A 14 14 0 0 0 -12 -7" fill="none" stroke={INK} strokeWidth="4" />
                <polygon points="-15,-9 -8,-12 -10,-3" fill={INK} />
              </g>
            ))}
          </g>
        </Tri>
      )
    case '112':
      return (
        <Tri>
          <rect x="41" y="36" width="18" height="44" rx="4" fill={INK} />
          <circle cx="50" cy="45" r="5" fill="#ef4444" />
          <circle cx="50" cy="58" r="5" fill="#facc15" />
          <circle cx="50" cy="71" r="5" fill="#22c55e" />
        </Tri>
      )
    case '113':
    case '114': {
      const m = no === '113' ? 1 : -1
      return (
        <Tri>
          {/* A thick road band that bends, with no arrowhead (an arrow would read as a mandatory turn). */}
          <path d={`M ${50 - m * 8} 80 L ${50 - m * 8} 62 Q ${50 - m * 8} 44 ${50 + m * 16} 40`} fill="none" stroke={INK} strokeWidth="9" strokeLinecap="butt" />
        </Tri>
      )
    }
    case '115':
    case '116': {
      const m = no === '115' ? 1 : -1
      return (
        <Tri>
          {/* Double bend: a thick S-shaped road band, first bend towards the sign's side, no arrowhead. */}
          <path d={`M ${50 - m * 10} 82 L ${50 - m * 10} 74 Q ${50 - m * 10} 62 ${50 + m * 2} 60 Q ${50 + m * 14} 58 ${50 + m * 10} 48 Q ${50 + m * 6} 40 ${50 - m * 4} 36`} fill="none" stroke={INK} strokeWidth="8" strokeLinecap="butt" />
        </Tri>
      )
    }
    case '117':
    case '118':
      return (
        <Tri>
          <polygon points={no === '117' ? '26,80 74,80 26,52' : '26,80 74,80 74,52'} fill={INK} />
          <text x={no === '117' ? 58 : 42} y="64" textAnchor="middle" fontSize="13" fontWeight="800" fontFamily="Arial, Helvetica, sans-serif" fill={INK}>
            10%
          </text>
        </Tri>
      )
    case '119':
      return (
        <Tri>
          <Car x={50} y={50} s={0.75} />
          <Arrow d="M 38 72 Q 44 64 40 58 M 62 72 Q 56 64 60 58" color={INK} w={3} />
        </Tri>
      )
    case '120':
      return (
        <Tri>
          <path d="M 24 76 L 34 76 Q 40 60 46 76 L 54 76 Q 60 60 66 76 L 76 76" fill="none" stroke={INK} strokeWidth="5" />
        </Tri>
      )
    case '123':
    case '124':
    case '125': {
      const l = no === '125' || no === '123'
      const r = no === '124' || no === '123'
      return (
        <Tri>
          <path d={l ? 'M 36 82 L 36 66 L 44 56 L 44 40' : 'M 38 82 L 38 40'} fill="none" stroke={INK} strokeWidth="6" />
          <path d={r ? 'M 64 82 L 64 66 L 56 56 L 56 40' : 'M 62 82 L 62 40'} fill="none" stroke={INK} strokeWidth="6" />
        </Tri>
      )
    }
    case '126':
      return (
        <Tri>
          {/* Official layout: left arrow points down (oncoming), right arrow points up (your direction). */}
          <Arrow d="M 41 40 L 41 70" color={INK} w={6} />
          <Head x={41} y={76} rot={180} color={INK} s={0.8} />
          <Arrow d="M 59 82 L 59 52" color={INK} w={6} />
          <Head x={59} y={46} rot={0} color={INK} s={0.8} />
        </Tri>
      )
    case '127':
      return (
        <Tri>
          <Person x={50} y={58} s={0.75} />
          <g fill={INK}>
            <rect x="26" y="78" width="8" height="5" />
            <rect x="40" y="78" width="8" height="5" />
            <rect x="54" y="78" width="8" height="5" />
            <rect x="68" y="78" width="8" height="5" />
          </g>
        </Tri>
      )
    case '128':
      return (
        <Tri>
          <Person x={50} y={60} s={0.85} />
        </Tri>
      )
    case '129':
      return (
        <Tri>
          <Bike y={64} s={0.75} />
        </Tri>
      )
    case '131':
      return (
        <Tri>
          <g fill={INK}>
            <ellipse cx="48" cy="64" rx="15" ry="7" />
            <path d="M 36 66 L 34 80 L 38 80 L 40 68 M 56 66 L 58 80 L 62 80 L 60 66 M 60 60 L 66 50 L 70 52 L 64 62 Z" />
          </g>
          <path d="M 66 50 L 62 42 M 68 50 L 72 42 M 63 45 L 59 44" stroke={INK} strokeWidth="2.5" />
        </Tri>
      )
    case '135':
      return (
        <Tri>
          <Car x={50} y={48} s={0.55} />
          <Car x={50} y={62} s={0.65} />
          <Car x={50} y={76} s={0.75} />
        </Tri>
      )
    case '137':
      return (
        <Tri>
          <rect x="45" y="36" width="10" height="30" rx="3" fill={INK} />
          <circle cx="50" cy="75" r="5.5" fill={INK} />
        </Tri>
      )
    case '151':
      return (
        <Tri>
          <path d="M 26 78 L 38 78 Q 50 54 62 78 L 74 78" fill={INK} stroke={INK} strokeWidth="3" />
        </Tri>
      )
    // ---------------- priority
    case '201':
      return (
        <g>
          <rect x="18" y="18" width="64" height="64" transform="rotate(45 50 50)" fill="#fff" stroke={INK} strokeWidth="1.5" />
          <rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" fill="#f5b301" />
        </g>
      )
    case '202':
      return (
        <g>
          <rect x="18" y="18" width="64" height="64" transform="rotate(45 50 50)" fill="#fff" stroke={INK} strokeWidth="1.5" />
          <rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" fill="#f5b301" opacity="0.55" />
          <g stroke={INK} strokeWidth="3">
            <line x1="30" y1="76" x2="76" y2="30" />
            <line x1="24" y1="70" x2="70" y2="24" />
            <line x1="36" y1="82" x2="82" y2="36" />
          </g>
        </g>
      )
    case '203':
      return <polygon points="6,14 94,14 50,92" fill="#fff" stroke={RED} strokeWidth="9" strokeLinejoin="round" />
    case '204':
      return (
        <g>
          <polygon points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30" fill={RED} stroke="#fff" strokeWidth="4" />
          <Num v="STOP" size={27} color="#fff" y={52} />
        </g>
      )
    // ---------------- prohibitory
    case '301':
      return (
        <g>
          <circle cx="50" cy="50" r="46" fill={RED} />
          <rect x="18" y="41" width="64" height="18" fill="#fff" />
        </g>
      )
    case '302':
      return <Ring />
    case '303':
      return (
        <Ring>
          <Car />
        </Ring>
      )
    case '304':
      return (
        <Ring>
          <Truck />
        </Ring>
      )
    case '309':
      return (
        <Ring>
          <Bike />
        </Ring>
      )
    case '310':
      return (
        <Ring>
          <Person x={50} y={54} />
        </Ring>
      )
    case '314':
      return (
        <Ring>
          <Num v="7t" size={34} />
        </Ring>
      )
    case '316':
      return (
        <Ring>
          <Num v="3.5" size={26} />
          <polygon points="50,16 42,26 58,26" fill={INK} />
          <polygon points="50,84 42,74 58,74" fill={INK} />
        </Ring>
      )
    case '322':
    case '323': {
      const m = no === '322' ? 1 : -1
      return (
        <Ring>
          <Arrow d={`M 50 78 L 50 50 Q 50 40 ${50 + m * 12} 40`} color={INK} w={8} />
          <Head x={50 + m * 20} y={40} rot={m * 90} color={INK} />
          <Slash />
        </Ring>
      )
    }
    case '324':
      return (
        <Ring>
          <Arrow d="M 60 78 L 60 42 Q 60 28 48 28 Q 38 28 38 42 L 38 56" color={INK} w={7} />
          <Head x={38} y={62} rot={180} color={INK} />
          <Slash />
        </Ring>
      )
    case '325':
      return (
        <Ring>
          <Car x={34} y={48} color={RED} s={0.7} />
          <Car x={66} y={48} s={0.7} />
        </Ring>
      )
    case '326':
      return (
        <EndOf>
          <Car x={34} y={48} color="#444" s={0.7} />
          <Car x={66} y={48} color="#444" s={0.7} />
        </EndOf>
      )
    case '329':
      return (
        <Ring>
          <Num v="50" size={40} />
        </Ring>
      )
    case '330':
      return (
        <EndOf>
          <Num v="50" size={40} color="#444" />
        </EndOf>
      )
    case '331':
      return (
        <Ring>
          <path d="M 30 44 L 42 44 L 62 32 L 62 68 L 42 56 L 30 56 Z" fill={INK} />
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
    case '335':
      return (
        <Ring fill={BLUE}>
          <Slash />
          <g stroke="#fff" strokeWidth="5">
            {no === '334' ? <line x1="50" y1="30" x2="50" y2="44" /> : (
              <>
                <line x1="45" y1="30" x2="45" y2="44" />
                <line x1="55" y1="30" x2="55" y2="44" />
              </>
            )}
          </g>
        </Ring>
      )
    case '336':
      return <EndOf />
    // ---------------- directional (mandatory)
    case '401':
      return (
        <Blue>
          <Arrow d={ARROW_UP} />
          <Head x={50} y={22} rot={0} />
        </Blue>
      )
    case '402':
    case '403': {
      const m = no === '402' ? 1 : -1
      return (
        <Blue>
          {/* Official: one horizontal arrow (a turning arrow would read as 404/405). */}
          <Arrow d={`M ${50 - m * 30} 50 L ${50 + m * 18} 50`} />
          <Head x={50 + m * 26} y={50} rot={m * 90} />
        </Blue>
      )
    }
    case '404':
    case '405': {
      const m = no === '404' ? 1 : -1
      return (
        <Blue>
          <Arrow d="M 50 82 L 50 28" w={8} />
          <Head x={50} y={22} rot={0} />
          <Arrow d={`M 50 62 Q 50 52 ${50 + m * 14} 52`} w={8} />
          <Head x={50 + m * 22} y={52} rot={m * 90} />
        </Blue>
      )
    }
    case '406':
      return (
        <Blue>
          <Arrow d="M 50 82 L 50 50 Q 50 42 40 42 L 34 42 M 50 50 Q 50 42 60 42 L 66 42" w={8} />
          <Head x={26} y={42} rot={-90} />
          <Head x={74} y={42} rot={90} />
        </Blue>
      )
    case '407':
    case '408': {
      const m = no === '407' ? 1 : -1
      return (
        <Blue>
          <Arrow d={`M ${50 - m * 18} 26 L ${50 + m * 10} 62`} />
          <Head x={50 + m * 16} y={70} rot={m * 141} />
        </Blue>
      )
    }
    case '409':
      return (
        <Blue>
          <Arrow d="M 50 24 L 50 42 M 50 42 L 30 66 M 50 42 L 70 66" w={8} />
          <Head x={26} y={72} rot={-140} />
          <Head x={74} y={72} rot={140} />
        </Blue>
      )
    case '410':
      return (
        <Blue>
          {[0, 120, 240].map((a) => (
            <g key={a} transform={`rotate(${a} 50 50)`}>
              <path d="M 50 20 A 30 30 0 0 0 26 33" fill="none" stroke="#fff" strokeWidth="7" />
              <polygon points="18,30 32,26 30,42" fill="#fff" />
            </g>
          ))}
        </Blue>
      )
    case '411':
      return (
        <Blue>
          <Bike color="#fff" />
        </Blue>
      )
    case '412':
      return (
        <Blue>
          <Person x={50} y={54} color="#fff" />
        </Blue>
      )
    case '414':
      return (
        <Blue>
          <Num v="30" size={40} color="#fff" />
        </Blue>
      )
    case '415':
      return (
        <Blue>
          <Num v="30" size={40} color="#fff" />
          {/* Official: the red bar runs bottom-left to top-right. */}
          <Slash flip />
        </Blue>
      )
    // ---------------- special regulation / information
    case '503':
      return (
        <BlueSq>
          {/* Official: a big white arrow straight on the blue field. */}
          <Arrow d="M 50 84 L 50 30" w={12} />
          <Head x={50} y={22} rot={0} s={1.5} />
        </BlueSq>
      )
    case '505':
      // Official: a horizontal blue plate with a white side arrow.
      return (
        <g>
          <rect x="3" y="26" width="94" height="48" rx="5" fill={BLUE} />
          <Arrow d="M 16 50 L 72 50" w={10} />
          <Head x={80} y={50} rot={90} s={1.3} />
        </g>
      )
    case '527':
      return (
        <BlueSq>
          <Arrow d="M 62 82 L 62 44 Q 62 28 48 28 Q 36 28 36 44 L 36 60" />
          <Head x={36} y={67} rot={180} />
        </BlueSq>
      )
    case '528':
      return (
        <BlueSq>
          <Num v="P" size={64} color="#fff" y={52} />
        </BlueSq>
      )
    case '529':
      return (
        <BlueSq>
          <Num v="P" size={48} color="#fff" y={38} />
          <Num v="2 h" size={20} color="#fff" y={76} />
        </BlueSq>
      )
    case '533':
      return (
        <BlueSq>
          <polygon points="50,12 90,86 10,86" fill="#fff" />
          <Person x={52} y={58} s={0.8} />
          <g fill={INK}>
            <rect x="24" y="78" width="8" height="5" />
            <rect x="38" y="78" width="8" height="5" />
            <rect x="66" y="78" width="8" height="5" />
          </g>
        </BlueSq>
      )
    case '539':
      return (
        <BlueSq>
          <Num v="60" size={44} color="#fff" />
        </BlueSq>
      )
    case '546':
      return (
        <BlueSq>
          <path d="M 18 84 L 18 48 Q 18 18 50 18 Q 82 18 82 48 L 82 84 Z" fill="#fff" />
          <path d="M 32 84 L 32 52 Q 32 32 50 32 Q 68 32 68 52 L 68 84 Z" fill={INK} />
        </BlueSq>
      )
    case '550':
    case '551':
      return (
        <g>
          <rect x="3" y="22" width="94" height="56" rx="4" fill="#fff" stroke={INK} strokeWidth="3" />
          <path d="M 12 60 L 12 46 L 18 40 L 24 46 L 24 36 L 30 30 L 36 36 L 36 48 L 44 48 L 44 40 L 52 34 L 60 40 L 60 50 L 66 50 L 66 42 L 72 38 L 78 42 L 78 52 L 88 52 L 88 60 Z" fill={no === '550' ? INK : '#6b7280'} />
          <text x="50" y="70" textAnchor="middle" fontSize="11" fontWeight="800" fontFamily="Arial, Helvetica, sans-serif" fill={no === '550' ? INK : '#6b7280'}>
            VILNIUS
          </text>
          {no === '551' && <line x1="8" y1="74" x2="92" y2="26" stroke={RED} strokeWidth="6" />}
        </g>
      )
    case '552':
    case '553':
      return (
        <g>
          {/* Official: white figures on a blue field (house, adult, child with a ball, car). */}
          <rect x="2" y="12" width="96" height="76" rx="6" fill={BLUE} />
          <path d="M 10 50 L 24 38 L 38 50 L 38 66 L 10 66 Z" fill="#fff" />
          <Person x={52} y={54} s={0.55} color="#fff" />
          <Person x={64} y={60} s={0.4} color="#fff" />
          <circle cx="72" cy="68" r="2.6" fill="#fff" />
          <Car x={78} y={74} s={0.5} color="#fff" />
          {no === '553' && <line x1="10" y1="80" x2="90" y2="20" stroke={RED} strokeWidth="6" />}
        </g>
      )
    default:
      return <circle cx="50" cy="50" r="40" fill="#6b7280" />
  }
}
