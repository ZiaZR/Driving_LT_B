import { useMemo, useState, type ReactNode } from 'react'
import { Check, Lightbulb, Play, Undo2, X } from 'lucide-react'
import { junctionFromScene, solve } from '../lib/priority'
import { getCategory, type ChoiceQuestion, type NumericQuestion, type OrderQuestion, type Question } from '../content'
import { checkAnswer, OPTION_KEYS, parseNumber, toggleOption, type Answer } from '../lib/quiz'
import TrafficSceneRenderer from './TrafficSceneRenderer'
import GlossaryText from './GlossaryText'

/**
 * Renders any question type with its answer controls.
 * `revealed` switches to feedback mode. For choice questions:
 *   selected & correct → emerald · selected & wrong → crimson · missed correct → amber
 */
interface Props {
  question: Question
  answer: Answer
  onChange: (answer: Answer) => void
  revealed?: boolean
  number?: number
  total?: number
  headerRight?: ReactNode
  /** Full-screen session style: no card chrome, picture on top, larger text. */
  bare?: boolean
  /** The session shows the explanation in its own result panel. */
  hideExplanation?: boolean
}

const TYPE_CHIP: Record<Question['type'], { label: string; cls: string }> = {
  single: { label: 'Single choice', cls: 'border-slate-300 text-slate-500 dark:border-cockpit-line dark:text-slate-400' },
  multi: { label: 'Multi-select · all correct required', cls: 'border-violet-400/60 text-violet-600 dark:text-violet-300' },
  numeric: { label: 'Type the number', cls: 'border-cyan-400/60 text-cyan-700 dark:text-cyan-300' },
  order: { label: 'Tap the passing order', cls: 'border-orange-400/60 text-orange-700 dark:text-orange-300' },
}

export default function QuestionCard({ question, answer, onChange, revealed = false, number, total, headerRight, bare = false, hideExplanation = false }: Props) {
  const cat = getCategory(question.category)
  const [replays, setReplays] = useState(0)
  const stages = useMemo(() => {
    if (question.type === 'order') return question.answer
    return question.scene?.type === 'junction' ? solve(junctionFromScene(question.scene))?.stages : undefined
  }, [question])
  const canReplay = revealed && !!stages && stages.length > 1
  const photo = question.scene?.type === 'view'

  // order questions: tap vehicles in the scene
  const sequence = answer.kind === 'order' ? answer.sequence : []
  const tapVehicle = (label: string) => {
    if (revealed || answer.kind !== 'order') return
    onChange({ kind: 'order', sequence: sequence.includes(label) ? sequence.filter((l) => l !== label) : [...sequence, label] })
  }
  const badges: Record<string, number> = {}
  const tones: Record<string, 'neutral' | 'good' | 'bad'> = {}
  if (question.type === 'order') {
    if (!revealed) sequence.forEach((l, i) => (badges[l] = i + 1))
    else {
      const ok = checkAnswer(question, answer)
      question.answer.forEach((s, i) => s.forEach((l) => ((badges[l] = i + 1), (tones[l] = ok ? 'good' : 'neutral'))))
    }
  }

  const interaction =
    question.type === 'order'
      ? { stages, replayToken: canReplay ? replays + 1 : 0, onVehicleClick: revealed ? undefined : tapVehicle, badges, badgeTones: tones }
      : canReplay
        ? { stages, replayToken: replays + 1 }
        : undefined

  const sceneEl = question.scene && (
    <div className={`min-w-0 ${photo || bare ? 'order-1 mx-auto w-full max-w-2xl' : ''}`}>
      <div className={`relative ${bare ? 'overflow-hidden rounded-2xl' : ''}`}>
        <TrafficSceneRenderer scene={question.scene} revealed={revealed} interaction={interaction} />
        {canReplay && (
          <button type="button" onClick={() => setReplays((r) => r + 1)} className="btn absolute bottom-2 right-2 bg-black/60 px-3 py-1.5 text-xs text-white backdrop-blur hover:bg-black/75">
            <Play size={13} /> Replay
          </button>
        )}
      </div>
    </div>
  )
  const body = (
    <div className={`min-w-0 ${photo || bare ? 'order-2' : ''}`}>
      <h2 className={bare ? 'text-[1.3rem] font-bold leading-snug' : 'text-[1.15rem] font-bold leading-snug text-slate-900 dark:text-white'}>
        <GlossaryText text={question.question} />
      </h2>
      {question.type === 'multi' && !revealed && <p className="mt-1 text-[0.9rem] font-semibold text-violet-600 dark:text-violet-300">Select all that apply</p>}
      {question.type === 'numeric' ? (
        <NumericInput question={question} answer={answer} onChange={onChange} revealed={revealed} />
      ) : question.type === 'order' ? (
        <OrderStrip question={question} sequence={sequence} revealed={revealed} onUndo={() => onChange({ kind: 'order', sequence: sequence.slice(0, -1) })} />
      ) : (
        <ChoiceList question={question} selected={answer.kind === 'choice' ? answer.selected : []} onToggle={(i) => onChange({ kind: 'choice', selected: toggleOption(question, answer.kind === 'choice' ? answer.selected : [], i) })} revealed={revealed} />
      )}
    </div>
  )

  if (bare) {
    return (
      <article className="flex flex-col gap-5">
        {sceneEl}
        {body}
      </article>
    )
  }

  return (
    <article className="card">
      <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-5 py-3 dark:border-cockpit-line">
        {number != null && (
          <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
            Q{String(number).padStart(2, '0')}
            {total ? <span className="text-slate-400 dark:text-slate-600"> / {total}</span> : null}
          </span>
        )}
        <span className="chip border-slate-300 text-slate-600 dark:border-cockpit-line dark:text-slate-300">
          {cat.id}. {cat.short}
        </span>
        <span className={`chip ${TYPE_CHIP[question.type].cls}`}>{TYPE_CHIP[question.type].label}</span>
        <span className="ml-auto">{headerRight}</span>
      </header>

      {/* photo-like windscreen scenes go full width above the question, like a real exam picture */}
      <div className={`grid gap-5 p-5 ${question.scene && !photo ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]' : ''}`}>
        {body}
        {sceneEl}
      </div>

      {revealed && !hideExplanation && (
        <div className="rounded-b-2xl border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-cockpit-line dark:bg-cockpit-raised/50">
          <Explanation question={question} />
        </div>
      )}
    </article>
  )
}

/** Rule label, KET reference, explanation and source of a question. */
export function Explanation({ question }: { question: Question }) {
  return (
    <div className="flex items-start gap-3">
      <Lightbulb size={20} className="mt-0.5 shrink-0 text-amber-500" />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-[0.85rem] font-bold text-slate-600 dark:text-slate-300">
          {question.rule}
          {question.ketRef && (
            <span className="rounded-md bg-slate-900/5 px-1.5 py-0.5 font-mono text-[0.72rem] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300" title="Point of the official Road Traffic Rules (consolidated version from 1 January 2026)">
              KET {question.ketRef}
            </span>
          )}
        </p>
        <p className="mt-1 text-[0.97rem] leading-relaxed text-slate-700 dark:text-slate-200">
          <GlossaryText text={question.explanation} />
        </p>
        {question.source && <p className="mt-2 text-[0.8rem] text-slate-500 dark:text-slate-400">Source: {question.source}</p>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'missed'

const OPTION_STYLE: Record<OptionState, string> = {
  idle: 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-cockpit-line dark:bg-cockpit-surface dark:hover:border-slate-600',
  selected: 'border-brand-green bg-brand-greenSoft ring-1 ring-brand-green dark:bg-brand-green/15 dark:border-brand-greenBright dark:ring-brand-greenBright',
  correct: 'border-brand-green bg-brand-greenSoft ring-1 ring-brand-green dark:bg-brand-green/20 dark:border-brand-greenBright dark:ring-brand-greenBright',
  wrong: 'border-brand-red bg-brand-redSoft ring-1 ring-brand-red dark:bg-rose-500/15 dark:border-rose-400 dark:ring-rose-400',
  missed: 'border-amber-500 bg-amber-50 ring-1 ring-amber-500 dark:bg-amber-500/10',
}
const OPTION_BADGE: Record<OptionState, string> = {
  idle: 'border-slate-300 text-slate-500 dark:border-slate-600 dark:text-slate-400',
  selected: 'border-brand-green bg-brand-green text-white dark:border-brand-greenBright dark:bg-brand-greenBright dark:text-[#04150d]',
  correct: 'border-brand-green bg-brand-green text-white dark:border-brand-greenBright dark:bg-brand-greenBright dark:text-[#04150d]',
  wrong: 'border-brand-red bg-brand-red text-white',
  missed: 'border-amber-500 bg-amber-500 text-slate-900',
}

function ChoiceList({ question, selected, onToggle, revealed }: { question: ChoiceQuestion; selected: number[]; onToggle: (i: number) => void; revealed: boolean }) {
  const correct = new Set(question.correct)
  const state = (i: number): OptionState => {
    const isSel = selected.includes(i)
    if (!revealed) return isSel ? 'selected' : 'idle'
    if (isSel) return correct.has(i) ? 'correct' : 'wrong'
    return correct.has(i) ? 'missed' : 'idle'
  }
  return (
    <ul className="mt-5 space-y-3" role={question.type === 'multi' ? 'group' : 'radiogroup'}>
      {question.options.map((opt, i) => {
        const st = state(i)
        return (
          <li key={i}>
            <button
              type="button"
              role={question.type === 'multi' ? 'checkbox' : 'radio'}
              aria-checked={selected.includes(i)}
              disabled={revealed}
              onClick={() => onToggle(i)}
              className={`flex min-h-[3.5rem] w-full items-center gap-3.5 rounded-2xl border-2 px-4 py-3 text-left text-[1rem] font-medium leading-snug transition active:scale-[0.99] disabled:cursor-default ${OPTION_STYLE[st]}`}
            >
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center border-2 text-[0.85rem] font-bold ${question.type === 'multi' ? 'rounded-lg' : 'rounded-full'} ${OPTION_BADGE[st]}`}>
                {st === 'correct' ? <Check size={17} strokeWidth={3} /> : st === 'wrong' ? <X size={17} strokeWidth={3} /> : OPTION_KEYS[i]}
              </span>
              <span className="flex-1 text-slate-800 dark:text-slate-200">
                {opt}
                {revealed && question.optionNotes?.[i] && <span className="mt-1 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">{question.optionNotes[i]}</span>}
              </span>
              {st === 'missed' && <span className="shrink-0 text-[0.8rem] font-bold text-amber-700 dark:text-amber-400">correct answer</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function NumericInput({ question, answer, onChange, revealed }: { question: NumericQuestion; answer: Answer; onChange: (a: Answer) => void; revealed: boolean }) {
  const value = answer.kind === 'numeric' ? answer.value : ''
  const ok = revealed && checkAnswer(question, answer)
  const tone = !revealed ? 'border-slate-300 focus-within:border-brand-green dark:border-cockpit-line' : ok ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-rose-500 ring-1 ring-rose-500'
  return (
    <div className="mt-4">
      <label className={`flex max-w-xs items-center overflow-hidden rounded-2xl border-2 bg-white dark:bg-cockpit-surface ${tone}`}>
        <span className="sr-only">Your answer in {question.unit}</span>
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          autoFocus
          value={value}
          disabled={revealed}
          onChange={(e) => onChange({ kind: 'numeric', value: e.target.value })}
          placeholder="Type a number"
          data-enter-submits
          className="w-full bg-transparent px-4 py-3 font-mono text-xl font-semibold text-slate-900 outline-none placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 dark:text-white"
        />
        <span className="border-l border-slate-200 px-4 py-3 text-sm font-semibold text-slate-500 dark:border-cockpit-line dark:text-slate-400">{question.unit}</span>
      </label>
      {!revealed && value && Number.isNaN(parseNumber(value)) && <p className="mt-2 text-xs text-rose-500">Enter a number, e.g. 15 or 0.4</p>}
      {revealed && !ok && (
        <p className="mt-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
          Correct answer: {question.answer} {question.unit}
        </p>
      )}
      {!revealed && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Press Enter to check. Decimal comma or point both work.</p>}
    </div>
  )
}

function OrderStrip({ question, sequence, revealed, onUndo }: { question: OrderQuestion; sequence: string[]; revealed: boolean; onUndo: () => void }) {
  const n = question.scene.type === 'junction' ? (question.scene.vehicles ?? []).length : 0
  return (
    <div className="mt-4">
      <p className="text-sm text-slate-600 dark:text-slate-400">Tap the vehicles in the diagram (or press their letters) in the order they pass. Vehicles that can go together may be tapped in either order.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {Array.from({ length: n }, (_, i) => (
          <span
            key={i}
            className={`flex h-10 w-10 items-center justify-center rounded-lg border-2 font-mono text-base font-bold ${
              sequence[i] ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300' : 'border-dashed border-slate-300 text-slate-300 dark:border-cockpit-line dark:text-slate-600'
            }`}
          >
            {sequence[i] ?? i + 1}
          </span>
        ))}
        {!revealed && sequence.length > 0 && (
          <button type="button" className="btn-ghost px-2.5" onClick={onUndo} aria-label="Undo last tap">
            <Undo2 size={15} />
          </button>
        )}
      </div>
      {revealed && (
        <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
          Correct order: <span className="font-mono font-bold">{question.answer.map((s) => s.join(' + ')).join('  →  ')}</span>
        </p>
      )}
    </div>
  )
}
