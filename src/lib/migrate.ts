/**
 * One-time migration of the v1 storage format (simple correct/attempts + mastered/review
 * flags) into FSRS records. Runs before the first render.
 */
import { readStorage, STORAGE_PREFIX, writeStorage } from '../hooks/useLocalStorage'
import { review, type SrsStore } from './srs'

interface LegacyProgress {
  answered?: Record<string, { correct: boolean; attempts?: number; at?: number }>
}

export function migrateLegacyStorage() {
  try {
    const legacy = readStorage<LegacyProgress | null>('progress', null)
    if (legacy?.answered && readStorage<SrsStore | null>('srs.questions', null) === null) {
      const store: SrsStore = {}
      for (const [id, a] of Object.entries(legacy.answered)) {
        store[id] = review(undefined, a.correct ? 'good' : 'again', new Date(a.at ?? Date.now()))
      }
      writeStorage('srs.questions', store)
    }
    const flags = readStorage<Record<string, string> | null>('flashcards', null)
    if (flags && readStorage<SrsStore | null>('srs.cards', null) === null) {
      const store: SrsStore = {}
      for (const [id, v] of Object.entries(flags)) store[id] = review(undefined, v === 'mastered' ? 'easy' : 'again')
      writeStorage('srs.cards', store)
    }
    window.localStorage.removeItem(STORAGE_PREFIX + 'progress')
    window.localStorage.removeItem(STORAGE_PREFIX + 'flashcards')
  } catch {
    /* never block the app on a migration problem */
  }
}
