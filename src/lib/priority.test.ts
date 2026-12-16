import { describe, expect, it } from 'vitest'
import { QUESTION_BY_ID } from '../content'
import { conflicts, explain, generatePuzzle, isValidOrder, junctionFromScene, solve, type Difficulty, type PJunction } from './priority'
import { seeded } from './testUtils'

const stagesFor = (id: string) => {
  const scene = QUESTION_BY_ID[id].scene
  if (scene?.type !== 'junction') throw new Error(`${id} has no junction scene`)
  return solve(junctionFromScene(scene))?.stages
}

describe('priority engine agrees with the hand-written questions', () => {
  it('P4-01 right-hand rule: B, A, C', () => expect(stagesFor('P4-01')).toEqual([['B'], ['A'], ['C']]))
  it('P4-02 left turn gives way to oncoming: B, A', () => expect(stagesFor('P4-02')).toEqual([['B'], ['A']]))
  it('P4-03 tram first on equal roads: T, A', () => expect(stagesFor('P4-03')).toEqual([['T'], ['A']]))
  it('P4-04 bending priority road: A, B, C', () => expect(stagesFor('P4-04')).toEqual([['A'], ['B'], ['C']]))
})

describe('rules', () => {
  const j = (vehicles: PJunction['vehicles'], extra: Partial<PJunction> = {}): PJunction => ({ arms: ['N', 'E', 'S', 'W'], vehicles, ...extra })

  it('conflicts are symmetric', () => {
    const moves = ['straight', 'left', 'right'] as const
    const froms = ['N', 'E', 'S', 'W'] as const
    for (const af of froms)
      for (const bf of froms)
        for (const am of moves)
          for (const bm of moves) {
            if (af === bf) continue
            const a = { label: 'a', from: af, move: am }
            const b = { label: 'b', from: bf, move: bm }
            expect(conflicts(a, b)).toBe(conflicts(b, a))
          }
  })

  it('opposite straight and right turns do not conflict and move together', () => {
    const s = solve(j([{ label: 'A', from: 'S', move: 'straight' }, { label: 'B', from: 'N', move: 'right' }]))
    expect(s?.stages).toEqual([['A', 'B']])
  })

  it('opposing left turns pass in front of each other', () => {
    expect(solve(j([{ label: 'A', from: 'S', move: 'left' }, { label: 'B', from: 'N', move: 'left' }]))?.stages).toEqual([['A', 'B']])
  })

  it('a right turn merging into the same exit gives way to traffic from the right', () => {
    // A turns right into the east arm; B comes from the west going straight into the same lane.
    const s = solve(j([{ label: 'A', from: 'S', move: 'right' }, { label: 'B', from: 'W', move: 'straight' }]))
    expect(s?.stages).toEqual([['A'], ['B']])
  })

  it('the priority road beats the right-hand rule', () => {
    const s = solve(j([{ label: 'A', from: 'S', move: 'straight' }, { label: 'B', from: 'E', move: 'straight' }], { main: ['S', 'N'] }))
    expect(s?.stages).toEqual([['A'], ['B']])
    expect(s?.reasons[0].rule).toBe('main-road')
  })

  it('a tram on a secondary road still gives way to the priority road', () => {
    const s = solve(j([{ label: 'A', from: 'S', move: 'straight' }, { label: 'T', from: 'W', move: 'straight', kind: 'tram' }], { main: ['S', 'N'], tram: 'EW' }))
    expect(s?.stages).toEqual([['A'], ['T']])
  })

  it('an emergency vehicle goes first even from a secondary road', () => {
    const s = solve(
      j([{ label: 'A', from: 'S', move: 'straight' }, { label: 'E', from: 'W', move: 'straight', emergency: true }], { main: ['S', 'N'] }),
    )
    expect(s?.stages).toEqual([['E'], ['A']])
  })

  it('four cars on an equal crossroads are a deadlock', () => {
    const cars = (['N', 'E', 'S', 'W'] as const).map((from, i) => ({ label: 'ABCD'[i], from, move: 'straight' as const }))
    expect(solve(j(cars))).toBeNull()
  })

  it('validates tap order against stages, allowing any order within a stage', () => {
    const stages = [['B'], ['A', 'C'], ['D']]
    expect(isValidOrder(['B', 'A', 'C', 'D'], stages)).toBe(true)
    expect(isValidOrder(['B', 'C', 'A', 'D'], stages)).toBe(true)
    expect(isValidOrder(['A', 'B', 'C', 'D'], stages)).toBe(false)
    expect(isValidOrder(['B', 'A', 'C'], stages)).toBe(false)
    expect(isValidOrder(['B', 'A', 'A', 'D'], stages)).toBe(false)
  })
})

describe('generator', () => {
  it.each(['easy', 'medium', 'hard'] as Difficulty[])('produces valid, explained %s puzzles', (d) => {
    const rnd = seeded(7)
    for (let i = 0; i < 200; i++) {
      const p = generatePuzzle(d, rnd)
      expect(p.solution.stages.length).toBeGreaterThanOrEqual(2)
      expect(solve(p.junction)).toEqual(p.solution)
      expect(explain(p.solution).length).toBeGreaterThan(0)
      for (const v of p.junction.vehicles) {
        expect(p.junction.arms).toContain(v.from)
        if (v.kind === 'tram') expect(v.move).toBe('straight')
      }
      expect(new Set(p.junction.vehicles.map((v) => v.from)).size).toBe(p.junction.vehicles.length)
    }
  })
})

describe('tap-the-order questions match the engine', () => {
  it.each(['P4-06', 'P4-07', 'P4-08'])('%s', (id) => {
    const q = QUESTION_BY_ID[id]
    if (q.type !== 'order' || q.scene.type !== 'junction') throw new Error(`${id} is not an order question`)
    expect(solve(junctionFromScene(q.scene))?.stages).toEqual(q.answer)
  })
})
