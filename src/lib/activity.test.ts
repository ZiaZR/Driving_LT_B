import { describe, expect, it } from 'vitest'
import { bump, dayKey, streak } from './activity'

describe('activity', () => {
  const d = (s: string) => new Date(`${s}T12:00:00`)
  it('counts answers per day', () => {
    let a = bump({}, 1, d('2026-03-01'))
    a = bump(a, 4, d('2026-03-01'))
    expect(a[dayKey(d('2026-03-01'))]).toBe(5)
  })
  it('counts a streak back from today, or from yesterday if today is empty', () => {
    const a = { '2026-03-01': 3, '2026-03-02': 1, '2026-03-03': 7 }
    expect(streak(a, d('2026-03-03'))).toBe(3)
    expect(streak(a, d('2026-03-04'))).toBe(3)
    expect(streak(a, d('2026-03-05'))).toBe(0)
  })
})
