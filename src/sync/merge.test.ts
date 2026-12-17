import { describe, expect, it } from 'vitest'
import type { ItemRecord } from '../lib/srs'
import type { ExamSummary } from '../lib/types'
import { dirtyItems, mergeActivity, mergeExamHistory, mergeJunctionStats, mergeSrs } from './merge'

const rec = (lastAt: number, correct = true): ItemRecord =>
  ({ card: { dueAt: new Date(lastAt + 86_400_000).toISOString(), lastReviewAt: new Date(lastAt).toISOString() }, attempts: 1, correct: correct ? 1 : 0, lastCorrect: correct, lastAt }) as unknown as ItemRecord

const exam = (at: string, score = 20): ExamSummary => ({ at, score, total: 30, passed: score >= 24, timedOut: false, secondsUsed: 600, byCategory: [] })

describe('mergeSrs', () => {
  it('keeps items from both sides and never loses one', () => {
    const merged = mergeSrs({ a: rec(1) }, { b: rec(2) })
    expect(Object.keys(merged).sort()).toEqual(['a', 'b'])
  })
  it('takes the record answered most recently, whole', () => {
    expect(mergeSrs({ a: rec(5, false) }, { a: rec(3, true) }).a.lastCorrect).toBe(false)
    expect(mergeSrs({ a: rec(3, false) }, { a: rec(5, true) }).a.lastCorrect).toBe(true)
  })
  it('keeps the server copy on a tie', () => {
    expect(mergeSrs({ a: rec(4, false) }, { a: rec(4, true) }).a.lastCorrect).toBe(true)
  })
})

describe('mergeActivity', () => {
  it('takes the larger count per day instead of adding', () => {
    expect(mergeActivity({ '2026-12-16': 12, '2026-12-15': 3 }, { '2026-12-16': 20, '2026-12-14': 7 })).toEqual({ '2026-12-16': 20, '2026-12-15': 3, '2026-12-14': 7 })
  })
})

describe('mergeExamHistory', () => {
  it('unions by attempt time, newest first, without duplicates', () => {
    const merged = mergeExamHistory([exam('2026-12-16T10:00:00Z'), exam('2026-12-15T10:00:00Z')], [exam('2026-12-15T10:00:00Z'), exam('2026-12-14T10:00:00Z')])
    expect(merged.map((e) => e.at)).toEqual(['2026-12-16T10:00:00Z', '2026-12-15T10:00:00Z', '2026-12-14T10:00:00Z'])
  })
  it('keeps at most the last 50', () => {
    const many = Array.from({ length: 60 }, (_, i) => exam(new Date(Date.UTC(2026, 0, 1 + i)).toISOString()))
    expect(mergeExamHistory(many, [])).toHaveLength(50)
  })
})

describe('dirtyItems', () => {
  it('returns only items changed since the last sync', () => {
    expect(Object.keys(dirtyItems({ a: rec(1), b: rec(9) }, 5))).toEqual(['b'])
  })
})

describe('mergeJunctionStats', () => {
  it('keeps the larger totals and the newer streak', () => {
    expect(mergeJunctionStats({ played: 10, correct: 8, streak: 2, best: 5, updatedAt: 200 }, { played: 12, correct: 7, streak: 6, best: 6, updatedAt: 100 })).toEqual({
      played: 12,
      correct: 8,
      best: 6,
      streak: 2,
      updatedAt: 200,
    })
  })
})
