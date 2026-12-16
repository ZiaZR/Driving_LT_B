/**
 * Spaced repetition on top of FSRS-7 (ts-fsrs).
 *
 * Every question and flashcard has an ItemRecord: the FSRS memory state plus simple
 * answer statistics. Records are plain JSON so they can live in localStorage.
 */
import { dateChrono, defineScheduler, Rating } from 'ts-fsrs'
import { schedulerDesiredRetentionMiddleware, schedulerLearningStepsMiddleware, schedulerMaximumIntervalMiddleware } from 'ts-fsrs/middlewares'
import { FSRS7_DEFAULT_WEIGHTS, FSRS7Model } from 'ts-fsrs/models/fsrs-7'

export const DESIRED_RETENTION = 0.9
/** An item counts as mastered once FSRS expects it to stay above 90% recall for 3 weeks. */
export const MASTERED_STABILITY_DAYS = 21

const scheduler = defineScheduler({ model: FSRS7Model, chrono: dateChrono })
  .use(schedulerDesiredRetentionMiddleware)
  .use(schedulerLearningStepsMiddleware)
  .use(schedulerMaximumIntervalMiddleware)
  .create({
    config: {
      weights: FSRS7_DEFAULT_WEIGHTS,
      fractionalDays: true,
      desiredRetention: DESIRED_RETENTION,
      enableShortTerm: true,
      learningSteps: ['10m'],
      relearningSteps: ['10m'],
      maximumInterval: 365,
    },
  })

type LiveCard = ReturnType<typeof scheduler.newCard>

/** JSON-safe FSRS card: dates are ISO strings. */
export type StoredCard = Omit<LiveCard, 'dueAt' | 'lastReviewAt'> & { dueAt: string; lastReviewAt: string | null }

export type Grade = 'again' | 'hard' | 'good' | 'easy'
export const GRADES: Grade[] = ['again', 'hard', 'good', 'easy']
const RATING = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const

export interface ItemRecord {
  card: StoredCard
  attempts: number
  correct: number
  lastCorrect: boolean
  /** Epoch ms of the last answer. */
  lastAt: number
}

export type SrsStore = Record<string, ItemRecord>
export type Mastery = 'new' | 'learning' | 'review' | 'mastered'

const toLive = (c: StoredCard): LiveCard => ({ ...c, dueAt: new Date(c.dueAt), lastReviewAt: c.lastReviewAt ? new Date(c.lastReviewAt) : null }) as LiveCard
const toStored = (c: LiveCard): StoredCard => ({ ...c, dueAt: c.dueAt.toISOString(), lastReviewAt: c.lastReviewAt ? c.lastReviewAt.toISOString() : null })

/** Maps a quiz answer to an FSRS grade: wrong → again, guessed → hard, otherwise good. */
export function gradeForAnswer(correct: boolean, guessed = false): Grade {
  if (!correct) return 'again'
  return guessed ? 'hard' : 'good'
}

/** Applies one review and returns the new record (input is not mutated). */
export function review(prev: ItemRecord | undefined, grade: Grade, now: Date = new Date()): ItemRecord {
  const card = prev ? toLive(prev.card) : scheduler.newCard({ now })
  // FSRS needs reviews in chronological order; clamp clock skew.
  const at = prev?.card.lastReviewAt && new Date(prev.card.lastReviewAt) > now ? new Date(prev.card.lastReviewAt) : now
  const next = scheduler.review({ card, grade: RATING[grade], now: at }).card
  const ok = grade !== 'again'
  return {
    card: toStored(next),
    attempts: (prev?.attempts ?? 0) + 1,
    correct: (prev?.correct ?? 0) + (ok ? 1 : 0),
    lastCorrect: ok,
    lastAt: now.getTime(),
  }
}

/** Probability of recalling the item right now according to FSRS (1 right after a review). */
export function retrievability(rec: ItemRecord, now: Date = new Date()): number {
  const card = toLive(rec.card)
  if (!card.lastReviewAt) return 0
  const elapsed = Math.max(0, scheduler.chrono.difference(card.lastReviewAt, now))
  return scheduler.model.forgettingCurve(card, elapsed)
}

export const isDue = (rec: ItemRecord, now: Date = new Date()) => new Date(rec.card.dueAt).getTime() <= now.getTime()

export function mastery(rec: ItemRecord | undefined): Mastery {
  if (!rec) return 'new'
  if (rec.card.scheduleStatus !== 'review') return 'learning'
  return rec.card.stability >= MASTERED_STABILITY_DAYS ? 'mastered' : 'review'
}

/** Ids from `ids` that are due now, most overdue first. */
export function dueIds(store: SrsStore, ids: string[], now: Date = new Date()): string[] {
  return ids
    .filter((id) => store[id] && isDue(store[id], now))
    .sort((a, b) => new Date(store[a].card.dueAt).getTime() - new Date(store[b].card.dueAt).getTime())
}

/** Number of items falling due on each of the next `days` calendar days (index 0 = today, incl. overdue). */
export function dueForecast(store: SrsStore, ids: string[], days = 7, now: Date = new Date()): number[] {
  const out = Array.from({ length: days }, () => 0)
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)
  for (const id of ids) {
    const rec = store[id]
    if (!rec) continue
    const d = Math.floor((new Date(rec.card.dueAt).getTime() - startOfToday.getTime()) / 86_400_000)
    if (d < days) out[Math.max(0, d)]++
  }
  return out
}

/** Time until the next review for each grade, e.g. { again: '10m', good: '3d' }. */
export function previewIntervals(prev: ItemRecord | undefined, now: Date = new Date()): Record<Grade, string> {
  const out = {} as Record<Grade, string>
  for (const g of GRADES) {
    const next = review(prev, g, now)
    out[g] = formatInterval(new Date(next.card.dueAt).getTime() - now.getTime())
  }
  return out
}

export function formatInterval(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000))
  if (min < 60) return `${min}m`
  const h = Math.round(min / 60)
  if (h < 24) return `${h}h`
  const d = Math.round(h / 24)
  if (d < 31) return `${d}d`
  const mo = Math.round(d / 30)
  return mo < 12 ? `${mo}mo` : `${(d / 365).toFixed(1)}y`
}
