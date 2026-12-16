import { describe, expect, it } from 'vitest'
import { CATEGORIES, CHOICE_QUESTIONS, EXAM_CONFIG, QUESTION_BY_ID, QUESTIONS } from '../content'
import { checkAnswer, generateExam, isAnswerComplete, isAnswerCorrect, parseNumber, shuffleOptions, toggleOption, toOriginalIndexes } from './quiz'
import { seeded } from './testUtils'

const countByCategory = (ids: string[]) => {
  const m = new Map<number, number>()
  for (const id of ids) m.set(QUESTION_BY_ID[id].category, (m.get(QUESTION_BY_ID[id].category) ?? 0) + 1)
  return m
}

describe('generateExam', () => {
  it('never puts practice-only question types in an exam', () => {
    for (let i = 0; i < 50; i++) for (const id of generateExam()) expect(['single', 'multi']).toContain(QUESTION_BY_ID[id].type)
    expect(QUESTIONS.length).toBeGreaterThan(CHOICE_QUESTIONS.length)
  })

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
    const weak = CHOICE_QUESTIONS.find((q) => q.category === 1)!.id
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
    const few = CHOICE_QUESTIONS.filter((q) => q.category !== 1 || q.id === CHOICE_QUESTIONS[0].id)
    const ids = generateExam({ questions: few, random: seeded(3) })
    expect(ids).toHaveLength(30)
    expect(new Set(ids).size).toBe(30)
  })
})

describe('scoring', () => {
  const multi = CHOICE_QUESTIONS.find((q) => q.type === 'multi')!
  const single = CHOICE_QUESTIONS.find((q) => q.type === 'single')!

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

describe('numeric and order answers', () => {
  it('parses decimal comma and units', () => {
    expect(parseNumber('0,4')).toBe(0.4)
    expect(parseNumber(' 15 m')).toBe(15)
    expect(Number.isNaN(parseNumber('abc'))).toBe(true)
  })

  it('checks numeric answers', () => {
    const q = QUESTION_BY_ID['L8-06']
    expect(checkAnswer(q, { kind: 'numeric', value: '0,4' })).toBe(true)
    expect(checkAnswer(q, { kind: 'numeric', value: '0.5' })).toBe(false)
    expect(isAnswerComplete(q, { kind: 'numeric', value: '' })).toBe(false)
  })

  it('checks order answers, any order inside a stage', () => {
    const q = QUESTION_BY_ID['P4-06']
    expect(checkAnswer(q, { kind: 'order', sequence: ['B', 'A', 'C'] })).toBe(true)
    expect(checkAnswer(q, { kind: 'order', sequence: ['C', 'A', 'B'] })).toBe(false)
    expect(isAnswerComplete(q, { kind: 'order', sequence: ['A'] })).toBe(false)
  })
})

describe('shuffleOptions', () => {
  it('keeps the right answer right after shuffling, and maps answers back', () => {
    for (const q of CHOICE_QUESTIONS) {
      const s = shuffleOptions(q, seeded(q.id.length + q.options.length))
      expect([...s.options].sort()).toEqual([...q.options].sort())
      expect(s.correct.map((i) => s.options[i]).sort()).toEqual(q.correct.map((i) => q.options[i]).sort())
      expect(isAnswerCorrect(s, s.correct)).toBe(true)
      expect(toOriginalIndexes(s, s.correct)).toEqual([...q.correct].sort((a, b) => a - b))
    }
  })

  it('spreads the correct answer across positions', () => {
    const singles = CHOICE_QUESTIONS.filter((q) => q.type === 'single' && q.options.length === 4)
    const random = seeded(7)
    const hits = [0, 0, 0, 0]
    for (let round = 0; round < 20; round++) for (const q of singles) hits[shuffleOptions(q, random).correct[0]]++
    const total = hits.reduce((a, b) => a + b, 0)
    for (const h of hits) expect(h / total).toBeGreaterThan(0.2)
  })
})
