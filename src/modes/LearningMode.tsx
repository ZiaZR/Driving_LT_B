import { useMemo, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, CircleCheck, CircleX, Clock, HelpCircle, RotateCcw, Shuffle, Sparkles, Target, TriangleAlert } from 'lucide-react'
import { CATEGORIES, QUESTION_BY_ID, QUESTIONS } from '../content'
import { checkAnswer, emptyAnswer, isAnswerComplete, shuffle, toggleOption, type Answer } from '../lib/quiz'
import { dueIds, formatInterval, mastery, type SrsStore } from '../lib/srs'
import type { LearnFilter } from '../lib/types'
import { useHotkeys, useNow } from '../hooks/useLocalStorage'
import QuestionCard from '../components/QuestionCard'
import MasteryPill from '../components/MasteryPill'

interface Props {
  store: SrsStore
  onAnswer: (id: string, correct: boolean, guessed: boolean) => void
  filter: LearnFilter
  setFilter: (f: LearnFilter) => void
  drillIds: string[]
}

const ALL_IDS = QUESTIONS.map((q) => q.id)

/** Builds the id list for a study set from the store at the moment the set is opened. */
function buildSet(filter: LearnFilter, store: SrsStore, drillIds: string[]): string[] {
  if (filter === 'drill') return drillIds.filter((id) => QUESTION_BY_ID[id])
  if (filter === 'due') return dueIds(store, ALL_IDS)
  if (filter === 'new') return ALL_IDS.filter((id) => !store[id])
  if (filter === 'mistakes') return ALL_IDS.filter((id) => store[id] && !store[id].lastCorrect)
  if (filter === 'all') return ALL_IDS
  return QUESTIONS.filter((q) => q.category === filter).map((q) => q.id)
}

export default function LearningMode({ store, onAnswer, filter, setFilter, drillIds }: Props) {
  // A study set is snapshotted when it is opened so it does not reshuffle while answering.
  const [ids, setIds] = useState<string[]>(() => buildSet(filter, store, drillIds))
  const [index, setIndex] = useState(0)
  const [answerState, setAnswer] = useState<Answer | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [guessed, setGuessed] = useState(false)

  const safeIndex = Math.min(index, Math.max(0, ids.length - 1))
  const q = ids.length ? QUESTION_BY_ID[ids[safeIndex]] : null
  const answer: Answer = answerState ?? (q ? emptyAnswer(q) : { kind: 'choice', selected: [] })
  const complete = !!q && isAnswerComplete(q, answer)

  const resetCard = () => {
    setAnswer(null)
    setRevealed(false)
    setGuessed(false)
  }
  const openSet = (f: LearnFilter) => {
    setFilter(f)
    setIds(buildSet(f, store, drillIds))
    setIndex(0)
    resetCard()
  }
  const go = (i: number) => {
    if (!ids.length) return
    setIndex((i + ids.length) % ids.length)
    resetCard()
  }
  const check = () => {
    if (!q || !complete || revealed) return
    setRevealed(true)
    onAnswer(q.id, checkAnswer(q, answer), guessed)
  }
  const toggle = (i: number) => {
    if (revealed || !q || answer.kind !== 'choice' || (q.type !== 'single' && q.type !== 'multi')) return
    setAnswer({ kind: 'choice', selected: toggleOption(q, answer.selected, i) })
  }

  useHotkeys((e) => {
    if (!q) return
    const k = e.key.toUpperCase()
    if (/^[1-9]$/.test(e.key)) {
      e.preventDefault()
      toggle(Number(e.key) - 1)
    } else if (q.type === 'order' && answer.kind === 'order' && !revealed && q.scene.type === 'junction' && (q.scene.vehicles ?? []).some((v) => v.label === k)) {
      setAnswer({ kind: 'order', sequence: answer.sequence.includes(k) ? answer.sequence.filter((l) => l !== k) : [...answer.sequence, k] })
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (revealed) go(safeIndex + 1)
      else check()
    } else if (e.key === 'ArrowRight') go(safeIndex + 1)
    else if (e.key === 'ArrowLeft') go(safeIndex - 1)
    else if ((e.key === 'g' || e.key === 'G') && !revealed) setGuessed((g) => !g)
  })

  const now = useNow()
  const counts = useMemo(() => {
    return {
      due: dueIds(store, ALL_IDS, new Date(now)).length,
      new: ALL_IDS.filter((id) => !store[id]).length,
      mistakes: ALL_IDS.filter((id) => store[id] && !store[id].lastCorrect).length,
    }
  }, [store, now])
  const masteredIn = (ids2: string[]) => ids2.filter((id) => mastery(store[id]) === 'mastered').length
  const nextDue = useMemo(() => {
    const times = Object.values(store).map((r) => new Date(r.card.dueAt).getTime())
    return times.length ? Math.min(...times) : null
  }, [store])

  const wasCorrect = revealed && q ? checkAnswer(q, answer) : false
  const title =
    filter === 'all'
      ? 'All categories'
      : filter === 'due'
        ? 'Due for review'
        : filter === 'new'
          ? 'New questions'
          : filter === 'mistakes'
            ? 'Mistake bank'
            : filter === 'drill'
              ? 'Drill: missed exam questions'
              : CATEGORIES.find((c) => c.id === filter)?.name

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="card h-max p-3 lg:sticky lg:top-20">
        <p className="label-caps px-2 pb-2 pt-1">Study set</p>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          <FilterButton active={filter === 'due'} onClick={() => openSet('due')} icon={<Clock size={14} className="text-sky-500" />} label="Due for review" count={counts.due} />
          <FilterButton active={filter === 'new'} onClick={() => openSet('new')} icon={<Sparkles size={14} className="text-violet-500" />} label="New questions" count={counts.new} />
          <FilterButton active={filter === 'mistakes'} onClick={() => openSet('mistakes')} icon={<TriangleAlert size={14} className="text-amber-500" />} label="Mistake bank" count={counts.mistakes} />
          {drillIds.length > 0 && (
            <FilterButton active={filter === 'drill'} onClick={() => openSet('drill')} icon={<Target size={14} className="text-rose-500" />} label="Exam drill" count={drillIds.length} />
          )}
          <div className="my-1 hidden h-px bg-slate-200 lg:block dark:bg-cockpit-line" />
          <FilterButton active={filter === 'all'} onClick={() => openSet('all')} label="All categories" count={`${masteredIn(ALL_IDS)}/${ALL_IDS.length}`} />
          {CATEGORIES.map((c) => {
            const catIds = QUESTIONS.filter((x) => x.category === c.id).map((x) => x.id)
            return (
              <FilterButton
                key={c.id}
                active={filter === c.id}
                onClick={() => openSet(c.id)}
                label={
                  <>
                    <span className="mr-1 font-mono text-[11px] text-slate-400">{c.id}.</span>
                    {c.short}
                  </>
                }
                title={`${c.name} — mastered / total`}
                count={`${masteredIn(catIds)}/${catIds.length}`}
              />
            )
          })}
        </nav>
      </aside>

      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0">
            <p className="label-caps">Learning mode</p>
            <h1 className="truncate text-lg font-semibold text-slate-900 dark:text-white">{title}</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {ids.length ? safeIndex + 1 : 0}/{ids.length}
            </span>
            <button
              type="button"
              className="btn-ghost px-3"
              onClick={() => {
                setIds(shuffle(ids))
                setIndex(0)
                resetCard()
              }}
              disabled={ids.length < 2}
              title="Shuffle"
              aria-label="Shuffle"
            >
              <Shuffle size={15} />
            </button>
          </div>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-cockpit-line">
          <div className="h-full rounded-full bg-sky-500 transition-[width]" style={{ width: `${ids.length ? ((safeIndex + 1) / ids.length) * 100 : 0}%` }} />
        </div>

        {!q ? (
          <div className="card flex flex-col items-center gap-3 p-10 text-center">
            <CircleCheck size={40} className="text-emerald-500" />
            <p className="text-lg font-semibold text-slate-900 dark:text-white">{filter === 'due' ? 'All caught up' : 'Nothing here'}</p>
            <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
              {filter === 'due'
                ? nextDue
                  ? `No reviews due right now. The next one is due in ${formatInterval(nextDue - now)}.`
                  : 'Answer some questions first — each one is then scheduled for review just before you would forget it.'
                : filter === 'mistakes'
                  ? 'Your mistake bank is empty. Questions you get wrong land here until you answer them correctly.'
                  : filter === 'new'
                    ? 'You have seen every question at least once.'
                    : 'No questions in this set.'}
            </p>
            <div className="mt-2 flex gap-2">
              {filter !== 'new' && counts.new > 0 && (
                <button type="button" className="btn-primary" onClick={() => openSet('new')}>
                  Learn new questions ({counts.new})
                </button>
              )}
              <button type="button" className="btn-ghost" onClick={() => openSet('all')}>
                Study all categories
              </button>
            </div>
          </div>
        ) : (
          <>
            <QuestionCard
              key={q.id + safeIndex}
              question={q}
              answer={answer}
              onChange={(a) => !revealed && setAnswer(a)}
              revealed={revealed}
              number={safeIndex + 1}
              total={ids.length}
              headerRight={<MasteryPill store={store} id={q.id} />}
            />
            {revealed && (
              <div
                className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold ${wasCorrect ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'}`}
                role="status"
              >
                {wasCorrect ? <CircleCheck size={18} /> : <CircleX size={18} />}
                <span className="flex-1">
                  {wasCorrect
                    ? guessed
                      ? 'Correct — marked as a guess, so it comes back sooner.'
                      : 'Correct — point scored.'
                    : q.type === 'multi'
                      ? 'Not scored — multi-select needs every correct option and no wrong ones. Amber = missed, red = wrong.'
                      : q.type === 'numeric'
                        ? 'Incorrect — the correct value is shown under your answer.'
                        : q.type === 'order'
                          ? 'Not quite — the badges now show the correct passing order. Press Replay to watch it.'
                          : 'Incorrect — the right answer is highlighted in amber.'}
                </span>
                {store[q.id] && (
                  <span className="shrink-0 text-xs font-medium opacity-80">next review in {formatInterval(new Date(store[q.id].card.dueAt).getTime() - store[q.id].lastAt)}</span>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" className="btn-ghost" onClick={() => go(safeIndex - 1)}>
                <ChevronLeft size={16} /> Previous
              </button>
              <div className="flex flex-wrap gap-2">
                {!revealed && (
                  <button
                    type="button"
                    onClick={() => setGuessed((g) => !g)}
                    aria-pressed={guessed}
                    className={`btn border ${guessed ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300' : 'border-slate-300 text-slate-600 hover:border-violet-400 dark:border-cockpit-line dark:text-slate-300'}`}
                    title="Mark this answer as a guess so a lucky hit is not counted as known"
                  >
                    <HelpCircle size={15} /> I'm guessing <span className="kbd">G</span>
                  </button>
                )}
                {revealed && (
                  <button type="button" className="btn-ghost" onClick={resetCard}>
                    <RotateCcw size={15} /> Retry
                  </button>
                )}
                {revealed ? (
                  <button type="button" className="btn-primary" onClick={() => go(safeIndex + 1)}>
                    Next <ChevronRight size={16} />
                  </button>
                ) : (
                  <button type="button" className="btn-primary" onClick={check} disabled={!complete}>
                    Check answer <span className="kbd border-white/30 bg-white/10 text-white">Enter</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function FilterButton({ active, onClick, label, count, icon, title }: { active: boolean; onClick: () => void; label: ReactNode; count: ReactNode; icon?: ReactNode; title?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
        active ? 'bg-sky-500/10 font-semibold text-sky-700 dark:text-sky-300' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-cockpit-raised'
      }`}
    >
      {icon}
      <span className="flex-1 whitespace-nowrap">{label}</span>
      <span className="font-mono text-[11px] text-slate-400">{count}</span>
    </button>
  )
}
