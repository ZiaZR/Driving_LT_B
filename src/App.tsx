import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { BookOpen, ClipboardCheck, Ellipsis, Home, Signpost, WifiOff, type LucideIcon } from 'lucide-react'
import { type Question } from './content'
import { useLocalStorage } from './hooks/useLocalStorage'
import { usePwa } from './hooks/usePwa'
import { questionProbability } from './lib/readiness'
import { gradeForAnswer, review, type Grade, type SrsStore } from './lib/srs'
import type { ExamResult, ExamSummary, LearnFilter, Mode } from './lib/types'
import { bump, type Activity } from './lib/activity'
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
const More = lazy(() => import('./modes/More'))

const TABS: { id: Mode; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'exam', label: 'Exam', icon: ClipboardCheck },
  { id: 'signs', label: 'Signs', icon: Signpost },
  { id: 'more', label: 'More', icon: Ellipsis },
]

const TITLES: Record<Mode, string> = {
  home: 'Šviesa',
  learn: 'Learn',
  exam: 'Mock exam',
  signs: 'Signs and terms',
  more: 'More',
  junctions: 'Junction trainer',
  hazards: 'Hazard perception',
  cards: 'Flip cards',
}

/** Content width per screen: study screens stay phone-width; visual trainers get more room. */
const WIDTH: Record<Mode, string> = {
  home: 'max-w-xl',
  learn: 'max-w-xl',
  more: 'max-w-xl',
  cards: 'max-w-xl',
  exam: 'max-w-xl',
  signs: 'max-w-3xl',
  junctions: 'max-w-4xl',
  hazards: 'max-w-4xl',
}

const EMPTY: SrsStore = {}

export default function App() {
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('theme', 'light')
  const [mode, setMode] = useLocalStorage<Mode>('mode', 'home')
  const [questionStore, setQuestionStore] = useLocalStorage<SrsStore>('srs.questions', EMPTY)
  const [cardStore, setCardStore] = useLocalStorage<SrsStore>('srs.cards', EMPTY)
  const [history, setHistory] = useLocalStorage<ExamSummary[]>('examHistory', [])
  const [learnFilter, setLearnFilter] = useLocalStorage<LearnFilter>('learnFilter', 'due')
  const [drillIds, setDrillIds] = useLocalStorage<string[]>('drill', [])
  const [termHints, setTermHints] = useLocalStorage<boolean>('termHints', true)
  const [activity, setActivity] = useLocalStorage<Activity>('activity', {})
  /** True while a full-screen study session is open: the app chrome steps aside. */
  const [focus, setFocus] = useState(false)
  /** Opening Learn from Home starts a session straight away; the Learn tab shows the set picker. */
  const [learnLaunch, setLearnLaunch] = useState({ auto: false, n: 0 })
  const { install, online } = usePwa()

  // After start-up, quietly fetch every mode so they are cached for offline use.
  useEffect(() => {
    const t = window.setTimeout(() => {
      void import('./modes/ExamSimulator')
      void import('./modes/LearningMode')
      void import('./modes/Flashcards')
      void import('./modes/Encyclopedia')
      void import('./modes/JunctionTrainer')
      void import('./modes/HazardPerception')
      void import('./modes/More')
    }, 2500)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0E1116' : '#F4F5F7')
  }, [theme])

  const recordAnswer = useCallback(
    (id: string, correct: boolean, guessed: boolean) => {
      setQuestionStore((s) => ({ ...s, [id]: review(s[id], gradeForAnswer(correct, guessed)) }))
      setActivity((a) => bump(a))
    },
    [setQuestionStore, setActivity],
  )

  const finishExam = useCallback(
    (result: ExamResult) => {
      const { items, ...summary } = result
      setHistory((h) => [summary, ...h].slice(0, 50))
      setActivity((a) => bump(a, items.length))
      setQuestionStore((s) => {
        const next = { ...s }
        const now = new Date()
        for (const it of items) next[it.id] = review(next[it.id], gradeForAnswer(it.correct), now)
        return next
      })
    },
    [setHistory, setQuestionStore, setActivity],
  )

  const gradeCard = useCallback(
    (id: string, grade: Grade) => {
      setCardStore((s) => ({ ...s, [id]: review(s[id], grade) }))
      setActivity((a) => bump(a))
    },
    [setCardStore, setActivity],
  )
  const probability = useCallback((q: Question) => questionProbability(q, questionStore), [questionStore])

  const go = (m: Mode) => {
    setFocus(false)
    setMode(m)
    if (m === 'learn') setLearnLaunch((l) => ({ auto: false, n: l.n + 1 }))
    window.scrollTo({ top: 0 })
  }
  const openLearn = (f: LearnFilter) => {
    setLearnFilter(f)
    setFocus(false)
    setMode('learn')
    setLearnLaunch((l) => ({ auto: true, n: l.n + 1 }))
    window.scrollTo({ top: 0 })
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

  const tabActive = (id: Mode) => mode === id || (id === 'more' && ['junctions', 'hazards', 'cards'].includes(mode))

  return (
    <div className="min-h-dvh">
      {!focus && (
        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-app/90 backdrop-blur-md dark:border-cockpit-line dark:bg-cockpit-bg/90">
          <div className={`mx-auto flex h-14 items-center gap-3 px-4 ${WIDTH[mode]}`}>
            <button type="button" onClick={() => go('home')} aria-label="Šviesa home" className="shrink-0">
              <LogoMark size={30} />
            </button>
            <h1 className="flex-1 truncate text-lg font-bold">{TITLES[mode]}</h1>
            {!online && (
              <span className="chip border-amber-500/50 text-amber-700 dark:text-amber-400" title="You are offline. Everything still works and your progress is saved on this device.">
                <WifiOff size={12} /> Offline
              </span>
            )}
          </div>
        </header>
      )}

      <TermHintsContext.Provider value={termHints}>
        <main className={`mx-auto px-4 ${focus ? 'max-w-xl pb-6 pt-3' : `${WIDTH[mode]} pb-32 pt-5`}`}>
          <Suspense fallback={<p className="py-24 text-center text-slate-500">Loading…</p>}>
            {mode === 'home' && (
              <Dashboard
                questionStore={questionStore}
                cardStore={cardStore}
                history={history}
                activity={activity}
                onLearn={openLearn}
                onExam={() => go('exam')}
                onCards={() => go('cards')}
                onOpen={go}
              />
            )}
            {mode === 'exam' && <ExamSimulator history={history} onFinish={finishExam} onDrill={startDrill} probability={probability} onFocusChange={setFocus} />}
            {mode === 'learn' && (
              <LearningMode
                key={learnLaunch.n}
                autoStart={learnLaunch.auto}
                store={questionStore}
                onAnswer={recordAnswer}
                filter={learnFilter}
                setFilter={setLearnFilter}
                drillIds={drillIds}
                onFocusChange={setFocus}
              />
            )}
            {mode === 'junctions' && <JunctionTrainer />}
            {mode === 'hazards' && <HazardPerception />}
            {mode === 'cards' && <Flashcards store={cardStore} onGrade={gradeCard} onReset={() => setCardStore({})} />}
            {mode === 'signs' && <Encyclopedia termHints={termHints} onTermHints={setTermHints} />}
            {mode === 'more' && (
              <More
                onOpen={go}
                theme={theme}
                onTheme={setTheme}
                termHints={termHints}
                onTermHints={setTermHints}
                install={install}
                onReset={resetAll}
              />
            )}
          </Suspense>
        </main>
      </TermHintsContext.Provider>

      {!focus && (
        <nav
          className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 pb-safe backdrop-blur-md dark:border-cockpit-line dark:bg-cockpit-surface/95"
          aria-label="Main"
        >
          <div className="mx-auto grid max-w-xl grid-cols-5">
            {TABS.map((t) => {
              const Icon = t.icon
              const active = tabActive(t.id)
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => go(t.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center gap-1 pb-2 pt-2.5 text-xs font-semibold transition-colors ${
                    active ? 'text-brand-green dark:text-brand-greenBright' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <span className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${active ? 'bg-brand-greenSoft dark:bg-brand-green/25' : ''}`}>
                    <Icon size={21} strokeWidth={active ? 2.4 : 2} />
                  </span>
                  {t.label}
                </button>
              )
            })}
          </div>
        </nav>
      )}
    </div>
  )
}
