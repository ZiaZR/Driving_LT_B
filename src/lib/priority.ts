/**
 * Junction priority engine (right-hand traffic, Lithuanian KET).
 *
 * Given a junction (arms, optional priority road, optional tram axis) and the vehicles
 * waiting at it, `solve` works out who gives way to whom and the order in which the
 * vehicles pass. Vehicles in the same stage do not conflict and may move together.
 *
 * Rules, applied to every pair of vehicles whose paths conflict, in this order:
 *   1. Emergency vehicles with blue lights and siren go first.
 *   2. Vehicles on the priority road go before vehicles on secondary roads.
 *   3. Among vehicles on roads of the same rank, a tram goes before trackless vehicles.
 *   4. A vehicle turning left gives way to oncoming vehicles going straight or right.
 *   5. Otherwise the right-hand rule: give way to the vehicle approaching from your right.
 * A cycle of "gives way to" (e.g. four cars on an equal crossroads) is a deadlock with no
 * rule-based answer; `solve` returns null and the generator never produces one.
 *
 * Paths are compared with conflict tables instead of geometry so the logic stays
 * auditable. Two opposing left turns pass in front of each other and do not conflict.
 */
import type { Approach, Scene, SceneVehicle } from '../content'

export type Turn = 'straight' | 'left' | 'right'
export type Axis = 'NS' | 'EW'

export interface PVehicle {
  label: string
  from: Approach
  move: Turn
  kind?: 'car' | 'tram'
  emergency?: boolean
}

export interface PJunction {
  arms: Approach[]
  /** The two arms forming the priority road (straight or bending). Omit for an equal junction. */
  main?: Approach[]
  tram?: Axis
  vehicles: PVehicle[]
}

export type Rule = 'emergency' | 'main-road' | 'tram' | 'left-turn' | 'right-hand'

export interface YieldReason {
  yielder: string
  to: string
  rule: Rule
}

export interface Solution {
  /** Labels grouped by passing order; each inner array moves together. */
  stages: string[][]
  reasons: YieldReason[]
}

export const RIGHT_OF: Record<Approach, Approach> = { S: 'E', E: 'N', N: 'W', W: 'S' }
export const LEFT_OF: Record<Approach, Approach> = { S: 'W', W: 'N', N: 'E', E: 'S' }
export const OPPOSITE: Record<Approach, Approach> = { S: 'N', N: 'S', E: 'W', W: 'E' }

export function exitArm(from: Approach, move: Turn): Approach {
  return move === 'straight' ? OPPOSITE[from] : move === 'right' ? RIGHT_OF[from] : LEFT_OF[from]
}

// conflict when the other vehicle approaches from the RIGHT: [myMove][theirMove]
const CONFLICT_RIGHT: Record<Turn, Record<Turn, boolean>> = {
  straight: { straight: true, left: true, right: true },
  left: { straight: true, left: true, right: false },
  right: { straight: false, left: false, right: false },
}
// conflict with an ONCOMING vehicle: [myMove][theirMove] (symmetric)
const CONFLICT_OPPOSITE: Record<Turn, Record<Turn, boolean>> = {
  straight: { straight: false, left: true, right: false },
  left: { straight: true, left: false, right: true },
  right: { straight: false, left: true, right: false },
}

export function conflicts(a: PVehicle, b: PVehicle): boolean {
  if (a.from === b.from) return false
  if (b.from === RIGHT_OF[a.from]) return CONFLICT_RIGHT[a.move][b.move]
  if (b.from === LEFT_OF[a.from]) return CONFLICT_RIGHT[b.move][a.move]
  return CONFLICT_OPPOSITE[a.move][b.move]
}

/** For two conflicting vehicles, returns who gives way and why. */
export function whoYields(a: PVehicle, b: PVehicle, main?: Approach[]): YieldReason {
  const r = (yielder: PVehicle, to: PVehicle, rule: Rule): YieldReason => ({ yielder: yielder.label, to: to.label, rule })
  if (!!a.emergency !== !!b.emergency) return a.emergency ? r(b, a, 'emergency') : r(a, b, 'emergency')
  if (main?.length) {
    const am = main.includes(a.from)
    const bm = main.includes(b.from)
    if (am !== bm) return am ? r(b, a, 'main-road') : r(a, b, 'main-road')
  }
  const at = a.kind === 'tram'
  const bt = b.kind === 'tram'
  if (at !== bt) return at ? r(b, a, 'tram') : r(a, b, 'tram')
  if (b.from === OPPOSITE[a.from]) {
    if (a.move === 'left' && b.move !== 'left') return r(a, b, 'left-turn')
    if (b.move === 'left' && a.move !== 'left') return r(b, a, 'left-turn')
  }
  // right-hand rule: whoever has the other on its right gives way
  return b.from === RIGHT_OF[a.from] ? r(a, b, 'right-hand') : r(b, a, 'right-hand')
}

export function solve(j: PJunction): Solution | null {
  const vs = j.vehicles
  const reasons: YieldReason[] = []
  for (let i = 0; i < vs.length; i++)
    for (let k = i + 1; k < vs.length; k++) if (conflicts(vs[i], vs[k])) reasons.push(whoYields(vs[i], vs[k], j.main))

  const stages: string[][] = []
  const done = new Set<string>()
  while (done.size < vs.length) {
    const free = vs.filter((v) => !done.has(v.label) && reasons.every((x) => x.yielder !== v.label || done.has(x.to))).map((v) => v.label)
    if (!free.length) return null // deadlock
    stages.push(free)
    free.forEach((l) => done.add(l))
  }
  return { stages, reasons }
}

/** True if `sequence` passes the vehicles in an order the solution allows. */
export function isValidOrder(sequence: string[], stages: string[][]): boolean {
  const stageOf = new Map<string, number>()
  stages.forEach((s, i) => s.forEach((l) => stageOf.set(l, i)))
  if (sequence.length !== stageOf.size || new Set(sequence).size !== sequence.length) return false
  let last = -1
  for (const l of sequence) {
    const s = stageOf.get(l)
    if (s === undefined || s < last) return false
    last = s
  }
  return true
}

const RULE_TEXT: Record<Rule, (y: string, t: string) => string> = {
  emergency: (y, t) => `${y} gives way to ${t}: an emergency vehicle with blue lights and siren always goes first.`,
  'main-road': (y, t) => `${y} gives way to ${t}: ${t} is on the priority road, ${y} is on a secondary road.`,
  tram: (y, t) => `${y} gives way to the tram ${t}: on roads of equal rank a tram goes before trackless vehicles, whatever its direction.`,
  'left-turn': (y, t) => `${y} gives way to ${t}: a vehicle turning left gives way to oncoming traffic going straight or right.`,
  'right-hand': (y, t) => `${y} gives way to ${t}: ${t} approaches from ${y}'s right (right-hand rule).`,
}

export function explain(sol: Solution): string[] {
  const lines = sol.reasons.map((r) => RULE_TEXT[r.rule](r.yielder, r.to))
  for (const s of sol.stages) if (s.length > 1) lines.push(`${s.join(' and ')} can move at the same time — their paths do not cross.`)
  return lines
}

/* ------------------------------------------------------------------ */
/*  Scene conversion                                                   */
/* ------------------------------------------------------------------ */

type JunctionScene = Extract<Scene, { type: 'junction' }>

/** Builds an engine junction from a content scene; vehicles marked `stop` are ignored. */
export function junctionFromScene(scene: JunctionScene): PJunction {
  return {
    arms: scene.arms ?? ['N', 'E', 'S', 'W'],
    main: scene.main,
    tram: scene.tram,
    vehicles: (scene.vehicles ?? [])
      .filter((v) => v.move && v.move !== 'stop')
      .map((v) => ({ label: v.label, from: v.from, move: v.move as Turn, kind: v.kind, emergency: v.emergency })),
  }
}

const COLORS = ['#f59e0b', '#a855f7', '#10b981', '#f43f5e']

export function sceneFromJunction(j: PJunction, youLabel?: string): JunctionScene {
  const signs: Partial<Record<Approach, 'priority' | 'giveway' | 'crossroads'>> = {}
  for (const a of j.arms) signs[a] = j.main?.length ? (j.main.includes(a) ? 'priority' : 'giveway') : 'crossroads'
  let c = 0
  const vehicles: SceneVehicle[] = j.vehicles.map((v) => ({
    label: v.label,
    from: v.from,
    move: v.move,
    kind: v.kind,
    emergency: v.emergency,
    you: v.label === youLabel || undefined,
    color: v.kind === 'tram' || v.label === youLabel ? undefined : v.emergency ? '#f8fafc' : COLORS[c++ % COLORS.length],
  }))
  return { type: 'junction', arms: j.arms, main: j.main, tram: j.tram, signs, vehicles }
}

/* ------------------------------------------------------------------ */
/*  Generator                                                          */
/* ------------------------------------------------------------------ */

export type Difficulty = 'easy' | 'medium' | 'hard'

export interface Puzzle {
  junction: PJunction
  solution: Solution
  scene: JunctionScene
  difficulty: Difficulty
}

const ALL: Approach[] = ['N', 'E', 'S', 'W']
const pick = <T,>(arr: readonly T[], rnd: () => number): T => arr[Math.floor(rnd() * arr.length)]

/** Generates a solvable puzzle with at least two passing stages. */
export function generatePuzzle(difficulty: Difficulty = 'medium', rnd: () => number = Math.random): Puzzle {
  for (let attempt = 0; attempt < 500; attempt++) {
    const tJunction = difficulty !== 'easy' && rnd() < 0.3
    const arms = tJunction ? ALL.filter((a) => a !== pick(ALL, rnd)) : [...ALL]
    const opposite = arms.filter((a) => arms.includes(OPPOSITE[a]))

    // control: equal, straight priority road or bending priority road
    const roll = rnd()
    let main: Approach[] | undefined
    if (roll < (difficulty === 'easy' ? 0.5 : 0.35)) main = undefined
    else if (roll < 0.7 || difficulty === 'easy') {
      const a = pick(opposite.length ? opposite : arms, rnd)
      main = arms.includes(OPPOSITE[a]) ? [a, OPPOSITE[a]] : undefined
    } else {
      const a = pick(arms, rnd)
      const b = rnd() < 0.5 ? RIGHT_OF[a] : LEFT_OF[a]
      main = arms.includes(b) ? [a, b] : undefined
    }

    const tram: Axis | undefined =
      difficulty === 'hard' && rnd() < 0.35 ? (arms.includes('N') && arms.includes('S') ? 'NS' : arms.includes('E') && arms.includes('W') ? 'EW' : undefined) : undefined

    const n = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 3 : 3 + (rnd() < 0.5 ? 1 : 0)
    const fromArms = [...arms].sort(() => rnd() - 0.5).slice(0, Math.min(n, arms.length))
    const labels = ['A', 'B', 'C', 'D'].sort(() => rnd() - 0.5)
    let tramUsed = false
    const vehicles: PVehicle[] = fromArms.map((from, i) => {
      const onTramAxis = tram && (tram === 'NS' ? from === 'N' || from === 'S' : from === 'E' || from === 'W')
      if (onTramAxis && !tramUsed && rnd() < 0.7) {
        tramUsed = true
        return { label: labels[i], from, move: 'straight', kind: 'tram' }
      }
      const moves = (['straight', 'left', 'right'] as Turn[]).filter((m) => arms.includes(exitArm(from, m)))
      return { label: labels[i], from, move: pick(moves, rnd), kind: 'car' }
    })
    if (difficulty === 'hard' && !tramUsed && rnd() < 0.2) vehicles[vehicles.length - 1].emergency = true

    const junction: PJunction = { arms, main, tram: tramUsed ? tram : undefined, vehicles: vehicles.sort((a, b) => a.label.localeCompare(b.label)) }
    const solution = solve(junction)
    if (!solution || solution.stages.length < 2) continue
    if (difficulty !== 'easy' && solution.reasons.length < 2) continue
    return { junction, solution, scene: sceneFromJunction(junction), difficulty }
  }
  throw new Error('could not generate a puzzle')
}
