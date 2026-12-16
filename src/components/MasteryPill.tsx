import { mastery, type SrsStore } from '../lib/srs'

export default function MasteryPill({ store, id }: { store: SrsStore; id: string }) {
  const m = mastery(store[id])
  const style = {
    new: 'border-slate-300 text-slate-400 dark:border-cockpit-line',
    learning: 'border-amber-500/50 text-amber-600 dark:text-amber-400',
    review: 'border-sky-500/50 text-sky-600 dark:text-sky-400',
    mastered: 'border-emerald-500/50 text-emerald-600 dark:text-emerald-400',
  }[m]
  return <span className={`chip ${style}`}>{m}</span>
}
