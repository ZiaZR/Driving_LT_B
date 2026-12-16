import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronRight, CircleCheck, CircleX, Clock, HelpCircle, Library, Sparkles, Target, Trophy, TriangleAlert, X } from 'lucide-react'
import { CATEGORIES, QUESTION_BY_ID, QUESTIONS, type Question } from '../content'
import { checkAnswer, emptyAnswer, isAnswerComplete, shuffleSession, toggleOption, type Answer } from '../lib/quiz'
import { dueIds, formatInterval, mastery, type SrsStore } from '../lib/srs'
import type { LearnFilter } from '../lib/types'
import { useHotkeys, useNow } from '../hooks/useLocalStorage'
import QuestionCard, { Explanation } from '../components/QuestionCard'

interface Props {
  store: SrsStore
  onAnswer: (id: string, correct: boolean, guessed: boolean) => void
  filter: LearnFilter
  setFilter: (f: LearnFilter) => void
  drillIds: string[]
  /** Start a session straight away (opened from Home) instead of showing the set picker. */
  autoStart?: boolean
  /** Tells the app to hide its header and tab bar during a session. */
  onFocusChange?: (focus: boolean) => void
}

const ALL_IDS = QUESTIONS.map((q) => q.id)
/** Short sessions keep focus high; the set continues in the next session. */
const SESSION_SIZE = 15

function buildSet(filter: LearnFilter, store: SrsStore, drillIds: string[]): string[] {
  if (filter === 'drill') return drillIds.filter((id) => QUESTION_BY_ID[id])
  if (filter === 'due') return dueIds(store, ALL_IDS)
  if (filter === 'new') return ALL_IDS.filter((id) => !store[id])
  if (filter === 'mistakes') return ALL_IDS.filter((id) => store[id] && !store[id].lastCorrect)
  if (filter === 'all') return ALL_IDS
  return QUESTIONS.filter((q) => q.category === filter).map((q) => q.id)
}

function setTitle(f: LearnFilter): string {
  if (f === 'due') return 'Review'
  if (f === 'new') return 'New questions'
  if (f === 'mistakes') return 'Mistakes'
  if (f === 'drill') return 'Exam drill'
  if (f === 'all') return 'All questions'
  return CATEGORIES.find((c) => c.id === f)?.short ?? 'Questions'
}

export default function LearningMode({ store, onAnswer, filter, setFilter, drillIds, autoStart = false, onFocusChange }: Props) {
  const [session, setSession] = useState<string[] | null>(() => {
    if (!autoStart) return null
    const ids = buildSet(filter, store, drillIds).slice(0, SESSION_SIZE)
    return ids.length ? ids : null
  })

  useEffect(() => {
    onFocusChange?.(session !== null)
    return () => onFocusChange?.(false)
  }, [session, onFocusChange])

  const start = (f: LearnFilter) => {
    setFilter(f)
    const ids = buildSet(f, store, drillIds).slice(0, SESSION_SIZE)
    if (ids.length) {
      setSession(ids)
      window.scrollTo({ top: 0 })
    }
  }

  if (session) {
    return <Session key={session.join()} ids={session} title={setTitle(filter)} store={store} onAnswer={onAnswer} onClose={() => setSession(null)} onAgain={() => start(filter)} />
  }
  return <Hub store={store} drillIds={drillIds} onStart={start} />
}

/* ------------------------------------------------------------------ */
/*  Set picker                                                         */
/* ------------------------------------------------------------------ */

function Hub({ store, drillIds, onStart }: { store: SrsStore; drillIds: string[]; onStart: (f: LearnFilter) => void }) {
  const now = useNow()
  const c = useMemo(
    () => ({
      due: dueIds(store, ALL_IDS, new Date(now)).length,
      fresh: ALL_IDS.filter((id) => !store[id]).length,
      mistakes: ALL_IDS.filter((id) => store[id] && !store[id].lastCorrect).length,
    }),
    [store, now],
  )
  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-3">
        <SetCard icon={<Clock size={22} />} tint="bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" title="Review" text={c.due ? `${c.due} due now` : 'Nothing due — great!'} disabled={!c.due} onClick={() => onStart('due')} />
        <SetCard icon={<Sparkles size={22} />} tint="bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" title="New questions" text={`${c.fresh} not seen yet`} disabled={!c.fresh} onClick={() => onStart('new')} />
        <SetCard icon={<TriangleAlert size={22} />} tint="bg-brand-redSoft text-brand-red dark:bg-rose-500/15 dark:text-rose-300" title="Mistakes" text={c.mistakes ? `${c.mistakes} to fix` : 'No mistakes to fix'} disabled={!c.mistakes} onClick={() => onStart('mistakes')} />
        {drillIds.length > 0 && <SetCard icon={<Target size={22} />} tint="bg-brand-yellowSoft text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" title="Exam drill" text={`${drillIds.length} missed in your last exam`} onClick={() => onStart('drill')} />}
      </section>

      <section>
        <h2 className="mb-3 text-[1.05rem] font-bold">Topics</h2>
        <ul className="card divide-y divide-slate-100 dark:divide-cockpit-line">
          {CATEGORIES.map((cat) => {
            const ids = QUESTIONS.filter((q) => q.category === cat.id).map((q) => q.id)
            const done = ids.filter((id) => mastery(store[id]) === 'mastered').length
            const seen = ids.filter((id) => store[id]).length
            const pct = ids.length ? seen / ids.length : 0
            return (
              <li key={cat.id}>
                <button type="button" onClick={() => onStart(cat.id)} className="flex w-full items-center gap-4 px-4 py-3.5 text-left">
                  <ProgressRing value={pct} label={String(cat.id)} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold" title={cat.name}>
                      {cat.short}
                    </span>
                    <span className="block text-[0.85rem] text-slate-500 dark:text-slate-400">
                      {seen}/{ids.length} seen{done ? ` · ${done} mastered` : ''}
                    </span>
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-slate-400" />
                </button>
              </li>
            )
          })}
          <li>
            <button type="button" onClick={() => onStart('all')} className="flex w-full items-center gap-4 px-4 py-3.5 text-left">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-cockpit-raised dark:text-slate-300">
                <Library size={20} />
              </span>
              <span className="flex-1 font-semibold">All questions ({ALL_IDS.length})</span>
              <ChevronRight size={20} className="shrink-0 text-slate-400" />
            </button>
          </li>
        </ul>
      </section>
    </div>
  )
}

function SetCard({ icon, tint, title, text, onClick, disabled }: { icon: ReactNode; tint: string; title: string; text: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-disabled={disabled}
      className={`card flex w-full items-center gap-4 p-4 text-left transition active:scale-[0.99] ${disabled ? 'opacity-60' : 'hover:border-slate-300 dark:hover:border-slate-600'}`}
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tint}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="block text-[0.9rem] text-slate-500 dark:text-slate-400">{text}</span>
      </span>
      <ChevronRight size={20} className="text-slate-400" />
    </button>
  )
}

function ProgressRing({ value, label }: { value: number; label: string }) {
  const r = 18
  const c = 2 * Math.PI * r
  return (
    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center">
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={r} fill="none" strokeWidth="4" className="stroke-slate-100 dark:stroke-cockpit-line" />
        {value > 0 && <circle cx="22" cy="22" r={r} fill="none" strokeWidth="4" strokeLinecap="round" stroke="#0A7D4F" strokeDasharray={`${c * value} ${c}`} />}
      </svg>
      <span className="text-[0.85rem] font-bold">{label}</span>
    </span>
  )
}

/* ------------------------------------------------------------------ */
/*  Full-screen session                                                */
/* ------------------------------------------------------------------ */

function Session({
  ids,
  title,
  store,
  onAnswer,
  onClose,
  onAgain,
}: {
  ids: string[]
  title: string
  store: SrsStore
  onAnswer: (id: string, correct: boolean, guessed: boolean) => void
  onClose: () => void
  onAgain: () => void
}) {
  const [index, setIndex] = useState(0)
  const [answerState, setAnswer] = useState<Answer | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [guessed, setGuessed] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
  const done = index >= ids.length
  /** Options are shuffled once per session, so position gives nothing away. */
  const session = useMemo(() => shuffleSession(ids, QUESTION_BY_ID), [ids])
  const q = done ? null : session[ids[index]]
  const answer: Answer = answerState ?? (q ? emptyAnswer(q) : { kind: 'choice', selected: [] })
  const complete = !!q && isAnswerComplete(q, answer)
  const correct = revealed && q ? checkAnswer(q, answer) : false

  const check = () => {
    if (!q || !complete || revealed) return
    const ok = checkAnswer(q, answer)
    setRevealed(true)
    setResults((r) => [...r, ok])
    onAnswer(q.id, ok, guessed)
  }
  const next = () => {
    setIndex((i) => i + 1)
    setAnswer(null)
    setRevealed(false)
    setGuessed(false)
    window.scrollTo({ top: 0 })
  }
  const toggle = (i: number) => {
    if (revealed || !q || answer.kind !== 'choice' || (q.type !== 'single' && q.type !== 'multi')) return
    setAnswer({ kind: 'choice', selected: toggleOption(q, answer.selected, i) })
  }

  useHotkeys((e) => {
    if (!q) {
      if (e.key === 'Enter') onClose()
      return
    }
    const k = e.key.toUpperCase()
    if (/^[1-9]$/.test(e.key)) {
      e.preventDefault()
      toggle(Number(e.key) - 1)
    } else if (q.type === 'order' && answer.kind === 'order' && !revealed && q.scene.type === 'junction' && (q.scene.vehicles ?? []).some((v) => v.label === k)) {
      setAnswer({ kind: 'order', sequence: answer.sequence.includes(k) ? answer.sequence.filter((l) => l !== k) : [...answer.sequence, k] })
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (revealed) next()
      else check()
    } else if (k === 'G' && !revealed) setGuessed((g) => !g)
    else if (e.key === 'Escape') onClose()
  })

  const progress = (index + (revealed ? 1 : 0)) / ids.length

  return (
    <div className="flex min-h-[calc(100dvh-1rem)] flex-col">
      {/* top bar */}
      <div className="sticky top-0 z-20 -mx-4 flex items-center gap-3 bg-app/95 px-4 py-3 backdrop-blur dark:bg-cockpit-bg/95">
        <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-cockpit-raised" aria-label="Close session">
          <X size={24} />
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-cockpit-line" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${title} progress`}>
          <div className="h-full rounded-full bg-brand-green transition-[width] duration-500 dark:bg-brand-greenBright" style={{ width: `${progress * 100}%` }} />
        </div>
        <span className="w-12 text-right text-[0.9rem] font-bold tabular-nums text-slate-500">
          {Math.min(index + 1, ids.length)}/{ids.length}
        </span>
      </div>

      {done ? (
        <Summary results={results} title={title} onClose={onClose} onAgain={onAgain} />
      ) : (
        q && (
          <>
            <div className="flex-1 pb-40 pt-2">
              <p className="mb-3 text-[0.85rem] font-semibold text-slate-500 dark:text-slate-400">
                {CATEGORIES.find((c) => c.id === q.category)?.short}
                {store[q.id] ? ` · ${mastery(store[q.id])}` : ' · new'}
              </p>
              <QuestionCard key={q.id} question={q} answer={answer} onChange={(a) => !revealed && setAnswer(a)} revealed={revealed} bare hideExplanation />
            </div>

            {/* bottom action area */}
            {!revealed ? (
              <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-app/95 pb-safe backdrop-blur dark:border-cockpit-line dark:bg-cockpit-bg/95">
                <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setGuessed((g) => !g)}
                    aria-pressed={guessed}
                    title="Mark as a guess so a lucky hit is not counted as known"
                    className={`btn shrink-0 rounded-2xl border-2 px-3 py-3.5 ${guessed ? 'border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' : 'border-slate-200 bg-white text-slate-600 dark:border-cockpit-line dark:bg-cockpit-surface dark:text-slate-300'}`}
                  >
                    <HelpCircle size={18} /> Guess
                  </button>
                  <button type="button" onClick={check} disabled={!complete} className="btn-primary btn-lg flex-1">
                    Check
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`animate-sheet-up fixed inset-x-0 bottom-0 z-30 rounded-t-3xl pb-safe shadow-[0_-12px_30px_-12px_rgba(0,0,0,0.25)] ${
                  correct ? 'bg-brand-greenSoft dark:bg-[#0f2a1e]' : 'bg-brand-redSoft dark:bg-[#2a1416]'
                }`}
                role="status"
              >
                <div className="mx-auto max-w-xl px-5 pt-5">
                  <p className={`flex items-center gap-2 text-[1.3rem] font-extrabold ${correct ? 'text-brand-green dark:text-brand-greenBright' : 'text-brand-red dark:text-rose-300'}`}>
                    {correct ? <CircleCheck size={28} /> : <CircleX size={28} />}
                    {correct ? (guessed ? 'Correct — lucky guess?' : 'Correct!') : 'Not quite'}
                  </p>
                  <div className="mt-3 max-h-[38vh] overflow-y-auto pr-1">
                    {!correct && (
                      <p className="mb-3 rounded-xl bg-white/70 px-3 py-2 text-[0.97rem] font-semibold text-ink dark:bg-white/10 dark:text-white">
                        <span className="text-slate-500 dark:text-slate-400">Correct answer: </span>
                        {correctAnswerText(q)}
                      </p>
                    )}
                    <Explanation question={q} />
                    {store[q.id] && (
                      <p className="mt-3 text-[0.85rem] font-semibold text-slate-500 dark:text-slate-400">
                        Comes back for review in {formatInterval(new Date(store[q.id].card.dueAt).getTime() - store[q.id].lastAt)}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={next}
                    className={`btn btn-lg my-4 w-full text-white ${correct ? 'bg-brand-green hover:bg-brand-greenDark' : 'bg-brand-red hover:bg-[#a31f25]'}`}
                    autoFocus
                  >
                    Continue <ArrowRight size={20} />
                  </button>
                </div>
              </div>
            )}
          </>
        )
      )}
    </div>
  )
}

function correctAnswerText(q: Question): string {
  if (q.type === 'numeric') return `${q.answer} ${q.unit}`
  if (q.type === 'order') return q.answer.map((st) => st.join(' + ')).join(' → ')
  return q.correct.map((i) => q.options[i]).join(' · ')
}

function Summary({ results, title, onClose, onAgain }: { results: boolean[]; title: string; onClose: () => void; onAgain: () => void }) {
  const right = results.filter(Boolean).length
  const pct = results.length ? Math.round((right / results.length) * 100) : 0
  return (
    <div className="animate-pop flex flex-1 flex-col items-center justify-center py-10 text-center">
      <span className={`flex h-20 w-20 items-center justify-center rounded-full ${pct >= 80 ? 'bg-brand-greenSoft text-brand-green' : 'bg-brand-yellowSoft text-amber-600'} dark:bg-white/10`}>
        <Trophy size={40} />
      </span>
      <h2 className="mt-5 text-[1.7rem] font-extrabold">{pct >= 80 ? 'Great session!' : pct >= 50 ? 'Good work' : 'Keep practising'}</h2>
      <p className="mt-1 text-slate-500 dark:text-slate-400">{title}</p>
      <p className="mt-6 text-[3rem] font-extrabold leading-none tabular-nums">
        {right}
        <span className="text-[1.5rem] text-slate-400">/{results.length}</span>
      </p>
      <p className="mt-1 font-semibold text-slate-500 dark:text-slate-400">correct · {pct}%</p>
      <p className="mt-6 max-w-sm text-[0.95rem] text-slate-600 dark:text-slate-300">Questions you missed come back sooner; the ones you knew are scheduled further out.</p>
      <div className="mt-8 grid w-full max-w-sm gap-3">
        <button type="button" onClick={onAgain} className="btn-primary btn-lg w-full">
          Next session <ArrowRight size={20} />
        </button>
        <button type="button" onClick={onClose} className="btn-ghost btn-lg w-full">
          Done
        </button>
      </div>
    </div>
  )
}
