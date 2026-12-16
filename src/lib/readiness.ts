/**
 * Exam readiness model.
 *
 * For each question we estimate p = probability of answering it correctly today:
 *   - never seen: a guessing prior (lower for multi-select, which needs every option right)
 *   - seen: min(FSRS retrievability, accuracy (correct+½)/(attempts+½))
 *     FSRS models forgetting over time. Right after a review its retrievability is ~1
 *     even if the answer was wrong, so the accuracy term caps a just-corrected mistake
 *     (1 wrong → 33%) while barely penalising a clean record (3 right → 100%).
 * A category's readiness is the mean p of its exam-type (single/multi) questions. The pass probability treats the
 * exam as `weight` independent draws per category with that mean and computes
 * P(score ≥ pass mark) exactly from the resulting score distribution.
 */
import { CATEGORIES, CHOICE_QUESTIONS, EXAM_CONFIG, type Category, type Question } from '../content'
import { mastery, retrievability, type SrsStore } from './srs'

export const PRIOR_SINGLE = 0.3
export const PRIOR_MULTI = 0.15
export const PRIOR_ORDER = 0.2
export const PRIOR_NUMERIC = 0.1

export function questionProbability(q: Question, store: SrsStore, now: Date = new Date()): number {
  const rec = store[q.id]
  if (!rec) return q.type === 'multi' ? PRIOR_MULTI : q.type === 'single' ? PRIOR_SINGLE : q.type === 'order' ? PRIOR_ORDER : PRIOR_NUMERIC
  const accuracy = (rec.correct + 0.5) / (rec.attempts + 0.5)
  return Math.min(retrievability(rec, now), accuracy)
}

export interface CategoryReadiness {
  category: Category
  /** Mean probability of a correct answer, 0–1. */
  readiness: number
  total: number
  seen: number
  mastered: number
  mistakes: number
}

export function categoryReadiness(store: SrsStore, now: Date = new Date(), questions: Question[] = CHOICE_QUESTIONS): CategoryReadiness[] {
  return CATEGORIES.map((category) => {
    const qs = questions.filter((q) => q.category === category.id)
    const ps = qs.map((q) => questionProbability(q, store, now))
    return {
      category,
      readiness: ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0,
      total: qs.length,
      seen: qs.filter((q) => store[q.id]).length,
      mastered: qs.filter((q) => mastery(store[q.id]) === 'mastered').length,
      mistakes: qs.filter((q) => store[q.id] && !store[q.id].lastCorrect).length,
    }
  })
}

/** Distribution of the number of correct answers: result[k] = P(score = k). */
export function scoreDistribution(parts: { n: number; p: number }[]): number[] {
  let dist = [1]
  for (const { n, p } of parts) {
    for (let i = 0; i < n; i++) {
      const next = new Array(dist.length + 1).fill(0)
      dist.forEach((v, k) => {
        next[k] += v * (1 - p)
        next[k + 1] += v * p
      })
      dist = next
    }
  }
  return dist
}

export interface ExamReadiness {
  passProbability: number
  expectedScore: number
  verdict: 'not-ready' | 'getting-there' | 'ready'
  categories: CategoryReadiness[]
}

export function examReadiness(store: SrsStore, now: Date = new Date(), questions: Question[] = CHOICE_QUESTIONS): ExamReadiness {
  const categories = categoryReadiness(store, now, questions)
  const parts = categories.map((c) => ({ n: c.category.weight, p: c.readiness }))
  const dist = scoreDistribution(parts)
  const passProbability = dist.slice(EXAM_CONFIG.passMark).reduce((a, b) => a + b, 0)
  const expectedScore = parts.reduce((a, { n, p }) => a + n * p, 0)
  const verdict = passProbability >= 0.8 ? 'ready' : passProbability >= 0.5 ? 'getting-there' : 'not-ready'
  return { passProbability, expectedScore, verdict, categories }
}
