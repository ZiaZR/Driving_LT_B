import { CATEGORIES, EXAM_CONFIG, QUESTIONS, type Question } from '../content'

export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** All-or-nothing scoring: the selected set must equal the correct set. */
export function isAnswerCorrect(question: Question, selected: readonly number[] = []): boolean {
  if (!selected.length || selected.length !== question.correct.length) return false
  const s = new Set(selected)
  return question.correct.every((c) => s.has(c))
}

export interface ExamOptions {
  /** 'standard' draws uniformly; 'adaptive' prefers questions the learner is weakest on. */
  mode?: 'standard' | 'adaptive'
  /** Probability of a correct answer per question id (used by adaptive mode). */
  probability?: (q: Question) => number
  random?: () => number
  questions?: Question[]
}

/**
 * Builds a 30-question exam weighted by the 9 Regitra categories.
 * If a category has fewer questions than its weight, the gap is filled from the
 * remaining pool so the exam always has 30 unique items.
 */
export function generateExam({ mode = 'standard', probability, random = Math.random, questions = QUESTIONS }: ExamOptions = {}): string[] {
  const picked: string[] = []
  const used = new Set<string>()
  const order = (pool: Question[]) => {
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
  return picked.slice(0, EXAM_CONFIG.totalQuestions)
}

export function toggleOption(question: Question, selected: number[], index: number): number[] {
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
