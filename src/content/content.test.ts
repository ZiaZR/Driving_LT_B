import { describe, expect, it } from 'vitest'
import { CATEGORIES, QUESTIONS } from './index'
import { questionSchema } from './schema'
import { validateContent } from './validate'

describe('content', () => {
  it('passes schema validation with no problems', () => {
    expect(validateContent()).toEqual([])
  })

  it('has enough questions in every category to fill the exam weighting', () => {
    for (const c of CATEGORIES) expect(QUESTIONS.filter((q) => q.category === c.id).length).toBeGreaterThanOrEqual(c.weight)
  })

  it('every question cites a KET paragraph or names its source', () => {
    const missing = QUESTIONS.filter((q) => !q.ketRef && !q.source).map((q) => q.id)
    expect(missing).toEqual([])
  })

  it('most exam questions are backed by a KET paragraph', () => {
    const choice = QUESTIONS.filter((q) => q.type === 'single' || q.type === 'multi')
    expect(choice.filter((q) => q.ketRef).length / choice.length).toBeGreaterThan(0.7)
  })

  it('exam weights add up to 30', () => {
    expect(CATEGORIES.reduce((a, c) => a + c.weight, 0)).toBe(30)
  })

  const base = {
    id: 'X1-01',
    category: 1,
    type: 'single' as const,
    question: 'A valid looking question?',
    options: ['a', 'b', 'c'],
    correct: [0],
    explanation: 'A long enough explanation text.',
    rule: 'KET',
  }

  it('accepts a well-formed question', () => {
    expect(questionSchema.safeParse(base).success).toBe(true)
  })

  it.each([
    ['single-choice with two answers', { correct: [0, 1] }],
    ['multi-select with one answer', { type: 'multi', correct: [0] }],
    ['out-of-range correct index', { correct: [3] }],
    ['duplicate option text', { options: ['a', 'a', 'c'] }],
    ['malformed id', { id: 'q1' }],
    ['unknown field', { answer: 1 }],
    ['optionNotes length mismatch', { optionNotes: ['x'] }],
    ['unknown scene type', { scene: { type: 'hologram' } }],
    ['bad sign in scene', { scene: { type: 'sign', signs: ['speed-fast'] } }],
  ])('rejects %s', (_, patch) => {
    expect(questionSchema.safeParse({ ...base, ...patch }).success).toBe(false)
  })
})
