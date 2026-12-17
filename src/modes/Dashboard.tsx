import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { ArrowRight, Check, ChevronRight, ClipboardCheck, Eye, Flame, Layers, Lock, Split } from 'lucide-react'
import { CATEGORIES, FLASHCARDS, QUESTIONS } from '../content'
import { examReadiness } from '../lib/readiness'
import { dueIds, type SrsStore } from '../lib/srs'
import { dailyGoal, dayKey, streak, type Activity } from '../lib/activity'
import type { ExamSummary, LearnFilter, Mode } from '../lib/types'
import { useLocalStorage, useNow } from '../hooks/useLocalStorage'
import { TOPIC_FILL, TOPIC_ICON, TOPIC_TINT } from '../components/topicIcons'
import { ExamArt } from '../components/Illustrations'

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
      cardsReview: dueIds(cardStore, C_IDS, now).length,
      cardsNew: C_IDS.filter((id) => !cardStore[id]).length,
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
      ? { title: `Review ${Math.min(d.due, 15)} question${d.due === 1 ? '' : 's'}`, text: `${d.due} due · about 5 minutes — just before you would forget them.`, cta: 'Start review', go: () => onLearn('due') }
      : d.fresh > 0
        ? {
            title: d.seen === 0 ? 'Start your first lesson' : 'Learn new questions',
            text: d.seen === 0 ? '15 questions, about 5 minutes, with instant feedback and the KET rule behind each answer.' : `${d.fresh} questions you haven't seen yet.`,
            cta: d.seen === 0 ? 'Start' : 'Continue',
            go: () => onLearn('new'),
          }
        : { title: 'Take a mock exam', text: '30 questions, 30 minutes, like the real test.', cta: 'Start exam', go: onExam }

  const [examDate] = useLocalStorage<string>('examDate', '')
  const daysToExam = examDate ? Math.ceil((new Date(`${examDate}T00:00:00`).getTime() - new Date(dayKey(new Date(nowMs)) + 'T00:00:00').getTime()) / 86_400_000) : null
  const hour = new Date(nowMs).getHours()
  const greeting = hour < 12 ? 'Labas rytas!' : hour < 18 ? 'Laba diena!' : 'Labas vakaras!'
  const goal = dailyGoal()
  const goalDone = d.today >= goal
  // A passed mock exam outranks a cautious model estimate, so the numbers never contradict each other.
  const lastMockPassed = history[0]?.passed && d.passProbability < 0.5
  const weakest = unlocked ? [...d.categories].sort((a, b) => a.readiness - b.readiness)[0] : null

  return (
    <div className="stagger space-y-7">
      {/* large-title greeting */}
      <div>
        <p className="flex items-center gap-2 text-callout font-bold text-brand-green dark:text-brand-greenBright">
          {greeting}
          {daysToExam !== null && daysToExam >= 0 && (
            <span className="rounded-full bg-brand-yellow px-2.5 py-0.5 text-micro font-black uppercase text-amber-950">{daysToExam === 0 ? 'Exam today' : `Exam in ${daysToExam} day${daysToExam === 1 ? '' : 's'}`}</span>
          )}
        </p>
        <h1 className="text-title1 font-black leading-tight">{d.seen === 0 ? 'Let’s get you exam-ready' : goalDone ? 'Goal done — nice work' : d.streak ? `Keep your ${d.streak}-day streak` : 'Ready for today?'}</h1>
      </div>

      {d.seen === 0 ? (
        // Day 0: a welcome, not a wall of zeros.
        <section className="card overflow-hidden">
          <div className="flex items-center gap-4 p-5">
            <ExamArt size={84} />
            <div>
              <p className="text-title3 font-black">Three steps to your licence</p>
              <p className="mt-1 text-callout text-slate-600 dark:text-slate-300">9 topics · {QUESTIONS.length} questions · checked against the official KET</p>
            </div>
          </div>
          <ol className="grid grid-cols-3 border-t border-slate-100 dark:border-cockpit-line">
            {['Learn', 'Practise', 'Pass the mock'].map((step, i) => (
              <li key={step} className="flex flex-col items-center gap-1 px-2 py-3 text-center">
                <span className={`flex h-8 w-8 items-center justify-center rounded-full text-callout font-black ${i === 0 ? 'bg-brand-green text-white' : 'bg-slate-100 text-slate-500 dark:bg-cockpit-raised dark:text-slate-400'}`}>{i + 1}</span>
                <span className="text-caption font-bold">{step}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : (
      <section className="card p-4">
        <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-cockpit-line">
          <div className="flex flex-col items-center gap-1 px-1 text-center">
            <Flame size={30} className={d.streak ? 'flame-live fill-brand-yellow text-amber-500' : 'text-slate-300 dark:text-slate-600'} />
            <p className="text-title2 font-extrabold leading-none tabular-nums">{d.streak}</p>
            <p className="text-caption font-semibold text-slate-500 dark:text-slate-400">day streak</p>
          </div>
          <div className="flex flex-col items-center gap-1 px-1 text-center">
            <Ring value={Math.min(1, d.today / goal)} label={`${Math.min(d.today, goal)}`} done={goalDone} />
            <p className={`text-caption font-semibold ${goalDone ? 'font-black text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'}`}>
              {Math.min(d.today, goal)}/{goal} today
            </p>
          </div>
          <div className="flex flex-col items-center gap-1 px-1 text-center">
            {lastMockPassed ? (
              <>
                <span className="flex h-12 w-20 items-center justify-center rounded-full bg-brand-greenSoft text-title3 font-black tabular-nums text-brand-green dark:bg-brand-green/20 dark:text-brand-greenBright">
                  {history[0].score}/30 ✓
                </span>
                <p className="text-caption font-semibold text-slate-500 dark:text-slate-400">last mock</p>
              </>
            ) : unlocked ? (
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
        {weakest && (
          <button type="button" onClick={() => onLearn(weakest.category.id)} className="mt-3 flex min-h-[44px] w-full items-center gap-2 rounded-md bg-slate-50 px-3 text-left text-callout font-bold dark:bg-cockpit-raised">
            <span className="text-slate-500 dark:text-slate-400">Next:</span> {CATEGORIES.find((x) => x.id === weakest.category.id)?.short} ({Math.round(weakest.readiness * 100)}%)
            <ChevronRight size={18} className="ml-auto shrink-0 text-slate-400" />
          </button>
        )}
      </section>
      )}

      {/* hero: the one next step */}
      <section className="relative overflow-hidden rounded-2xl hero-gradient p-6 text-white shadow-e2">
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
        <div className="grid grid-cols-2 gap-3">
          <Tile tint={TOPIC_TINT[2]} icon={<ClipboardCheck size={24} />} title="Mock exam" text={history.length ? `Last ${history[0].score}/30` : '30 Qs · 30 min'} onClick={onExam} />
          <Tile tint={TOPIC_TINT[4]} icon={<Split size={24} />} title="Junctions" text="Who goes first?" onClick={() => onOpen('junctions')} />
          <Tile tint={TOPIC_TINT[1]} icon={<Eye size={24} />} title="Hazards" text="Spot danger early" onClick={() => onOpen('hazards')} />
          <Tile tint={TOPIC_TINT[8]} icon={<Layers size={24} />} title="Flip cards" text={d.cardsReview ? `${d.cardsReview} due` : `${d.cardsNew} new cards`} onClick={onCards} />
        </div>
      </section>

      {/* your path */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-title3 font-bold">Your topics</h2>
          {unlocked && <span className="text-caption font-semibold text-slate-500 dark:text-slate-400">expected {d.expectedScore.toFixed(0)}/30 · need 24</span>}
        </div>
        {d.seen === 0 ? (
          // Day 0: one inviting card instead of nine empty bars.
          <div className="card p-5">
            <div className="grid grid-cols-3 gap-3">
              {d.categories.map((c) => {
                const Icon = TOPIC_ICON[c.category.id]
                return (
                  <button key={c.category.id} type="button" onClick={() => onLearn(c.category.id)} className="flex flex-col items-center gap-1.5 rounded-lg p-1 text-center active:scale-[0.97]">
                    <span className={`flex h-12 w-12 items-center justify-center rounded-md ${TOPIC_TINT[c.category.id]}`}>
                      <Icon size={24} strokeWidth={2.25} />
                    </span>
                    <span className="text-caption font-bold leading-tight">{CATEGORIES.find((x) => x.id === c.category.id)?.short}</span>
                  </button>
                )
              })}
            </div>
            <p className="mt-4 text-center text-callout font-semibold text-slate-600 dark:text-slate-300">9 topics · {QUESTIONS.length} questions — your bars fill up as you learn.</p>
          </div>
        ) : (
        <ul className="card divide-y divide-slate-100 overflow-hidden dark:divide-cockpit-line">
          {d.categories.map((c) => {
            const pct = Math.round(c.readiness * 100)
            const bar = TOPIC_FILL[c.category.id]
            const status = pct >= 80 ? ['Strong', 'bg-brand-greenSoft text-brand-green dark:bg-brand-green/20 dark:text-brand-greenBright'] : pct >= 50 ? ['Getting there', 'bg-brand-yellowSoft text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'] : ['Weak', 'bg-brand-redSoft text-brand-red dark:bg-rose-500/15 dark:text-rose-300']
            const Icon = TOPIC_ICON[c.category.id]
            return (
              <li key={c.category.id}>
                <button type="button" onClick={() => onLearn(c.category.id)} className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-cockpit-raised">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md ${TOPIC_TINT[c.category.id]}`}>
                    <Icon size={22} strokeWidth={2.25} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-body font-bold leading-tight">{CATEGORIES.find((x) => x.id === c.category.id)?.short}</span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="block h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-cockpit-line">
                        <span className={`bar-grow block h-full rounded-full ${bar}`} style={{ width: `${Math.max(3, pct)}%` }} />
                      </span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-micro font-black ${status[1]}`}>{status[0]}</span>
                    </span>
                  </span>
                  <span className="w-11 text-right text-callout font-bold tabular-nums text-slate-600 dark:text-slate-300">{pct}%</span>
                  <ChevronRight size={18} className="shrink-0 text-slate-400" />
                </button>
              </li>
            )
          })}
        </ul>
        )}
      </section>
    </div>
  )
}

function Tile({ icon, tint, title, text, onClick }: { icon: ReactNode; tint: string; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="card flex min-h-[128px] flex-col items-start justify-between gap-3 p-4 text-left transition active:scale-[0.98]">
      <span className={`flex h-12 w-12 items-center justify-center rounded-md ${tint}`}>{icon}</span>
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-caption text-slate-500 dark:text-slate-400">{text}</span>
      </span>
    </button>
  )
}

/** Daily goal ring with the count inside. */
function Ring({ value, label, done }: { value: number; label: string; done?: boolean }) {
  const r = 19
  const c = 2 * Math.PI * r
  return (
    <span className="relative flex h-12 w-12 items-center justify-center">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" role="img" aria-label={`Daily goal ${Math.round(value * 100)}% done`}>
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="5" className="stroke-slate-100 dark:stroke-cockpit-line" />
        {value > 0 && (
          <circle cx="24" cy="24" r={r} fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value)} style={{ '--c': c } as CSSProperties} className={`ring-fill ${done ? 'stroke-brand-yellow' : 'stroke-brand-green dark:stroke-brand-greenBright'}`} />
        )}
      </svg>
      {done ? <Check size={24} strokeWidth={3.5} className="animate-check-pop text-amber-600" /> : <span className="text-title3 font-black tabular-nums">{label}</span>}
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
      <path d="M 6 42 A 34 34 0 0 1 74 42" fill="none" strokeWidth="8" strokeLinecap="round" className={`${tone} transition-[stroke-dasharray] duration-700`} strokeDasharray={`${(len * Math.max(pct, 4)) / 100} ${len}`} />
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
      <circle cx="51" cy="30" r="6" fill="#F0646A" />
      <circle cx="51" cy="45" r="6" fill="#FDB913" />
      <circle cx="51" cy="60" r="6" fill="#34C486" />
      <rect x="49" y="74" width="4" height="40" fill="rgba(0,0,0,0.22)" />
    </svg>
  )
}
