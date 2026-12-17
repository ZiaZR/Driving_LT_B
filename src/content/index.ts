/**
 * Content entry point. Questions live in one JSON file per KET category
 * (src/content/questions/<n>-<slug>.json); see schema.ts for the format.
 */
import type { CatalogSign, ChoiceQuestion, Flashcard, GlossaryEntry, Question, ReferenceItem } from './schema'
import q1 from './questions/1-risks.json'
import q2 from './questions/2-conduct.json'
import q3 from './questions/3-signs-signals.json'
import q3signs from './questions/3-sign-bank.json'
import q4 from './questions/4-priority.json'
import q5 from './questions/5-special-roads.json'
import q6 from './questions/6-emergencies.json'
import q7 from './questions/7-eco-responsibility.json'
import q8 from './questions/8-ket-law.json'
import q9 from './questions/9-vehicle.json'
import flashcards from './flashcards.json'
import reference from './reference.json'
import glossary from './glossary.json'
import signCatalog from './signCatalog.json'

/** Batches of new questions, one file per category (scripts/merge-batch.mjs writes them). */
const more = import.meta.glob<{ default: unknown[] }>('./questions/*-more.json', { eager: true })
const MORE = Object.values(more).flatMap((m) => m.default)

export type { Approach, CatalogSign, ChoiceQuestion, Flashcard, GlossaryEntry, NumericQuestion, OrderQuestion, Question, ReferenceItem, Scene, SceneVehicle } from './schema'

export interface Category {
  id: number
  short: string
  name: string
  /** Number of questions from this category in a 30-question Regitra exam. */
  weight: number
}

export const CATEGORIES: Category[] = [
  { id: 1, short: 'Risks', name: 'Risks associated with driving', weight: 6 },
  { id: 2, short: 'Conduct', name: 'Rules of conduct on public roads', weight: 5 },
  { id: 3, short: 'Signs & signals', name: 'Road markings, signs, traffic lights & controllers', weight: 4 },
  { id: 4, short: 'Priority', name: 'Priority and giving way', weight: 3 },
  { id: 5, short: 'Special roads', name: 'Special roads, sections, users & maneuvers', weight: 3 },
  { id: 6, short: 'Emergencies', name: 'Safe driving & reacting to emergencies', weight: 3 },
  { id: 7, short: 'Eco & responsibility', name: 'Responsible participation & eco-driving', weight: 2 },
  { id: 8, short: 'KET & law', name: 'General Road Traffic Rules (KET) & legislation', weight: 2 },
  { id: 9, short: 'Vehicle', name: 'Knowledge of the vehicle', weight: 2 },
]

export const EXAM_CONFIG = {
  totalQuestions: 30,
  durationSeconds: 30 * 60,
  passMark: 24,
  maxErrors: 6,
} as const

export const FLASHCARD_DECKS = [
  'Speed Limits',
  'Distances & Parking',
  'Alcohol & Novice Rules',
  'Seasons & Tires',
  'Traffic Controller Signals',
  'Vehicle Checks',
] as const

export const QUESTIONS: Question[] = [q1, q2, q3, q3signs, q4, q5, q6, q7, q8, q9, MORE].flat() as Question[]
export const FLASHCARDS = flashcards as Flashcard[]
export const REFERENCE = reference as ReferenceItem[]
export const GLOSSARY = glossary as GlossaryEntry[]
/** Official KET Annex 1 signs the app draws, with their official names. */
export const SIGN_CATALOG = signCatalog as CatalogSign[]

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))
/** Single/multi-choice questions: the only kind used in Regitra-style mock exams. */
export const isChoice = (q: Question): q is ChoiceQuestion => q.type === 'single' || q.type === 'multi'
export const CHOICE_QUESTIONS: ChoiceQuestion[] = QUESTIONS.filter(isChoice)
export const CHOICE_BY_ID: Record<string, ChoiceQuestion> = Object.fromEntries(CHOICE_QUESTIONS.map((q) => [q.id, q]))

export const getCategory = (id: number): Category => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0]

// In development, validate content on load so editing mistakes show up immediately.
// The dynamic import is dropped from production builds.
if (import.meta.env.DEV) {
  void import('./validate').then(({ validateContent }) => {
    const problems = validateContent()
    if (problems.length) console.error(`[content] ${problems.length} problem(s):\n` + problems.join('\n'))
  })
}
