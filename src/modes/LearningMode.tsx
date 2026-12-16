import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronDown, ChevronRight, CircleCheck, CircleX, Clock, Flame, HelpCircle, Library, Sparkles, Target, TriangleAlert, X } from 'lucide-react'
import { CATEGORIES, QUESTION_BY_ID, QUESTIONS, type Question } from '../content'
import { checkAnswer, emptyAnswer, isAnswerComplete, shuffleSession, toggleOption, type Answer } from '../lib/quiz'
import { dueIds, formatInterval, mastery, type SrsStore } from '../lib/srs'
import type { LearnFilter } from '../lib/types'
import { useHotkeys, useNow } from '../hooks/useLocalStorage'
import { feedback } from '../lib/feedback'
import QuestionCard, { Explanation } from '../components/QuestionCard'
import { ConfirmSheet } from '../components/Sheet'
import { TrophyArt } from '../components/Illustrations'
import { TOPIC_FILL, TOPIC_ICON, TOPIC_TINT } from '../components/topicIcons'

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
/*  Hub: one recommended next step, then sets and topics               */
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
  // The single most useful thing to do next.
  const next: { f: LearnFilter; title: string; text: string } = c.due
    ? { f: 'due', title: 'Review what is due', text: `${c.due} question${c.due === 1 ? '' : 's'} ready to review — right before you would forget them.` }
    : c.mistakes
      ? { f: 'mistakes', title: 'Fix your mistakes', text: `${c.mistakes} question${c.mistakes === 1 ? '' : 's'} you got wrong. Get them right while they are fresh.` }
      : { f: 'new', title: Object.keys(store).length ? 'Learn something new' : 'Start learning', text: `${Math.min(SESSION_SIZE, c.fresh)} new questions, about 5 minutes.` }

  return (
    <div className="stagger space-y-8">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0A7D4F] via-[#0B8B57] to-[#17A86D] dark:from-[#0E3D29] dark:via-[#0F4A31] dark:to-[#15603F] p-5 text-white shadow-e2">
        <p className="text-caption font-bold uppercase tracking-wide text-white/75">Up next</p>
        <h2 className="mt-1 text-title2 font-extrabold">{next.title}</h2>
        <p className="mt-1 text-callout text-white/85">{next.text}</p>
        <button type="button" onClick={() => onStart(next.f)} className="btn btn-lg mt-5 w-full bg-white text-brand-green shadow-[0_4px_0_rgba(0,0,0,0.18)] active:translate-y-[2px] active:shadow-[0_2px_0_rgba(0,0,0,0.18)]">
          Start <ArrowRight size={20} />
        </button>
      </section>

      <section>
        <h2 className="mb-3 text-title3 font-bold">Practice sets</h2>
        <ul className="card stagger divide-y divide-slate-100 overflow-hidden dark:divide-cockpit-line">
          <SetRow tint={TOPIC_TINT[3]} icon={<Clock size={22} />} title="Review" text={c.due ? `${c.due} due now` : 'All caught up — come back tomorrow'} done={!c.due} onClick={() => onStart('due')} />
          <SetRow tint={TOPIC_TINT[6]} icon={<TriangleAlert size={22} />} title="Mistakes" text={c.mistakes ? `${c.mistakes} to fix` : 'No mistakes yet — they collect here'} done={!c.mistakes} onClick={() => onStart('mistakes')} />
          {drillIds.length > 0 && <SetRow tint={TOPIC_TINT[4]} icon={<Target size={22} />} title="Exam drill" text={`${drillIds.length} missed in your last exam`} onClick={() => onStart('drill')} />}
          <SetRow tint={TOPIC_TINT[8]} icon={<Sparkles size={22} />} title="New questions" text={c.fresh ? `${c.fresh} not seen yet` : 'You have seen every question'} done={!c.fresh} onClick={() => onStart('new')} />
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-title3 font-bold">Topics</h2>
        <ul className="card stagger divide-y divide-slate-100 overflow-hidden dark:divide-cockpit-line">
          {CATEGORIES.map((cat) => {
            const ids = QUESTIONS.filter((q) => q.category === cat.id).map((q) => q.id)
            const mastered = ids.filter((id) => mastery(store[id]) === 'mastered').length
            const seen = ids.filter((id) => store[id]).length
            const Icon = TOPIC_ICON[cat.id]
            return (
              <li key={cat.id}>
                <button type="button" onClick={() => onStart(cat.id)} className="flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-cockpit-raised">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md ${TOPIC_TINT[cat.id]}`}>
                    <Icon size={22} strokeWidth={2.25} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-bold" title={cat.name}>
                        {cat.short}
                      </span>
                      <span className="shrink-0 text-caption font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                        {seen}/{ids.length}
                      </span>
                    </span>
                    <MasteryBar seen={seen / ids.length} mastered={mastered / ids.length} fill={TOPIC_FILL[cat.id]} />
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-slate-400" />
                </button>
              </li>
            )
          })}
          <li>
            <button type="button" onClick={() => onStart('all')} className="flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-cockpit-raised">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600 dark:bg-cockpit-raised dark:text-slate-300">
                <Library size={20} />
              </span>
              <span className="flex-1 font-bold">All questions ({ALL_IDS.length})</span>
              <ChevronRight size={20} className="shrink-0 text-slate-400" />
            </button>
          </li>
        </ul>
      </section>
    </div>
  )
}

function SetRow({ icon, tint, title, text, onClick, done }: { icon: ReactNode; tint: string; title: string; text: string; onClick: () => void; done?: boolean }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-disabled={done}
        className="flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-cockpit-raised"
      >
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md ${done ? 'bg-brand-greenSoft text-brand-green dark:bg-brand-green/15 dark:text-brand-greenBright' : tint}`}
        >
          {done ? <CircleCheck size={22} /> : icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{title}</span>
          <span className="block text-callout text-slate-500 dark:text-slate-400">{text}</span>
        </span>
        {!done && <ChevronRight size={20} className="text-slate-400" />}
      </button>
    </li>
  )
}

/** Seen share in light green, mastered share in full green. */
function MasteryBar({ seen, mastered, fill }: { seen: number; mastered: number; fill: string }) {
  return (
    <span className="mt-2 block h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-cockpit-line" aria-hidden="true">
      <span className="bar-grow relative block h-full overflow-hidden rounded-full" style={{ width: `${Math.max(seen * 100, seen ? 4 : 0)}%` }}>
        <span className={`absolute inset-0 opacity-35 ${fill}`} />
        <span className={`absolute inset-y-0 left-0 rounded-full ${fill}`} style={{ width: seen ? `${(mastered / seen) * 100}%` : 0 }} />
      </span>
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
  const [why, setWhy] = useState(false)
  const [quitting, setQuitting] = useState(false)
  // Labels are fixed when the session starts, so they don't change after answering.
  const [labels] = useState(() => Object.fromEntries(ids.map((id) => [id, store[id] ? mastery(store[id]) : 'new'])))
  const done = index >= ids.length
  /** Options are shuffled once per session, so position gives nothing away. */
  const session = useMemo(() => shuffleSession(ids, QUESTION_BY_ID), [ids])
  const q = done ? null : session[ids[index]]
  const answer: Answer = answerState ?? (q ? emptyAnswer(q) : { kind: 'choice', selected: [] })
  const complete = !!q && isAnswerComplete(q, answer)
  const correct = revealed && q ? checkAnswer(q, answer) : false
  let streak = 0
  for (let i = results.length - 1; i >= 0 && results[i]; i--) streak++

  const check = () => {
    if (!q || !complete || revealed) return
    const ok = checkAnswer(q, answer)
    if (ok) feedback.correct()
    else feedback.wrong()
    setRevealed(true)
    setWhy(false)
    setResults((r) => [...r, ok])
    onAnswer(q.id, ok, guessed)
  }
  const next = () => {
    setIndex((i) => i + 1)
    setAnswer(null)
    setRevealed(false)
    setGuessed(false)
    setWhy(false)
    window.scrollTo({ top: 0 })
  }
  const close = () => (results.length > 0 && !done ? setQuitting(true) : onClose())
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
    else if (e.key === 'Escape') close()
  })

  if (done) return <Summary results={results} title={title} onClose={onClose} onAgain={onAgain} />

  const progress = (index + (revealed ? 1 : 0)) / ids.length
  const combo = streak >= 3

  return (
    <div className="flex min-h-[calc(100dvh-1rem)] flex-col">
      {/* top bar */}
      <div className="sticky top-0 z-20 -mx-4 flex items-center gap-2 bg-app/95 px-2 py-2 backdrop-blur dark:bg-cockpit-bg/95">
        <button type="button" onClick={close} className="flex h-12 w-12 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-cockpit-raised" aria-label="Close session">
          <X size={26} />
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-cockpit-line" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${title} progress`}>
          <div
            key={results.length}
            className={`relative h-full overflow-hidden rounded-full transition-[width,background-color] duration-500 ease-enter ${combo ? 'bg-brand-yellow' : 'bg-brand-green dark:bg-brand-greenBright'} ${results[results.length - 1] ? 'glint' : ''}`}
            style={{ width: `${Math.max(progress * 100, 3)}%` }}
          />
        </div>
        {combo ? (
          <span className="animate-pop flex min-w-[3.25rem] items-center justify-end gap-1 pr-2 text-callout font-extrabold tabular-nums text-amber-600 dark:text-amber-300" aria-label={`${streak} in a row`}>
            <Flame size={20} className="flame-live fill-brand-yellow text-amber-500" />
            {streak}
          </span>
        ) : (
          <span className="min-w-[3.25rem] pr-2 text-right text-callout font-bold tabular-nums text-slate-500 dark:text-slate-400">
            {index + 1}/{ids.length}
          </span>
        )}
      </div>

      {q && (
        <>
          <div className={`flex-1 pt-2 ${revealed ? (why ? 'pb-[60vh]' : 'pb-56') : 'pb-32'}`}>
            <p className="mb-3 text-caption font-semibold text-slate-500 dark:text-slate-400">
              {CATEGORIES.find((c) => c.id === q.category)?.short} · {labels[q.id]}
            </p>
            <QuestionCard key={q.id} question={q} answer={answer} onChange={(a) => !revealed && setAnswer(a)} revealed={revealed} bare hideExplanation />
          </div>

          {/* bottom action area */}
          {!revealed ? (
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-app/95 pb-safe backdrop-blur dark:border-cockpit-line dark:bg-cockpit-bg/95">
              <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-3">
                <button
                  type="button"
                  onClick={() => setGuessed((g) => !g)}
                  aria-pressed={guessed}
                  title="Mark this answer as a guess, so a lucky hit is not counted as known"
                  className={`btn min-h-[56px] shrink-0 border-2 px-4 ${guessed ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' : 'border-slate-200 bg-white text-slate-600 dark:border-cockpit-line dark:bg-cockpit-surface dark:text-slate-300'}`}
                >
                  <HelpCircle size={20} /> {guessed ? 'Guessing' : 'Not sure'}
                </button>
                <button type="button" onClick={check} disabled={!complete} className="btn-primary btn-lg flex-1">
                  Check
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`animate-banner-up fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t-4 pb-safe shadow-e3 ${
                correct ? 'border-brand-green bg-[#EAF6EF] dark:border-brand-greenBright dark:bg-[#11261C]' : 'border-brand-red bg-[#FDF0F0] dark:border-rose-400 dark:bg-[#2A1517]'
              }`}
              role="status"
            >
              <div className="mx-auto max-w-xl px-5 pt-4">
                <div className="flex items-center gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${correct ? 'bg-brand-green text-white dark:bg-brand-greenBright dark:text-[#04150d]' : 'bg-brand-red text-white'}`}>
                    {correct ? <CircleCheck size={24} className="animate-check-pop" /> : <CircleX size={24} />}
                  </span>
                  <p className={`flex-1 text-title2 font-extrabold ${correct ? 'text-brand-green dark:text-brand-greenBright' : 'text-brand-red dark:text-rose-300'}`}>
                    {correct ? (guessed ? 'Correct — lucky guess?' : streak >= 3 ? `${streak} in a row!` : 'Correct!') : 'Not quite'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setWhy((w) => !w)}
                    aria-expanded={why}
                    className="flex min-h-[44px] items-center gap-1 rounded-full px-3 text-callout font-bold text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
                  >
                    Why <ChevronDown size={18} className={`transition-transform ${why ? 'rotate-180' : ''}`} />
                  </button>
                </div>
                {!correct && q.type !== 'single' && q.type !== 'multi' && (
                  <p className="mt-2 text-body font-semibold text-ink dark:text-white">
                    <span className="text-slate-500 dark:text-slate-400">Correct answer: </span>
                    {correctAnswerText(q)}
                  </p>
                )}
                {why && (
                  <div className="mt-3 max-h-[40vh] overflow-y-auto rounded-lg bg-white/70 p-4 dark:bg-white/5">
                    <Explanation question={q} />
                    {store[q.id] && (
                      <p className="mt-3 text-caption font-semibold text-slate-500 dark:text-slate-400">
                        Comes back for review in {formatInterval(new Date(store[q.id].card.dueAt).getTime() - store[q.id].lastAt)}
                      </p>
                    )}
                  </div>
                )}
                <button type="button" onClick={next} className="btn-primary btn-lg my-4 w-full" autoFocus>
                  Continue <ArrowRight size={20} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmSheet
        open={quitting}
        title="End this session?"
        text={`You have answered ${results.length} of ${ids.length}. Your answers so far are saved.`}
        confirmLabel="End session"
        cancelLabel="Keep going"
        onConfirm={onClose}
        onCancel={() => setQuitting(false)}
      />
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
  const [shown, setShown] = useState(0)
  let best = 0
  let run = 0
  for (const r of results) best = Math.max(best, (run = r ? run + 1 : 0))

  useEffect(() => {
    if (pct >= 80) feedback.celebrate()
    // count the score up
    let n = 0
    const t = window.setInterval(() => {
      n++
      setShown(Math.min(n, right))
      if (n >= right) window.clearInterval(t)
    }, Math.max(30, 600 / Math.max(right, 1)))
    return () => window.clearInterval(t)
  }, [pct, right])

  return (
    <div className="flex min-h-[calc(100dvh-1rem)] flex-col pb-safe">
      <div className="animate-pop flex flex-1 flex-col items-center justify-center pt-10 text-center">
        <TrophyArt size={150} />
        <h2 className="mt-4 text-display font-black">{pct >= 80 ? 'Great session!' : pct >= 50 ? 'Good work' : 'Keep practising'}</h2>
        <p className="mt-1 text-callout text-slate-500 dark:text-slate-400">{title}</p>

        <div className="mt-8 grid w-full max-w-sm grid-cols-3 gap-3">
          <Stat value={`${shown}/${results.length}`} label="correct" />
          <Stat value={`${pct}%`} label="accuracy" />
          <Stat value={String(best)} label="best streak" icon={<Flame size={16} className="fill-brand-yellow text-amber-500" />} />
        </div>
        <p className="mt-8 max-w-sm text-callout text-slate-600 dark:text-slate-300">Questions you missed come back sooner. The ones you knew are scheduled further out, just before you would forget them.</p>
      </div>
      <div className="grid gap-3 py-4">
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

function Stat({ value, label, icon }: { value: string; label: string; icon?: ReactNode }) {
  return (
    <div className="card px-2 py-4">
      <p className="flex items-center justify-center gap-1 text-title2 font-extrabold tabular-nums">
        {icon}
        {value}
      </p>
      <p className="mt-0.5 text-caption font-semibold text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
}
