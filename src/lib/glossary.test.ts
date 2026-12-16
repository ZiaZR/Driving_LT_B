import { describe, expect, it } from 'vitest'
import { GLOSSARY, QUESTIONS } from '../content'
import { linkTerms } from './glossary'

describe('glossary term linking', () => {
  it('links the longest matching term, case-insensitively, keeping the original text', () => {
    const segs = linkTerms('Vehicles on the Priority Road go first.')
    expect(segs.map((s) => s.text).join('')).toBe('Vehicles on the Priority Road go first.')
    const linked = segs.filter((s) => s.entry)
    expect(linked).toHaveLength(1)
    expect(linked[0].text).toBe('Priority Road')
    expect(linked[0].entry?.id).toBe('priority-road')
  })

  it('links each entry only once and matches aliases', () => {
    const segs = linkTerms('Give way at the junction. Then give way again at the next intersection.')
    expect(segs.filter((s) => s.entry?.id === 'give-way')).toHaveLength(1)
    expect(segs.filter((s) => s.entry?.id === 'intersection')).toHaveLength(1)
  })

  it('does not match inside other words', () => {
    expect(linkTerms('Tramway workers').some((s) => s.entry)).toBe(false)
  })

  it('every entry has Lithuanian and Russian text, and most questions get at least one hint', () => {
    for (const g of GLOSSARY) {
      expect(g.lt.length).toBeGreaterThan(1)
      expect(/[а-яё]/i.test(g.ru)).toBe(true)
    }
    const withHints = QUESTIONS.filter((q) => linkTerms(`${q.question} ${q.explanation}`).some((s) => s.entry)).length
    expect(withHints / QUESTIONS.length).toBeGreaterThan(0.5)
  })
})
