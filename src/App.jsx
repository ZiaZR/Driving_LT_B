import { useCallback, useEffect, useState } from 'react'
import { BookOpen, ClipboardCheck, Gauge, Keyboard, Layers, Moon, Signpost, Sun, Trash2 } from 'lucide-react'
import { QUESTIONS_DB } from './data/ketDatabase'
import { useLocalStorage } from './hooks/useLocalStorage'
import ExamSimulator from './modes/ExamSimulator'
import LearningMode from './modes/LearningMode'
import Flashcards from './modes/Flashcards'
import Encyclopedia from './modes/Encyclopedia'

const MODES = [
  { id: 'exam', label: 'Exam Simulator', short: 'Exam', icon: ClipboardCheck },
  { id: 'learn', label: 'Learning Mode', short: 'Learn', icon: BookOpen },
  { id: 'cards', label: 'Flip Cards', short: 'Cards', icon: Layers },
  { id: 'signs', label: 'Signs & Dashboard', short: 'Signs', icon: Signpost },
]

const EMPTY_PROGRESS = { answered: {}, mistakes: [] }

export default function App() {
  const [theme, setTheme] = useLocalStorage('theme', 'dark')
  const [mode, setMode] = useLocalStorage('mode', 'exam')
  const [progress, setProgress] = useLocalStorage('progress', EMPTY_PROGRESS)
  const [history, setHistory] = useLocalStorage('examHistory', [])
  const [flashStatus, setFlashStatus] = useLocalStorage('flashcards', {})
  const [learnFilter, setLearnFilter] = useLocalStorage('learnFilter', 'all')
  const [drillIds, setDrillIds] = useLocalStorage('drill', [])
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#090D16' : '#f1f5f9')
  }, [theme])

  /** Records one learning-mode answer. Correct answers leave the mistake bank. */
  const recordAnswer = useCallback(
    (id, correct) => {
      setProgress((p) => {
        const prev = p.answered[id]
        const answered = { ...p.answered, [id]: { correct, attempts: (prev?.attempts || 0) + 1, at: Date.now() } }
        const set = new Set(p.mistakes)
        if (correct) set.delete(id)
        else set.add(id)
        return { answered, mistakes: [...set] }
      })
    },
    [setProgress],
  )

  /** Stores the exam in history; wrong answers enter the mistake bank. */
  const finishExam = useCallback(
    (result) => {
      const items = result.items
      const summary = { ...result }
      delete summary.items
      setHistory((h) => [summary, ...h].slice(0, 50))
      setProgress((p) => {
        const answered = { ...p.answered }
        const set = new Set(p.mistakes)
        for (const it of items) {
          const prev = answered[it.id]
          answered[it.id] = { correct: it.correct, attempts: (prev?.attempts || 0) + 1, at: Date.now() }
          if (!it.correct) set.add(it.id)
        }
        return { answered, mistakes: [...set] }
      })
    },
    [setHistory, setProgress],
  )

  const startDrill = (ids) => {
    setDrillIds(ids)
    setLearnFilter('drill')
    setMode('learn')
    window.scrollTo({ top: 0 })
  }

  const resetAll = () => {
    if (!window.confirm('Reset all progress, mistake bank, flashcard status and exam history?')) return
    setProgress(EMPTY_PROGRESS)
    setHistory([])
    setFlashStatus({})
    setDrillIds([])
    setLearnFilter('all')
  }

  const answeredIds = Object.keys(progress.answered)
  const correctCount = answeredIds.filter((id) => progress.answered[id].correct).length
  const coverage = Math.round((answeredIds.length / QUESTIONS_DB.length) * 100)

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-md dark:border-cockpit-line dark:bg-cockpit-bg/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <a href="#" onClick={(e) => (e.preventDefault(), setMode('exam'))} className="flex items-center gap-2.5" aria-label="KET Master LT home">
            <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden="true">
              <rect width="64" height="64" rx="14" fill="#090D16" />
              <rect x="14" y="14" width="36" height="36" transform="rotate(45 32 32)" fill="#fff" />
              <rect x="20" y="20" width="24" height="24" transform="rotate(45 32 32)" fill="#F5B301" />
            </svg>
            <div className="hidden leading-tight sm:block">
              <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">KET Master LT</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Category B · Regitra · EN</p>
            </div>
          </a>

          <nav className="no-scrollbar ml-2 flex flex-1 gap-1 overflow-x-auto" aria-label="Modes">
            {MODES.map((m) => {
              const Icon = m.icon
              const active = mode === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-cockpit-raised dark:text-white dark:ring-1 dark:ring-cockpit-line'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-cockpit-surface dark:hover:text-slate-200'
                  }`}
                >
                  <Icon size={16} />
                  <span className="hidden xl:inline">{m.label}</span>
                  <span className="xl:hidden">{m.short}</span>
                </button>
              )
            })}
          </nav>

          <div className="hidden items-center gap-4 border-l border-slate-200 pl-4 lg:flex dark:border-cockpit-line">
            <Telemetry label="Coverage" value={`${coverage}%`} />
            <Telemetry label="Correct" value={`${correctCount}/${QUESTIONS_DB.length}`} tone="good" />
            <Telemetry label="Mistakes" value={progress.mistakes.length} tone={progress.mistakes.length ? 'warn' : undefined} />
          </div>

          <button type="button" onClick={() => setShowHelp((s) => !s)} className="btn-ghost hidden px-2.5 sm:inline-flex" aria-label="Keyboard shortcuts" title="Keyboard shortcuts">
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
              <span className="kbd">F</span> flag (exam)
            </span>
            <span>
              <span className="kbd">Space</span> flip card · <span className="kbd">M</span> mastered · <span className="kbd">R</span> review
            </span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {mode === 'exam' && <ExamSimulator history={history} onFinish={finishExam} onDrill={startDrill} />}
        {mode === 'learn' && (
          <LearningMode progress={progress} onAnswer={recordAnswer} filter={learnFilter} setFilter={setLearnFilter} drillIds={drillIds} />
        )}
        {mode === 'cards' && <Flashcards status={flashStatus} setStatus={setFlashStatus} />}
        {mode === 'signs' && <Encyclopedia />}
      </main>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 pb-10 pt-2 text-xs text-slate-500 sm:px-6 dark:text-slate-500">
        <Gauge size={14} />
        <span>
          Independent study aid — not affiliated with Regitra. Rules summarised from the Lithuanian Road Traffic Rules (KET); always check the
          current official text.
        </span>
        <button type="button" onClick={resetAll} className="ml-auto inline-flex items-center gap-1 hover:text-rose-500">
          <Trash2 size={12} /> Reset all progress
        </button>
      </footer>
    </div>
  )
}

function Telemetry({ label, value, tone }) {
  const color = tone === 'good' ? 'text-emerald-600 dark:text-emerald-400' : tone === 'warn' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'
  return (
    <div className="leading-tight">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">{label}</p>
      <p className={`font-mono text-sm font-semibold ${color}`}>{value}</p>
    </div>
  )
}
