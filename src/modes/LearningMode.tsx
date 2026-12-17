import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowRight, ChevronRight, CircleCheck, Star, Clock, Flame, HelpCircle, Library, Sparkles, Target, TriangleAlert, X } from 'lucide-react'
import { CATEGORIES, QUESTION_BY_ID, QUESTIONS, type Question } from '../content'
import { checkAnswer, emptyAnswer, isAnswerComplete, shuffleSession, toggleOption, type Answer } from '../lib/quiz'
import { dueIds, formatInterval, mastery, type SrsStore } from '../lib/srs'
import type { LearnFilter } from '../lib/types'
import { useHotkeys, useNow } from '../hooks/useLocalStorage'
import { feedback, praise } from '../lib/feedback'
import QuestionCard, { Explanation } from '../components/QuestionCard'
import FeedbackBanner from '../components/FeedbackBanner'
import { ConfirmSheet } from '../components/Sheet'
import { CaughtUpArt, KeepGoingArt, TrophyArt } from '../components/Illustrations'
import { dailyGoal, dayKey, streak, type Activity } from '../lib/activity'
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
  /** Answers per day, for the end-of-session goal ring and streak. */
  activity: Activity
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

export default function LearningMode({ store, onAnswer, filter, setFilter, drillIds, autoStart = false, onFocusChange, activity }: Props) {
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
    return <Session key={session.join()} ids={session} title={setTitle(filter)} store={store} activity={activity} onAnswer={onAnswer} onClose={() => setSession(null)} onAgain={() => start(filter)} />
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
  const topics = useMemo(
    () =>
      CATEGORIES.map((cat) => {
        const ids = QUESTIONS.filter((q) => q.category === cat.id).map((q) => q.id)
        return { cat, total: ids.length, seen: ids.filter((id) => store[id]).length, mastered: ids.filter((id) => mastery(store[id]) === 'mastered').length }
      }),
    [store],
  )
  // The path's current stop: the first topic you have not finished seeing.
  const current = topics.find((t) => t.seen < t.total)?.cat.id ?? topics[0].cat.id
  // The single most useful thing to do next.
  const next: { f: LearnFilter; title: string; text: string } = c.due
    ? { f: 'due', title: `Review ${Math.min(c.due, SESSION_SIZE)} questions`, text: `${c.due} due · about 5 minutes — right before you would forget them.` }
    : c.mistakes
      ? { f: 'mistakes', title: 'Fix your mistakes', text: `${c.mistakes} question${c.mistakes === 1 ? '' : 's'} you got wrong. Get them right while they are fresh.` }
      : { f: 'new', title: Object.keys(store).length ? 'Learn something new' : 'Start learning', text: `${Math.min(SESSION_SIZE, c.fresh)} new questions, about 5 minutes.` }
  const started = Object.keys(store).length > 0
  const caughtUp = started && !c.due && !c.mistakes
  const tiles: { tint: string; icon: ReactNode; title: string; text: string; onClick?: () => void }[] = []
  if (caughtUp) tiles.push({ tint: 'bg-brand-greenSoft text-brand-green dark:bg-brand-green/15 dark:text-brand-greenBright', icon: <CircleCheck size={22} />, title: 'All caught up', text: 'Nothing due, no mistakes' })
  if (c.due) tiles.push({ tint: TOPIC_TINT[3], icon: <Clock size={22} />, title: 'Review', text: `${c.due} due now`, onClick: () => onStart('due') })
  if (c.mistakes) tiles.push({ tint: TOPIC_TINT[6], icon: <TriangleAlert size={22} />, title: 'Mistakes', text: `${c.mistakes} to fix`, onClick: () => onStart('mistakes') })
  if (drillIds.length) tiles.push({ tint: TOPIC_TINT[4], icon: <Target size={22} />, title: 'Exam drill', text: `${drillIds.length} from your exam`, onClick: () => onStart('drill') })
  if (c.fresh) tiles.push({ tint: TOPIC_TINT[8], icon: <Sparkles size={22} />, title: 'New', text: started ? `${c.fresh} not seen yet` : `${c.fresh} questions to discover`, onClick: () => onStart('new') })

  return (
    <div className="space-y-8">
      <section className="hero-gradient relative overflow-hidden rounded-2xl p-5 text-white shadow-e2">
        <p className="text-caption font-bold uppercase tracking-wide text-white/80">Up next</p>
        <h2 className="mt-1 text-title2 font-black">{next.title}</h2>
        <p className="mt-1 text-callout text-white/90">{next.text}</p>
        <button type="button" onClick={() => onStart(next.f)} className="btn btn-lg mt-5 w-full bg-white text-brand-green shadow-[0_4px_0_rgba(0,0,0,0.18)] active:translate-y-[2px] active:shadow-[0_2px_0_rgba(0,0,0,0.18)]">
          Start <ArrowRight size={20} />
        </button>
      </section>

      <section className="grid grid-cols-2 gap-3">
        {tiles.map((t, i) => (
          <QuickTile key={t.title} {...t} wide={tiles.length % 2 === 1 && i === tiles.length - 1} />
        ))}
      </section>

      <section>
        <h2 className="mb-1 text-title3 font-black">Your path</h2>
        <p className="mb-4 text-callout text-slate-500 dark:text-slate-400">Nine topics, the same as the Regitra exam.</p>
        <ol className="relative mx-auto flex max-w-xs flex-col items-center gap-2">
          {topics.map((t, i) => {
            const Icon = TOPIC_ICON[t.cat.id]
            const isCurrent = t.cat.id === current
            const done = t.seen === t.total
            const lit = isCurrent || done || t.seen > 0
            // a gentle sine zigzag around the centre, like a game map
            const shift = Math.round(Math.sin((i * Math.PI) / 2) * 64)
            return (
              <li key={t.cat.id} className="flex flex-col items-center" style={{ transform: `translateX(${shift}px)` }}>
                {isCurrent && <span className="mb-1 animate-bounce rounded-full bg-brand-yellow px-3 py-1 text-micro font-black uppercase text-amber-950 shadow-e1">Start here</span>}
                <button type="button" onClick={() => onStart(t.cat.id)} className="group flex flex-col items-center gap-1.5 rounded-2xl p-1 transition active:scale-[0.95]" aria-label={`${t.cat.name}: ${t.seen} of ${t.total} seen`}>
                  <span className="relative">
                    <TopicRing value={t.seen / t.total} mastered={t.mastered / t.total} tint={TOPIC_TINT[t.cat.id]} />
                    <span
                      className={`absolute inset-[7px] flex items-center justify-center rounded-full ${
                        lit ? `${TOPIC_FILL[t.cat.id]} text-white shadow-[inset_0_-4px_0_rgba(0,0,0,0.18)]` : 'bg-slate-200 text-slate-500 dark:bg-cockpit-raised dark:text-slate-400'
                      } ${isCurrent ? 'node-pulse' : ''}`}
                    >
                      {done ? <CircleCheck size={28} strokeWidth={2.75} /> : <Icon size={28} strokeWidth={2.4} />}
                    </span>
                    {t.mastered > 0 && t.mastered === t.total && (
                      <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-brand-yellow text-amber-950 shadow-e1" aria-label="Mastered">
                        <Star size={16} className="fill-current" />
                      </span>
                    )}
                  </span>
                  <span className="w-32 text-center">
                    <span className="block text-callout font-extrabold leading-tight">{t.cat.short}</span>
                    <span className="block text-caption font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                      {t.seen}/{t.total}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <button type="button" onClick={() => onStart('all')} className="card mt-4 flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left transition active:scale-[0.99]">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-brand-greenSoft text-brand-green dark:bg-brand-green/15 dark:text-brand-greenBright">
            <Library size={22} />
          </span>
          <span className="flex-1 font-bold">All questions ({ALL_IDS.length})</span>
          <ChevronRight size={20} className="shrink-0 text-slate-400" />
        </button>
      </section>
    </div>
  )
}

function QuickTile({ icon, tint, title, text, onClick, wide }: { icon: ReactNode; tint: string; title: string; text: string; onClick?: () => void; wide?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`card flex min-h-[72px] items-center gap-3 p-3 text-left transition active:scale-[0.98] disabled:cursor-default ${wide ? 'col-span-2' : ''}`}
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md ${tint}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-extrabold leading-tight">{title}</span>
        <span className="block text-caption font-semibold text-slate-500 dark:text-slate-400">{text}</span>
      </span>
    </button>
  )
}

/** Progress ring around a path node: light = seen, full = mastered, in the topic colour. */
function TopicRing({ value, mastered, tint }: { value: number; mastered: number; tint: string }) {
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 76 76" className={`h-[76px] w-[76px] -rotate-90 ${tint.split(' ').filter((k) => k.startsWith('text-') || k.startsWith('dark:text-')).join(' ')}`} aria-hidden="true">
      <circle cx="38" cy="38" r={r} fill="none" strokeWidth="6" className="stroke-slate-200 dark:stroke-cockpit-line" />
      {value > 0 && <circle cx="38" cy="38" r={r} fill="none" strokeWidth="6" strokeLinecap="round" stroke="currentColor" opacity="0.35" strokeDasharray={c} strokeDashoffset={c * (1 - value)} style={{ '--c': c } as CSSProperties} className="ring-fill" />}
      {mastered > 0 && <circle cx="38" cy="38" r={r} fill="none" strokeWidth="6" strokeLinecap="round" stroke="currentColor" strokeDasharray={c} strokeDashoffset={c * (1 - mastered)} style={{ '--c': c } as CSSProperties} className="ring-fill" />}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Full-screen session                                                */
/* ------------------------------------------------------------------ */

function Session({
  ids,
  title,
  store,
  activity,
  onAnswer,
  onClose,
  onAgain,
}: {
  ids: string[]
  title: string
  store: SrsStore
  activity: Activity
  onAnswer: (id: string, correct: boolean, guessed: boolean) => void
  onClose: () => void
  onAgain: () => void
}) {
  const [index, setIndex] = useState(0)
  const [answerState, setAnswer] = useState<Answer | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [guessed, setGuessed] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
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
  const partial = revealed && q && !correct ? partialResult(q, answer) : null
  let streak = 0
  for (let i = results.length - 1; i >= 0 && results[i]; i--) streak++

  const check = () => {
    if (!q || !complete || revealed) return
    const ok = checkAnswer(q, answer)
    if (ok) feedback.correct()
    else feedback.wrong()
    setRevealed(true)
    // Bring the correct option into view above the banner.
    if (!ok) window.setTimeout(() => document.querySelector('[data-correct="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250)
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

  if (done) return <Summary ids={ids} results={results} title={title} activity={activity} onClose={onClose} onAgain={onAgain} />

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
            className={`relative h-full overflow-hidden rounded-full transition-[width,background-color] duration-700 ease-spring ${combo ? 'bg-brand-yellow' : 'bg-brand-green dark:bg-brand-greenBright'}`}
            style={{ width: `${Math.max(progress * 100, 3)}%` }}
          >
            {results[results.length - 1] && revealed && <span key={results.length} className="glint absolute inset-0" />}
          </div>
        </div>
        {revealed && correct && (
          <span key={`plus-${results.length}`} className="float-up pointer-events-none absolute left-1/2 top-9 text-callout font-black text-brand-green dark:text-brand-greenBright" aria-hidden="true">
            +1
          </span>
        )}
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
          <div className={`flex-1 pt-2 ${revealed ? 'pb-64' : 'pb-32'}`}>
            <p className="mb-3 flex items-center gap-2">
              <TopicChip category={q.category} />
              {labels[q.id] === 'new' && <span className="rounded-full bg-brand-yellow px-2 py-0.5 text-micro font-black uppercase text-amber-950">New</span>}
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
                  Check{q.type === 'multi' && answer.kind === 'choice' && answer.selected.length > 0 ? ` (${answer.selected.length})` : ''}
                </button>
              </div>
            </div>
          ) : (
            <FeedbackBanner
              key={q.id}
              correct={correct}
              title={correct ? (guessed ? 'Correct — lucky guess?' : streak >= 3 ? `${streak} in a row!` : praise(index)) : (partial?.title ?? 'Not quite')}
              partial={!correct && !!partial?.isPartial}
              detail={correct ? undefined : wrongDetail(q, answer, partial?.detail)}
              why={
                <>
                  <Explanation question={q} />
                  {store[q.id] && (
                    <p className="mt-3 text-caption font-semibold text-slate-500 dark:text-slate-400">
                      Comes back for review in {formatInterval(new Date(store[q.id].card.dueAt).getTime() - store[q.id].lastAt)}
                    </p>
                  )}
                </>
              }
              onContinue={next}
            />
          )}
        </>
      )}

      <ConfirmSheet
        open={quitting}
        title="Quit now?"
        text={`You'll keep the ${results.length} answer${results.length === 1 ? '' : 's'} you've given.`}
        confirmLabel="Keep going"
        cancelLabel="End session"
        cancelDanger
        onConfirm={() => setQuitting(false)}
        onCancel={onClose}
      />
    </div>
  )
}

/** For multi-select: "2 of 3 right" (yellow, partial credit) or "1 wrong pick" instead of a bare "Not quite". */
function partialResult(q: Question, a: Answer): { title: string; detail?: string; isPartial: boolean } | null {
  if (q.type !== 'multi' || a.kind !== 'choice') return null
  const right = a.selected.filter((i) => q.correct.includes(i)).length
  const wrong = a.selected.length - right
  const missed = q.correct.length - right
  if (wrong > 0) return { title: `${wrong} wrong pick${wrong === 1 ? '' : 's'}`, isPartial: false }
  if (missed > 0) return { title: `${right} of ${q.correct.length} right`, detail: `You missed ${missed === 1 ? 'one' : missed}.`, isPartial: true }
  return null
}

/** The correct answer, always visible in the banner (on tall questions the options are under it). */
function wrongDetail(q: Question, a: Answer, lead?: string) {
  const label = (t: string, v: string) => (
    <>
      {lead && <span className="mr-1">{lead}</span>}
      <span className="text-slate-500 dark:text-slate-400">{t} </span>
      <span className="font-extrabold">{v}</span>
    </>
  )
  if (q.type === 'single') return label('Correct:', q.options[q.correct[0]])
  if (q.type === 'multi' && a.kind === 'choice') {
    const missed = q.correct.filter((i) => !a.selected.includes(i)).map((i) => q.options[i])
    return missed.length ? label(missed.length === 1 ? 'Also correct:' : 'Also correct:', missed.join(' · ')) : label('Correct:', correctAnswerText(q))
  }
  if (q.type === 'numeric') return label('Correct:', `${q.answer} ${q.unit}`)
  return label('Correct order:', correctAnswerText(q))
}

function TopicChip({ category }: { category: number }) {
  const Icon = TOPIC_ICON[category]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-bold ${TOPIC_TINT[category]}`}>
      <Icon size={15} strokeWidth={2.5} />
      {CATEGORIES.find((c) => c.id === category)?.short}
    </span>
  )
}

function correctAnswerText(q: Question): string {
  if (q.type === 'numeric') return `${q.answer} ${q.unit}`
  if (q.type === 'order') return q.answer.map((st) => st.join(' + ')).join(' → ')
  return q.correct.map((i) => q.options[i]).join(' · ')
}

function Summary({ ids, results, title, activity, onClose, onAgain }: { ids: string[]; results: boolean[]; title: string; activity: Activity; onClose: () => void; onAgain: () => void }) {
  const right = results.filter(Boolean).length
  const pct = results.length ? Math.round((right / results.length) * 100) : 0
  const [shown, setShown] = useState(0)
  const [showMissed, setShowMissed] = useState(false)
  let best = 0
  let run = 0
  for (const r of results) best = Math.max(best, (run = r ? run + 1 : 0))
  const today = activity[dayKey()] ?? 0
  const goal = dailyGoal()
  const before = Math.max(0, today - results.length)
  const days = streak(activity)
  const missed = ids.filter((_, i) => results[i] === false)
  const Art = pct >= 80 ? TrophyArt : pct >= 50 ? CaughtUpArt : KeepGoingArt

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
      <div className="animate-pop flex flex-1 flex-col items-center pt-8 text-center">
        <Art size={140} />
        <h2 className="mt-3 text-display font-black">{pct >= 80 ? 'Great session!' : pct >= 50 ? 'Good work!' : 'Keep going!'}</h2>
        <p className="mt-1 text-callout font-semibold text-slate-600 dark:text-slate-300">
          {pct >= 80 ? `${title}: you know this well.` : pct >= 50 ? `${title}: getting there — mistakes come back soon.` : `${title}: plenty to learn — that's what practice is for.`}
        </p>

        <div className="mt-6 grid w-full max-w-sm grid-cols-3 gap-3">
          <Stat value={`${pct}%`} label="accuracy" tone={pct >= 80 ? 'good' : pct >= 50 ? 'ok' : 'low'} />
          <Stat value={String(best)} label="best streak" icon={<Flame size={18} className="fill-brand-yellow text-amber-500" />} />
          <Stat value={`+${shown}`} label="learnt" />
        </div>

        {/* progress rewards: today's goal filling up, the streak, what you covered */}
        <div className="card mt-4 flex w-full max-w-sm items-center gap-4 p-4 text-left">
          <GoalRing before={before / goal} after={today / goal} label={today >= goal ? '✓' : String(Math.min(today, goal))} />
          <div className="min-w-0 flex-1">
            <p className="font-extrabold">{today >= goal ? 'Daily goal done!' : `${goal - today} more for today's goal`}</p>
            <p className="mt-0.5 flex items-center gap-1 text-callout font-semibold text-slate-600 dark:text-slate-300">
              <Flame size={16} className={`fill-brand-yellow text-amber-500 ${days ? 'flame-live' : ''}`} />
              {days ? `Day ${days} streak` : 'Start a streak today'} · +{results.length} answered
            </p>
          </div>
        </div>

        {missed.length > 0 && (
          <div className="mt-4 w-full max-w-sm text-left">
            <button type="button" onClick={() => setShowMissed((v) => !v)} aria-expanded={showMissed} className="card flex min-h-[56px] w-full items-center gap-3 px-4 text-left font-extrabold">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${TOPIC_TINT[6]}`}>
                <TriangleAlert size={18} />
              </span>
              <span className="flex-1">
                Review your {missed.length} mistake{missed.length === 1 ? '' : 's'}
              </span>
              <ChevronRight size={20} className={`text-slate-400 transition-transform ${showMissed ? 'rotate-90' : ''}`} />
            </button>
            {showMissed && (
              <ul className="card mt-2 divide-y divide-slate-100 dark:divide-cockpit-line">
                {missed.map((id) => {
                  const q = QUESTION_BY_ID[id]
                  return (
                    <li key={id} className="px-4 py-3">
                      <p className="text-callout font-semibold">{q.question}</p>
                      <p className="mt-1 text-callout font-bold text-brand-green dark:text-brand-greenBright">{correctAnswerText(q)}</p>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </div>
      <div className="sticky bottom-0 -mx-4 grid gap-3 bg-app/95 px-4 py-4 backdrop-blur dark:bg-cockpit-bg/95">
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

/** Daily goal ring that fills from where you were to where you are now. */
function GoalRing({ before, after, label }: { before: number; after: number; label: string }) {
  const r = 24
  const c = 2 * Math.PI * r
  const done = after >= 1
  return (
    <span className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="30" cy="30" r={r} fill="none" strokeWidth="7" className="stroke-slate-100 dark:stroke-cockpit-line" />
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(after, 1))}
          style={{ '--c': c * (1 - Math.min(before, 1)) } as CSSProperties}
          className={`ring-fill ${done ? 'stroke-brand-yellow' : 'stroke-brand-green dark:stroke-brand-greenBright'}`}
        />
      </svg>
      <span className={`text-title3 font-black tabular-nums ${done ? 'animate-check-pop text-amber-600' : ''}`}>{label}</span>
    </span>
  )
}

function Stat({ value, label, icon, tone }: { value: string; label: string; icon?: ReactNode; tone?: 'good' | 'ok' | 'low' }) {
  const bg = tone === 'good' ? 'bg-brand-greenSoft border-brand-green/30 dark:bg-brand-green/15' : tone === 'ok' ? 'bg-brand-yellowSoft border-amber-400/40 dark:bg-amber-500/10' : tone === 'low' ? 'bg-brand-redSoft border-brand-red/30 dark:bg-rose-500/10' : ''
  return (
    <div className={`card px-2 py-4 ${bg}`}>
      <p className="flex items-center justify-center gap-1 text-title2 font-black tabular-nums">
        {icon}
        {value}
      </p>
      <p className="mt-0.5 text-caption font-semibold text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
}
