/**
 * Hazard perception clips (top-down, animated SVG).
 *
 * World coordinates: x across the road (carriageway 120–280, our lane centre 240,
 * parking strip 280–320); y runs forward along the road. The ego car sits at a fixed
 * screen position and the world scrolls past it according to `ego` keyframes.
 * Actors are visible from their first keyframe. Times are in milliseconds.
 */

export interface Keyframe {
  t: number
  x: number
  y: number
  /** Heading in degrees, 0 = driving forward (up the screen). */
  rot?: number
  /** Door opening 0–1 (kind 'door-car'). */
  open?: number
}

export type ActorKind = 'car' | 'door-car' | 'child' | 'pedestrian' | 'ball' | 'cyclist' | 'bus' | 'pothole'

export interface Actor {
  id: string
  kind: ActorKind
  color?: string
  /** Shows someone sitting in a parked car — an early clue. */
  occupied?: boolean
  /** The actor that forms the hazard; outlined in the debrief replay. */
  hazard?: boolean
  keyframes: Keyframe[]
}

export interface HazardClip {
  id: string
  title: string
  setting: string
  durationMs: number
  /** Scoring window: clicking in the first fifth scores 5, the last fifth 1. */
  window: { start: number; end: number }
  ego: { t: number; y: number }[]
  road: { parking?: boolean; crossingY?: number; sideRoadY?: number }
  actors: Actor[]
  clue: string
  debrief: string
}

const parked = (ys: number[], colors = ['#64748b', '#78716c', '#475569', '#94a3b8', '#57534e']): Actor[] =>
  ys.map((y, i) => ({ id: `p${i}`, kind: 'car', color: colors[i % colors.length], keyframes: [{ t: 0, x: 300, y }] }))

export const HAZARD_CLIPS: HazardClip[] = [
  {
    id: 'HP-01',
    title: 'Ball between parked cars',
    setting: 'Residential street, cars parked on the right',
    durationMs: 10_000,
    window: { start: 4000, end: 6500 },
    ego: [
      { t: 0, y: 0 },
      { t: 6000, y: 345 },
      { t: 7300, y: 372 },
      { t: 10_000, y: 372 },
    ],
    road: { parking: true },
    actors: [
      ...parked([200, 255, 310, 365, 475, 530, 585, 640]),
      {
        id: 'ball',
        kind: 'ball',
        keyframes: [
          { t: 4000, x: 322, y: 420 },
          { t: 5200, x: 230, y: 425 },
          { t: 6500, x: 150, y: 430 },
          { t: 7500, x: 110, y: 432 },
        ],
      },
      {
        id: 'child',
        kind: 'child',
        hazard: true,
        keyframes: [
          { t: 5000, x: 335, y: 418, rot: 270 },
          { t: 6500, x: 262, y: 420, rot: 270 },
          { t: 8000, x: 232, y: 420, rot: 270 },
          { t: 10_000, x: 232, y: 420, rot: 270 },
        ],
      },
    ],
    clue: 'A ball appears from a gap between parked cars.',
    debrief:
      'The hazard starts when the ball rolls out: a child is very likely to follow it, hidden by the parked cars. Clicking when the child appears is already late. Slow down as soon as you see the ball.',
  },
  {
    id: 'HP-02',
    title: 'Opening car door',
    setting: 'Town street, line of parked cars',
    durationMs: 9000,
    window: { start: 4500, end: 6500 },
    ego: [
      { t: 0, y: 0 },
      { t: 5500, y: 330 },
      { t: 7000, y: 390 },
      { t: 9000, y: 400 },
    ],
    road: { parking: true },
    actors: [
      ...parked([250, 305, 360, 415, 525, 580]),
      {
        id: 'door',
        kind: 'door-car',
        color: '#1e40af',
        occupied: true,
        hazard: true,
        keyframes: [
          { t: 0, x: 300, y: 470, open: 0 },
          { t: 4500, x: 300, y: 470, open: 0 },
          { t: 5300, x: 300, y: 470, open: 1 },
          { t: 9000, x: 300, y: 470, open: 1 },
        ],
      },
    ],
    clue: 'Someone is sitting in the blue parked car.',
    debrief:
      'A person inside a parked car is an early warning that a door may open. The hazard develops as the door starts to swing out into your lane. Leave a door-width of space when passing parked cars.',
  },
  {
    id: 'HP-03',
    title: 'Car edging out of a side road',
    setting: 'Main road with a side road on the right',
    durationMs: 10_000,
    window: { start: 4000, end: 6500 },
    ego: [
      { t: 0, y: 0 },
      { t: 5000, y: 300 },
      { t: 6500, y: 370 },
      { t: 8500, y: 420 },
      { t: 10_000, y: 500 },
    ],
    road: { sideRoadY: 520 },
    actors: [
      {
        id: 'x',
        kind: 'car',
        color: '#dc2626',
        hazard: true,
        keyframes: [
          { t: 0, x: 380, y: 515, rot: 270 },
          { t: 3000, x: 330, y: 515, rot: 270 },
          { t: 4500, x: 305, y: 515, rot: 270 },
          { t: 5500, x: 292, y: 515, rot: 285 },
          { t: 6500, x: 258, y: 520, rot: 330 },
          { t: 7500, x: 240, y: 560, rot: 0 },
          { t: 10_000, x: 240, y: 700, rot: 0 },
        ],
      },
    ],
    clue: 'A car keeps creeping forward at the give-way line instead of stopping.',
    debrief:
      'A vehicle that keeps edging forward at a junction may pull out. The hazard develops when it creeps past the give-way line. Ease off and be ready to brake rather than relying on your priority.',
  },
  {
    id: 'HP-04',
    title: 'Pedestrian in front of a stopped bus',
    setting: 'Bus stop just before a zebra crossing',
    durationMs: 10_000,
    window: { start: 4300, end: 6800 },
    ego: [
      { t: 0, y: 0 },
      { t: 5000, y: 300 },
      { t: 6500, y: 380 },
      { t: 7500, y: 405 },
      { t: 10_000, y: 405 },
    ],
    road: { crossingY: 585, parking: true },
    actors: [
      { id: 'bus', kind: 'bus', color: '#0f766e', keyframes: [{ t: 0, x: 300, y: 505 }] },
      {
        id: 'ped',
        kind: 'pedestrian',
        hazard: true,
        keyframes: [
          { t: 3500, x: 345, y: 585, rot: 270 },
          { t: 4800, x: 300, y: 585, rot: 270 },
          { t: 6500, x: 240, y: 585, rot: 270 },
          { t: 8000, x: 170, y: 585, rot: 270 },
          { t: 9500, x: 105, y: 585, rot: 270 },
        ],
      },
    ],
    clue: 'A bus is stopped right before a pedestrian crossing.',
    debrief:
      'A stopped bus hides people crossing in front of it. The hazard develops as the pedestrian steps past the front of the bus onto the crossing. Approach slowly enough to stop for someone you cannot yet see.',
  },
  {
    id: 'HP-05',
    title: 'Cyclist swerving round a pothole',
    setting: 'Two-lane road, cyclist ahead in your lane',
    durationMs: 10_000,
    window: { start: 4000, end: 6000 },
    ego: [
      { t: 0, y: 0 },
      { t: 4500, y: 200 },
      { t: 5500, y: 255 },
      { t: 7000, y: 300 },
      { t: 10_000, y: 400 },
    ],
    road: {},
    actors: [
      { id: 'hole', kind: 'pothole', keyframes: [{ t: 0, x: 268, y: 420 }] },
      {
        id: 'bike',
        kind: 'cyclist',
        hazard: true,
        keyframes: [
          { t: 0, x: 268, y: 200 },
          { t: 4500, x: 268, y: 357, rot: 0 },
          { t: 5500, x: 243, y: 392, rot: -25 },
          { t: 6500, x: 248, y: 427, rot: 10 },
          { t: 8000, x: 268, y: 480, rot: 0 },
          { t: 10_000, x: 268, y: 550, rot: 0 },
        ],
      },
    ],
    clue: 'There is a pothole ahead of the cyclist.',
    debrief:
      'A cyclist will move out to avoid a pothole, drain or parked car. The hazard develops as the cyclist approaches the pothole and starts to pull out. Hang back and leave plenty of room.',
  },
]

/** Scores a click time against the window: 5 for the first fifth down to 1 for the last fifth, else 0. */
export function scoreClick(t: number, window: { start: number; end: number }): number {
  if (t < window.start || t > window.end) return 0
  const fifth = (window.end - window.start) / 5
  return Math.max(1, 5 - Math.floor((t - window.start) / fifth))
}

/** Clicking in a rhythm to game the scoring earns nothing, as in the real UK test. */
export function isPatternClicking(clicks: number[]): boolean {
  if (clicks.length > 10) return true
  const sorted = [...clicks].sort((a, b) => a - b)
  for (let i = 0; i + 5 < sorted.length; i++) if (sorted[i + 5] - sorted[i] < 2500) return true
  return false
}

export function scoreClip(clicks: number[], window: { start: number; end: number }): { score: number; cheating: boolean; hit?: number } {
  if (isPatternClicking(clicks)) return { score: 0, cheating: true }
  const hit = [...clicks].sort((a, b) => a - b).find((t) => t >= window.start && t <= window.end)
  return { score: hit === undefined ? 0 : scoreClick(hit, window), cheating: false, hit }
}

/** Linear interpolation between keyframes; null before the first keyframe. */
export function sample(kfs: Keyframe[], t: number): Keyframe | null {
  if (!kfs.length || t < kfs[0].t) return null
  if (t >= kfs[kfs.length - 1].t) return kfs[kfs.length - 1]
  const i = kfs.findIndex((k) => k.t > t) - 1
  const a = kfs[i]
  const b = kfs[i + 1]
  const f = (t - a.t) / (b.t - a.t)
  const lerp = (u?: number, v?: number) => (u ?? 0) + ((v ?? u ?? 0) - (u ?? 0)) * f
  return { t, x: lerp(a.x, b.x), y: lerp(a.y, b.y), rot: lerp(a.rot, b.rot), open: lerp(a.open, b.open) }
}

export function egoY(clip: HazardClip, t: number): number {
  return sample(
    clip.ego.map((e) => ({ t: e.t, x: 0, y: e.y })),
    t,
  )?.y ?? 0
}
