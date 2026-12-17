import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { BookOpen, ChevronLeft, ClipboardCheck, Ellipsis, Home, Signpost, WifiOff, type LucideIcon } from 'lucide-react'
import { type Question } from './content'
import { useLocalStorage } from './hooks/useLocalStorage'
import { usePwa } from './hooks/usePwa'
import { questionProbability } from './lib/readiness'
import { gradeForAnswer, review, type Grade, type SrsStore } from './lib/srs'
import type { ExamResult, ExamSummary, LearnFilter, Mode } from './lib/types'
import { bump, dailyGoal, dayKey, type Activity } from './lib/activity'
import { feedback } from './lib/feedback'
import Dashboard from './modes/Dashboard'
import { TermHintsContext } from './components/termHints'
import { LogoMark } from './components/Logo'
import { ConfirmSheet } from './components/Sheet'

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

  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(t)
  }, [toast])

  const recordAnswer = useCallback(
    (id: string, correct: boolean, guessed: boolean) => {
      setQuestionStore((s) => ({ ...s, [id]: review(s[id], gradeForAnswer(correct, guessed)) }))
      setActivity((a) => bump(a))
      // Celebrate the moment the daily goal is reached.
      if ((activity[dayKey()] ?? 0) + 1 === dailyGoal()) {
        setToast(`Daily goal reached — ${dailyGoal()} answers today!`)
        feedback.celebrate()
      }
    },
    [setQuestionStore, setActivity, activity],
  )

  const finishExam = useCallback(
    (result: ExamResult) => {
      const { items, ...summary } = result
      setHistory((h) => [summary, ...h].slice(0, 50))
      // Only questions you actually answered count towards the daily goal and the review schedule.
      const answered = items.filter((it) => it.selected.length > 0)
      if (answered.length) setActivity((a) => bump(a, answered.length))
      setQuestionStore((s) => {
        const next = { ...s }
        const now = new Date()
        for (const it of answered) next[it.id] = review(next[it.id], gradeForAnswer(it.correct), now)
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

  const [confirmReset, setConfirmReset] = useState(false)
  const resetAll = () => {
    setConfirmReset(false)
    setQuestionStore({})
    setCardStore({})
    setHistory([])
    setDrillIds([])
    setLearnFilter('due')
  }

  const subScreen = ['junctions', 'hazards', 'cards'].includes(mode)
  const tabActive = (id: Mode) => mode === id || (id === 'more' && subScreen)

  return (
    <div className={`min-h-dvh ${focus ? '' : 'lg:pl-64'}`}>
      {!focus && (
        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-app/90 backdrop-blur-md dark:border-cockpit-line dark:bg-cockpit-bg/90">
          <div className={`mx-auto flex h-14 items-center gap-1 px-2 ${WIDTH[mode]}`}>
            {subScreen ? (
              <button type="button" onClick={() => go('more')} aria-label="Back to More" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-cockpit-raised">
                <ChevronLeft size={26} />
              </button>
            ) : (
              <button type="button" onClick={() => go('home')} aria-label="Šviesa home" className="flex h-12 w-12 shrink-0 items-center justify-center lg:hidden">
                <LogoMark size={32} />
              </button>
            )}
            <h1 className="flex-1 truncate pl-1 text-title3 font-extrabold lg:pl-4 lg:text-title2 lg:font-black">{TITLES[mode]}</h1>
            {!online && (
              <span className="chip mr-2 border-amber-500/60 bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" title="You are offline. Everything still works and your progress is saved on this device.">
                <WifiOff size={14} /> Offline
              </span>
            )}
          </div>
        </header>
      )}

      <TermHintsContext.Provider value={termHints}>
        <main className={`mx-auto px-4 ${focus ? 'max-w-xl pb-6 pt-3' : `${WIDTH[mode]} pb-32 pt-5`}`}>
          <Suspense fallback={<ScreenSkeleton />}>
            <div key={mode} className="screen-in">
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
                activity={activity}
              />
            )}
            {mode === 'junctions' && <JunctionTrainer onFocusChange={setFocus} onClose={() => go('more')} />}
            {mode === 'hazards' && <HazardPerception onFocusChange={setFocus} />}
            {mode === 'cards' && <Flashcards store={cardStore} onGrade={gradeCard} />}
            {mode === 'signs' && <Encyclopedia termHints={termHints} onTermHints={setTermHints} onPractise={startDrill} />}
            {mode === 'more' && (
              <More
                onOpen={go}
                theme={theme}
                onTheme={setTheme}
                termHints={termHints}
                onTermHints={setTermHints}
                install={install}
                onReset={() => setConfirmReset(true)}
              />
            )}
            </div>
          </Suspense>
        </main>
      </TermHintsContext.Provider>

      {!focus && (
        <nav
          className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 pb-safe backdrop-blur-md lg:inset-y-0 lg:left-0 lg:right-auto lg:w-64 lg:border-r lg:border-t-0 lg:pb-0 dark:border-cockpit-line dark:bg-cockpit-surface/95"
          aria-label="Main"
        >
          {/* On wide screens the tab bar becomes a left rail. */}
          <div className="hidden items-center gap-3 px-6 pb-6 pt-6 lg:flex">
            <LogoMark size={40} />
            <span className="text-title2 font-black">Šviesa</span>
          </div>
          <div className="mx-auto grid max-w-xl grid-cols-5 lg:max-w-none lg:grid-cols-1 lg:gap-1 lg:px-3">
            {TABS.map((t) => {
              const Icon = t.icon
              const active = tabActive(t.id)
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => go(t.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 pb-1.5 pt-2 text-caption font-bold transition-colors lg:min-h-[52px] lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:py-0 lg:text-body ${active ? 'lg:bg-brand-greenSoft dark:lg:bg-brand-green/20' : 'lg:hover:bg-slate-100 dark:lg:hover:bg-cockpit-raised'} ${
                    active ? 'text-brand-green dark:text-brand-greenBright' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <span className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200 lg:w-8 lg:bg-transparent ${active ? 'bg-brand-greenSoft dark:bg-brand-green/25' : ''}`}>
                    <Icon key={active ? 'on' : 'off'} size={22} strokeWidth={active ? 2.5 : 2} className={active ? 'tab-bounce' : ''} />
                  </span>
                  {t.label}
                </button>
              )
            })}
          </div>
        </nav>
      )}

      {toast && (
        <div role="status" className="toast-in fixed left-1/2 top-4 z-[70] flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-callout font-bold text-white shadow-e2 dark:bg-white dark:text-ink">
          <span aria-hidden="true">🏁</span>
          {toast}
        </div>
      )}

      <ConfirmSheet
        open={confirmReset}
        title="Reset all progress?"
        text="This clears your review schedule, flip cards, mistakes and exam history on this device. It cannot be undone."
        confirmLabel="Reset everything"
        cancelLabel="Keep my progress"
        danger
        onConfirm={resetAll}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  )
}

/** Shown while a screen's code loads (only after a short delay, so it never flashes). */
function ScreenSkeleton() {
  return (
    <div className="animate-fade-in space-y-4 [animation-delay:150ms]" aria-label="Loading" role="status">
      <div className="skeleton h-28" />
      <div className="skeleton h-16" />
      <div className="skeleton h-16" />
      <div className="skeleton h-16" />
    </div>
  )
}
