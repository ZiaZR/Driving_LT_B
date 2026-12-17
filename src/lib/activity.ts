/** Daily activity log: answers per local calendar day, for streaks and the daily goal. */
export type Activity = Record<string, number>

import { readStorage } from '../hooks/useLocalStorage'

/** Default answers per day; the learner can pick 10, 20 or 30 in More. */
export const DAILY_GOAL = 20
export const GOAL_CHOICES = [10, 20, 30] as const
/** The learner's daily goal (stored as ketm.dailyGoal). */
export function dailyGoal(): number {
  const g = readStorage<number>('dailyGoal', DAILY_GOAL)
  return GOAL_CHOICES.includes(g as (typeof GOAL_CHOICES)[number]) ? g : DAILY_GOAL
}

export function dayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function bump(a: Activity, n = 1, d: Date = new Date()): Activity {
  const k = dayKey(d)
  return { ...a, [k]: (a[k] ?? 0) + n }
}

/** Consecutive days with activity, counting back from today (or from yesterday if today is still empty). */
export function streak(a: Activity, today: Date = new Date()): number {
  const d = new Date(today)
  if (!a[dayKey(d)]) d.setDate(d.getDate() - 1)
  let n = 0
  while (a[dayKey(d)]) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
