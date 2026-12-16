import { useMemo, useState, type ReactNode } from 'react'
import { CircleCheck, CircleX, Flame, Lightbulb, Play, RotateCcw, SkipForward, Trophy, Undo2 } from 'lucide-react'
import TrafficSceneRenderer, { RoadSign } from '../components/TrafficSceneRenderer'
import { useHotkeys, useLocalStorage } from '../hooks/useLocalStorage'
import { explain, generatePuzzle, isValidOrder, type Difficulty, type Puzzle } from '../lib/priority'
import { feedback } from '../lib/feedback'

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

export default function JunctionTrainer() {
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
    setStats((s) => {
      const streak = ok ? s.streak + 1 : 0
      return { played: s.played + 1, correct: s.correct + (ok ? 1 : 0), streak, best: Math.max(s.best, streak) }
    })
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Who goes first? Tap the vehicles in the order they pass.</h1>
        </div>
        <dl className="ml-auto flex items-center gap-5 text-sm">
          <Stat icon={<Flame size={15} className="text-orange-500" />} label="streak" value={stats.streak} />
          <Stat icon={<Trophy size={15} className="text-amber-500" />} label="best" value={stats.best} />
          <Stat label="accuracy" value={`${accuracy}%`} sub={`${stats.correct}/${stats.played}`} />
        </dl>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {DIFFICULTY.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => {
              setDifficulty(d.id)
              next(d.id)
            }}
            title={d.hint}
            className={`chip-tap ${
              difficulty === d.id ? 'border-brand-green bg-brand-green text-white dark:border-brand-greenBright dark:bg-brand-greenBright dark:text-[#04150d]' : 'border-slate-200 bg-white text-slate-600 dark:border-cockpit-line dark:bg-cockpit-surface dark:text-slate-300'
            }`}
          >
            {d.label}
            <span className="hidden font-semibold opacity-70 sm:inline">· {d.hint}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="relative">
          <TrafficSceneRenderer
            scene={puzzle.scene}
            interaction={{ stages: puzzle.solution.stages, replayToken: replay, onVehicleClick: checked ? undefined : tap, badges, badgeTones: tones }}
          />
          {checked && (
            <button type="button" onClick={() => setReplay((r) => r + 1)} className="btn absolute bottom-3 right-3 bg-black/65 text-white backdrop-blur hover:bg-black/75">
              <Play size={16} /> Replay <span className="kbd border-white/30 bg-white/10 text-white">R</span>
            </button>
          )}
        </div>

        <div className="space-y-4">
          {/* stays in reach above the tab bar on phones */}
          <section className="card sticky bottom-[76px] z-10 p-4 shadow-e2 lg:static lg:shadow-e1">
            <p className="label-caps">Your order</p>
            <div className="mt-3 flex min-h-[44px] flex-wrap items-center gap-2">
              {labels.map((_, i) => {
                const l = sequence[i]
                return (
                  <span
                    key={i}
                    className={`flex h-12 w-12 items-center justify-center rounded-md border-2 font-mono text-title3 font-bold ${
                      l ? 'border-brand-green bg-brand-greenSoft text-brand-green dark:border-brand-greenBright dark:bg-brand-green/15 dark:text-brand-greenBright' : 'border-dashed border-slate-300 text-slate-400 dark:border-cockpit-line dark:text-slate-500'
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
            {!checked && (
              <p className="mt-3 text-caption text-slate-500 dark:text-slate-400">
                Tap the vehicles in the order they pass<span className="desktop-only"> (or press their letters)</span>. Tap again to remove one. Vehicles whose paths do not cross can go together, in either order.
              </p>
            )}
            <div className="mt-4 flex gap-2">
              {checked ? (
                <button type="button" className="btn-primary btn-lg flex-1" onClick={() => next()}>
                  <SkipForward size={18} /> Next puzzle <span className="kbd border-white/30 bg-white/10 text-white">Enter</span>
                </button>
              ) : (
                <>
                  <button type="button" className="btn-primary btn-lg flex-1" onClick={check} disabled={sequence.length !== labels.length}>
                    Check order <span className="kbd border-white/30 bg-white/10 text-white">Enter</span>
                  </button>
                  <button type="button" className="btn-ghost min-h-[56px]" onClick={() => setSequence([])} disabled={!sequence.length}>
                    <RotateCcw size={18} /> Clear
                  </button>
                </>
              )}
            </div>
          </section>

          {checked && (
            <section className={`card overflow-hidden ${correct ? 'border-emerald-500/50' : 'border-rose-500/50'}`}>
              <div className={`flex items-center gap-2 px-5 py-3 text-title3 font-extrabold ${correct ? 'bg-brand-greenSoft text-brand-green dark:bg-brand-green/15 dark:text-brand-greenBright' : 'bg-brand-redSoft text-brand-red dark:bg-rose-500/15 dark:text-rose-300'}`}>
                {correct ? <CircleCheck size={22} className="animate-check-pop" /> : <CircleX size={22} />}
                {correct ? 'Correct order!' : `Not quite — you tapped ${sequence.join(' → ')}`}
              </div>
              <div className="px-5 py-4">
                <p className="label-caps">Correct order</p>
                <p className="mt-1 font-mono text-title3 font-bold text-slate-900 dark:text-white">{puzzle.solution.stages.map((s) => s.join(' + ')).join('  →  ')}</p>
                <ul className="mt-3 space-y-2">
                  {reasons.map((r) => (
                    <li key={r} className="flex gap-2 text-callout leading-relaxed text-slate-700 dark:text-slate-300">
                      <Lightbulb size={18} className="mt-0.5 shrink-0 text-amber-500" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          <section className="card p-4">
            <p className="label-caps mb-2">Reading the junction</p>
            <ul className="grid grid-cols-1 gap-2 text-caption text-slate-600 sm:grid-cols-3 dark:text-slate-400">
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
            <p className="mt-3 text-caption text-slate-500 dark:text-slate-400">Puzzles are generated and solved by a rules engine based on KET points 12 and 154–157. Arrows show each vehicle's intended path; blinking lights show turn signals.</p>
          </section>
        </div>
      </div>
    </div>
  )
}

function Stat({ icon, label, value, sub }: { icon?: ReactNode; label: string; value: string | number; sub?: string }) {
  return (
    <div className="flex items-center gap-1.5">
      {icon}
      <dd className="font-mono font-semibold text-slate-900 dark:text-white">{value}</dd>
      <dt className="text-slate-500 dark:text-slate-400">
        {label}
        {sub && <span className="ml-1">({sub})</span>}
      </dt>
    </div>
  )
}
