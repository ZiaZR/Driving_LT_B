import { useMemo, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronDown, ClipboardCheck, Eye, Flame, Layers, Split, Target, TriangleAlert } from 'lucide-react'
import { CATEGORIES, FLASHCARDS, QUESTIONS } from '../content'
import { examReadiness } from '../lib/readiness'
import { dueIds, type SrsStore } from '../lib/srs'
import { DAILY_GOAL, dayKey, streak, type Activity } from '../lib/activity'
import type { ExamSummary, LearnFilter, Mode } from '../lib/types'
import { useNow } from '../hooks/useLocalStorage'

interface Props {
  questionStore: SrsStore
  cardStore: SrsStore
  history: ExamSummary[]
  activity: Activity
  onLearn: (filter: LearnFilter) => void
  onExam: () => void
  onCards: () => void
  onOpen: (m: Mode) => void
}

const Q_IDS = QUESTIONS.map((q) => q.id)
const C_IDS = FLASHCARDS.map((c) => c.id)

export default function Dashboard({ questionStore, cardStore, history, activity, onLearn, onExam, onCards, onOpen }: Props) {
  const nowMs = useNow()
  const [showTopics, setShowTopics] = useState(false)
  const d = useMemo(() => {
    const now = new Date(nowMs)
    const r = examReadiness(questionStore, now)
    return {
      ...r,
      due: dueIds(questionStore, Q_IDS, now).length,
      fresh: Q_IDS.filter((id) => !questionStore[id]).length,
      mistakes: Q_IDS.filter((id) => questionStore[id] && !questionStore[id].lastCorrect).length,
      cardsDue: dueIds(cardStore, C_IDS, now).length + C_IDS.filter((id) => !cardStore[id]).length,
      seen: Q_IDS.filter((id) => questionStore[id]).length,
      today: activity[dayKey(now)] ?? 0,
      streak: streak(activity, now),
    }
  }, [questionStore, cardStore, activity, nowMs])

  const pass = Math.round(d.passProbability * 100)
  const goal = Math.min(1, d.today / DAILY_GOAL)

  // One clear next step
  const next: { title: string; text: string; cta: string; go: () => void } =
    d.due > 0
      ? { title: `Review ${d.due} question${d.due === 1 ? '' : 's'}`, text: 'Due now — just before you would forget them.', cta: 'Start review', go: () => onLearn('due') }
      : d.fresh > 0
        ? {
            title: d.seen === 0 ? 'Start learning' : 'Learn new questions',
            text: d.seen === 0 ? 'Short sessions with instant feedback and KET explanations.' : `${d.fresh} questions you haven't seen yet.`,
            cta: d.seen === 0 ? 'Start' : 'Continue',
            go: () => onLearn('new'),
          }
        : { title: 'Take a mock exam', text: '30 questions, 30 minutes, like the real test.', cta: 'Start exam', go: onExam }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[0.95rem] font-semibold text-slate-500 dark:text-slate-400">Labas!</p>
        <h2 className="text-[1.7rem] font-extrabold leading-tight">{d.seen === 0 ? 'Let’s get you exam-ready' : 'Keep the streak going'}</h2>
      </div>

      {/* hero: the one next step */}
      <section className="relative overflow-hidden rounded-3xl bg-brand-green p-6 text-white shadow-[0_10px_30px_-12px_rgba(10,125,79,0.6)]">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-14 right-10 h-32 w-32 rounded-full bg-brand-yellow/25" />
        <p className="relative text-[0.85rem] font-semibold text-white/80">Next up</p>
        <h3 className="relative mt-1 text-[1.45rem] font-extrabold leading-snug">{next.title}</h3>
        <p className="relative mt-1 text-[0.95rem] text-white/85">{next.text}</p>
        <button type="button" onClick={next.go} className="btn btn-lg relative mt-5 w-full bg-white text-brand-green hover:bg-white/90">
          {next.cta} <ArrowRight size={20} />
        </button>
      </section>

      {/* today */}
      <section className="grid grid-cols-3 gap-3">
        <Stat label="Day streak" value={d.streak} icon={<Flame size={18} className={d.streak ? 'text-orange-500' : 'text-slate-400'} />} />
        <div className="card flex flex-col items-center justify-center p-3 text-center">
          <Ring value={goal} />
          <p className="mt-1.5 text-[0.8rem] font-semibold text-slate-500 dark:text-slate-400">
            {Math.min(d.today, DAILY_GOAL)}/{DAILY_GOAL} today
          </p>
        </div>
        <Stat label="Pass chance" value={`${pass}%`} icon={<Target size={18} className={pass >= 80 ? 'text-brand-green' : pass >= 50 ? 'text-amber-500' : 'text-slate-400'} />} />
      </section>

      {/* practice shortcuts */}
      <section>
        <h3 className="mb-3 text-[1.05rem] font-bold">Practice</h3>
        <div className="grid grid-cols-2 gap-3">
          <Tile
            icon={<TriangleAlert size={22} />}
            tint="bg-brand-redSoft text-brand-red dark:bg-rose-500/15 dark:text-rose-300"
            title="Mistakes"
            text={d.mistakes ? `${d.mistakes} to fix` : 'None yet'}
            onClick={() => onLearn('mistakes')}
          />
          <Tile icon={<Layers size={22} />} tint="bg-brand-greenSoft text-brand-green dark:bg-emerald-500/15 dark:text-emerald-300" title="Flip cards" text={`${d.cardsDue} to review`} onClick={onCards} />
          <Tile icon={<Split size={22} />} tint="bg-brand-yellowSoft text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" title="Junctions" text="Who goes first?" onClick={() => onOpen('junctions')} />
          <Tile icon={<Eye size={22} />} tint="bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" title="Hazards" text="Spot danger early" onClick={() => onOpen('hazards')} />
        </div>
      </section>

      {/* readiness */}
      <section className="card p-5">
        <div className="flex items-center gap-4">
          <Gauge value={d.passProbability} />
          <div className="min-w-0 flex-1">
            <p className="font-bold">{d.verdict === 'ready' ? 'Exam-ready' : d.verdict === 'getting-there' ? 'Getting there' : 'Not ready yet'}</p>
            <p className="text-[0.9rem] text-slate-500 dark:text-slate-400">
              Expected score {d.expectedScore.toFixed(1)} / 30 · you need 24
            </p>
          </div>
        </div>
        <button type="button" onClick={() => setShowTopics((v) => !v)} className="mt-4 flex w-full items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-[0.95rem] font-semibold dark:bg-cockpit-raised" aria-expanded={showTopics}>
          Your topics
          <ChevronDown size={20} className={`transition-transform ${showTopics ? 'rotate-180' : ''}`} />
        </button>
        {showTopics && (
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-cockpit-line">
            {d.categories.map((c) => {
              const pct = Math.round(c.readiness * 100)
              const bar = pct >= 80 ? 'bg-brand-green' : pct >= 50 ? 'bg-amber-500' : 'bg-brand-red'
              return (
                <li key={c.category.id}>
                  <button type="button" onClick={() => onLearn(c.category.id)} className="flex w-full items-center gap-3 py-3 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.95rem] font-semibold">{CATEGORIES.find((x) => x.id === c.category.id)?.short}</span>
                      <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-cockpit-line">
                        <span className={`block h-full rounded-full ${bar}`} style={{ width: `${Math.max(3, pct)}%` }} />
                      </span>
                    </span>
                    <span className="w-12 text-right text-[0.9rem] font-bold tabular-nums">{pct}%</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* mock exams */}
      <section className="card flex items-center gap-4 p-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 dark:bg-cockpit-raised dark:text-slate-300">
          <ClipboardCheck size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">Mock exam</p>
          <p className="text-[0.9rem] text-slate-500 dark:text-slate-400">
            {history.length ? `Last ${history[0].score}/30 · best ${Math.max(...history.map((h) => h.score))}/30` : '30 questions · 30 minutes · pass at 24'}
          </p>
        </div>
        <button type="button" onClick={onExam} className="btn-ghost">
          Start
        </button>
      </section>
    </div>
  )
}

function Stat({ label, value, icon }: { label: string; value: ReactNode; icon: ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center p-3 text-center">
      {icon}
      <p className="mt-1 text-[1.5rem] font-extrabold leading-none tabular-nums">{value}</p>
      <p className="mt-1.5 text-[0.8rem] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
}

function Tile({ icon, tint, title, text, onClick }: { icon: ReactNode; tint: string; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="card flex flex-col items-start gap-3 p-4 text-left transition hover:border-slate-300 active:scale-[0.98] dark:hover:border-slate-600">
      <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tint}`}>{icon}</span>
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-[0.85rem] text-slate-500 dark:text-slate-400">{text}</span>
      </span>
    </button>
  )
}

/** Small progress ring for the daily goal. */
function Ring({ value }: { value: number }) {
  const r = 17
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 44 44" className="h-11 w-11 -rotate-90" role="img" aria-label={`Daily goal ${Math.round(value * 100)}% done`}>
      <circle cx="22" cy="22" r={r} fill="none" strokeWidth="5" className="stroke-slate-100 dark:stroke-cockpit-line" />
      {value > 0 && <circle cx="22" cy="22" r={r} fill="none" strokeWidth="5" strokeLinecap="round" stroke="#0A7D4F" strokeDasharray={`${c * value} ${c}`} className="transition-[stroke-dasharray] duration-700" />}
    </svg>
  )
}

/** Compact semicircle gauge for the pass probability. */
function Gauge({ value }: { value: number }) {
  const pct = Math.round(value * 100)
  const len = Math.PI * 34
  const color = pct >= 80 ? '#0A7D4F' : pct >= 50 ? '#F59E0B' : '#C1272D'
  return (
    <svg viewBox="0 0 80 48" className="w-24 shrink-0" role="img" aria-label={`Pass chance ${pct}%`}>
      <path d="M 6 42 A 34 34 0 0 1 74 42" fill="none" strokeWidth="8" strokeLinecap="round" className="stroke-slate-100 dark:stroke-cockpit-line" />
      <path d="M 6 42 A 34 34 0 0 1 74 42" fill="none" strokeWidth="8" strokeLinecap="round" stroke={color} strokeDasharray={`${(len * pct) / 100} ${len}`} className="transition-[stroke-dasharray] duration-700" />
      <text x="40" y="40" textAnchor="middle" fontSize="16" fontWeight="800" className="fill-ink dark:fill-white">
        {pct}%
      </text>
    </svg>
  )
}
