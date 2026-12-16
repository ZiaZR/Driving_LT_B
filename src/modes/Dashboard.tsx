import { useMemo, useState, type ReactNode } from 'react'
import { ArrowRight, CircleAlert, CircleCheck, CircleDot, ClipboardCheck, Clock, Layers, Sparkles, TrendingUp, TriangleAlert } from 'lucide-react'
import { EXAM_CONFIG, FLASHCARDS, QUESTIONS } from '../content'
import { examReadiness, type CategoryReadiness } from '../lib/readiness'
import { dueForecast, dueIds, type SrsStore } from '../lib/srs'
import type { ExamSummary, LearnFilter } from '../lib/types'
import { useNow } from '../hooks/useLocalStorage'

interface Props {
  questionStore: SrsStore
  cardStore: SrsStore
  history: ExamSummary[]
  onLearn: (filter: LearnFilter) => void
  onExam: () => void
  onCards: () => void
}

const Q_IDS = QUESTIONS.map((q) => q.id)
const C_IDS = FLASHCARDS.map((c) => c.id)

/** Status for a 0–1 readiness value; always shown with a text label, never colour alone. */
function status(p: number) {
  if (p >= 0.8) return { label: 'Strong', bar: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400', Icon: CircleCheck }
  if (p >= 0.5) return { label: 'Fair', bar: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400', Icon: CircleDot }
  return { label: 'Weak', bar: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400', Icon: CircleAlert }
}

export default function Dashboard({ questionStore, cardStore, history, onLearn, onExam, onCards }: Props) {
  const nowMs = useNow()
  const data = useMemo(() => {
    const now = new Date(nowMs)
    const r = examReadiness(questionStore, now)
    return {
      ...r,
      due: dueIds(questionStore, Q_IDS, now).length,
      fresh: Q_IDS.filter((id) => !questionStore[id]).length,
      mistakes: Q_IDS.filter((id) => questionStore[id] && !questionStore[id].lastCorrect).length,
      cardsDue: dueIds(cardStore, C_IDS, now).length + C_IDS.filter((id) => !cardStore[id]).length,
      forecast: dueForecast(questionStore, Q_IDS, 7, now).map((n, i) => n + dueForecast(cardStore, C_IDS, 7, now)[i]),
      seen: Q_IDS.filter((id) => questionStore[id]).length,
    }
  }, [questionStore, cardStore, nowMs])

  const weakest = [...data.categories].sort((a, b) => a.readiness - b.readiness).slice(0, 3)
  const started = data.seen > 0

  return (
    <div className="space-y-5">
      <div>
        <p className="label-caps">Dashboard</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{started ? 'Your road to the Regitra exam' : 'Welcome — let’s get you exam-ready'}</h1>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <ReadinessCard pass={data.passProbability} expected={data.expectedScore} verdict={data.verdict} started={started} seen={data.seen} />

        <section className="card flex flex-col p-5">
          <h2 className="label-caps">Today</h2>
          <ul className="mt-3 flex-1 space-y-2">
            <TodayRow
              icon={<Clock size={16} className="text-sky-500" />}
              label="Reviews due"
              value={data.due}
              hint="Questions scheduled before you forget them"
              action={data.due ? 'Review' : undefined}
              onClick={() => onLearn('due')}
            />
            <TodayRow icon={<Sparkles size={16} className="text-violet-500" />} label="New questions" value={data.fresh} action={data.fresh ? 'Learn' : undefined} onClick={() => onLearn('new')} />
            <TodayRow icon={<TriangleAlert size={16} className="text-amber-500" />} label="Mistake bank" value={data.mistakes} action={data.mistakes ? 'Fix' : undefined} onClick={() => onLearn('mistakes')} />
            <TodayRow icon={<Layers size={16} className="text-emerald-500" />} label="Flashcards due & new" value={data.cardsDue} action={data.cardsDue ? 'Flip' : undefined} onClick={onCards} />
          </ul>
          <button type="button" className="btn-primary mt-4 w-full" onClick={data.due ? () => onLearn('due') : data.fresh ? () => onLearn('new') : onExam}>
            {data.due ? `Start review (${data.due})` : data.fresh ? 'Continue learning' : 'Take a mock exam'} <ArrowRight size={16} />
          </button>
        </section>

        <ScoreHistory history={history} onExam={onExam} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className="label-caps">Readiness by category</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">chance of answering a question right today</span>
          </div>
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-cockpit-line">
            {data.categories.map((c) => (
              <CategoryRow key={c.category.id} c={c} onClick={() => onLearn(c.category.id)} />
            ))}
          </ul>
        </section>

        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="label-caps flex items-center gap-1.5">
              <TrendingUp size={13} /> Focus next
            </h2>
            <ul className="mt-3 space-y-2">
              {weakest.map((c) => {
                const st = status(c.readiness)
                return (
                  <li key={c.category.id}>
                    <button
                      type="button"
                      onClick={() => onLearn(c.category.id)}
                      className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-left transition-colors hover:border-sky-400 dark:border-cockpit-line dark:hover:border-sky-500/60"
                    >
                      <st.Icon size={16} className={st.text} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{c.category.name}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {Math.round(c.readiness * 100)}% · {c.category.weight} of 30 exam questions
                        </span>
                      </span>
                      <ArrowRight size={14} className="text-slate-400" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
          <Forecast counts={data.forecast} now={nowMs} />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function ReadinessCard({ pass, expected, verdict, started, seen }: { pass: number; expected: number; verdict: string; started: boolean; seen: number }) {
  const pct = Math.round(pass * 100)
  const v = {
    ready: { label: 'Exam-ready', cls: 'border-emerald-500/50 text-emerald-600 dark:text-emerald-400', Icon: CircleCheck, stroke: '#10b981' },
    'getting-there': { label: 'Getting there', cls: 'border-amber-500/50 text-amber-600 dark:text-amber-400', Icon: CircleDot, stroke: '#f59e0b' },
    'not-ready': { label: 'Not ready yet', cls: 'border-rose-500/50 text-rose-600 dark:text-rose-400', Icon: CircleAlert, stroke: '#f43f5e' },
  }[verdict as 'ready' | 'getting-there' | 'not-ready']
  // semicircle gauge: 180° arc from left to right
  const r = 80
  const len = Math.PI * r
  return (
    <section className="card flex flex-col items-center p-5 text-center">
      <h2 className="label-caps self-start">Pass probability</h2>
      <svg viewBox="0 0 200 116" className="mt-2 w-full max-w-[240px]" role="img" aria-label={`Estimated pass probability ${pct}%`}>
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" className="stroke-slate-200 dark:stroke-cockpit-line" strokeWidth="14" strokeLinecap="round" />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={v.stroke}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${(len * pct) / 100} ${len}`}
          className="transition-[stroke-dasharray] duration-700"
        />
        <text x="100" y="92" textAnchor="middle" className="fill-slate-900 font-mono dark:fill-white" fontSize="40" fontWeight="700">
          {pct}%
        </text>
      </svg>
      <span className={`chip mt-1 ${v.cls}`}>
        <v.Icon size={12} /> {v.label}
      </span>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
        Expected score <span className="font-mono font-semibold text-slate-900 dark:text-white">{expected.toFixed(1)}</span> / 30 · pass mark {EXAM_CONFIG.passMark}
      </p>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        {started
          ? `Based on ${seen} answered questions and how memory fades over time.`
          : 'Answer questions to build your estimate — it starts at chance level.'}
      </p>
    </section>
  )
}

function TodayRow({ icon, label, value, hint, action, onClick }: { icon: ReactNode; label: string; value: number; hint?: string; action?: string; onClick: () => void }) {
  return (
    <li className="flex items-center gap-3 rounded-lg px-1 py-1.5">
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-slate-700 dark:text-slate-300">{label}</span>
        {hint && <span className="block truncate text-[11px] text-slate-500">{hint}</span>}
      </span>
      <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{value}</span>
      {action ? (
        <button type="button" onClick={onClick} className="rounded-md px-2 py-1 text-xs font-semibold text-sky-600 hover:bg-sky-500/10 dark:text-sky-400">
          {action}
        </button>
      ) : (
        <span className="w-[46px]" />
      )}
    </li>
  )
}

function CategoryRow({ c, onClick }: { c: CategoryReadiness; onClick: () => void }) {
  const st = status(c.readiness)
  const pct = Math.round(c.readiness * 100)
  return (
    <li>
      <button type="button" onClick={onClick} className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-2.5 text-left sm:grid-cols-[minmax(0,260px)_minmax(0,1fr)_88px]">
        <span className="truncate text-sm text-slate-700 group-hover:text-sky-600 dark:text-slate-300 dark:group-hover:text-sky-400">
          <span className="mr-1.5 font-mono text-xs text-slate-400">{c.category.id}.</span>
          {c.category.name}
        </span>
        <span className="col-span-2 row-start-2 flex items-center gap-2 sm:col-span-1 sm:row-start-auto">
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-cockpit-line">
            <span className={`block h-full rounded-full ${st.bar} transition-[width] duration-700`} style={{ width: `${Math.max(2, pct)}%` }} />
          </span>
          <span className="w-24 shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
            {c.seen}/{c.total} seen · {c.mastered} ★
          </span>
        </span>
        <span className={`flex items-center justify-end gap-1 text-xs font-semibold ${st.text}`}>
          <st.Icon size={12} />
          <span className="font-mono">{pct}%</span>
          <span className="hidden font-sans font-medium xl:inline">{st.label}</span>
        </span>
      </button>
    </li>
  )
}

/** Rounded-top bar anchored to the baseline. */
function barPath(x: number, y: number, w: number, h: number, r = 4) {
  if (h <= 0) return ''
  const rr = Math.min(r, h, w / 2)
  return `M ${x} ${y + h} V ${y + rr} Q ${x} ${y} ${x + rr} ${y} H ${x + w - rr} Q ${x + w} ${y} ${x + w} ${y + rr} V ${y + h} Z`
}

function ScoreHistory({ history, onExam }: { history: ExamSummary[]; onExam: () => void }) {
  const [hover, setHover] = useState<number | null>(null)
  const items = history.slice(0, 12).reverse()
  const W = 300
  const H = 150
  const pad = { l: 26, r: 8, t: 10, b: 20 }
  const iw = W - pad.l - pad.r
  const ih = H - pad.t - pad.b
  const y = (v: number) => pad.t + ih - (v / 30) * ih
  const slot = iw / Math.max(items.length, 1)
  const bw = Math.min(18, slot - 4)
  const h = hover !== null ? items[hover] : null

  return (
    <section className="card flex flex-col p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="label-caps">Mock exam scores</h2>
        {history.length > 0 && <span className="text-xs text-slate-500 dark:text-slate-400">last {items.length}</span>}
      </div>
      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
          <ClipboardCheck size={28} className="text-slate-400" />
          <p className="text-sm text-slate-500 dark:text-slate-400">No mock exams yet.</p>
          <button type="button" className="btn-ghost" onClick={onExam}>
            Take your first exam
          </button>
        </div>
      ) : (
        <div className="relative mt-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block max-h-52 w-full" role="img" aria-label="Mock exam scores, most recent on the right" onMouseLeave={() => setHover(null)}>
            {[0, 10, 20, 30].map((t) => (
              <g key={t}>
                <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="stroke-slate-200 dark:stroke-cockpit-line" strokeWidth="1" />
                <text x={pad.l - 6} y={y(t)} dominantBaseline="central" textAnchor="end" fontSize="9" className="fill-slate-400">
                  {t}
                </text>
              </g>
            ))}
            {items.map((it, i) => {
              const x = pad.l + i * slot + (slot - bw) / 2
              return (
                <g key={it.at}>
                  <path d={barPath(x, y(it.score), bw, y(0) - y(it.score))} className={hover === i ? 'fill-sky-400' : 'fill-sky-500'} />
                  <rect x={pad.l + i * slot} y={pad.t} width={slot} height={ih} fill="transparent" onMouseEnter={() => setHover(i)} />
                </g>
              )
            })}
            <line x1={pad.l} x2={W - pad.r} y1={y(EXAM_CONFIG.passMark)} y2={y(EXAM_CONFIG.passMark)} className="stroke-slate-500 dark:stroke-slate-400" strokeWidth="1.5" strokeDasharray="4 3" />
            <text x={W - pad.r} y={y(EXAM_CONFIG.passMark) - 4} textAnchor="end" fontSize="9" className="fill-slate-500 dark:fill-slate-400">
              pass {EXAM_CONFIG.passMark}
            </text>
          </svg>
          {h && hover !== null && (
            <div
              className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-lg dark:border-cockpit-line dark:bg-cockpit-raised"
              style={{ left: `${((pad.l + hover * slot + slot / 2) / W) * 100}%` }}
            >
              <p className="font-mono font-semibold text-slate-900 dark:text-white">
                {h.score}/{h.total} · {h.passed ? 'passed' : 'failed'}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                {new Date(h.at).toLocaleDateString()}
                {h.mode === 'adaptive' ? ' · adaptive' : ''}
              </p>
            </div>
          )}
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Passed {history.filter((x) => x.passed).length} of {history.length} · best {Math.max(...history.map((x) => x.score))}/30
          </p>
        </div>
      )}
    </section>
  )
}

function Forecast({ counts, now }: { counts: number[]; now: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(4, ...counts)
  const W = 280
  const H = 96
  const ih = 70
  const slot = W / counts.length
  const bw = 22
  const day = (i: number) => (i === 0 ? 'Today' : new Date(now + i * 86_400_000).toLocaleDateString(undefined, { weekday: 'short' }))
  return (
    <section className="card p-5">
      <h2 className="label-caps">Reviews coming up</h2>
      <div className="relative mt-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block max-h-36 w-full" role="img" aria-label={`Reviews due over the next 7 days: ${counts.join(', ')}`} onMouseLeave={() => setHover(null)}>
          <line x1="0" x2={W} y1={ih} y2={ih} className="stroke-slate-200 dark:stroke-cockpit-line" />
          {counts.map((n, i) => {
            const h = (n / max) * (ih - 6)
            const x = i * slot + (slot - bw) / 2
            return (
              <g key={i} onMouseEnter={() => setHover(i)}>
                <rect x={i * slot} y="0" width={slot} height={H} fill="transparent" />
                <path d={barPath(x, ih - h, bw, h)} className={hover === i ? 'fill-violet-400' : 'fill-violet-500'} />
                <text x={i * slot + slot / 2} y={H - 6} textAnchor="middle" fontSize="9" className="fill-slate-500 dark:fill-slate-400">
                  {day(i)}
                </text>
              </g>
            )
          })}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs shadow-lg dark:border-cockpit-line dark:bg-cockpit-raised"
            style={{ left: `${((hover * slot + slot / 2) / W) * 100}%` }}
          >
            <span className="font-mono font-semibold text-slate-900 dark:text-white">{counts[hover]}</span>
            <span className="text-slate-500 dark:text-slate-400"> due {day(hover).toLowerCase()}</span>
          </div>
        )}
      </div>
    </section>
  )
}
