import { describe, expect, it } from 'vitest'
import { egoY, HAZARD_CLIPS, isPatternClicking, sample, scoreClick, scoreClip } from './hazards'

describe('hazard perception scoring', () => {
  const w = { start: 4000, end: 6500 }
  it('scores 5 down to 1 across the window, 0 outside', () => {
    expect(scoreClick(3999, w)).toBe(0)
    expect(scoreClick(4000, w)).toBe(5)
    expect(scoreClick(4499, w)).toBe(5)
    expect(scoreClick(4500, w)).toBe(4)
    expect(scoreClick(6499, w)).toBe(1)
    expect(scoreClick(6500, w)).toBe(1)
    expect(scoreClick(6501, w)).toBe(0)
  })
  it('uses the first click inside the window', () => {
    expect(scoreClip([1000, 5100, 4100], w)).toMatchObject({ score: 5, hit: 4100 })
    expect(scoreClip([], w).score).toBe(0)
  })
  it('gives 0 for rhythmic clicking', () => {
    const spam = [3000, 3400, 3800, 4200, 4600, 5000]
    expect(isPatternClicking(spam)).toBe(true)
    expect(scoreClip(spam, w)).toMatchObject({ score: 0, cheating: true })
    expect(isPatternClicking([1000, 4200, 7000])).toBe(false)
  })
})

describe('clips', () => {
  it.each(HAZARD_CLIPS.map((c) => [c.id, c] as const))('%s is well formed', (_, c) => {
    expect(c.window.start).toBeLessThan(c.window.end)
    expect(c.window.end).toBeLessThanOrEqual(c.durationMs)
    expect(c.actors.some((a) => a.hazard)).toBe(true)
    for (const a of c.actors) for (let i = 1; i < a.keyframes.length; i++) expect(a.keyframes[i].t).toBeGreaterThan(a.keyframes[i - 1].t)
    // the ego car never reverses
    for (let t = 100; t <= c.durationMs; t += 100) expect(egoY(c, t)).toBeGreaterThanOrEqual(egoY(c, t - 100))
  })
  it('interpolates keyframes and hides actors before they appear', () => {
    const kfs = [
      { t: 1000, x: 0, y: 0 },
      { t: 2000, x: 100, y: 50 },
    ]
    expect(sample(kfs, 500)).toBeNull()
    expect(sample(kfs, 1500)).toMatchObject({ x: 50, y: 25 })
    expect(sample(kfs, 9000)).toMatchObject({ x: 100, y: 50 })
  })
})
