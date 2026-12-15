import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, CircleCheck, Repeat, RotateCcw, Shuffle } from 'lucide-react'
import { FLASHCARD_DECKS, FLASHCARDS_DB } from '../data/ketDatabase'
import { shuffle } from '../lib/quiz'
import { useHotkeys } from '../hooks/useLocalStorage'

const DECK_ACCENT = {
  'Speed Limits': 'from-sky-500 to-cyan-400',
  'Distances & Parking': 'from-violet-500 to-fuchsia-400',
  'Alcohol & Novice Rules': 'from-rose-500 to-orange-400',
  'Seasons & Tires': 'from-cyan-500 to-blue-400',
  'Traffic Controller Signals': 'from-amber-500 to-yellow-400',
  'Vehicle Checks': 'from-emerald-500 to-lime-400',
}

export default function Flashcards({ status, setStatus }) {
  const [deck, setDeck] = useState('All')
  const [order, setOrder] = useState(null)
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  // the review deck is snapshotted when opened so cards do not vanish mid-session
  const [reviewSnapshot, setReviewSnapshot] = useState(() => status)

  const base = useMemo(() => {
    if (deck === 'All') return FLASHCARDS_DB
    if (deck === 'Needs review') return FLASHCARDS_DB.filter((c) => reviewSnapshot[c.id] === 'review')
    return FLASHCARDS_DB.filter((c) => c.deck === deck)
  }, [deck, reviewSnapshot])

  const cards = order && order.length === base.length ? order : base
  const i = Math.min(index, Math.max(0, cards.length - 1))
  const card = cards[i]

  const go = (n) => {
    if (!cards.length) return
    setFlipped(false)
    setIndex((n + cards.length) % cards.length)
  }
  const chooseDeck = (d) => {
    if (d === 'Needs review') setReviewSnapshot(status)
    setDeck(d)
    setOrder(null)
    setIndex(0)
    setFlipped(false)
  }
  const mark = (value) => {
    if (!card) return
    setStatus((s) => ({ ...s, [card.id]: value }))
    go(i + 1)
  }

  useHotkeys((e) => {
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault()
      setFlipped((f) => !f)
    } else if (e.key === 'ArrowRight') go(i + 1)
    else if (e.key === 'ArrowLeft') go(i - 1)
    else if (e.key === 'm' || e.key === 'M') mark('mastered')
    else if (e.key === 'r' || e.key === 'R') mark('review')
  })

  const mastered = FLASHCARDS_DB.filter((c) => status[c.id] === 'mastered').length
  const review = FLASHCARDS_DB.filter((c) => status[c.id] === 'review').length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <p className="label-caps">Knowledge flip cards</p>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Numbers, dates & signals you must know cold</h1>
        </div>
        <div className="ml-auto flex items-center gap-4 text-sm">
          <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <CircleCheck size={15} /> {mastered} mastered
          </span>
          <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <Repeat size={15} /> {review} to review
          </span>
          <span className="text-slate-400">{FLASHCARDS_DB.length - mastered - review} new</span>
        </div>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {['All', ...FLASHCARD_DECKS, 'Needs review'].map((d) => (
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
            {d}
          </button>
        ))}
      </div>

      {!card ? (
        <div className="card p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No cards in this deck yet. Mark cards as <b>Needs review</b> to collect them here.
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
                <div className={`h-1.5 w-full bg-gradient-to-r ${DECK_ACCENT[card.deck]}`} />
                <div className="flex flex-1 flex-col p-7">
                  <div className="flex items-center justify-between">
                    <span className="label-caps">{card.deck}</span>
                    <StatusPill value={status[card.id]} />
                  </div>
                  <p className="my-auto text-center text-2xl font-semibold leading-snug text-slate-900 dark:text-white">{card.front}</p>
                  <p className="text-center text-xs text-slate-400">
                    Click or press <span className="kbd">Space</span> to flip
                  </p>
                </div>
              </Face>
              <Face back>
                <div className={`h-1.5 w-full bg-gradient-to-r ${DECK_ACCENT[card.deck]}`} />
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
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className="btn border border-amber-500/60 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300" onClick={() => mark('review')}>
                <Repeat size={15} /> Needs review <span className="kbd">R</span>
              </button>
              <button type="button" className="btn border border-emerald-500/60 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300" onClick={() => mark('mastered')}>
                <CircleCheck size={15} /> Mastered <span className="kbd">M</span>
              </button>
            </div>
            <button type="button" className="btn-ghost px-3" onClick={() => go(i + 1)} aria-label="Next card">
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="mt-4 flex items-center justify-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">
              {i + 1} / {cards.length}
            </span>
            <span>·</span>
            <button
              type="button"
              className="inline-flex items-center gap-1 hover:text-sky-500"
              onClick={() => {
                setOrder(shuffle(base))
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
                setStatus({})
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

function Face({ back, children }) {
  return (
    <div
      className={`backface-hidden absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-cockpit-line dark:bg-cockpit-surface dark:shadow-black/40 ${back ? 'rotate-y-180' : ''}`}
    >
      {children}
    </div>
  )
}

function StatusPill({ value }) {
  if (value === 'mastered') return <span className="chip border-emerald-500/50 text-emerald-600 dark:text-emerald-400">mastered</span>
  if (value === 'review') return <span className="chip border-amber-500/50 text-amber-600 dark:text-amber-400">review</span>
  return <span className="chip border-slate-300 text-slate-400 dark:border-cockpit-line">new</span>
}
