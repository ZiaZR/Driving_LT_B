import { describe, expect, it } from 'vitest'
import { CATEGORIES, EXAM_CONFIG, QUESTION_BY_ID, QUESTIONS } from '../content'
import { generateExam, isAnswerCorrect, toggleOption } from './quiz'
import { seeded } from './testUtils'

const countByCategory = (ids: string[]) => {
  const m = new Map<number, number>()
  for (const id of ids) m.set(QUESTION_BY_ID[id].category, (m.get(QUESTION_BY_ID[id].category) ?? 0) + 1)
  return m
}

describe('generateExam', () => {
  it.each([1, 2, 3, 4, 5])('builds 30 unique questions with the Regitra weighting (seed %i)', (seed) => {
    const ids = generateExam({ random: seeded(seed) })
    expect(ids).toHaveLength(EXAM_CONFIG.totalQuestions)
    expect(new Set(ids).size).toBe(ids.length)
    const counts = countByCategory(ids)
    for (const c of CATEGORIES) expect(counts.get(c.id)).toBe(c.weight)
  })

  it('adaptive mode keeps the weighting', () => {
    const ids = generateExam({ mode: 'adaptive', probability: () => 0.5, random: seeded(9) })
    const counts = countByCategory(ids)
    for (const c of CATEGORIES) expect(counts.get(c.id)).toBe(c.weight)
  })

  it('adaptive mode draws weak questions far more often', () => {
    const weak = QUESTIONS.find((q) => q.category === 1)!.id
    const rnd = seeded(42)
    let adaptiveHits = 0
    let standardHits = 0
    for (let i = 0; i < 400; i++) {
      if (generateExam({ mode: 'adaptive', probability: (q) => (q.id === weak ? 0 : 0.95), random: rnd }).includes(weak)) adaptiveHits++
      if (generateExam({ random: rnd }).includes(weak)) standardHits++
    }
    expect(adaptiveHits).toBeGreaterThan(390)
    expect(adaptiveHits).toBeGreaterThan(standardHits)
  })

  it('fills from other categories when a category is short', () => {
    const few = QUESTIONS.filter((q) => q.category !== 1 || q.id === QUESTIONS[0].id)
    const ids = generateExam({ questions: few, random: seeded(3) })
    expect(ids).toHaveLength(30)
    expect(new Set(ids).size).toBe(30)
  })
})

describe('scoring', () => {
  const multi = QUESTIONS.find((q) => q.type === 'multi')!
  const single = QUESTIONS.find((q) => q.type === 'single')!

  it('scores a multi-select only when the sets match exactly', () => {
    expect(isAnswerCorrect(multi, multi.correct)).toBe(true)
    expect(isAnswerCorrect(multi, [...multi.correct].reverse())).toBe(true)
    expect(isAnswerCorrect(multi, multi.correct.slice(1))).toBe(false)
    const wrong = multi.options.findIndex((_, i) => !multi.correct.includes(i))
    expect(isAnswerCorrect(multi, [...multi.correct, wrong])).toBe(false)
    expect(isAnswerCorrect(multi, [])).toBe(false)
  })

  it('single choice replaces, multi toggles', () => {
    expect(toggleOption(single, [0], 1)).toEqual([1])
    expect(toggleOption(single, [1], 1)).toEqual([])
    expect(toggleOption(multi, [2], 0)).toEqual([0, 2])
    expect(toggleOption(multi, [0, 2], 0)).toEqual([2])
    expect(toggleOption(multi, [0], 9)).toEqual([0])
  })
})
