import { useEffect, useMemo, useState } from 'react'
import { Flame, Lightbulb, Play, RotateCcw, Undo2, X } from 'lucide-react'
import TrafficSceneRenderer, { RoadSign } from '../components/TrafficSceneRenderer'
import { useHotkeys, useLocalStorage } from '../hooks/useLocalStorage'
import { explain, generatePuzzle, isValidOrder, type Difficulty, type Puzzle } from '../lib/priority'
import { confetti, feedback, praise } from '../lib/feedback'
import FeedbackBanner from '../components/FeedbackBanner'

interface Stats {
  played: number
  correct: number
  streak: number
  best: number
}
const EMPTY_STATS: Stats = { played: 0, correct: 0, streak: 0, best: 0 }

const DIFFICULTY: { id: Difficulty; label: string; hint: string }[] = [
  { id: 'easy', label: 'Easy', hint: '2 vehicles' },
  { id: 'medium', label: 'Medium', hint: '3 vehicles, T-junctions, bends' },
  { id: 'hard', label: 'Hard', hint: 'up to 4 vehicles, emergency vehicles' },
]

export default function JunctionTrainer({ onFocusChange, onClose }: { onFocusChange?: (focus: boolean) => void; onClose: () => void }) {
  // Runs full screen, like a Learn session.
  useEffect(() => {
    onFocusChange?.(true)
    return () => onFocusChange?.(false)
  }, [onFocusChange])
  const [difficulty, setDifficulty] = useLocalStorage<Difficulty>('junction.difficulty', 'easy')
  const [stats, setStats] = useLocalStorage<Stats>('junction.stats', EMPTY_STATS)
  const [puzzle, setPuzzle] = useState<Puzzle>(() => generatePuzzle(difficulty))
  const [sequence, setSequence] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const [replay, setReplay] = useState(0)

  const labels = useMemo(() => puzzle.junction.vehicles.map((v) => v.label), [puzzle])
  const correct = checked && isValidOrder(sequence, puzzle.solution.stages)
  const reasons = useMemo(() => explain(puzzle.solution), [puzzle])

  const next = (d: Difficulty = difficulty) => {
    setPuzzle(generatePuzzle(d))
    setSequence([])
    setChecked(false)
    setReplay(0)
  }
  const tap = (label: string) => {
    if (checked) return
    setSequence((s) => (s.includes(label) ? s.filter((l) => l !== label) : [...s, label]))
  }
  const check = () => {
    if (checked || sequence.length !== labels.length) return
    const ok = isValidOrder(sequence, puzzle.solution.stages)
    if (ok) feedback.correct()
    else feedback.wrong()
    setChecked(true)
    setReplay((r) => r + 1)
    const streak = ok ? stats.streak + 1 : 0
    if (ok && streak > 0 && streak % 5 === 0) confetti()
    setStats((s) => ({ played: s.played + 1, correct: s.correct + (ok ? 1 : 0), streak, best: Math.max(s.best, streak) }))
  }

  useHotkeys((e) => {
    const k = e.key.toUpperCase()
    if (labels.includes(k)) tap(k)
    else if (e.key === 'Backspace') setSequence((s) => s.slice(0, -1))
    else if (e.key === 'Enter') {
      e.preventDefault()
      if (checked) next()
      else check()
    } else if (k === 'R' && checked) setReplay((r) => r + 1)
  })

  // badges: tapped order while answering, the correct stage number afterwards
  const badges: Record<string, number> = {}
  const tones: Record<string, 'neutral' | 'good' | 'bad'> = {}
  if (!checked) sequence.forEach((l, i) => (badges[l] = i + 1))
  else
    puzzle.solution.stages.forEach((s, i) =>
      s.forEach((l) => {
        badges[l] = i + 1
        tones[l] = correct ? 'good' : 'neutral'
      }),
    )

  const accuracy = stats.played ? Math.round((stats.correct / stats.played) * 100) : 0

  return (
    <div className="flex min-h-[calc(100dvh-1rem)] flex-col">
      {/* top bar: close, difficulty, streak */}
      <div className="sticky top-0 z-20 -mx-4 flex items-center gap-2 bg-app/95 px-2 py-2 backdrop-blur dark:bg-cockpit-bg/95">
        <button type="button" onClick={onClose} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-cockpit-raised" aria-label="Close the junction trainer">
          <X size={26} />
        </button>
        <div className="flex flex-1 gap-1 rounded-full bg-slate-100 p-1 dark:bg-cockpit-raised" role="radiogroup" aria-label="Difficulty">
          {DIFFICULTY.map((d) => (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={difficulty === d.id}
              title={d.hint}
              onClick={() => {
                setDifficulty(d.id)
                next(d.id)
              }}
              className={`min-h-[44px] flex-1 rounded-full text-caption font-extrabold transition-colors ${difficulty === d.id ? 'bg-white text-ink shadow-e1 dark:bg-cockpit-surface dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}
            >
              {d.label}
            </button>
          ))}
        </div>
        <span className={`flex min-w-[3.5rem] items-center justify-end gap-1 pr-2 text-callout font-black tabular-nums ${stats.streak ? 'text-amber-600 dark:text-amber-300' : 'text-slate-400'}`} aria-label={`Streak ${stats.streak}, best ${stats.best}`}>
          <Flame size={20} className={stats.streak ? 'flame-live fill-brand-yellow text-amber-500' : ''} />
          {stats.streak}
        </span>
      </div>

      <div className="flex-1 pb-48 pt-2">
        <h1 className="mb-3 text-title2 font-black leading-snug">Who goes first? Tap the vehicles in the order they pass.</h1>
        <div className="relative overflow-hidden rounded-2xl">
          <TrafficSceneRenderer
            scene={puzzle.scene}
            interaction={{ stages: puzzle.solution.stages, replayToken: replay, onVehicleClick: checked ? undefined : tap, badges, badgeTones: tones }}
          />
          {checked && (
            <button type="button" onClick={() => setReplay((r) => r + 1)} className="btn absolute bottom-3 right-3 min-h-[44px] bg-black/65 text-white backdrop-blur hover:bg-black/75">
              <Play size={16} /> Replay
            </button>
          )}
        </div>

        <div className="mt-4 flex min-h-[48px] flex-wrap items-center gap-2" aria-label="Your order">
          {labels.map((_, i) => {
            const l = sequence[i]
            return (
              <span
                key={i}
                className={`flex h-12 w-12 items-center justify-center rounded-md border-2 font-mono text-title3 font-black transition ${
                  l ? 'animate-pop border-brand-green bg-brand-greenSoft text-brand-green dark:border-brand-greenBright dark:bg-brand-green/15 dark:text-brand-greenBright' : 'border-dashed border-slate-300 text-slate-400 dark:border-cockpit-line dark:text-slate-500'
                }`}
              >
                {l ?? i + 1}
              </span>
            )
          })}
          {!checked && sequence.length > 0 && (
            <button type="button" className="btn-ghost ml-auto h-12 w-12 px-0" onClick={() => setSequence((s) => s.slice(0, -1))} aria-label="Undo last tap">
              <Undo2 size={20} />
            </button>
          )}
        </div>
        <p className="mt-2 text-caption font-semibold text-slate-500 dark:text-slate-400">
          Vehicles whose paths do not cross can go together, in either order<span className="desktop-only"> (or press their letters)</span>.
        </p>

        <section className="mt-6 card p-4">
          <p className="label-caps mb-2">Reading the junction</p>
          <ul className="grid grid-cols-1 gap-2 text-caption text-slate-600 dark:text-slate-400">
            <li className="flex items-center gap-2">
              <RoadSign type="priority" size={26} /> Main road (the plate shows its shape)
            </li>
            <li className="flex items-center gap-2">
              <RoadSign type="giveway" size={26} /> Give way to the main road
            </li>
            <li className="flex items-center gap-2">
              <RoadSign type="crossroads" size={26} /> Equal roads: right-hand rule
            </li>
          </ul>
          <p className="mt-3 text-caption text-slate-500 dark:text-slate-400">
            {stats.played ? `${accuracy}% right over ${stats.played} puzzles · best streak ${stats.best}. ` : ''}Puzzles are generated and solved by a rules engine based on KET points 12 and 154–157.
          </p>
        </section>
      </div>

      {checked ? (
        <FeedbackBanner
          key={`${puzzle.scene.type}-${stats.played}`}
          correct={correct}
          title={correct ? (stats.streak >= 3 ? `${stats.streak} in a row!` : praise(stats.played)) : 'Not quite'}
          detail={
            <>
              <span className="text-slate-500 dark:text-slate-400">{correct ? 'Order: ' : 'Correct order: '}</span>
              <span className="font-mono font-black">{puzzle.solution.stages.map((st) => st.join(' + ')).join(' → ')}</span>
            </>
          }
          why={
            <ul className="space-y-2">
              {reasons.map((r) => (
                <li key={r} className="flex gap-2 text-callout leading-relaxed text-slate-700 dark:text-slate-200">
                  <Lightbulb size={18} className="mt-0.5 shrink-0 text-amber-500" />
                  {r}
                </li>
              ))}
            </ul>
          }
          onContinue={() => next()}
          continueLabel="Next puzzle"
        />
      ) : (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-app/95 pb-safe backdrop-blur dark:border-cockpit-line dark:bg-cockpit-bg/95">
          <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-3">
            <button type="button" className="btn-ghost min-h-[56px] shrink-0" onClick={() => setSequence([])} disabled={!sequence.length}>
              <RotateCcw size={18} /> Clear
            </button>
            <button type="button" className="btn-primary btn-lg flex-1" onClick={check} disabled={sequence.length !== labels.length}>
              Check order
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
