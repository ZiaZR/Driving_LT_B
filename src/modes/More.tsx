import { useState, type ReactNode } from 'react'
import { CalendarDays, ChevronRight, Target, Download, Eye, Info, Keyboard, Languages, Layers, Moon, Split, Trash2, Volume2 } from 'lucide-react'
import type { Mode } from '../lib/types'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { DAILY_GOAL, GOAL_CHOICES } from '../lib/activity'
import { Sheet } from '../components/Sheet'
import { LogoMark } from '../components/Logo'
import { TOPIC_TINT } from '../components/topicIcons'

const APP_VERSION = '0.3.0'

interface Props {
  onOpen: (m: Mode) => void
  theme: 'dark' | 'light'
  onTheme: (t: 'dark' | 'light') => void
  termHints: boolean
  onTermHints: (v: boolean) => void
  install: (() => Promise<void>) | null
  onReset: () => void
}

const PRACTICE: { id: Mode; title: string; text: string; icon: typeof Eye; tint: string }[] = [
  { id: 'junctions', title: 'Junction trainer', text: 'Who goes first? Unlimited puzzles with replays.', icon: Split, tint: TOPIC_TINT[4] },
  { id: 'hazards', title: 'Hazard perception', text: 'Spot danger early in animated clips.', icon: Eye, tint: TOPIC_TINT[1] },
  { id: 'cards', title: 'Flip cards', text: 'Numbers, distances and dates to know cold.', icon: Layers, tint: TOPIC_TINT[8] },
]

export default function More({ onOpen, theme, onTheme, termHints, onTermHints, install, onReset }: Props) {
  const [sound, setSound] = useLocalStorage<boolean>('sound', true)
  const [examDate, setExamDate] = useLocalStorage<string>('examDate', '')
  const [goal, setGoal] = useLocalStorage<number>('dailyGoal', DAILY_GOAL)
  const [dateOpen, setDateOpen] = useState(false)
  return (
    <div className="stagger space-y-7">
      <section>
        <h2 className="mb-3 text-title3 font-bold">More practice</h2>
        <div className="card divide-y divide-slate-100 overflow-hidden dark:divide-cockpit-line">
          {PRACTICE.map((p) => {
            const Icon = p.icon
            return (
              <button key={p.id} type="button" onClick={() => onOpen(p.id)} className="flex min-h-[72px] w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-cockpit-raised">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md ${p.tint}`}>
                  <Icon size={24} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{p.title}</span>
                  <span className="block text-callout text-slate-500 dark:text-slate-400">{p.text}</span>
                </span>
                <ChevronRight size={20} className="text-slate-400" />
              </button>
            )
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-title3 font-bold">Settings</h2>
        <div className="card divide-y divide-slate-100 dark:divide-cockpit-line">
          <Row
            tint={TOPIC_TINT[1]}
            icon={<CalendarDays size={20} />}
            title="Exam date"
            text={examDate ? `${new Date(`${examDate}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} — countdown on Home` : 'Not set'}
            onClick={() => setDateOpen(true)}
          />
          <div className="flex min-h-[64px] items-center gap-4 px-4 py-3">
            <IconTile tint={TOPIC_TINT[2]}>
              <Target size={20} />
            </IconTile>
            <span className="flex-1">
              <span className="block font-bold">Daily goal</span>
              <span className="block text-caption text-slate-500 dark:text-slate-400">Answers per day</span>
            </span>
            <div className="flex gap-1 rounded-full bg-slate-100 p-1 dark:bg-cockpit-raised" role="radiogroup" aria-label="Daily goal">
              {GOAL_CHOICES.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={goal === g}
                  onClick={() => setGoal(g)}
                  className={`min-h-[44px] min-w-[44px] rounded-full px-2 text-callout font-black tabular-nums ${goal === g ? 'bg-white text-ink shadow-e1 dark:bg-cockpit-surface dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
          <Toggle tint={TOPIC_TINT[3]} icon={<Moon size={20} />} title="Dark theme" checked={theme === 'dark'} onChange={(v) => onTheme(v ? 'dark' : 'light')} />
          <Toggle tint={TOPIC_TINT[4]} icon={<Volume2 size={20} />} title="Sounds" text="A short sound for right and wrong answers." checked={sound} onChange={setSound} />
          <Toggle
            tint={TOPIC_TINT[2]}
            icon={<Languages size={20} />}
            title="Lithuanian and Russian term hints"
            text="Underline key terms in questions; tap for the translation."
            checked={termHints}
            onChange={onTermHints}
          />
          {install && <Row tint={TOPIC_TINT[5]} icon={<Download size={20} />} title="Install the app" text="Add Šviesa to your home screen and use it offline." onClick={() => void install()} />}
        </div>
      </section>

      <section className="desktop-only">
        <h2 className="mb-3 text-title3 font-bold">On a computer</h2>
        <div className="card p-4">
          <p className="mb-3 flex items-center gap-2 font-semibold">
            <Keyboard size={20} className="text-slate-500" /> Keyboard shortcuts
          </p>
          <ul className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-callout text-slate-600 dark:text-slate-300">
            <Shortcut keys="1–4">Choose an answer</Shortcut>
            <Shortcut keys="Enter">Check / continue</Shortcut>
            <Shortcut keys="← →">Previous / next question</Shortcut>
            <Shortcut keys="G">Mark your answer as a guess</Shortcut>
            <Shortcut keys="F">Flag a question in the exam</Shortcut>
            <Shortcut keys="Space">Flip a card · flag a hazard</Shortcut>
          </ul>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-title3 font-bold">Data</h2>
        <div className="card overflow-hidden">
          <button type="button" onClick={onReset} className="flex min-h-[64px] w-full items-center gap-4 px-4 text-left text-brand-red hover:bg-brand-redSoft dark:text-rose-300 dark:hover:bg-rose-500/10">
            <Trash2 size={20} />
            <span className="flex-1 font-bold">Reset all progress</span>
          </button>
        </div>
      </section>

      <section className="flex flex-col items-center gap-2 pb-4 text-center">
        <LogoMark size={44} />
        <p className="font-extrabold">Šviesa</p>
        <p className="text-caption font-bold text-slate-500 dark:text-slate-400">Version {APP_VERSION}</p>
        <Info size={16} className="mt-2 text-slate-400" />
        <p className="max-w-sm text-caption text-slate-500 dark:text-slate-400">
          Independent study aid, not affiliated with Regitra. Questions are checked against the Lithuanian Road Traffic Rules (KET), consolidated version from 1 January 2026.
        </p>
      </section>
      <Sheet open={dateOpen} onClose={() => setDateOpen(false)} title="When is your theory exam?">
        <p className="text-callout text-slate-600 dark:text-slate-300">Home shows a countdown, so you can pace your practice.</p>
        <input
          type="date"
          value={examDate}
          onChange={(e) => setExamDate(e.target.value)}
          className="mt-4 min-h-[56px] w-full rounded-md border-2 border-slate-200 bg-white px-4 text-title3 font-bold focus:border-brand-green focus:outline-none dark:border-cockpit-line dark:bg-cockpit-surface"
        />
        <div className="mt-5 grid gap-3">
          <button type="button" className="btn-primary btn-lg w-full" onClick={() => setDateOpen(false)}>
            Save
          </button>
          {examDate && (
            <button
              type="button"
              className="btn btn-lg w-full text-brand-red hover:bg-brand-redSoft dark:text-rose-300"
              onClick={() => {
                setExamDate('')
                setDateOpen(false)
              }}
            >
              Clear date
            </button>
          )}
        </div>
      </Sheet>
    </div>
  )
}

function IconTile({ tint, children }: { tint: string; children: ReactNode }) {
  return <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${tint}`}>{children}</span>
}

function Row({ icon, tint, title, text, onClick }: { icon: ReactNode; tint: string; title: string; text?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left">
      <IconTile tint={tint}>{icon}</IconTile>
      <span className="flex-1">
        <span className="block font-bold">{title}</span>
        {text && <span className="block text-caption text-slate-500 dark:text-slate-400">{text}</span>}
      </span>
      <ChevronRight size={20} className="text-slate-400" />
    </button>
  )
}

function Toggle({ icon, tint, title, text, checked, onChange }: { icon: ReactNode; tint: string; title: string; text?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-[64px] cursor-pointer items-center gap-4 px-4 py-3">
      <IconTile tint={tint}>{icon}</IconTile>
      <span className="flex-1">
        <span className="block font-bold">{title}</span>
        {text && <span className="block text-caption text-slate-500 dark:text-slate-400">{text}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-brand-green peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-green dark:bg-slate-600" />
    </label>
  )
}

function Shortcut({ keys, children }: { keys: string; children: ReactNode }) {
  return (
    <>
      <li className="list-none">
        <span className="kbd text-micro">{keys}</span>
      </li>
      <li className="list-none">{children}</li>
    </>
  )
}
