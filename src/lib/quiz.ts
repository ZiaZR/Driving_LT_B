import { CATEGORIES, CHOICE_QUESTIONS, EXAM_CONFIG, type ChoiceQuestion, type Question } from '../content'
import { isValidOrder } from './priority'

export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** A choice question whose options were shuffled for display. `order[i]` is the original index of option i. */
export type ShuffledChoice = ChoiceQuestion & { order: number[] }

/**
 * Shuffle a choice question's options so the correct answer's position and the file order give
 * nothing away. Other question types are returned unchanged.
 */
export function shuffleOptions<Q extends Question>(question: Q, random: () => number = Math.random): Q {
  if (question.type !== 'single' && question.type !== 'multi') return question
  const order = shuffle(question.options.map((_, i) => i), random)
  const shuffled: ShuffledChoice = {
    ...question,
    order,
    options: order.map((i) => question.options[i]),
    correct: question.correct.map((c) => order.indexOf(c)).sort((a, b) => a - b),
    ...(question.optionNotes ? { optionNotes: order.map((i) => question.optionNotes![i]) } : {}),
  }
  return shuffled as unknown as Q
}

/** Map answer indexes on a shuffled question back to the original option indexes. */
export function toOriginalIndexes(question: ChoiceQuestion, selected: readonly number[]): number[] {
  const order = (question as Partial<ShuffledChoice>).order
  return order ? selected.map((i) => order[i]).sort((a, b) => a - b) : [...selected]
}

/** Shuffle every question in a session once, keyed by id. */
export function shuffleSession<Q extends Question>(ids: readonly string[], byId: Record<string, Q>, random: () => number = Math.random): Record<string, Q> {
  return Object.fromEntries(ids.filter((id) => byId[id]).map((id) => [id, shuffleOptions(byId[id], random)]))
}

/** All-or-nothing scoring: the selected set must equal the correct set. */
export function isAnswerCorrect(question: ChoiceQuestion, selected: readonly number[] = []): boolean {
  if (!selected.length || selected.length !== question.correct.length) return false
  const s = new Set(selected)
  return question.correct.every((c) => s.has(c))
}

export interface ExamOptions {
  /** 'standard' draws uniformly; 'adaptive' prefers questions the learner is weakest on. */
  mode?: 'standard' | 'adaptive'
  /** Probability of a correct answer per question id (used by adaptive mode). */
  probability?: (q: ChoiceQuestion) => number
  random?: () => number
  questions?: ChoiceQuestion[]
}

/**
 * Builds a 30-question exam weighted by the 9 Regitra categories.
 * If a category has fewer questions than its weight, the gap is filled from the
 * remaining pool so the exam always has 30 unique items.
 */
export function generateExam({ mode = 'standard', probability, random = Math.random, questions = CHOICE_QUESTIONS }: ExamOptions = {}): string[] {
  const picked: string[] = []
  const used = new Set<string>()
  const order = (pool: ChoiceQuestion[]) => {
    if (mode !== 'adaptive' || !probability) return shuffle(pool, random)
    // Weighted sampling without replacement: weakness (1 - p) raises the chance of being drawn.
    return pool
      .map((q) => ({ q, key: Math.pow(random(), 1 / Math.max(0.05, 1 - probability(q))) }))
      .sort((a, b) => b.key - a.key)
      .map((x) => x.q)
  }
  for (const cat of CATEGORIES) {
    for (const q of order(questions.filter((x) => x.category === cat.id)).slice(0, cat.weight)) {
      picked.push(q.id)
      used.add(q.id)
    }
  }
  if (picked.length < EXAM_CONFIG.totalQuestions) {
    const rest = shuffle(
      questions.filter((q) => !used.has(q.id)),
      random,
    )
    picked.push(...rest.slice(0, EXAM_CONFIG.totalQuestions - picked.length).map((q) => q.id))
  }
  // mix topics so an exam does not open with six questions from the same category
  return shuffle(picked.slice(0, EXAM_CONFIG.totalQuestions), random)
}

export function toggleOption(question: ChoiceQuestion, selected: number[], index: number): number[] {
  if (index < 0 || index >= question.options.length) return selected
  if (question.type === 'single') return selected[0] === index ? [] : [index]
  return selected.includes(index) ? selected.filter((i) => i !== index) : [...selected, index].sort()
}

export function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F']

/* ------------------------------------------------------------------ */
/*  Answers for every question type                                    */
/* ------------------------------------------------------------------ */

export type Answer = { kind: 'choice'; selected: number[] } | { kind: 'numeric'; value: string } | { kind: 'order'; sequence: string[] }

export function emptyAnswer(q: Question): Answer {
  if (q.type === 'numeric') return { kind: 'numeric', value: '' }
  if (q.type === 'order') return { kind: 'order', sequence: [] }
  return { kind: 'choice', selected: [] }
}

/** Parses "0,4", "0.4", " 15 m" → number; NaN when not a number. */
export function parseNumber(raw: string): number {
  const m = raw.trim().replace(',', '.').match(/^-?\d+(\.\d+)?/)
  return m ? Number(m[0]) : Number.NaN
}

export function isAnswerComplete(q: Question, a: Answer): boolean {
  if (q.type === 'numeric') return a.kind === 'numeric' && !Number.isNaN(parseNumber(a.value))
  if (q.type === 'order') return a.kind === 'order' && q.scene.type === 'junction' && a.sequence.length === (q.scene.vehicles ?? []).length
  return a.kind === 'choice' && a.selected.length > 0
}

export function checkAnswer(q: Question, a: Answer): boolean {
  if (q.type === 'numeric') return a.kind === 'numeric' && Math.abs(parseNumber(a.value) - q.answer) <= (q.tolerance ?? 0) + 1e-9
  if (q.type === 'order') return a.kind === 'order' && isValidOrder(a.sequence, q.answer)
  return a.kind === 'choice' && isAnswerCorrect(q, a.selected)
}
