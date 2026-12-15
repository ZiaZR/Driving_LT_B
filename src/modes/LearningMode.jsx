import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, CircleCheck, CircleX, RotateCcw, Shuffle, Target, TriangleAlert } from 'lucide-react'
import { CATEGORIES, QUESTIONS_DB } from '../data/ketDatabase'
import { isAnswerCorrect, QUESTION_BY_ID, shuffle, toggleOption } from '../lib/quiz'
import { useHotkeys } from '../hooks/useLocalStorage'
import QuestionCard from '../components/QuestionCard'

/**
 * filter: 'all' | 1..9 | 'mistakes' | 'drill'
 * drillIds: question ids handed over from the exam results screen.
 */
export default function LearningMode({ progress, onAnswer, filter, setFilter, drillIds }) {
  const [order, setOrder] = useState(null) // shuffled id list or null
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState([])
  const [revealed, setRevealed] = useState(false)
  // the mistake bank is snapshotted when the set is opened so the list does not jump while answering
  const [mistakeSnapshot, setMistakeSnapshot] = useState(() => progress.mistakes)

  const baseIds = useMemo(() => {
    if (filter === 'drill') return drillIds.filter((id) => QUESTION_BY_ID[id])
    if (filter === 'mistakes') return mistakeSnapshot.filter((id) => QUESTION_BY_ID[id])
    if (filter === 'all') return QUESTIONS_DB.map((q) => q.id)
    return QUESTIONS_DB.filter((q) => q.category === filter).map((q) => q.id)
  }, [filter, drillIds, mistakeSnapshot])

  const ids = order && order.length === baseIds.length ? order : baseIds
  const safeIndex = Math.min(index, Math.max(0, ids.length - 1))
  const q = ids.length ? QUESTION_BY_ID[ids[safeIndex]] : null

  const resetCard = () => {
    setSelected([])
    setRevealed(false)
  }
  const changeFilter = (f) => {
    if (f === 'mistakes') setMistakeSnapshot(progress.mistakes)
    setFilter(f)
    setOrder(null)
    setIndex(0)
    resetCard()
  }
  const go = (i) => {
    if (!ids.length) return
    setIndex((i + ids.length) % ids.length)
    resetCard()
  }
  const check = () => {
    if (!q || !selected.length || revealed) return
    setRevealed(true)
    onAnswer(q.id, isAnswerCorrect(q, selected))
  }
  const toggle = (i) => !revealed && q && setSelected((s) => toggleOption(q, s, i))

  useHotkeys((e) => {
    if (!q) return
    if (/^[1-9]$/.test(e.key)) {
      e.preventDefault()
      toggle(Number(e.key) - 1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (revealed) go(safeIndex + 1)
      else check()
    } else if (e.key === 'ArrowRight') go(safeIndex + 1)
    else if (e.key === 'ArrowLeft') go(safeIndex - 1)
  })

  const countFor = (f) =>
    f === 'all' ? QUESTIONS_DB.length : f === 'mistakes' ? progress.mistakes.length : QUESTIONS_DB.filter((x) => x.category === f).length
  const doneFor = (f) => {
    const list = f === 'all' ? QUESTIONS_DB : QUESTIONS_DB.filter((x) => x.category === f)
    return list.filter((x) => progress.answered[x.id]?.correct).length
  }

  const wasCorrect = revealed && q && isAnswerCorrect(q, selected)

  return (
    <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="card h-max p-3 lg:sticky lg:top-20">
        <p className="label-caps px-2 pb-2 pt-1">Study set</p>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {drillIds.length > 0 && (
            <FilterButton active={filter === 'drill'} onClick={() => changeFilter('drill')} icon={<Target size={14} className="text-sky-500" />} label="Exam drill" count={drillIds.length} />
          )}
          <FilterButton
            active={filter === 'mistakes'}
            onClick={() => changeFilter('mistakes')}
            icon={<TriangleAlert size={14} className="text-amber-500" />}
            label="Mistake bank"
            count={countFor('mistakes')}
          />
          <FilterButton active={filter === 'all'} onClick={() => changeFilter('all')} label="All categories" count={`${doneFor('all')}/${countFor('all')}`} />
          <div className="my-1 hidden h-px bg-slate-200 lg:block dark:bg-cockpit-line" />
          {CATEGORIES.map((c) => (
            <FilterButton
              key={c.id}
              active={filter === c.id}
              onClick={() => changeFilter(c.id)}
              label={
                <>
                  <span className="mr-1 font-mono text-[11px] text-slate-400">{c.id}.</span>
                  {c.short}
                </>
              }
              title={c.name}
              count={`${doneFor(c.id)}/${countFor(c.id)}`}
            />
          ))}
        </nav>
      </aside>

      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0">
            <p className="label-caps">Learning mode</p>
            <h1 className="truncate text-lg font-semibold text-slate-900 dark:text-white">
              {filter === 'all'
                ? 'All categories'
                : filter === 'mistakes'
                  ? 'Mistake bank'
                  : filter === 'drill'
                    ? 'Drill: missed exam questions'
                    : CATEGORIES.find((c) => c.id === filter)?.name}
            </h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {ids.length ? safeIndex + 1 : 0}/{ids.length}
            </span>
            <button
              type="button"
              className="btn-ghost px-3"
              onClick={() => {
                setOrder(shuffle(baseIds))
                setIndex(0)
                resetCard()
              }}
              disabled={ids.length < 2}
              title="Shuffle"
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
            <p className="text-lg font-semibold text-slate-900 dark:text-white">Nothing here</p>
            <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
              {filter === 'mistakes'
                ? 'Your mistake bank is empty. Questions you get wrong in learning mode or in an exam land here until you answer them correctly.'
                : 'No questions in this set.'}
            </p>
            <button type="button" className="btn-ghost mt-2" onClick={() => changeFilter('all')}>
              Study all categories
            </button>
          </div>
        ) : (
          <>
            <QuestionCard
              key={q.id + safeIndex}
              question={q}
              selected={selected}
              onToggle={toggle}
              revealed={revealed}
              number={safeIndex + 1}
              total={ids.length}
              headerRight={
                progress.answered[q.id] ? (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    seen {progress.answered[q.id].attempts}× · {progress.answered[q.id].correct ? 'last: correct' : 'last: wrong'}
                  </span>
                ) : null
              }
            />
            {revealed && (
              <div
                className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold ${wasCorrect ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'}`}
                role="status"
              >
                {wasCorrect ? <CircleCheck size={18} /> : <CircleX size={18} />}
                {wasCorrect
                  ? 'Correct — point scored.'
                  : q.type === 'multi'
                    ? 'Not scored — multi-select needs every correct option and no wrong ones. Amber = missed, red = wrong.'
                    : 'Incorrect — the right answer is highlighted in amber.'}
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <button type="button" className="btn-ghost" onClick={() => go(safeIndex - 1)}>
                <ChevronLeft size={16} /> Previous
              </button>
              <div className="flex gap-2">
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
                  <button type="button" className="btn-primary" onClick={check} disabled={!selected.length}>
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

function FilterButton({ active, onClick, label, count, icon, title }) {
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
