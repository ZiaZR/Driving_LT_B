import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { BookOpen, ClipboardCheck, Download, Ellipsis, Eye, Gauge, Keyboard, Layers, LayoutDashboard, Moon, Signpost, Split, Sun, Trash2, WifiOff } from 'lucide-react'
import { QUESTIONS, type Question } from './content'
import { useLocalStorage } from './hooks/useLocalStorage'
import { usePwa } from './hooks/usePwa'
import { examReadiness, questionProbability } from './lib/readiness'
import { dueIds, gradeForAnswer, review, type Grade, type SrsStore } from './lib/srs'
import type { ExamResult, ExamSummary, LearnFilter, Mode } from './lib/types'
import Dashboard from './modes/Dashboard'
import { TermHintsContext } from './components/termHints'
import { LogoMark } from './components/Logo'

// Each mode loads on first use, keeping the first page load small.
const ExamSimulator = lazy(() => import('./modes/ExamSimulator'))
const LearningMode = lazy(() => import('./modes/LearningMode'))
const Flashcards = lazy(() => import('./modes/Flashcards'))
const Encyclopedia = lazy(() => import('./modes/Encyclopedia'))
const JunctionTrainer = lazy(() => import('./modes/JunctionTrainer'))
const HazardPerception = lazy(() => import('./modes/HazardPerception'))

const MODES: { id: Mode; label: string; short: string; icon: typeof Gauge }[] = [
  { id: 'home', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { id: 'exam', label: 'Exam Simulator', short: 'Exam', icon: ClipboardCheck },
  { id: 'learn', label: 'Learning Mode', short: 'Learn', icon: BookOpen },
  { id: 'junctions', label: 'Junctions', short: 'Junctions', icon: Split },
  { id: 'hazards', label: 'Hazard Perception', short: 'Hazards', icon: Eye },
  { id: 'cards', label: 'Flip Cards', short: 'Cards', icon: Layers },
  { id: 'signs', label: 'Signs & Dashboard', short: 'Signs', icon: Signpost },
]

const Q_IDS = QUESTIONS.map((q) => q.id)
const EMPTY: SrsStore = {}

export default function App() {
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('theme', 'dark')
  const [mode, setMode] = useLocalStorage<Mode>('mode', 'home')
  const [questionStore, setQuestionStore] = useLocalStorage<SrsStore>('srs.questions', EMPTY)
  const [cardStore, setCardStore] = useLocalStorage<SrsStore>('srs.cards', EMPTY)
  const [history, setHistory] = useLocalStorage<ExamSummary[]>('examHistory', [])
  const [learnFilter, setLearnFilter] = useLocalStorage<LearnFilter>('learnFilter', 'due')
  const [drillIds, setDrillIds] = useLocalStorage<string[]>('drill', [])
  const [showHelp, setShowHelp] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const { install, online } = usePwa()
  const [termHints, setTermHints] = useLocalStorage<boolean>('termHints', true)

  // After start-up, quietly fetch every mode so they are cached for offline use.
  useEffect(() => {
    const load = () => {
      void import('./modes/ExamSimulator')
      void import('./modes/LearningMode')
      void import('./modes/Flashcards')
      void import('./modes/Encyclopedia')
      void import('./modes/JunctionTrainer')
      void import('./modes/HazardPerception')
    }
    const t = window.setTimeout(load, 2500)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#090D16' : '#f1f5f9')
  }, [theme])

  /** Records one learning-mode answer as an FSRS review. */
  const recordAnswer = useCallback(
    (id: string, correct: boolean, guessed: boolean) => {
      setQuestionStore((s) => ({ ...s, [id]: review(s[id], gradeForAnswer(correct, guessed)) }))
    },
    [setQuestionStore],
  )

  /** Stores the exam in history; every answer counts as a review. */
  const finishExam = useCallback(
    (result: ExamResult) => {
      const { items, ...summary } = result
      setHistory((h) => [summary, ...h].slice(0, 50))
      setQuestionStore((s) => {
        const next = { ...s }
        const now = new Date()
        for (const it of items) next[it.id] = review(next[it.id], gradeForAnswer(it.correct), now)
        return next
      })
    },
    [setHistory, setQuestionStore],
  )

  const gradeCard = useCallback((id: string, grade: Grade) => setCardStore((s) => ({ ...s, [id]: review(s[id], grade) })), [setCardStore])

  const probability = useCallback((q: Question) => questionProbability(q, questionStore), [questionStore])

  const go = (m: Mode) => {
    setMode(m)
    window.scrollTo({ top: 0 })
  }
  const openLearn = (f: LearnFilter) => {
    setLearnFilter(f)
    go('learn')
  }
  const startDrill = (ids: string[]) => {
    setDrillIds(ids)
    openLearn('drill')
  }

  const resetAll = () => {
    if (!window.confirm('Reset all progress, review schedule, flashcards and exam history?')) return
    setQuestionStore({})
    setCardStore({})
    setHistory([])
    setDrillIds([])
    setLearnFilter('due')
  }

  const telemetry = useMemo(() => {
    const r = examReadiness(questionStore)
    return {
      pass: Math.round(r.passProbability * 100),
      due: dueIds(questionStore, Q_IDS).length,
      mistakes: Q_IDS.filter((id) => questionStore[id] && !questionStore[id].lastCorrect).length,
    }
  }, [questionStore])

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-md dark:border-cockpit-line dark:bg-cockpit-bg/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <a href="#" onClick={(e) => (e.preventDefault(), go('home'))} className="flex items-center gap-2.5" aria-label="Šviesa home">
            <LogoMark size={34} />
            <div className="leading-tight">
              <p className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">Šviesa</p>
              <p className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">LT driving theory · Cat. B · EN</p>
            </div>
          </a>

          <nav className="no-scrollbar ml-2 hidden flex-1 gap-1 overflow-x-auto md:flex" aria-label="Modes">
            {MODES.map((m) => {
              const Icon = m.icon
              const active = mode === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => go(m.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-cockpit-raised dark:text-white dark:ring-1 dark:ring-cockpit-line'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-cockpit-surface dark:hover:text-slate-200'
                  }`}
                >
                  <Icon size={16} />
                  <span className="hidden 2xl:inline">{m.label}</span>
                  <span className="2xl:hidden">{m.short}</span>
                </button>
              )
            })}
          </nav>

          <div className="hidden items-center gap-4 border-l border-slate-200 pl-4 lg:flex dark:border-cockpit-line">
            <Telemetry label="Pass chance" value={`${telemetry.pass}%`} tone={telemetry.pass >= 80 ? 'good' : undefined} />
            <Telemetry label="Due" value={telemetry.due} />
            <Telemetry label="Mistakes" value={telemetry.mistakes} tone={telemetry.mistakes ? 'warn' : undefined} />
          </div>

          <div className="flex-1 md:hidden" />
          {!online && (
            <span className="chip border-amber-500/50 text-amber-600 dark:text-amber-400" title="You are offline. Everything still works and your progress is saved on this device.">
              <WifiOff size={12} /> Offline
            </span>
          )}
          {install && (
            <button type="button" onClick={install} className="btn-ghost px-2.5" title="Install the app on this device">
              <Download size={16} /> <span className="hidden lg:inline">Install</span>
            </button>
          )}
          <button type="button" onClick={() => setShowHelp((s) => !s)} className="btn-ghost hidden px-2.5 md:inline-flex" aria-label="Keyboard shortcuts" title="Keyboard shortcuts">
            <Keyboard size={16} />
          </button>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="btn-ghost px-2.5"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {showHelp && (
        <div className="border-b border-slate-200 bg-white dark:border-cockpit-line dark:bg-cockpit-surface">
          <div className="mx-auto flex max-w-7xl flex-wrap gap-x-6 gap-y-2 px-4 py-3 text-xs text-slate-600 sm:px-6 dark:text-slate-400">
            <span>
              <span className="kbd">1</span>–<span className="kbd">4</span> toggle answer
            </span>
            <span>
              <span className="kbd">Enter</span> check / next
            </span>
            <span>
              <span className="kbd">←</span> <span className="kbd">→</span> previous / next
            </span>
            <span>
              <span className="kbd">F</span> flag (exam) · <span className="kbd">G</span> mark as guess
            </span>
            <span>
              <span className="kbd">Space</span> flip card · <span className="kbd">1</span>–<span className="kbd">4</span> rate card
            </span>
          </div>
        </div>
      )}

      <TermHintsContext.Provider value={termHints}>
      <main className="mx-auto max-w-7xl px-4 pb-28 pt-5 sm:px-6 sm:pt-8 md:pb-8">
        <Suspense fallback={<p className="py-20 text-center text-sm text-slate-500">Loading…</p>}>
        {mode === 'home' && (
          <Dashboard questionStore={questionStore} cardStore={cardStore} history={history} onLearn={openLearn} onExam={() => go('exam')} onCards={() => go('cards')} />
        )}
        {mode === 'exam' && <ExamSimulator history={history} onFinish={finishExam} onDrill={startDrill} probability={probability} />}
        {mode === 'learn' && (
          <LearningMode key={String(learnFilter)} store={questionStore} onAnswer={recordAnswer} filter={learnFilter} setFilter={setLearnFilter} drillIds={drillIds} />
        )}
        {mode === 'junctions' && <JunctionTrainer />}
        {mode === 'hazards' && <HazardPerception />}
        {mode === 'cards' && <Flashcards store={cardStore} onGrade={gradeCard} onReset={() => setCardStore({})} />}
        {mode === 'signs' && <Encyclopedia termHints={termHints} onTermHints={setTermHints} />}
        </Suspense>
      </main>
      </TermHintsContext.Provider>

      <footer className="mx-auto mb-20 flex max-w-7xl flex-wrap items-center gap-3 px-4 pb-10 pt-2 md:mb-0 text-xs text-slate-500 sm:px-6 dark:text-slate-500">
        <Gauge size={14} />
        <span>
          Independent study aid — not affiliated with Regitra. Rules summarised from the Lithuanian Road Traffic Rules (KET); always check the
          current official text.
        </span>
        <button type="button" onClick={resetAll} className="ml-auto inline-flex items-center gap-1 hover:text-rose-500">
          <Trash2 size={12} /> Reset all progress
        </button>
      </footer>

      <MobileNav
        mode={mode}
        go={(m) => {
          setMoreOpen(false)
          go(m)
        }}
        moreOpen={moreOpen}
        setMoreOpen={setMoreOpen}
      />
    </div>
  )
}

function Telemetry({ label, value, tone }: { label: string; value: string | number; tone?: 'good' | 'warn' }) {
  const color = tone === 'good' ? 'text-emerald-600 dark:text-emerald-400' : tone === 'warn' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'
  return (
    <div className="leading-tight">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">{label}</p>
      <p className={`font-mono text-sm font-semibold ${color}`}>{value}</p>
    </div>
  )
}

const PRIMARY: Mode[] = ['home', 'learn', 'exam', 'junctions']

/** Phone layout: four primary modes plus a "More" sheet, thumb-reachable at the bottom. */
function MobileNav({ mode, go, moreOpen, setMoreOpen }: { mode: Mode; go: (m: Mode) => void; moreOpen: boolean; setMoreOpen: (v: boolean) => void }) {
  const more = MODES.filter((m) => !PRIMARY.includes(m.id))
  const moreActive = more.some((m) => m.id === mode)
  return (
    <>
      {moreOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setMoreOpen(false)}>
          <div
            className="absolute inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-cockpit-line dark:bg-cockpit-surface"
            onClick={(e) => e.stopPropagation()}
          >
            {more.map((m) => {
              const Icon = m.icon
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => go(m.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium ${mode === m.id ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300' : 'text-slate-700 dark:text-slate-200'}`}
                >
                  <Icon size={18} /> {m.label}
                </button>
              )
            })}
          </div>
        </div>
      )}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden dark:border-cockpit-line dark:bg-cockpit-bg/95"
        aria-label="Modes"
      >
        {PRIMARY.map((id) => {
          const m = MODES.find((x) => x.id === id)!
          const Icon = m.icon
          const active = mode === id
          return (
            <button key={id} type="button" onClick={() => go(id)} aria-current={active ? 'page' : undefined} className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${active ? 'text-sky-600 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'}`}>
              <Icon size={20} />
              {m.short}
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(!moreOpen)}
          aria-expanded={moreOpen}
          className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${moreActive || moreOpen ? 'text-sky-600 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'}`}
        >
          <Ellipsis size={20} />
          More
        </button>
      </nav>
    </>
  )
}
