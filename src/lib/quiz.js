import { CATEGORIES, EXAM_CONFIG, QUESTIONS_DB } from '../data/ketDatabase'

export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS_DB.map((q) => [q.id, q]))

export function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** All-or-nothing scoring: the selected set must equal the correct set. */
export function isAnswerCorrect(question, selected = []) {
  if (!selected.length || selected.length !== question.correct.length) return false
  const s = new Set(selected)
  return question.correct.every((c) => s.has(c))
}

/**
 * Builds a 30-question exam weighted by the 9 Regitra categories.
 * If a category ever has fewer questions than its weight, the gap is
 * filled from the remaining pool so the exam always has 30 unique items.
 */
export function generateExam() {
  const picked = []
  const used = new Set()
  for (const cat of CATEGORIES) {
    const pool = shuffle(QUESTIONS_DB.filter((q) => q.category === cat.id))
    for (const q of pool.slice(0, cat.weight)) {
      picked.push(q.id)
      used.add(q.id)
    }
  }
  if (picked.length < EXAM_CONFIG.totalQuestions) {
    const rest = shuffle(QUESTIONS_DB.filter((q) => !used.has(q.id)))
    picked.push(...rest.slice(0, EXAM_CONFIG.totalQuestions - picked.length).map((q) => q.id))
  }
  return picked.slice(0, EXAM_CONFIG.totalQuestions)
}

export function toggleOption(question, selected, index) {
  if (index < 0 || index >= question.options.length) return selected
  if (question.type === 'single') return selected[0] === index ? [] : [index]
  return selected.includes(index) ? selected.filter((i) => i !== index) : [...selected, index].sort()
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F']
