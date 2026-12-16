import type { ReactNode } from 'react'
import { ChevronRight, Download, Eye, Info, Keyboard, Languages, Layers, Moon, Split, Trash2 } from 'lucide-react'
import type { Mode } from '../lib/types'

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
  { id: 'junctions', title: 'Junction trainer', text: 'Who goes first? Unlimited puzzles with replays.', icon: Split, tint: 'bg-brand-yellowSoft text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  { id: 'hazards', title: 'Hazard perception', text: 'Spot danger early in animated clips.', icon: Eye, tint: 'bg-brand-redSoft text-brand-red dark:bg-rose-500/15 dark:text-rose-300' },
  { id: 'cards', title: 'Flip cards', text: 'Numbers, distances and dates to know cold.', icon: Layers, tint: 'bg-brand-greenSoft text-brand-green dark:bg-emerald-500/15 dark:text-emerald-300' },
]

export default function More({ onOpen, theme, onTheme, termHints, onTermHints, install, onReset }: Props) {
  return (
    <div className="space-y-7">
      <section>
        <h2 className="mb-3 text-[1.05rem] font-bold">More practice</h2>
        <div className="space-y-3">
          {PRACTICE.map((p) => {
            const Icon = p.icon
            return (
              <button key={p.id} type="button" onClick={() => onOpen(p.id)} className="card flex w-full items-center gap-4 p-4 text-left transition hover:border-slate-300 active:scale-[0.99] dark:hover:border-slate-600">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${p.tint}`}>
                  <Icon size={24} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{p.title}</span>
                  <span className="block text-[0.9rem] text-slate-500 dark:text-slate-400">{p.text}</span>
                </span>
                <ChevronRight size={20} className="text-slate-400" />
              </button>
            )
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-[1.05rem] font-bold">Settings</h2>
        <div className="card divide-y divide-slate-100 dark:divide-cockpit-line">
          <Toggle icon={<Moon size={20} />} title="Dark theme" checked={theme === 'dark'} onChange={(v) => onTheme(v ? 'dark' : 'light')} />
          <Toggle
            icon={<Languages size={20} />}
            title="Lithuanian and Russian term hints"
            text="Underline key terms in questions; tap for the translation."
            checked={termHints}
            onChange={onTermHints}
          />
          {install && <Row icon={<Download size={20} />} title="Install the app" text="Add Šviesa to your home screen and use it offline." onClick={() => void install()} />}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-[1.05rem] font-bold">On a computer</h2>
        <div className="card p-4">
          <p className="mb-3 flex items-center gap-2 font-semibold">
            <Keyboard size={20} className="text-slate-500" /> Keyboard shortcuts
          </p>
          <ul className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[0.9rem] text-slate-600 dark:text-slate-300">
            <Shortcut keys="1–4">Choose an answer</Shortcut>
            <Shortcut keys="Enter">Check / continue</Shortcut>
            <Shortcut keys="← →">Previous / next question</Shortcut>
            <Shortcut keys="G">Mark your answer as a guess</Shortcut>
            <Shortcut keys="F">Flag a question in the exam</Shortcut>
            <Shortcut keys="Space">Flip a card · flag a hazard</Shortcut>
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <div className="card flex gap-3 p-4 text-[0.9rem] text-slate-600 dark:text-slate-300">
          <Info size={20} className="mt-0.5 shrink-0 text-slate-400" />
          <p>
            Independent study aid, not affiliated with Regitra. Questions are checked against the Lithuanian Road Traffic Rules (KET), consolidated version
            from 1 January 2026. Always check the current official text.
          </p>
        </div>
        <button type="button" onClick={onReset} className="btn w-full text-brand-red hover:bg-brand-redSoft dark:hover:bg-rose-500/10">
          <Trash2 size={18} /> Reset all progress
        </button>
      </section>
    </div>
  )
}

function Row({ icon, title, text, onClick }: { icon: ReactNode; title: string; text?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-4 p-4 text-left">
      <span className="text-slate-500">{icon}</span>
      <span className="flex-1">
        <span className="block font-semibold">{title}</span>
        {text && <span className="block text-[0.85rem] text-slate-500 dark:text-slate-400">{text}</span>}
      </span>
      <ChevronRight size={20} className="text-slate-400" />
    </button>
  )
}

function Toggle({ icon, title, text, checked, onChange }: { icon: ReactNode; title: string; text?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-4 p-4">
      <span className="text-slate-500">{icon}</span>
      <span className="flex-1">
        <span className="block font-semibold">{title}</span>
        {text && <span className="block text-[0.85rem] text-slate-500 dark:text-slate-400">{text}</span>}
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
        <span className="kbd text-[11px]">{keys}</span>
      </li>
      <li className="list-none">{children}</li>
    </>
  )
}
