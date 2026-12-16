import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleX, ClipboardCheck, Flag, Grid3x3, Send, Sparkles, Target, Timer, TrendingDown, TrendingUp, TriangleAlert, X } from 'lucide-react'
import { CATEGORIES, CHOICE_BY_ID as QUESTION_BY_ID, EXAM_CONFIG, type ChoiceQuestion } from '../content'
import { formatClock, generateExam, isAnswerCorrect, shuffleSession, toggleOption, toOriginalIndexes } from '../lib/quiz'
import type { ExamResult, ExamSummary } from '../lib/types'
import { useHotkeys } from '../hooks/useLocalStorage'
import QuestionCard from '../components/QuestionCard'
import { Sheet } from '../components/Sheet'
import { ExamArt, TrophyArt } from '../components/Illustrations'
import { feedback } from '../lib/feedback'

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
  if (phase === 'results' && result) return <ExamResults result={result} previous={history[1]} onRetry={() => start()} onDrill={onDrill} />

  /* ----------------------------- running ----------------------------- */
  if (!q) return null
  const low = timeLeft <= 300
  const critical = timeLeft <= 60
  const flagged = flags.includes(q.id)
  const last = current === ids.length - 1
  return (
    <div className="flex min-h-[calc(100dvh-1rem)] flex-col">
      <div className="sticky top-0 z-20 -mx-4 bg-app/95 px-4 pb-3 pt-3 backdrop-blur dark:bg-cockpit-bg/95">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setQuitting(true)} className="-ml-2 flex h-12 w-12 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-cockpit-raised" aria-label="Leave exam">
            <X size={26} />
          </button>
          <span
            className={`flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-body font-bold tabular-nums ${
              critical
                ? 'animate-pulse bg-brand-red text-white'
                : low
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-400 dark:bg-amber-500/15 dark:text-amber-300'
                  : 'bg-white text-ink shadow-e1 dark:bg-cockpit-surface dark:text-white'
            }`}
            aria-live="off"
          >
            <Timer size={17} /> {formatClock(timeLeft)}
          </span>
          <span className="flex-1" />
          <button
            type="button"
            onClick={toggleFlag}
            aria-pressed={flagged}
            className={`flex h-12 w-12 items-center justify-center rounded-full ${flagged ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300' : 'text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-cockpit-raised'}`}
            aria-label={flagged ? 'Remove flag' : 'Flag for review'}
          >
            <Flag size={22} className={flagged ? 'fill-current' : ''} />
          </button>
          <button type="button" onClick={() => setNavOpen(true)} className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 text-body font-bold tabular-nums shadow-e1 dark:bg-cockpit-surface" aria-label="All questions">
            <Grid3x3 size={18} /> {current + 1}/{ids.length}
          </button>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-cockpit-line">
          <div className="h-full rounded-full bg-brand-green transition-[width] dark:bg-brand-greenBright" style={{ width: `${(answeredCount / ids.length) * 100}%` }} />
        </div>
      </div>

      <div className="flex-1 pb-36 pt-2">
        <p className="mb-3 text-caption font-semibold text-slate-500 dark:text-slate-400">Question {current + 1} · {answeredCount} answered</p>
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

      <Sheet open={navOpen} onClose={() => setNavOpen(false)} title="All questions">
          <p className="-mt-2 text-callout text-slate-500 dark:text-slate-400">
            {answeredCount} of {ids.length} answered{flags.length ? ` · ${flags.length} flagged` : ''}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-caption font-semibold text-slate-600 dark:text-slate-300">
            <Legend className="bg-brand-green" label="Current" />
            <Legend className="bg-brand-greenSoft ring-1 ring-brand-green/40 dark:bg-brand-green/20" label="Answered" />
            <Legend className="bg-slate-100 dark:bg-cockpit-line" label="Not answered" />
            <Legend className="bg-amber-500" label="Flagged" round />
          </div>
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
                  className={`relative h-12 rounded-md text-body font-bold tabular-nums ${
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

      <Sheet open={confirming} onClose={() => setConfirming(false)} title="Finish the exam?">
          <p className="text-body text-slate-600 dark:text-slate-300">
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

      <Sheet open={quitting} onClose={() => setQuitting(false)} title="Leave the exam?">
          <p className="text-body text-slate-600 dark:text-slate-300">Your answers in this attempt will be lost.</p>
          <div className="mt-6 grid gap-3">
            <button type="button" onClick={() => setQuitting(false)} className="btn-primary btn-lg w-full" autoFocus>
              Keep going
            </button>
            <button type="button" onClick={() => (setQuitting(false), setPhase('intro'))} className="btn btn-lg w-full text-brand-red hover:bg-brand-redSoft dark:text-rose-300 dark:hover:bg-rose-500/10">
              Leave exam
            </button>
          </div>
      </Sheet>
    </div>
  )
}

function Legend({ className, label, round }: { className: string; label: string; round?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-3.5 w-3.5 ${round ? 'rounded-full' : 'rounded'} ${className}`} />
      {label}
    </span>
  )
}

/* ------------------------------------------------------------------ */

function Intro({ history, onStart }: { history: ExamSummary[]; onStart: (mode: 'standard' | 'adaptive') => void }) {
  const [showTopics, setShowTopics] = useState(false)
  const best = history.length ? Math.max(...history.map((h) => h.score)) : null
  return (
    <div className="space-y-5">
      <section className="card p-6 text-center">
        <span className="flex justify-center">
          <ExamArt size={120} />
        </span>
        <h2 className="mt-3 text-title1 font-black leading-tight">Mock theory exam</h2>
        <p className="mt-2 text-body text-slate-600 dark:text-slate-300">Like the real Regitra test: no feedback until you finish. Some questions have more than one correct answer.</p>
        <div className="mt-5 grid grid-cols-3 gap-2">
          <Fact value="30" label="questions" />
          <Fact value="30 min" label="time limit" />
          <Fact value="24" label="to pass" />
        </div>
        <button type="button" onClick={() => onStart('standard')} className="btn-primary btn-lg mt-6 w-full">
          Start exam
        </button>
        <button type="button" onClick={() => onStart('adaptive')} className="btn btn-lg mt-2 w-full text-brand-green hover:bg-brand-greenSoft dark:text-brand-greenBright dark:hover:bg-brand-green/15">
          <Sparkles size={19} /> Weak-spot exam
        </button>
      </section>

      <section className="card">
        <button type="button" onClick={() => setShowTopics((v) => !v)} className="flex min-h-[56px] w-full items-center justify-between px-4 text-left font-bold" aria-expanded={showTopics}>
          What the 30 questions cover
          <ChevronDown size={20} className={`transition-transform ${showTopics ? 'rotate-180' : ''}`} />
        </button>
        {showTopics && (
          <ul className="grid grid-cols-1 gap-2 px-4 pb-4">
            {CATEGORIES.map((c) => (
              <li key={c.id} className="flex items-center gap-3 text-body">
                <span className="w-8 shrink-0 rounded-lg bg-slate-100 py-0.5 text-center text-caption font-bold dark:bg-cockpit-raised">{c.weight}</span>
                <span className="min-w-0">{c.name}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {history.length > 0 && (
        <section>
          <h3 className="mb-3 text-title3 font-bold">Your attempts</h3>
          <ul className="card divide-y divide-slate-100 dark:divide-cockpit-line">
            {history.slice(0, 6).map((h) => (
              <li key={h.at} className="flex items-center gap-3 px-4 py-3">
                {h.passed ? <CircleCheck size={22} className="text-brand-green" /> : <CircleX size={22} className="text-brand-red" />}
                <span className="font-bold tabular-nums">{h.score}/30</span>
                <span className="text-callout text-slate-500 dark:text-slate-400">{h.passed ? 'passed' : 'not passed'}</span>
                <span className="ml-auto text-caption text-slate-500 dark:text-slate-400">{new Date(h.at).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
          {best !== null && <p className="mt-2 text-center text-callout text-slate-500 dark:text-slate-400">Best score {best}/30</p>}
        </section>
      )}
    </div>
  )
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-md bg-slate-50 px-2 py-3 dark:bg-cockpit-raised">
      <p className="text-title2 font-extrabold leading-none">{value}</p>
      <p className="mt-1 text-caption font-semibold text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function ExamResults({ result, previous, onRetry, onDrill }: { result: ExamResult; previous?: ExamSummary; onRetry: () => void; onDrill: (ids: string[]) => void }) {
  const [showAll, setShowAll] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const errors = result.total - result.score
  const missed = useMemo(() => result.items.filter((i) => !i.correct).map((i) => i.id), [result])
  const shown = showAll ? result.items : result.items.filter((i) => !i.correct)
  const delta = previous ? result.score - previous.score : null
  const pct = result.score / result.total

  useEffect(() => {
    if (result.passed) feedback.celebrate()
  }, [result])

  return (
    <div className="space-y-6">
      <section className="card animate-pop overflow-hidden p-6 text-center">
        {result.passed && (
          <span className="-mt-2 mb-2 flex justify-center">
            <TrophyArt size={96} />
          </span>
        )}
        <ScoreRing value={pct} passed={result.passed}>
          <span className="text-display font-extrabold tabular-nums">{result.score}</span>
          <span className="text-callout font-bold text-slate-500 dark:text-slate-400">of {result.total}</span>
        </ScoreRing>
        <h2 className={`mt-4 text-title1 font-extrabold ${result.passed ? 'text-brand-green dark:text-brand-greenBright' : 'text-ink dark:text-white'}`}>{result.passed ? 'You passed!' : 'Not passed yet'}</h2>
        <p className="mt-1 text-callout text-slate-600 dark:text-slate-300">
          {result.timedOut ? 'Time ran out · ' : ''}
          {errors} mistake{errors === 1 ? '' : 's'} (max {EXAM_CONFIG.maxErrors}) · {formatClock(result.secondsUsed)} used
        </p>
        {delta !== null && delta !== 0 && (
          <p className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-caption font-bold ${delta > 0 ? 'bg-brand-greenSoft text-brand-green dark:bg-brand-green/20 dark:text-brand-greenBright' : 'bg-slate-100 text-slate-600 dark:bg-cockpit-raised dark:text-slate-300'}`}>
            {delta > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            {delta > 0 ? `+${delta}` : delta} since your last exam
          </p>
        )}
        {!result.passed && <p className="mt-4 text-callout text-slate-600 dark:text-slate-300">You need {EXAM_CONFIG.passMark}. Practise the questions you missed, then try again.</p>}
      </section>

      <div className="grid gap-3">
        {missed.length > 0 ? (
          <button type="button" className="btn-primary btn-lg w-full" onClick={() => onDrill(missed)}>
            <Target size={20} /> Practise the {missed.length} you missed
          </button>
        ) : (
          <button type="button" className="btn-primary btn-lg w-full" onClick={onRetry}>
            <ClipboardCheck size={20} /> Take another exam
          </button>
        )}
        {missed.length > 0 && (
          <button type="button" className="btn-ghost btn-lg w-full" onClick={onRetry}>
            <ClipboardCheck size={20} /> New exam
          </button>
        )}
      </div>

      <section className="card p-5">
        <h3 className="text-title3 font-bold">By topic</h3>
        <ul className="mt-3 space-y-3">
          {result.byCategory.map((b) => {
            const cat = CATEGORIES.find((c) => c.id === b.id)!
            const pct = b.total ? (b.correct / b.total) * 100 : 0
            const bar = pct === 100 ? 'bg-brand-green dark:bg-brand-greenBright' : pct >= 50 ? 'bg-amber-500' : 'bg-brand-red'
            return (
              <li key={b.id}>
                <div className="flex items-center justify-between gap-3 text-body">
                  <span className="min-w-0 truncate font-semibold">{cat.short}</span>
                  <span className="shrink-0 font-bold tabular-nums">
                    {b.correct}/{b.total}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-cockpit-line">
                  <div className={`bar-grow h-full rounded-full ${bar}`} style={{ width: `${Math.max(3, pct)}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-title3 font-bold">{showAll ? 'All questions' : `Your mistakes (${errors})`}</h3>
          <button type="button" onClick={() => setShowAll((v) => !v)} className="min-h-[44px] rounded-full px-3 text-callout font-bold text-brand-green hover:bg-brand-greenSoft dark:text-brand-greenBright dark:hover:bg-brand-green/15">
            {showAll ? 'Mistakes only' : 'Show all'}
          </button>
        </div>
        {shown.length === 0 && <p className="card p-6 text-center text-body text-slate-500 dark:text-slate-400">No mistakes — flawless!</p>}
        <ul className="space-y-2">
          {shown.map((item) => {
            const q = QUESTION_BY_ID[item.id]
            const n = result.items.indexOf(item) + 1
            const isOpen = open === item.id
            return (
              <li key={item.id} className="card overflow-hidden">
                <button type="button" onClick={() => setOpen(isOpen ? null : item.id)} aria-expanded={isOpen} className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${item.correct ? 'bg-brand-greenSoft text-brand-green dark:bg-brand-green/20 dark:text-brand-greenBright' : 'bg-brand-redSoft text-brand-red dark:bg-rose-500/15 dark:text-rose-300'}`}>
                    {item.correct ? <CircleCheck size={18} /> : <CircleX size={18} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-caption font-semibold text-slate-500 dark:text-slate-400">
                      Question {n}
                      {!item.correct && !item.selected.length ? ' · not answered' : ''}
                    </span>
                    <span className="line-clamp-2 text-callout font-semibold">{q.question}</span>
                  </span>
                  <ChevronDown size={20} className={`shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 p-1 dark:border-cockpit-line">
                    <QuestionCard question={q} answer={{ kind: 'choice', selected: item.selected }} onChange={() => {}} revealed number={n} total={result.total} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

function ScoreRing({ value, passed, children }: { value: number; passed: boolean; children: ReactNode }) {
  const r = 54
  const c = 2 * Math.PI * r
  const pass = EXAM_CONFIG.passMark / EXAM_CONFIG.totalQuestions
  return (
    <div className="relative mx-auto h-36 w-36">
      <svg viewBox="0 0 128 128" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="64" cy="64" r={r} fill="none" strokeWidth="12" className="stroke-slate-100 dark:stroke-cockpit-line" />
        <circle cx="64" cy="64" r={r} fill="none" strokeWidth="12" strokeLinecap="round" className={`ring-fill ${passed ? 'stroke-brand-green dark:stroke-brand-greenBright' : 'stroke-brand-red dark:stroke-rose-400'}`} strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(value, 0.01))} style={{ '--c': c } as CSSProperties} />
        {/* pass mark tick */}
        <line x1={64 + (r - 9) * Math.cos(2 * Math.PI * pass)} y1={64 + (r - 9) * Math.sin(2 * Math.PI * pass)} x2={64 + (r + 9) * Math.cos(2 * Math.PI * pass)} y2={64 + (r + 9) * Math.sin(2 * Math.PI * pass)} strokeWidth="3" className="stroke-slate-500 dark:stroke-slate-300" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">{children}</div>
    </div>
  )
}
