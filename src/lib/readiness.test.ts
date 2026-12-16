import { describe, expect, it } from 'vitest'
import { QUESTIONS } from '../content'
import { examReadiness, PRIOR_MULTI, PRIOR_SINGLE, questionProbability, scoreDistribution } from './readiness'
import { review, type SrsStore } from './srs'

const now = new Date('2026-03-10T10:00:00Z')

describe('scoreDistribution', () => {
  it('sums to 1 and matches a binomial', () => {
    const d = scoreDistribution([{ n: 3, p: 0.5 }])
    expect(d).toEqual([0.125, 0.375, 0.375, 0.125])
    const big = scoreDistribution([
      { n: 10, p: 0.3 },
      { n: 20, p: 0.9 },
    ])
    expect(big).toHaveLength(31)
    expect(big.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10)
  })
})

describe('readiness', () => {
  it('starts at the guessing prior with ~0% pass chance', () => {
    const r = examReadiness({}, now)
    expect(r.passProbability).toBeLessThan(0.001)
    expect(r.verdict).toBe('not-ready')
    const single = QUESTIONS.find((q) => q.type === 'single')!
    const multi = QUESTIONS.find((q) => q.type === 'multi')!
    expect(questionProbability(single, {}, now)).toBe(PRIOR_SINGLE)
    expect(questionProbability(multi, {}, now)).toBe(PRIOR_MULTI)
  })

  it('a just-corrected mistake is not counted as known', () => {
    const q = QUESTIONS[0]
    const store: SrsStore = { [q.id]: review(undefined, 'again', now) }
    expect(questionProbability(q, store, now)).toBeCloseTo(1 / 3, 5)
  })

  it('a learner who repeatedly answers everything right is exam-ready', () => {
    const store: SrsStore = {}
    for (const q of QUESTIONS) {
      let r = review(undefined, 'good', new Date('2026-02-01T10:00:00Z'))
      r = review(r, 'good', new Date('2026-02-10T10:00:00Z'))
      r = review(r, 'good', new Date('2026-03-08T10:00:00Z'))
      store[q.id] = r
    }
    const res = examReadiness(store, now)
    expect(res.verdict).toBe('ready')
    expect(res.passProbability).toBeGreaterThan(0.8)
    expect(res.expectedScore).toBeGreaterThan(24)
    expect(res.categories.every((c) => c.seen === c.total)).toBe(true)
  })

  it('knowledge fades if you stop practising', () => {
    const store: SrsStore = {}
    for (const q of QUESTIONS) store[q.id] = review(review(undefined, 'good', new Date('2026-01-01')), 'good', new Date('2026-01-05'))
    const fresh = examReadiness(store, new Date('2026-01-06')).passProbability
    const stale = examReadiness(store, new Date('2026-06-01')).passProbability
    expect(stale).toBeLessThan(fresh)
  })
})
