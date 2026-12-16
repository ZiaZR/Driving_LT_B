import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleX, ClipboardCheck, Flag, Grid3x3, Send, Sparkles, Target, Timer, TriangleAlert, X } from 'lucide-react'
import { CATEGORIES, CHOICE_BY_ID as QUESTION_BY_ID, EXAM_CONFIG, type ChoiceQuestion } from '../content'
import { formatClock, generateExam, isAnswerCorrect, OPTION_KEYS, shuffleSession, toggleOption, toOriginalIndexes } from '../lib/quiz'
import type { ExamResult, ExamSummary } from '../lib/types'
import { useHotkeys } from '../hooks/useLocalStorage'
import QuestionCard from '../components/QuestionCard'

interface Props {
  history: ExamSummary[]
  onFinish: (result: ExamResult) => void
  onDrill: (ids: string[]) => void
  /** Current probability of answering a question correctly (for adaptive exams). */
  probability: (q: ChoiceQuestion) => number
  /** Hide the app chrome while the exam is running. */
  onFocusChange?: (focus: boolean) => void
}

export default function ExamSimulator({ history, onFinish, onDrill, probability, onFocusChange }: Props) {
  const [phase, setPhase] = useState<'intro' | 'running' | 'results'>('intro')
  const [examMode, setExamMode] = useState<'standard' | 'adaptive'>('standard')
  const [ids, setIds] = useState<string[]>([])
  /** This exam's questions with their options shuffled once, so position gives nothing away. */
  const exam = useMemo(() => shuffleSession(ids, QUESTION_BY_ID), [ids])
  const [answers, setAnswers] = useState<Record<string, number[]>>({})
  const [flags, setFlags] = useState<string[]>([])
  const [current, setCurrent] = useState(0)
  const [deadline, setDeadline] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [result, setResult] = useState<ExamResult | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [quitting, setQuitting] = useState(false)

  const timeLeft = phase === 'running' ? Math.max(0, Math.ceil((deadline - now) / 1000)) : EXAM_CONFIG.durationSeconds

  const start = (mode: 'standard' | 'adaptive' = examMode) => {
    setExamMode(mode)
    setIds(generateExam({ mode, probability }))
    setAnswers({})
    setFlags([])
    setCurrent(0)
    setResult(null)
    setConfirming(false)
    const t = Date.now()
    setNow(t)
    setDeadline(t + EXAM_CONFIG.durationSeconds * 1000)
    setPhase('running')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = useCallback(
    (timedOut = false) => {
      const items = ids.map((id) => {
        const q = exam[id]
        const sel = answers[id] || []
        // Results and history use the original option order.
        return { id, selected: toOriginalIndexes(q, sel), correct: isAnswerCorrect(q, sel) }
      })
      const score = items.filter((i) => i.correct).length
      const byCategory = CATEGORIES.map((c) => {
        const inCat = items.filter((i) => QUESTION_BY_ID[i.id].category === c.id)
        return { id: c.id, total: inCat.length, correct: inCat.filter((i) => i.correct).length }
      })
      const used = Math.min(EXAM_CONFIG.durationSeconds, EXAM_CONFIG.durationSeconds - Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))
      const r: ExamResult = {
        mode: examMode,
        at: new Date().toISOString(),
        score,
        total: items.length,
        passed: score >= EXAM_CONFIG.passMark,
        timedOut,
        secondsUsed: used,
        byCategory,
        items,
      }
      setResult(r)
      setPhase('results')
      setConfirming(false)
      onFinish(r)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [ids, exam, answers, deadline, onFinish, examMode],
  )

  // countdown — auto-submits when the 30 minutes run out
  useEffect(() => {
    if (phase !== 'running') return
    const t = setInterval(() => {
      const n = Date.now()
      setNow(n)
      if (n >= deadline) submit(true)
    }, 250)
    return () => clearInterval(t)
  }, [phase, deadline, submit])

  useEffect(() => {
    onFocusChange?.(phase === 'running')
    return () => onFocusChange?.(false)
  }, [phase, onFocusChange])

  // warn before leaving a running exam
  useEffect(() => {
    if (phase !== 'running') return
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [phase])

  const q = phase === 'running' ? exam[ids[current]] : null
  const selected = (q && answers[q.id]) || []
  const answeredCount = ids.filter((id) => (answers[id] || []).length > 0).length

  const toggle = (i: number) => q && setAnswers((a) => ({ ...a, [q.id]: toggleOption(q, a[q.id] || [], i) }))
  const toggleFlag = () => q && setFlags((f) => (f.includes(q.id) ? f.filter((x) => x !== q.id) : [...f, q.id]))
  const go = (i: number) => setCurrent(Math.max(0, Math.min(ids.length - 1, i)))

  useHotkeys((e) => {
    if (phase !== 'running' || confirming || navOpen || quitting) return
    if (/^[1-9]$/.test(e.key)) {
      e.preventDefault()
      toggle(Number(e.key) - 1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (current < ids.length - 1) go(current + 1)
      else setConfirming(true)
    } else if (e.key === 'ArrowRight') go(current + 1)
    else if (e.key === 'ArrowLeft') go(current - 1)
    else if (e.key.toLowerCase() === 'f') toggleFlag()
  })

  /* ------------------------------ intro ------------------------------ */
  if (phase === 'intro') return <Intro history={history} onStart={start} />

  /* ----------------------------- results ----------------------------- */
  if (phase === 'results' && result) return <ExamResults result={result} onRetry={() => start()} onDrill={onDrill} />

  /* ----------------------------- running ----------------------------- */
  if (!q) return null
  const low = timeLeft <= 300
  const flagged = flags.includes(q.id)
  const last = current === ids.length - 1
  return (
    <div className="flex min-h-[calc(100dvh-1rem)] flex-col">
      <div className="sticky top-0 z-20 -mx-4 bg-app/95 px-4 pb-3 pt-3 backdrop-blur dark:bg-cockpit-bg/95">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setQuitting(true)} className="rounded-full p-2 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-cockpit-raised" aria-label="Leave exam">
            <X size={24} />
          </button>
          <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold tabular-nums ${low ? 'bg-brand-redSoft text-brand-red dark:bg-rose-500/15 dark:text-rose-300' : 'bg-white text-ink shadow-sm dark:bg-cockpit-surface dark:text-white'}`} aria-live="off">
            <Timer size={17} /> {formatClock(timeLeft)}
          </span>
          <span className="flex-1" />
          <button
            type="button"
            onClick={toggleFlag}
            aria-pressed={flagged}
            className={`rounded-full p-2.5 ${flagged ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300' : 'text-slate-500 hover:bg-slate-200/60 dark:hover:bg-cockpit-raised'}`}
            aria-label={flagged ? 'Remove flag' : 'Flag for review'}
          >
            <Flag size={20} />
          </button>
          <button type="button" onClick={() => setNavOpen(true)} className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[0.95rem] font-bold shadow-sm dark:bg-cockpit-surface" aria-label="All questions">
            <Grid3x3 size={17} /> {current + 1}/{ids.length}
          </button>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-cockpit-line">
          <div className="h-full rounded-full bg-brand-green transition-[width] dark:bg-brand-greenBright" style={{ width: `${(answeredCount / ids.length) * 100}%` }} />
        </div>
      </div>

      <div className="flex-1 pb-36 pt-2">
        <p className="mb-3 text-[0.85rem] font-semibold text-slate-500 dark:text-slate-400">Question {current + 1} · {answeredCount} answered</p>
        <QuestionCard key={q.id} question={q} answer={{ kind: 'choice', selected }} onChange={(a) => a.kind === 'choice' && setAnswers((prev) => ({ ...prev, [q.id]: a.selected }))} bare />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-app/95 pb-safe backdrop-blur dark:border-cockpit-line dark:bg-cockpit-bg/95">
        <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-3">
          <button type="button" onClick={() => go(current - 1)} disabled={current === 0} className="btn-ghost btn-lg px-4" aria-label="Previous question">
            <ChevronLeft size={22} />
          </button>
          {last ? (
            <button type="button" onClick={() => setConfirming(true)} className="btn-primary btn-lg flex-1">
              <Send size={19} /> Finish exam
            </button>
          ) : (
            <button type="button" onClick={() => go(current + 1)} className="btn-primary btn-lg flex-1">
              Next <ChevronRight size={20} />
            </button>
          )}
        </div>
      </div>

      {navOpen && (
        <Sheet onClose={() => setNavOpen(false)}>
          <p className="text-[1.15rem] font-extrabold">All questions</p>
          <p className="mt-1 text-[0.9rem] text-slate-500 dark:text-slate-400">
            {answeredCount} of {ids.length} answered{flags.length ? ` · ${flags.length} flagged` : ''}
          </p>
          <div className="mt-4 grid grid-cols-6 gap-2">
            {ids.map((id, i) => {
              const answered = (answers[id] || []).length > 0
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    go(i)
                    setNavOpen(false)
                  }}
                  className={`relative h-11 rounded-xl text-[0.95rem] font-bold ${
                    i === current ? 'bg-brand-green text-white' : answered ? 'bg-brand-greenSoft text-brand-green dark:bg-brand-green/20 dark:text-brand-greenBright' : 'bg-slate-100 text-slate-500 dark:bg-cockpit-raised dark:text-slate-400'
                  }`}
                  aria-label={`Question ${i + 1}${answered ? ', answered' : ''}${flags.includes(id) ? ', flagged' : ''}`}
                >
                  {i + 1}
                  {flags.includes(id) && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-amber-500 dark:border-cockpit-surface" />}
                </button>
              )
            })}
          </div>
          <button type="button" onClick={() => (setNavOpen(false), setConfirming(true))} className="btn-primary btn-lg mt-5 w-full">
            <Send size={19} /> Finish exam
          </button>
        </Sheet>
      )}

      {confirming && (
        <Sheet onClose={() => setConfirming(false)}>
          <p className="text-[1.25rem] font-extrabold">Finish the exam?</p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            {answeredCount} of {ids.length} questions answered.
          </p>
          {ids.length - answeredCount > 0 && (
            <p className="mt-2 flex items-center gap-2 font-semibold text-amber-700 dark:text-amber-400">
              <TriangleAlert size={18} /> {ids.length - answeredCount} unanswered — they count as mistakes
            </p>
          )}
          <div className="mt-6 grid gap-3">
            <button type="button" onClick={() => submit(false)} className="btn-primary btn-lg w-full" autoFocus>
              Finish and see results
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="btn-ghost btn-lg w-full">
              Keep going
            </button>
          </div>
        </Sheet>
      )}

      {quitting && (
        <Sheet onClose={() => setQuitting(false)}>
          <p className="text-[1.25rem] font-extrabold">Leave the exam?</p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">Your answers in this attempt will be lost.</p>
          <div className="mt-6 grid gap-3">
            <button type="button" onClick={() => setQuitting(false)} className="btn-primary btn-lg w-full" autoFocus>
              Keep going
            </button>
            <button type="button" onClick={() => (setQuitting(false), setPhase('intro'))} className="btn btn-lg w-full text-brand-red hover:bg-brand-redSoft dark:hover:bg-rose-500/10">
              Leave exam
            </button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

/** Bottom sheet over a dimmed backdrop. */
function Sheet({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 sm:items-center" onClick={onClose} role="dialog" aria-modal="true">
      <div className="animate-sheet-up w-full max-w-xl rounded-t-3xl bg-white p-6 pb-safe shadow-2xl sm:rounded-3xl sm:pb-6 dark:bg-cockpit-surface" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Intro({ history, onStart }: { history: ExamSummary[]; onStart: (mode: 'standard' | 'adaptive') => void }) {
  const [showTopics, setShowTopics] = useState(false)
  const best = history.length ? Math.max(...history.map((h) => h.score)) : null
  return (
    <div className="space-y-5">
      <section className="card p-6 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-greenSoft text-brand-green dark:bg-brand-green/20 dark:text-brand-greenBright">
          <ClipboardCheck size={32} />
        </span>
        <h2 className="mt-4 text-[1.6rem] font-extrabold leading-tight">Mock theory exam</h2>
        <p className="mt-2 text-slate-600 dark:text-slate-300">Like the real Regitra test: no feedback until you finish.</p>
        <div className="mt-5 grid grid-cols-3 gap-2">
          <Fact value="30" label="questions" />
          <Fact value="30 min" label="time limit" />
          <Fact value="24" label="to pass" />
        </div>
        <button type="button" onClick={() => onStart('standard')} className="btn-primary btn-lg mt-6 w-full">
          Start exam
        </button>
        <button type="button" onClick={() => onStart('adaptive')} className="btn btn-lg mt-2 w-full text-brand-green hover:bg-brand-greenSoft dark:text-brand-greenBright dark:hover:bg-brand-green/15">
          <Sparkles size={19} /> Adaptive: focus on my weak spots
        </button>
      </section>

      <section className="card">
        <button type="button" onClick={() => setShowTopics((v) => !v)} className="flex w-full items-center justify-between p-4 text-left font-semibold" aria-expanded={showTopics}>
          What the 30 questions cover
          <ChevronDown size={20} className={`transition-transform ${showTopics ? 'rotate-180' : ''}`} />
        </button>
        {showTopics && (
          <ul className="grid grid-cols-1 gap-2 px-4 pb-4">
            {CATEGORIES.map((c) => (
              <li key={c.id} className="flex items-center gap-3 text-[0.95rem]">
                <span className="w-8 shrink-0 rounded-lg bg-slate-100 py-0.5 text-center text-[0.85rem] font-bold dark:bg-cockpit-raised">{c.weight}</span>
                <span className="min-w-0">{c.name}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {history.length > 0 && (
        <section>
          <h3 className="mb-3 text-[1.05rem] font-bold">Your attempts</h3>
          <ul className="card divide-y divide-slate-100 dark:divide-cockpit-line">
            {history.slice(0, 6).map((h) => (
              <li key={h.at} className="flex items-center gap-3 px-4 py-3">
                {h.passed ? <CircleCheck size={22} className="text-brand-green" /> : <CircleX size={22} className="text-brand-red" />}
                <span className="font-bold tabular-nums">{h.score}/30</span>
                <span className="text-[0.9rem] text-slate-500 dark:text-slate-400">{h.passed ? 'passed' : 'not passed'}</span>
                <span className="ml-auto text-[0.85rem] text-slate-500 dark:text-slate-400">{new Date(h.at).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
          {best !== null && <p className="mt-2 text-center text-[0.9rem] text-slate-500 dark:text-slate-400">Best score {best}/30</p>}
        </section>
      )}
    </div>
  )
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-2 py-3 dark:bg-cockpit-raised">
      <p className="text-[1.25rem] font-extrabold leading-none">{value}</p>
      <p className="mt-1 text-[0.8rem] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function ExamResults({ result, onRetry, onDrill }: { result: ExamResult; onRetry: () => void; onDrill: (ids: string[]) => void }) {
  const [showAll, setShowAll] = useState(false)
  const errors = result.total - result.score
  const missed = useMemo(() => result.items.filter((i) => !i.correct).map((i) => i.id), [result])
  const shown = showAll ? result.items : result.items.filter((i) => !i.correct)

  return (
    <div className="space-y-5">
      <section className={`animate-pop rounded-3xl p-6 text-center ${result.passed ? 'bg-brand-green text-white' : 'bg-brand-red text-white'}`}>
        {result.passed ? <CircleCheck size={52} className="mx-auto" /> : <CircleX size={52} className="mx-auto" />}
        <p className="mt-2 text-[0.95rem] font-semibold text-white/80">{result.timedOut ? 'Time ran out' : 'Exam finished'}</p>
        <h2 className="text-[2rem] font-extrabold leading-tight">{result.passed ? 'Passed!' : 'Not passed'}</h2>
        <p className="mt-3 text-[3.2rem] font-extrabold leading-none tabular-nums">
          {result.score}
          <span className="text-[1.6rem] text-white/70">/{result.total}</span>
        </p>
        <p className="mt-2 text-white/85">
          {errors} mistake{errors === 1 ? '' : 's'} (max {EXAM_CONFIG.maxErrors}) · {formatClock(result.secondsUsed)} used
        </p>
      </section>

      <div className="grid gap-3">
        {missed.length > 0 && (
          <button type="button" className="btn-primary btn-lg w-full" onClick={() => onDrill(missed)}>
            <Target size={20} /> Practise the {missed.length} you missed
          </button>
        )}
        <button type="button" className="btn-ghost btn-lg w-full" onClick={onRetry}>
          <ClipboardCheck size={20} /> New exam
        </button>
      </div>

      <section className="card p-5">
        <h3 className="font-bold">By topic</h3>
        <ul className="mt-3 space-y-3">
          {result.byCategory.map((b) => {
            const cat = CATEGORIES.find((c) => c.id === b.id)!
            const pct = b.total ? (b.correct / b.total) * 100 : 0
            const bar = pct === 100 ? 'bg-brand-green' : pct >= 50 ? 'bg-amber-500' : 'bg-brand-red'
            return (
              <li key={b.id}>
                <div className="flex items-center justify-between gap-3 text-[0.95rem]">
                  <span className="min-w-0 truncate font-semibold">{cat.short}</span>
                  <span className="shrink-0 font-bold tabular-nums">
                    {b.correct}/{b.total}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-cockpit-line">
                  <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(3, pct)}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold">{showAll ? 'All questions' : `Your mistakes (${errors})`}</h3>
          <button type="button" onClick={() => setShowAll((v) => !v)} className="text-[0.9rem] font-semibold text-brand-green dark:text-brand-greenBright">
            {showAll ? 'Show mistakes only' : 'Show all'}
          </button>
        </div>
        {shown.length === 0 && <p className="card p-6 text-center text-slate-500 dark:text-slate-400">No mistakes — flawless!</p>}
        {shown.map((item) => (
          <QuestionCard
            key={item.id}
            question={QUESTION_BY_ID[item.id]}
            answer={{ kind: 'choice', selected: item.selected }}
            onChange={() => {}}
            revealed
            number={result.items.indexOf(item) + 1}
            total={result.total}
            headerRight={
              item.correct ? (
                <span className="chip border-brand-green/40 text-brand-green dark:text-brand-greenBright">correct</span>
              ) : (
                <span className="chip border-brand-red/40 text-brand-red dark:text-rose-300">
                  {item.selected.length ? `you chose ${item.selected.map((i) => OPTION_KEYS[i]).join(', ')}` : 'unanswered'}
                </span>
              )
            }
          />
        ))}
      </section>
    </div>
  )
}
