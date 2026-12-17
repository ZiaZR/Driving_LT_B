import { useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Shuffle } from 'lucide-react'
import { FLASHCARD_DECKS, FLASHCARDS, type Flashcard } from '../content'
import { shuffle } from '../lib/quiz'
import { dueIds, mastery, previewIntervals, type Grade, type SrsStore } from '../lib/srs'
import { useHotkeys } from '../hooks/useLocalStorage'
import { feedback } from '../lib/feedback'
import MasteryPill from '../components/MasteryPill'
import { CaughtUpArt } from '../components/Illustrations'
import { TOPIC_TINT } from '../components/topicIcons'

/** Each deck gets its own colour on the card front. */
const DECK_TINT: Record<string, string> = {
  'Speed Limits': TOPIC_TINT[3],
  'Distances & Parking': TOPIC_TINT[5],
  'Alcohol & Novice Rules': TOPIC_TINT[8],
  'Seasons & Tires': TOPIC_TINT[1],
  'Traffic Controller Signals': TOPIC_TINT[4],
  'Vehicle Checks': TOPIC_TINT[9],
}

/** Three plain-language grades instead of Anki's four. */
const GRADE_UI: { grade: Grade; label: string; cls: string }[] = [
  { grade: 'again', label: 'Forgot', cls: 'border-brand-red/50 text-brand-red hover:bg-brand-redSoft dark:text-rose-300 dark:hover:bg-rose-500/10' },
  { grade: 'hard', label: 'Hard', cls: 'border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-cockpit-line dark:text-slate-200 dark:hover:bg-cockpit-raised' },
  { grade: 'good', label: 'Knew it', cls: 'border-brand-green bg-brand-green text-white shadow-[0_4px_0_#08663F] active:translate-y-[2px] active:shadow-[0_2px_0_#08663F] dark:border-brand-greenBright dark:bg-brand-greenBright dark:text-[#04150d] dark:shadow-[0_4px_0_#1F8F5E]' },
]

const ALL_IDS = FLASHCARDS.map((c) => c.id)

function buildDeck(deck: string, store: SrsStore): Flashcard[] {
  if (deck === 'Due') {
    const due = new Set(dueIds(store, ALL_IDS))
    const fresh = FLASHCARDS.filter((c) => !store[c.id])
    return [...FLASHCARDS.filter((c) => due.has(c.id)), ...fresh]
  }
  if (deck === 'All') return FLASHCARDS
  return FLASHCARDS.filter((c) => c.deck === deck)
}

export default function Flashcards({ store, onGrade }: { store: SrsStore; onGrade: (id: string, grade: Grade) => void }) {
  const [deck, setDeck] = useState('Due')
  const [cards, setCards] = useState<Flashcard[]>(() => buildDeck('Due', store))
  // Session progress: cards graded out of the deck size when it was opened.
  const [graded, setGraded] = useState(0)
  const [total, setTotal] = useState(() => buildDeck('Due', store).length)
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  // Swipe a flipped card: right = "Knew it", left = "Forgot".
  const [dx, setDx] = useState(0)
  const startX = useRef<number | null>(null)
  const moved = useRef(false)

  const i = Math.min(index, Math.max(0, cards.length - 1))
  const card = cards[i]
  const intervals = useMemo(() => (card ? previewIntervals(store[card.id]) : null), [card, store])

  const go = (n: number) => {
    if (!cards.length) return
    setFlipped(false)
    setIndex((n + cards.length) % cards.length)
  }
  const chooseDeck = (d: string) => {
    setDeck(d)
    const next = buildDeck(d, store)
    setCards(next)
    setTotal(next.length)
    setGraded(0)
    setIndex(0)
    setFlipped(false)
  }
  const grade = (g: Grade) => {
    if (!card || !flipped) return
    feedback.tap()
    onGrade(card.id, g)
    setGraded((n) => Math.min(n + 1, total))
    if (deck === 'Due' && g !== 'again') {
      // graded cards leave the due queue; "again" ones stay in the session
      setCards((cs) => cs.filter((c) => c.id !== card.id))
      setFlipped(false)
      setIndex(i)
    } else go(i + 1)
  }

  useHotkeys((e) => {
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault()
      setFlipped((f) => !f)
    } else if (e.key === 'ArrowRight') go(i + 1)
    else if (e.key === 'ArrowLeft') go(i - 1)
    else if (flipped && /^[1-3]$/.test(e.key)) grade(GRADE_UI[Number(e.key) - 1].grade)
  })

  const counts = useMemo(() => {
    let mastered = 0
    for (const c of FLASHCARDS) if (mastery(store[c.id]) === 'mastered') mastered++
    return { mastered, due: dueIds(store, ALL_IDS).length }
  }, [store])

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <label className="relative flex-1">
          <span className="sr-only">Deck</span>
          <select
            value={deck}
            onChange={(e) => chooseDeck(e.target.value)}
            className="min-h-[48px] w-full appearance-none rounded-md border border-slate-200 bg-white pl-4 pr-10 text-body font-bold shadow-e1 focus:border-brand-green focus:outline-none dark:border-cockpit-line dark:bg-cockpit-surface"
          >
            <option value="Due">Due and new cards</option>
            <option value="All">All cards ({FLASHCARDS.length})</option>
            {FLASHCARD_DECKS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <ChevronDown size={20} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
        </label>
        <p className="shrink-0 text-right text-caption font-semibold text-slate-500 dark:text-slate-400">
          {counts.due} due
          <br />
          {counts.mastered} mastered
        </p>
      </div>

      {!card ? (
        <div className="card flex flex-col items-center p-8 text-center">
          <CaughtUpArt />
          <p className="mt-3 text-title3 font-bold">{deck === 'Due' ? 'All caught up' : 'No cards here'}</p>
          <p className="mt-1 text-callout text-slate-500 dark:text-slate-400">{deck === 'Due' ? 'No cards are due. Pick a deck to browse, or come back tomorrow.' : 'Pick another deck.'}</p>
          {deck === 'Due' && (
            <button type="button" onClick={() => chooseDeck('All')} className="btn-ghost mt-4">
              Browse all cards
            </button>
          )}
        </div>
      ) : (
        <div className="mx-auto max-w-2xl overflow-x-clip">
          <div className="mb-4 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-cockpit-line" role="progressbar" aria-valuenow={graded} aria-valuemin={0} aria-valuemax={total} aria-label="Cards graded">
            <div className="h-full rounded-full bg-brand-green transition-[width] duration-700 ease-spring dark:bg-brand-greenBright" style={{ width: `${Math.max(3, (graded / Math.max(total, 1)) * 100)}%` }} />
          </div>
          <div
            role="button"
            tabIndex={-1}
            onClick={() => {
              if (moved.current) return
              setFlipped((f) => !f)
            }}
            onPointerDown={(e: PointerEvent) => {
              moved.current = false
              if (flipped) startX.current = e.clientX
            }}
            onPointerMove={(e: PointerEvent) => {
              if (startX.current === null) return
              const d = e.clientX - startX.current
              if (Math.abs(d) > 6) moved.current = true
              setDx(d)
            }}
            onPointerUp={() => {
              if (startX.current === null) return
              startX.current = null
              const d = dx
              setDx(0)
              if (d > 90) grade('good')
              else if (d < -90) grade('again')
            }}
            onPointerCancel={() => {
              startX.current = null
              setDx(0)
            }}
            style={{ transform: dx ? `translateX(${dx}px) rotate(${dx / 18}deg)` : undefined, transition: dx ? 'none' : 'transform 0.3s cubic-bezier(.34,1.56,.64,1)' }}
            className="perspective relative block w-full cursor-pointer touch-pan-y select-none text-left"
            aria-label={flipped ? 'Show question side' : 'Show answer side'}
          >
            {dx !== 0 && (
              <span className={`pointer-events-none absolute top-4 z-10 rounded-full px-3 py-1 text-callout font-black text-white ${dx > 0 ? 'right-4 bg-brand-green' : 'left-4 bg-brand-red'}`} style={{ opacity: Math.min(Math.abs(dx) / 90, 1) }}>
                {dx > 0 ? 'Knew it' : 'Forgot'}
              </span>
            )}
            <div key={card.id} className={`animate-pop preserve-3d relative h-80 w-full transition-transform duration-500 ${flipped ? 'rotate-y-180' : ''}`}>
              <Face tint={DECK_TINT[card.deck]}>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="label-caps">{card.deck}</span>
                    <MasteryPill store={store} id={card.id} />
                  </div>
                  <p className="my-auto text-center text-title1 font-black leading-snug text-ink dark:text-white">{card.front}</p>
                  <p className="text-center text-caption font-semibold text-slate-500 dark:text-slate-400">
                    <span className="touch-only">Tap to flip</span>
                    <span className="desktop-only">
                      Click or press <span className="kbd">Space</span> to flip
                    </span>
                  </p>
                </div>
              </Face>
              <Face back>
                <div className="flex flex-1 flex-col p-6">
                  <span className="label-caps">Answer</span>
                  <p className="my-auto text-center text-title1 font-extrabold leading-snug text-brand-green dark:text-brand-greenBright">{card.back}</p>
                  {card.detail && <p className="text-center text-callout text-slate-600 dark:text-slate-400">{card.detail}</p>}
                </div>
              </Face>
            </div>
          </div>

          <div className="mt-5">
            {flipped && intervals ? (
              <div className="grid grid-cols-3 gap-2">
                {GRADE_UI.map((g) => (
                  <button key={g.grade} type="button" onClick={() => grade(g.grade)} className={`btn min-h-[60px] flex-col gap-0 border-2 px-2 ${g.cls}`}>
                    <span>{g.label}</span>
                    <span className="text-caption font-semibold opacity-80">{intervals[g.grade]}</span>
                  </button>
                ))}
              </div>
            ) : (
              <button type="button" className="btn-primary btn-lg w-full" onClick={() => setFlipped(true)}>
                Show answer
              </button>
            )}
          </div>
          {flipped && <p className="mt-3 text-center text-caption text-slate-500 dark:text-slate-400">Swipe right if you knew it, left if you forgot. The time under each button is when the card comes back.</p>}
          <div className="mt-4 flex items-center justify-between">
            <button type="button" className="flex h-12 w-12 items-center justify-center rounded-full text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-cockpit-raised" onClick={() => go(i - 1)} aria-label="Previous card">
              <ChevronLeft size={24} />
            </button>
            <span className="text-callout font-bold tabular-nums text-slate-500 dark:text-slate-400">
              {Math.min(graded + 1, total)} / {total}
            </span>
            <button
              type="button"
              className="flex min-h-[48px] items-center gap-1.5 rounded-full px-4 text-callout font-bold text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-cockpit-raised"
              onClick={() => {
                setCards(shuffle(cards))
                setIndex(0)
                setFlipped(false)
              }}
            >
              <Shuffle size={18} /> Shuffle
            </button>
            <button type="button" className="flex h-12 w-12 items-center justify-center rounded-full text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-cockpit-raised" onClick={() => go(i + 1)} aria-label="Next card">
              <ChevronRight size={24} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Face({ back, tint, children }: { back?: boolean; tint?: string; children: ReactNode }) {
  return (
    <div
      className={`backface-hidden absolute inset-0 flex flex-col overflow-hidden rounded-2xl border-2 shadow-e2 dark:shadow-none ${back ? 'rotate-y-180 border-brand-green bg-white dark:border-brand-greenBright dark:bg-cockpit-surface' : `border-transparent ${tint ?? 'bg-white'}`}`}
    >
      {children}
    </div>
  )
}
