import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, CircleCheck, CircleX, ClipboardCheck, Flag, History, Play, Send, Target, Timer, TriangleAlert } from 'lucide-react'
import { CATEGORIES, CHOICE_BY_ID as QUESTION_BY_ID, EXAM_CONFIG, type ChoiceQuestion } from '../content'
import { formatClock, generateExam, isAnswerCorrect, OPTION_KEYS, toggleOption } from '../lib/quiz'
import type { ExamResult, ExamSummary } from '../lib/types'
import { useHotkeys } from '../hooks/useLocalStorage'
import QuestionCard from '../components/QuestionCard'

interface Props {
  history: ExamSummary[]
  onFinish: (result: ExamResult) => void
  onDrill: (ids: string[]) => void
  /** Current probability of answering a question correctly (for adaptive exams). */
  probability: (q: ChoiceQuestion) => number
}

export default function ExamSimulator({ history, onFinish, onDrill, probability }: Props) {
  const [phase, setPhase] = useState<'intro' | 'running' | 'results'>('intro')
  const [examMode, setExamMode] = useState<'standard' | 'adaptive'>('standard')
  const [ids, setIds] = useState<string[]>([])
  const [answers, setAnswers] = useState<Record<string, number[]>>({})
  const [flags, setFlags] = useState<string[]>([])
  const [current, setCurrent] = useState(0)
  const [deadline, setDeadline] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [result, setResult] = useState<ExamResult | null>(null)
  const [confirming, setConfirming] = useState(false)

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
        const q = QUESTION_BY_ID[id]
        const sel = answers[id] || []
        return { id, selected: sel, correct: isAnswerCorrect(q, sel) }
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
    [ids, answers, deadline, onFinish, examMode],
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

  // warn before leaving a running exam
  useEffect(() => {
    if (phase !== 'running') return
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [phase])

  const q = phase === 'running' ? QUESTION_BY_ID[ids[current]] : null
  const selected = (q && answers[q.id]) || []
  const answeredCount = ids.filter((id) => (answers[id] || []).length > 0).length

  const toggle = (i: number) => q && setAnswers((a) => ({ ...a, [q.id]: toggleOption(q, a[q.id] || [], i) }))
  const toggleFlag = () => q && setFlags((f) => (f.includes(q.id) ? f.filter((x) => x !== q.id) : [...f, q.id]))
  const go = (i: number) => setCurrent(Math.max(0, Math.min(ids.length - 1, i)))

  useHotkeys((e) => {
    if (phase !== 'running' || confirming) return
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
  if (phase === 'intro') {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card p-6 sm:p-8">
          <p className="label-caps">Regitra · Category B · English</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">Mock theory exam</h1>
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            30 questions drawn according to the official weighting of the 9 KET syllabus domains. No feedback until you submit — just like the
            real exam. Multi-select questions score only when every correct option is chosen.
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Questions', '30'],
              ['Time limit', '30:00'],
              ['Pass mark', '24 / 30'],
              ['Max errors', '6'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-slate-200 px-3 py-2.5 dark:border-cockpit-line">
                <dt className="label-caps">{k}</dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6">
            <p className="label-caps mb-2">Question weighting</p>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {CATEGORIES.map((c) => (
                <li key={c.id} className="flex items-center gap-2 text-sm">
                  <span className="w-8 shrink-0 text-right font-mono text-xs font-semibold text-sky-600 dark:text-sky-400">{c.weight}×</span>
                  <span className="truncate text-slate-700 dark:text-slate-300">{c.name}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => start('standard')} className="btn-primary px-6 py-3 text-base">
              <Play size={18} /> Start exam
            </button>
            <button type="button" onClick={() => start('adaptive')} className="btn-ghost px-5 py-3 text-base" title="Same weighting, but questions you are weakest on are drawn more often">
              <Target size={18} /> Adaptive exam
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Adaptive keeps the official weighting but draws your weakest questions more often.</p>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-500">
            Shortcuts: <span className="kbd">1</span>–<span className="kbd">4</span> select · <span className="kbd">Enter</span> next ·{' '}
            <span className="kbd">←</span>
            <span className="kbd">→</span> navigate · <span className="kbd">F</span> flag
          </p>
        </section>

        <section className="card p-6">
          <div className="flex items-center gap-2">
            <History size={16} className="text-slate-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Exam history</h2>
          </div>
          {history.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No exams yet. Your results will appear here.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200 dark:divide-cockpit-line">
              {history.slice(0, 8).map((h) => (
                <li key={h.at} className="flex items-center gap-3 py-2.5">
                  {h.passed ? <CircleCheck size={18} className="text-emerald-500" /> : <CircleX size={18} className="text-rose-500" />}
                  <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                    {h.score}/{h.total}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{formatClock(h.secondsUsed)} used</span>
                  <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">{new Date(h.at).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
          {history.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 dark:border-cockpit-line">
              <div>
                <p className="label-caps">Pass rate</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white">
                  {Math.round((history.filter((h) => h.passed).length / history.length) * 100)}%
                </p>
              </div>
              <div>
                <p className="label-caps">Best score</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white">{Math.max(...history.map((h) => h.score))}/30</p>
              </div>
            </div>
          )}
        </section>
      </div>
    )
  }

  /* ----------------------------- results ----------------------------- */
  if (phase === 'results' && result) {
    return <ExamResults result={result} onRetry={() => start()} onDrill={onDrill} />
  }

  /* ----------------------------- running ----------------------------- */
  if (!q) return null
  const low = timeLeft <= 300
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_288px]">
      <div className="min-w-0 space-y-4">
        <QuestionCard
          question={q}
          answer={{ kind: 'choice', selected }}
          onChange={(a) => a.kind === 'choice' && setAnswers((prev) => ({ ...prev, [q.id]: a.selected }))}
          number={current + 1}
          total={ids.length}
          headerRight={
            <button
              type="button"
              onClick={toggleFlag}
              className={`chip transition-colors ${flags.includes(q.id) ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300' : 'border-slate-300 text-slate-500 hover:border-amber-500 dark:border-cockpit-line dark:text-slate-400'}`}
              aria-pressed={flags.includes(q.id)}
            >
              <Flag size={12} /> {flags.includes(q.id) ? 'Flagged' : 'Flag for review'}
            </button>
          }
        />
        <div className="flex items-center justify-between gap-3">
          <button type="button" className="btn-ghost" onClick={() => go(current - 1)} disabled={current === 0}>
            <ChevronLeft size={16} /> Previous
          </button>
          {current < ids.length - 1 ? (
            <button type="button" className="btn-primary" onClick={() => go(current + 1)}>
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => setConfirming(true)}>
              <Send size={16} /> Submit exam
            </button>
          )}
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <div className={`card p-4 ${low ? 'border-rose-500/60 dark:border-rose-500/60' : ''}`}>
          <div className="flex items-center justify-between">
            <span className="label-caps flex items-center gap-1.5">
              <Timer size={13} /> Time left
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {answeredCount}/{ids.length} answered
            </span>
          </div>
          <p className={`mt-1 font-mono text-4xl font-bold tabular-nums ${low ? 'text-rose-500' : 'text-slate-900 dark:text-white'}`} aria-live="off">
            {formatClock(timeLeft)}
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-cockpit-line">
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${low ? 'bg-rose-500' : 'bg-sky-500'}`}
              style={{ width: `${(timeLeft / EXAM_CONFIG.durationSeconds) * 100}%` }}
            />
          </div>
        </div>

        <div className="card p-4">
          <p className="label-caps mb-3">Question navigator</p>
          <div className="grid grid-cols-6 gap-1.5">
            {ids.map((id, i) => {
              const answered = (answers[id] || []).length > 0
              const flagged = flags.includes(id)
              const active = i === current
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Question ${i + 1}${answered ? ', answered' : ''}${flagged ? ', flagged' : ''}`}
                  className={`relative h-9 rounded-md border font-mono text-xs font-semibold transition-colors ${
                    active
                      ? 'border-sky-500 bg-sky-500 text-white'
                      : answered
                        ? 'border-slate-300 bg-slate-200 text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-white'
                        : 'border-slate-200 text-slate-500 hover:border-sky-400 dark:border-cockpit-line dark:text-slate-400'
                  }`}
                >
                  {i + 1}
                  {flagged && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500 dark:border-cockpit-surface" />}
                </button>
              )
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-300 dark:bg-slate-700" /> answered
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> flagged ({flags.length})
            </span>
          </div>
          <button type="button" className="btn-ghost mt-4 w-full" onClick={() => setConfirming(true)}>
            <Send size={15} /> Submit exam
          </button>
        </div>
      </aside>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="submit-title">
          <div className="card w-full max-w-sm p-6">
            <h2 id="submit-title" className="text-lg font-semibold text-slate-900 dark:text-white">
              Submit the exam?
            </h2>
            <ul className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-400">
              <li>
                {answeredCount} of {ids.length} questions answered
              </li>
              {ids.length - answeredCount > 0 && (
                <li className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <TriangleAlert size={14} /> {ids.length - answeredCount} unanswered — they count as errors
                </li>
              )}
              {flags.length > 0 && <li>{flags.length} flagged for review</li>}
            </ul>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setConfirming(false)}>
                Keep going
              </button>
              <button type="button" className="btn-primary" onClick={() => submit(false)} autoFocus>
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ExamResults({ result, onRetry, onDrill }: { result: ExamResult; onRetry: () => void; onDrill: (ids: string[]) => void }) {
  const [filter, setFilter] = useState<'wrong' | 'all'>('wrong')
  const errors = result.total - result.score
  const missed = useMemo(() => result.items.filter((i) => !i.correct).map((i) => i.id), [result])
  const shown = filter === 'wrong' ? result.items.filter((i) => !i.correct) : result.items

  return (
    <div className="space-y-6">
      <section className={`card overflow-hidden ${result.passed ? 'border-emerald-500/50 dark:border-emerald-500/40' : 'border-rose-500/50 dark:border-rose-500/40'}`}>
        <div className={`h-1.5 ${result.passed ? 'bg-emerald-500' : 'bg-rose-500'}`} />
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
          <div className="flex items-center gap-4">
            {result.passed ? <CircleCheck size={56} className="text-emerald-500" /> : <CircleX size={56} className="text-rose-500" />}
            <div>
              <p className="label-caps">{result.timedOut ? 'Time expired' : 'Exam submitted'}</p>
              <p className={`text-3xl font-bold ${result.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {result.passed ? 'PASSED' : 'NOT PASSED'}
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3">
            <Stat label="Score" value={`${result.score}/${result.total}`} />
            <Stat label="Errors" value={`${errors}`} sub={`max ${EXAM_CONFIG.maxErrors}`} tone={errors > EXAM_CONFIG.maxErrors ? 'bad' : 'good'} />
            <Stat label="Time used" value={formatClock(result.secondsUsed)} />
          </dl>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-slate-200 px-6 py-4 sm:px-8 dark:border-cockpit-line">
          <button type="button" className="btn-primary" onClick={() => onDrill(missed)} disabled={missed.length === 0}>
            <Target size={16} /> Drill missed questions ({missed.length})
          </button>
          <button type="button" className="btn-ghost" onClick={onRetry}>
            <ClipboardCheck size={16} /> New exam
          </button>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Category breakdown</h2>
        <ul className="mt-4 space-y-3">
          {result.byCategory.map((b) => {
            const cat = CATEGORIES.find((c) => c.id === b.id)!
            const pct = b.total ? (b.correct / b.total) * 100 : 0
            const tone = pct === 100 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500'
            return (
              <li key={b.id} className="grid grid-cols-[minmax(0,1fr)_64px] items-center gap-3 sm:grid-cols-[minmax(0,280px)_minmax(0,1fr)_64px]">
                <span className="truncate text-sm text-slate-700 dark:text-slate-300">
                  <span className="mr-1.5 font-mono text-xs text-slate-400">{b.id}.</span>
                  {cat.name}
                </span>
                <span className="hidden h-2 overflow-hidden rounded-full bg-slate-200 sm:block dark:bg-cockpit-line">
                  <span className={`block h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
                </span>
                <span className="text-right font-mono text-sm font-semibold text-slate-900 dark:text-white">
                  {b.correct}/{b.total}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Review</h2>
          <div className="ml-auto flex gap-1 rounded-lg border border-slate-200 p-0.5 dark:border-cockpit-line">
            {(
              [
                ['wrong', `Errors (${errors})`],
                ['all', 'All questions'],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`rounded-md px-3 py-1 text-xs font-semibold ${filter === k ? 'bg-slate-200 text-slate-900 dark:bg-cockpit-raised dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 && <p className="card p-6 text-sm text-slate-500 dark:text-slate-400">No errors — flawless run.</p>}
        {shown.map((item) => {
          const q = QUESTION_BY_ID[item.id]
          const n = result.items.indexOf(item) + 1
          return (
            <QuestionCard
              key={item.id}
              question={q}
              answer={{ kind: 'choice', selected: item.selected }}
              onChange={() => {}}
              revealed
              number={n}
              total={result.total}
              headerRight={
                item.correct ? (
                  <span className="chip border-emerald-500/50 text-emerald-600 dark:text-emerald-400">correct</span>
                ) : (
                  <span className="chip border-rose-500/50 text-rose-600 dark:text-rose-400">
                    {item.selected.length ? `your answer: ${item.selected.map((i) => OPTION_KEYS[i]).join(', ')}` : 'unanswered'}
                  </span>
                )
              }
            />
          )
        })}
      </section>
    </div>
  )
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="rounded-lg border border-slate-200 px-3 py-2.5 dark:border-cockpit-line">
      <dt className="label-caps">{label}</dt>
      <dd
        className={`mt-1 font-mono text-xl font-bold ${tone === 'bad' ? 'text-rose-600 dark:text-rose-400' : tone === 'good' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}
      >
        {value}
        {sub && <span className="ml-1 text-xs font-medium text-slate-400">{sub}</span>}
      </dd>
    </div>
  )
}
