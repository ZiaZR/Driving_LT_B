import { useMemo, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Clock, RotateCcw, Shuffle } from 'lucide-react'
import { FLASHCARD_DECKS, FLASHCARDS, type Flashcard } from '../content'
import { shuffle } from '../lib/quiz'
import { dueIds, GRADES, mastery, previewIntervals, type Grade, type SrsStore } from '../lib/srs'
import { useHotkeys } from '../hooks/useLocalStorage'
import MasteryPill from '../components/MasteryPill'

const DECK_ACCENT: Record<string, string> = {
  'Speed Limits': 'from-sky-500 to-cyan-400',
  'Distances & Parking': 'from-violet-500 to-fuchsia-400',
  'Alcohol & Novice Rules': 'from-rose-500 to-orange-400',
  'Seasons & Tires': 'from-cyan-500 to-blue-400',
  'Traffic Controller Signals': 'from-amber-500 to-yellow-400',
  'Vehicle Checks': 'from-emerald-500 to-lime-400',
}

const GRADE_UI: Record<Grade, { label: string; cls: string }> = {
  again: { label: 'Again', cls: 'border-rose-500/60 text-rose-700 hover:bg-rose-500/10 dark:text-rose-300' },
  hard: { label: 'Hard', cls: 'border-amber-500/60 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300' },
  good: { label: 'Good', cls: 'border-emerald-500/60 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300' },
  easy: { label: 'Easy', cls: 'border-sky-500/60 text-sky-700 hover:bg-sky-500/10 dark:text-sky-300' },
}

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

export default function Flashcards({ store, onGrade, onReset }: { store: SrsStore; onGrade: (id: string, grade: Grade) => void; onReset: () => void }) {
  const [deck, setDeck] = useState('Due')
  const [cards, setCards] = useState<Flashcard[]>(() => buildDeck('Due', store))
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)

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
    setCards(buildDeck(d, store))
    setIndex(0)
    setFlipped(false)
  }
  const grade = (g: Grade) => {
    if (!card || !flipped) return
    onGrade(card.id, g)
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
    else if (flipped && /^[1-4]$/.test(e.key)) grade(GRADES[Number(e.key) - 1])
  })

  const counts = useMemo(() => {
    const m = { new: 0, learning: 0, review: 0, mastered: 0 }
    for (const c of FLASHCARDS) m[mastery(store[c.id])]++
    return { ...m, due: dueIds(store, ALL_IDS).length }
  }, [store])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <p className="label-caps">Knowledge flip cards · spaced repetition</p>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Numbers, dates & signals you must know cold</h1>
        </div>
        <dl className="ml-auto flex items-center gap-4 text-sm">
          <Count label="due" value={counts.due} cls="text-sky-600 dark:text-sky-400" />
          <Count label="mastered" value={counts.mastered} cls="text-emerald-600 dark:text-emerald-400" />
          <Count label="learning" value={counts.learning + counts.review} cls="text-amber-600 dark:text-amber-400" />
          <Count label="new" value={counts.new} cls="text-slate-500" />
        </dl>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {['Due', 'All', ...FLASHCARD_DECKS].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => chooseDeck(d)}
            className={`chip shrink-0 px-3 py-1 text-[13px] transition-colors ${
              deck === d
                ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                : 'border-slate-300 text-slate-600 hover:border-sky-400 dark:border-cockpit-line dark:text-slate-300'
            }`}
          >
            {d === 'Due' ? (
              <>
                <Clock size={12} /> Due & new
              </>
            ) : (
              d
            )}
          </button>
        ))}
      </div>

      {!card ? (
        <div className="card p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          {deck === 'Due' ? 'All caught up — no cards are due. Pick a deck to browse.' : 'No cards in this deck.'}
        </div>
      ) : (
        <div className="mx-auto max-w-2xl">
          <div
            role="button"
            tabIndex={-1}
            onClick={() => setFlipped((f) => !f)}
            className="perspective block w-full cursor-pointer select-none text-left"
            aria-label={flipped ? 'Show question side' : 'Show answer side'}
          >
            <div className={`preserve-3d relative h-72 w-full transition-transform duration-500 sm:h-80 ${flipped ? 'rotate-y-180' : ''}`}>
              <Face>
                <div className={`h-1.5 w-full bg-gradient-to-r ${DECK_ACCENT[card.deck] ?? 'from-slate-500 to-slate-400'}`} />
                <div className="flex flex-1 flex-col p-7">
                  <div className="flex items-center justify-between">
                    <span className="label-caps">{card.deck}</span>
                    <MasteryPill store={store} id={card.id} />
                  </div>
                  <p className="my-auto text-center text-2xl font-semibold leading-snug text-slate-900 dark:text-white">{card.front}</p>
                  <p className="text-center text-xs text-slate-400">
                    Click or press <span className="kbd">Space</span> to flip
                  </p>
                </div>
              </Face>
              <Face back>
                <div className={`h-1.5 w-full bg-gradient-to-r ${DECK_ACCENT[card.deck] ?? 'from-slate-500 to-slate-400'}`} />
                <div className="flex flex-1 flex-col p-7">
                  <span className="label-caps">Answer</span>
                  <p className="my-auto text-center text-2xl font-bold leading-snug text-sky-700 dark:text-sky-300">{card.back}</p>
                  {card.detail && <p className="text-center text-sm text-slate-600 dark:text-slate-400">{card.detail}</p>}
                </div>
              </Face>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-2">
            <button type="button" className="btn-ghost px-3" onClick={() => go(i - 1)} aria-label="Previous card">
              <ChevronLeft size={16} />
            </button>
            {flipped && intervals ? (
              <div className="grid flex-1 grid-cols-4 gap-2">
                {GRADES.map((g, n) => (
                  <button key={g} type="button" onClick={() => grade(g)} className={`btn flex-col gap-0.5 border px-2 py-2 ${GRADE_UI[g].cls}`}>
                    <span className="flex items-center gap-1.5">
                      {GRADE_UI[g].label} <span className="kbd hidden sm:inline">{n + 1}</span>
                    </span>
                    <span className="text-[11px] font-medium opacity-70">{intervals[g]}</span>
                  </button>
                ))}
              </div>
            ) : (
              <button type="button" className="btn-primary flex-1" onClick={() => setFlipped(true)}>
                Show answer <span className="kbd border-white/30 bg-white/10 text-white">Space</span>
              </button>
            )}
            <button type="button" className="btn-ghost px-3" onClick={() => go(i + 1)} aria-label="Next card">
              <ChevronRight size={16} />
            </button>
          </div>
          <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">How well did you remember it? The time under each button is when the card comes back.</p>
          <div className="mt-3 flex items-center justify-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">
              {i + 1} / {cards.length}
            </span>
            <span>·</span>
            <button
              type="button"
              className="inline-flex items-center gap-1 hover:text-sky-500"
              onClick={() => {
                setCards(shuffle(cards))
                setIndex(0)
                setFlipped(false)
              }}
            >
              <Shuffle size={12} /> Shuffle
            </button>
            <span>·</span>
            <button
              type="button"
              className="inline-flex items-center gap-1 hover:text-rose-500"
              onClick={() => {
                if (!window.confirm('Reset flashcard progress?')) return
                onReset()
                setCards(buildDeck(deck, {}))
                setIndex(0)
                setFlipped(false)
              }}
            >
              <RotateCcw size={12} /> Reset progress
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Count({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dd className={`font-mono font-semibold ${cls}`}>{value}</dd>
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
    </div>
  )
}

function Face({ back, children }: { back?: boolean; children: ReactNode }) {
  return (
    <div
      className={`backface-hidden absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-cockpit-line dark:bg-cockpit-surface dark:shadow-black/40 ${back ? 'rotate-y-180' : ''}`}
    >
      {children}
    </div>
  )
}
