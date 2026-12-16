import { describe, expect, it } from 'vitest'
import { dueForecast, dueIds, formatInterval, gradeForAnswer, isDue, mastery, previewIntervals, retrievability, review } from './srs'

const t0 = new Date('2026-03-01T10:00:00Z')
const at = (mins: number) => new Date(t0.getTime() + mins * 60_000)
const DAY = 24 * 60

describe('srs', () => {
  it('maps answers to grades', () => {
    expect(gradeForAnswer(false)).toBe('again')
    expect(gradeForAnswer(false, true)).toBe('again')
    expect(gradeForAnswer(true, true)).toBe('hard')
    expect(gradeForAnswer(true)).toBe('good')
  })

  it('a wrong first answer comes back after the 10-minute learning step', () => {
    const r = review(undefined, 'again', t0)
    expect(r.lastCorrect).toBe(false)
    expect(r.attempts).toBe(1)
    expect(new Date(r.card.dueAt).getTime() - t0.getTime()).toBe(10 * 60_000)
    expect(mastery(r)).toBe('learning')
    expect(isDue(r, at(9))).toBe(false)
    expect(isDue(r, at(10))).toBe(true)
  })

  it('a correct first answer is scheduled days later', () => {
    const r = review(undefined, 'good', t0)
    expect(r.lastCorrect).toBe(true)
    expect(new Date(r.card.dueAt).getTime()).toBeGreaterThan(at(DAY).getTime())
  })

  it('survives a JSON round trip (localStorage)', () => {
    const r1 = JSON.parse(JSON.stringify(review(undefined, 'good', t0)))
    const r2 = review(r1, 'good', at(5 * DAY))
    expect(r2.attempts).toBe(2)
    expect(r2.correct).toBe(2)
    expect(r2.card.stability).toBeGreaterThan(r1.card.stability)
  })

  it('reaches mastered after repeated spaced successes', () => {
    let r = review(undefined, 'good', t0)
    let t = t0
    for (let i = 0; i < 8 && mastery(r) !== 'mastered'; i++) {
      t = new Date(r.card.dueAt)
      r = review(r, 'good', t)
    }
    expect(mastery(r)).toBe('mastered')
    expect(mastery(undefined)).toBe('new')
  })

  it('retrievability decays over time', () => {
    const r = review(undefined, 'good', t0)
    const soon = retrievability(r, at(60))
    const later = retrievability(r, at(30 * DAY))
    expect(soon).toBeGreaterThan(0.95)
    expect(later).toBeLessThan(soon)
    expect(later).toBeGreaterThan(0)
  })

  it('orders due items by how overdue they are and forecasts by day', () => {
    const store = { a: review(undefined, 'again', t0), b: review(undefined, 'again', at(5)), c: review(undefined, 'good', t0) }
    expect(dueIds(store, ['a', 'b', 'c', 'missing'], at(20))).toEqual(['a', 'b'])
    const f = dueForecast(store, ['a', 'b', 'c'], 7, at(20))
    expect(f.reduce((x, y) => x + y, 0)).toBeLessThanOrEqual(3)
    expect(f[0]).toBeGreaterThanOrEqual(2)
  })

  it('previews an interval per grade, increasing from again to easy', () => {
    const p = previewIntervals(undefined, t0)
    expect(p.again).toBe('10m')
    expect(Object.keys(p)).toEqual(['again', 'hard', 'good', 'easy'])
  })

  it('formats intervals', () => {
    expect(formatInterval(30_000)).toBe('1m')
    expect(formatInterval(10 * 60_000)).toBe('10m')
    expect(formatInterval(5 * 3_600_000)).toBe('5h')
    expect(formatInterval(3 * 86_400_000)).toBe('3d')
    expect(formatInterval(90 * 86_400_000)).toBe('3mo')
  })
})
