import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { ArrowRight, ChevronRight, ClipboardCheck, Eye, Flame, Layers, Lock, Split } from 'lucide-react'
import { CATEGORIES, FLASHCARDS, QUESTIONS } from '../content'
import { examReadiness } from '../lib/readiness'
import { dueIds, type SrsStore } from '../lib/srs'
import { DAILY_GOAL, dayKey, streak, type Activity } from '../lib/activity'
import type { ExamSummary, LearnFilter, Mode } from '../lib/types'
import { useNow } from '../hooks/useLocalStorage'
import { TOPIC_ICON, TOPIC_TINT } from '../components/topicIcons'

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
/** The pass prediction needs some answers before it means anything. */
const READINESS_UNLOCK = 20
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export default function Dashboard({ questionStore, cardStore, history, activity, onLearn, onExam, onCards, onOpen }: Props) {
  const nowMs = useNow()
  const d = useMemo(() => {
    const now = new Date(nowMs)
    const r = examReadiness(questionStore, now)
    // Monday-first week strip
    const monday = new Date(now)
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
    const week = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(monday)
      day.setDate(monday.getDate() + i)
      return { active: (activity[dayKey(day)] ?? 0) > 0, today: dayKey(day) === dayKey(now), future: day > now }
    })
    return {
      ...r,
      due: dueIds(questionStore, Q_IDS, now).length,
      fresh: Q_IDS.filter((id) => !questionStore[id]).length,
      cardsDue: dueIds(cardStore, C_IDS, now).length + C_IDS.filter((id) => !cardStore[id]).length,
      seen: Q_IDS.filter((id) => questionStore[id]).length,
      today: activity[dayKey(now)] ?? 0,
      streak: streak(activity, now),
      week,
    }
  }, [questionStore, cardStore, activity, nowMs])

  const unlocked = d.seen >= READINESS_UNLOCK

  // One clear next step
  const next: { title: string; text: string; cta: string; go: () => void } =
    d.due > 0
      ? { title: `Review ${d.due} question${d.due === 1 ? '' : 's'}`, text: 'Due now — just before you would forget them.', cta: 'Start review', go: () => onLearn('due') }
      : d.fresh > 0
        ? {
            title: d.seen === 0 ? 'Start your first lesson' : 'Learn new questions',
            text: d.seen === 0 ? '15 questions, about 5 minutes, with instant feedback and the KET rule behind each answer.' : `${d.fresh} questions you haven't seen yet.`,
            cta: d.seen === 0 ? 'Start' : 'Continue',
            go: () => onLearn('new'),
          }
        : { title: 'Take a mock exam', text: '30 questions, 30 minutes, like the real test.', cta: 'Start exam', go: onExam }

  return (
    <div className="stagger space-y-8">
      {/* header strip: streak · daily goal · readiness */}
      <section className="card p-4">
        <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-cockpit-line">
          <div className="flex flex-col items-center gap-1 px-1 text-center">
            <Flame size={30} className={d.streak ? 'flame-live fill-brand-yellow text-amber-500' : 'text-slate-300 dark:text-slate-600'} />
            <p className="text-title2 font-extrabold leading-none tabular-nums">{d.streak}</p>
            <p className="text-caption font-semibold text-slate-500 dark:text-slate-400">day streak</p>
          </div>
          <div className="flex flex-col items-center gap-1 px-1 text-center">
            <Ring value={Math.min(1, d.today / DAILY_GOAL)} label={`${Math.min(d.today, DAILY_GOAL)}`} />
            <p className="text-caption font-semibold text-slate-500 dark:text-slate-400">of {DAILY_GOAL} today</p>
          </div>
          <div className="flex flex-col items-center gap-1 px-1 text-center">
            {unlocked ? (
              <>
                <Gauge value={d.passProbability} />
                <p className="text-caption font-semibold text-slate-500 dark:text-slate-400">pass chance</p>
              </>
            ) : (
              <>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-cockpit-raised dark:text-slate-500">
                  <Lock size={20} />
                </span>
                <p className="text-caption font-semibold text-slate-500 dark:text-slate-400">
                  pass chance in {READINESS_UNLOCK - d.seen} answers
                </p>
              </>
            )}
          </div>
        </div>
        <div className="mt-4 flex justify-between border-t border-slate-100 pt-3 dark:border-cockpit-line" aria-label="This week">
          {d.week.map((w, i) => (
            <span key={i} className="flex flex-col items-center gap-1">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full ${
                  w.active ? 'bg-brand-yellow text-amber-900' : w.today ? 'ring-2 ring-brand-yellow ring-offset-2 ring-offset-white dark:ring-offset-cockpit-surface' : 'bg-slate-100 dark:bg-cockpit-raised'
                }`}
              >
                {w.active && <Flame size={16} className="fill-current" />}
              </span>
              <span className={`text-caption font-semibold ${w.today ? 'text-ink dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>{WEEKDAYS[i]}</span>
            </span>
          ))}
        </div>
      </section>

      {/* hero: the one next step */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0A7D4F] via-[#0B8B57] to-[#17A86D] dark:from-[#0E3D29] dark:via-[#0F4A31] dark:to-[#15603F] p-6 text-white shadow-e2">
        <RoadArt />
        <p className="relative text-caption font-bold uppercase tracking-wide text-white/75">Next up</p>
        <h2 className="relative mt-1 pr-20 text-title2 font-extrabold leading-snug">{next.title}</h2>
        <p className="relative mt-1 pr-20 text-callout text-white/85">{next.text}</p>
        <button type="button" onClick={next.go} className="btn btn-lg relative mt-5 w-full bg-white text-brand-green shadow-[0_4px_0_rgba(0,0,0,0.18)] active:translate-y-[2px] active:shadow-[0_2px_0_rgba(0,0,0,0.18)]">
          {next.cta} <ArrowRight size={20} />
        </button>
      </section>

      {/* tools that are not tabs */}
      <section>
        <h2 className="mb-3 text-title3 font-bold">Practice tools</h2>
        <div className="stagger grid grid-cols-2 gap-3">
          <Tile tint={TOPIC_TINT[2]} icon={<ClipboardCheck size={24} />} title="Mock exam" text={history.length ? `Last ${history[0].score}/30` : '30 questions, 30 min'} onClick={onExam} />
          <Tile tint={TOPIC_TINT[4]} icon={<Split size={24} />} title="Junctions" text="Who goes first?" onClick={() => onOpen('junctions')} />
          <Tile tint={TOPIC_TINT[1]} icon={<Eye size={24} />} title="Hazards" text="Spot danger early" onClick={() => onOpen('hazards')} />
          <Tile tint={TOPIC_TINT[8]} icon={<Layers size={24} />} title="Flip cards" text={`${d.cardsDue} to review`} onClick={onCards} />
        </div>
      </section>

      {/* your path */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-title3 font-bold">Your topics</h2>
          {unlocked && <span className="text-caption font-semibold text-slate-500 dark:text-slate-400">expected {d.expectedScore.toFixed(0)}/30 · need 24</span>}
        </div>
        <ul className="card stagger divide-y divide-slate-100 overflow-hidden dark:divide-cockpit-line">
          {d.categories.map((c) => {
            const pct = Math.round(c.readiness * 100)
            const bar = pct >= 80 ? 'bg-brand-green dark:bg-brand-greenBright' : pct >= 50 ? 'bg-amber-500' : 'bg-brand-red'
            const Icon = TOPIC_ICON[c.category.id]
            return (
              <li key={c.category.id}>
                <button type="button" onClick={() => onLearn(c.category.id)} className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-cockpit-raised">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md ${TOPIC_TINT[c.category.id]}`}>
                    <Icon size={22} strokeWidth={2.25} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-bold">{CATEGORIES.find((x) => x.id === c.category.id)?.short}</span>
                    <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-cockpit-line">
                      <span className={`bar-grow block h-full rounded-full ${d.seen ? bar : ''}`} style={{ width: d.seen ? `${Math.max(3, pct)}%` : 0 }} />
                    </span>
                  </span>
                  <span className="w-11 text-right text-callout font-bold tabular-nums text-slate-600 dark:text-slate-300">{d.seen ? `${pct}%` : ''}</span>
                  <ChevronRight size={18} className="shrink-0 text-slate-400" />
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

function Tile({ icon, tint, title, text, onClick }: { icon: ReactNode; tint: string; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="card flex min-h-[112px] flex-col items-start justify-between gap-3 p-4 text-left transition active:scale-[0.98]">
      <span className={`flex h-12 w-12 items-center justify-center rounded-md ${tint}`}>{icon}</span>
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-caption text-slate-500 dark:text-slate-400">{text}</span>
      </span>
    </button>
  )
}

/** Daily goal ring with the count inside. */
function Ring({ value, label }: { value: number; label: string }) {
  const r = 19
  const c = 2 * Math.PI * r
  return (
    <span className="relative flex h-12 w-12 items-center justify-center">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" role="img" aria-label={`Daily goal ${Math.round(value * 100)}% done`}>
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="5" className="stroke-slate-100 dark:stroke-cockpit-line" />
        {value > 0 && (
          <circle cx="24" cy="24" r={r} fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value)} style={{ '--c': c } as CSSProperties} className="ring-fill stroke-brand-green dark:stroke-brand-greenBright" />
        )}
      </svg>
      <span className="text-title3 font-extrabold tabular-nums">{label}</span>
    </span>
  )
}

/** Compact semicircle gauge for the pass probability. */
function Gauge({ value }: { value: number }) {
  const pct = Math.round(value * 100)
  const len = Math.PI * 34
  const tone = pct >= 80 ? 'stroke-brand-green dark:stroke-brand-greenBright' : pct >= 50 ? 'stroke-amber-500' : 'stroke-brand-red dark:stroke-rose-400'
  return (
    <svg viewBox="0 0 80 48" className="h-12 w-20" role="img" aria-label={`Pass chance ${pct}%`}>
      <path d="M 6 42 A 34 34 0 0 1 74 42" fill="none" strokeWidth="8" strokeLinecap="round" className="stroke-slate-100 dark:stroke-cockpit-line" />
      {pct > 0 && <path d="M 6 42 A 34 34 0 0 1 74 42" fill="none" strokeWidth="8" strokeLinecap="round" className={`${tone} transition-[stroke-dasharray] duration-700`} strokeDasharray={`${(len * pct) / 100} ${len}`} />}
      <text x="40" y="41" textAnchor="middle" fontSize="18" fontWeight="800" className="fill-ink dark:fill-white">
        {pct}%
      </text>
    </svg>
  )
}

/** Quiet road-and-traffic-light motif for the hero card. */
function RoadArt() {
  return (
    <svg viewBox="0 0 120 140" className="pointer-events-none absolute -right-4 top-0 h-full w-32 opacity-90" aria-hidden="true">
      <path d="M 70 140 L 96 0 L 120 0 L 120 140 Z" fill="rgba(255,255,255,0.08)" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={96 - i * 4.6} y={10 + i * 34} width="3" height="18" rx="1.5" fill="rgba(255,255,255,0.35)" transform={`skewX(-10)`} />
      ))}
      <rect x="40" y="16" width="22" height="58" rx="8" fill="rgba(0,0,0,0.22)" />
      <circle cx="51" cy="30" r="6" fill="#FDB913" />
      <circle cx="51" cy="45" r="6" fill="#34C486" />
      <circle cx="51" cy="60" r="6" fill="#F0646A" />
      <rect x="49" y="74" width="4" height="40" fill="rgba(0,0,0,0.22)" />
    </svg>
  )
}
