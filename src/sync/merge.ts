/**
 * Merge rules for syncing local progress (`ketm.*` in localStorage) with the account copy on the server.
 *
 * Local-first: the UI always reads localStorage. When the two sides differ, these pure functions decide the
 * result. They never delete progress from either side, so signing in on a phone that already has progress,
 * or moving to a new phone, loses nothing. (Design: Supabase phase 1, see supabase/migrations/0001_init.sql.)
 */
import type { Activity } from '../lib/activity'
import type { ItemRecord, SrsStore } from '../lib/srs'
import type { ExamSummary } from '../lib/types'

/** Per item, the record answered most recently wins whole (the FSRS card state must stay consistent). Ties keep the server copy. */
export function mergeSrs(local: SrsStore, server: SrsStore): SrsStore {
  const out: SrsStore = { ...server }
  for (const [id, rec] of Object.entries(local)) {
    const other: ItemRecord | undefined = server[id]
    if (!other || rec.lastAt > other.lastAt) out[id] = rec
  }
  return out
}

/** Per day, the larger count wins. Counts are not added, or the same answers would be counted twice after a re-sync. */
export function mergeActivity(local: Activity, server: Activity): Activity {
  const out: Activity = { ...server }
  for (const [day, n] of Object.entries(local)) out[day] = Math.max(n, server[day] ?? 0)
  return out
}

/** Union by time of the attempt, newest first, keeping the last `keep` exams. */
export function mergeExamHistory(local: ExamSummary[], server: ExamSummary[], keep = 50): ExamSummary[] {
  const byAt = new Map<string, ExamSummary>()
  for (const e of [...server, ...local]) if (!byAt.has(e.at)) byAt.set(e.at, e)
  return [...byAt.values()].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, keep)
}

/** Items changed locally since the last sync: only these are uploaded. */
export function dirtyItems(local: SrsStore, syncedAt: number): SrsStore {
  return Object.fromEntries(Object.entries(local).filter(([, r]) => r.lastAt > syncedAt))
}

export interface JunctionStats {
  played: number
  correct: number
  streak: number
  best: number
  /** Epoch ms of the last change, used to pick the current streak. */
  updatedAt?: number
}

/** Totals and the best streak take the larger value; the current streak comes from the newer side. */
export function mergeJunctionStats(local: JunctionStats, server: JunctionStats): JunctionStats {
  const newer = (local.updatedAt ?? 0) >= (server.updatedAt ?? 0) ? local : server
  return {
    played: Math.max(local.played, server.played),
    correct: Math.max(local.correct, server.correct),
    best: Math.max(local.best, server.best),
    streak: newer.streak,
    updatedAt: Math.max(local.updatedAt ?? 0, server.updatedAt ?? 0) || undefined,
  }
}
