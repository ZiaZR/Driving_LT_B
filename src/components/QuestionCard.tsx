import { useMemo, useState, type ReactNode } from 'react'
import { Check, CheckCheck, Lightbulb, Play, Undo2, X } from 'lucide-react'
import { junctionFromScene, solve } from '../lib/priority'
import { getCategory, type ChoiceQuestion, type NumericQuestion, type OrderQuestion, type Question } from '../content'
import { checkAnswer, OPTION_KEYS, parseNumber, toggleOption, type Answer } from '../lib/quiz'
import TrafficSceneRenderer from './TrafficSceneRenderer'
import GlossaryText from './GlossaryText'
import { feedback } from '../lib/feedback'

/**
 * Renders any question type with its answer controls.
 * `revealed` switches to feedback mode. For choice questions:
 *   selected & correct → green fill · selected & wrong → red outline · missed correct → green outline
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
  multi: { label: 'Select all that apply', cls: 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  numeric: { label: 'Type the number', cls: 'border-slate-300 text-slate-500 dark:border-cockpit-line dark:text-slate-400' },
  order: { label: 'Tap the passing order', cls: 'border-slate-300 text-slate-500 dark:border-cockpit-line dark:text-slate-400' },
}

export default function QuestionCard({ question, answer, onChange, revealed = false, number, total, headerRight, bare = false, hideExplanation = false }: Props) {
  const cat = getCategory(question.category)
  // The multi-select hint is shown as its own badge, so drop it from the question text.
  const stem = question.type === 'multi' ? question.question.replace(/\s*Select (ALL|all) that apply\.?/, '') : question.question
  const [replays, setReplays] = useState(0)
  const stages = useMemo(() => {
    if (question.type === 'order') return question.answer
    return question.scene?.type === 'junction' ? solve(junctionFromScene(question.scene))?.stages : undefined
  }, [question])
  const canReplay = revealed && !!stages && stages.length > 1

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
    <div className="order-1 mx-auto w-full min-w-0 max-w-2xl">
      <div className={`relative ${bare ? 'overflow-hidden rounded-2xl' : ''}`}>
        <TrafficSceneRenderer scene={question.scene} revealed={revealed} interaction={interaction} />
        {canReplay && (
          <button type="button" onClick={() => setReplays((r) => r + 1)} className="btn absolute bottom-2 right-2 min-h-[44px] bg-black/65 px-4 text-caption text-white backdrop-blur hover:bg-black/75">
            <Play size={16} /> Replay
          </button>
        )}
      </div>
    </div>
  )
  const body = (
    <div className="order-2 min-w-0">
      <h2 className={bare ? 'text-title2 font-bold leading-snug' : 'text-title3 font-bold leading-snug text-slate-900 dark:text-white'}>
        <GlossaryText text={stem} />
      </h2>
      {question.type === 'multi' && <MultiHint />}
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
        {question.type !== 'single' && question.type !== 'multi' && <span className={`chip ${TYPE_CHIP[question.type].cls}`}>{TYPE_CHIP[question.type].label}</span>}
        <span className="ml-auto">{headerRight}</span>
      </header>

      {/* photo-like windscreen scenes go full width above the question, like a real exam picture */}
      <div className="flex flex-col gap-5 p-5">
        {body}
        {sceneEl}
      </div>

      {revealed && !hideExplanation && (
        <div className="rounded-b-lg border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-cockpit-line dark:bg-cockpit-raised/50">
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
        <p className="flex flex-wrap items-center gap-2 text-callout font-bold text-ink dark:text-white">
          {question.rule}
          {question.ketRef && (
            <span className="rounded-md bg-slate-900/5 px-1.5 py-0.5 font-mono text-micro font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300" title="Point of the official Road Traffic Rules (consolidated version from 1 January 2026)">
              KET {question.ketRef}
            </span>
          )}
        </p>
        <p className="mt-1 text-body leading-relaxed text-slate-700 dark:text-slate-200">
          <GlossaryText text={question.explanation} />
        </p>
        {question.source && (
          <p className="mt-3">
            <span className="inline-block rounded-md bg-slate-100 px-2 py-1 text-caption font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">Source: {question.source}</span>
          </p>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'missed'

const OPTION_STYLE: Record<OptionState, string> = {
  idle: 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-cockpit-line dark:bg-cockpit-surface dark:hover:border-slate-600',
  selected: '-translate-y-px border-brand-green bg-brand-greenSoft shadow-[0_3px_0_#0A7D4F] dark:border-brand-greenBright dark:bg-brand-green/15 dark:shadow-[0_3px_0_#34C486]',
  correct: 'border-brand-green bg-brand-greenSoft dark:border-brand-greenBright dark:bg-brand-green/20',
  wrong: 'animate-shake border-brand-red bg-brand-redSoft dark:border-rose-400 dark:bg-rose-500/10',
  missed: 'border-dashed border-brand-green bg-brand-greenSoft/50 dark:border-brand-greenBright dark:bg-brand-green/10',
}
const OPTION_BADGE: Record<OptionState, string> = {
  idle: 'border-slate-300 text-slate-500 dark:border-slate-600 dark:text-slate-400',
  selected: 'border-brand-green bg-brand-green text-white dark:border-brand-greenBright dark:bg-brand-greenBright dark:text-[#04150d]',
  correct: 'animate-check-pop border-brand-green bg-brand-green text-white dark:border-brand-greenBright dark:bg-brand-greenBright dark:text-[#04150d]',
  wrong: 'border-brand-red bg-brand-red text-white',
  missed: 'border-brand-green text-brand-green dark:border-brand-greenBright dark:text-brand-greenBright',
}

/** Unmistakable multi-select hint: the real exam has questions with more than one correct answer. */
function MultiHint() {
  return (
    <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-caption font-bold text-amber-800 ring-1 ring-amber-400 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/50">
      <CheckCheck size={16} /> Select all that apply
    </p>
  )
}

function ChoiceList({ question, selected, onToggle, revealed }: { question: ChoiceQuestion; selected: number[]; onToggle: (i: number) => void; revealed: boolean }) {
  const correct = new Set(question.correct)
  const multi = question.type === 'multi'
  const state = (i: number): OptionState => {
    const isSel = selected.includes(i)
    if (!revealed) return isSel ? 'selected' : 'idle'
    if (isSel) return correct.has(i) ? 'correct' : 'wrong'
    return correct.has(i) ? 'missed' : 'idle'
  }
  return (
    <ul className="mt-5 space-y-3" role={multi ? 'group' : 'radiogroup'}>
      {question.options.map((opt, i) => {
        const st = state(i)
        const isSel = selected.includes(i)
        return (
          <li key={i}>
            <button
              type="button"
              role={multi ? 'checkbox' : 'radio'}
              aria-checked={isSel}
              data-correct={revealed && correct.has(i) ? 'true' : undefined}
              disabled={revealed}
              onClick={() => {
                feedback.tap()
                onToggle(i)
              }}
              className={`flex min-h-[56px] w-full items-center gap-3.5 rounded-lg border-2 px-4 py-3 text-left text-body font-medium leading-snug transition duration-150 ease-state active:scale-[0.98] disabled:cursor-default ${OPTION_STYLE[st]}`}
            >
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center border-2 text-caption font-bold ${multi ? 'rounded-md' : 'rounded-full'} ${OPTION_BADGE[st]}`}>
                {st === 'correct' || st === 'missed' ? (
                  <Check size={18} strokeWidth={3} />
                ) : st === 'wrong' ? (
                  <X size={18} strokeWidth={3} />
                ) : multi ? (
                  isSel ? <Check size={18} strokeWidth={3} /> : null
                ) : (
                  OPTION_KEYS[i]
                )}
              </span>
              <span className="min-w-0 flex-1 text-slate-800 dark:text-slate-100">
                {opt}
                {st === 'missed' && <span className="mt-1 block text-caption font-bold text-brand-green dark:text-brand-greenBright">{multi ? 'You missed this' : 'Correct answer'}</span>}
                {st === 'wrong' && <span className="mt-1 block text-caption font-bold text-brand-red dark:text-rose-300">Your answer</span>}
                {revealed && question.optionNotes?.[i] && <span className="mt-1 block text-caption leading-relaxed text-slate-500 dark:text-slate-400">{question.optionNotes[i]}</span>}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Quick-pick values by unit, so answering on a phone is one tap (the field still accepts any number). */
const QUICK_PICKS: Record<string, number[]> = {
  m: [1, 3, 5, 10, 15, 20, 25, 50, 100, 150],
  'km/h': [20, 30, 50, 60, 70, 80, 90, 100, 110, 130],
  '‰': [0, 0.2, 0.4, 0.5, 0.8],
  mm: [1.6, 3, 4],
}

function NumericInput({ question, answer, onChange, revealed }: { question: NumericQuestion; answer: Answer; onChange: (a: Answer) => void; revealed: boolean }) {
  const value = answer.kind === 'numeric' ? answer.value : ''
  const ok = revealed && checkAnswer(question, answer)
  const tone = !revealed
    ? 'border-slate-300 bg-white focus-within:border-brand-green dark:border-cockpit-line dark:bg-cockpit-surface'
    : ok
      ? 'border-brand-green bg-brand-greenSoft dark:bg-brand-green/15'
      : 'animate-shake border-brand-red bg-brand-redSoft dark:bg-rose-500/10'
  const picks = QUICK_PICKS[question.unit] ?? []
  return (
    <div className="mt-5">
      <label data-correct={revealed ? 'true' : undefined} className={`flex w-full items-center gap-3 rounded-lg border-2 px-4 transition-colors ${tone}`}>
        {/* invisible twin of the unit pill, so the number is truly centred */}
        <span aria-hidden="true" className="invisible shrink-0 rounded-full px-4 py-2 text-title3 font-extrabold">
          {question.unit}
        </span>
        <span className="sr-only">Your answer in {question.unit}</span>
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          disabled={revealed}
          onChange={(e) => onChange({ kind: 'numeric', value: e.target.value })}
          placeholder="?"
          data-enter-submits
          className="min-h-[88px] w-full min-w-0 bg-transparent text-center font-mono text-display font-black text-slate-900 outline-none placeholder:text-slate-300 dark:text-white dark:placeholder:text-slate-600"
        />
        <span className="shrink-0 rounded-full bg-slate-100 px-4 py-2 text-title3 font-extrabold text-slate-700 dark:bg-cockpit-raised dark:text-slate-200">{question.unit}</span>
      </label>
      {!revealed && picks.length > 0 && (
        <div className="mt-4 flex flex-wrap justify-center gap-2" aria-label="Quick picks">
          {picks.map((n) => {
            const on = parseNumber(value) === n
            return (
              <button
                key={n}
                type="button"
                onClick={() => onChange({ kind: 'numeric', value: String(n) })}
                className={`chip-tap min-w-[56px] justify-center ${on ? 'border-brand-green bg-brand-green text-white dark:border-brand-greenBright dark:bg-brand-greenBright dark:text-[#04150d]' : 'border-slate-200 bg-white text-slate-700 dark:border-cockpit-line dark:bg-cockpit-surface dark:text-slate-200'}`}
              >
                {n}
              </button>
            )
          })}
        </div>
      )}
      {!revealed && value && Number.isNaN(parseNumber(value)) && <p className="mt-2 text-center text-caption font-semibold text-brand-red dark:text-rose-300">Enter a number, e.g. 15 or 0.4</p>}
      {!revealed && <p className="desktop-only mt-2 text-center text-caption text-slate-500 dark:text-slate-400">Press Enter to check. Decimal comma or point both work.</p>}
    </div>
  )
}

function OrderStrip({ question, sequence, revealed, onUndo }: { question: OrderQuestion; sequence: string[]; revealed: boolean; onUndo: () => void }) {
  const n = question.scene.type === 'junction' ? (question.scene.vehicles ?? []).length : 0
  return (
    <div className="mt-4">
      <p className="text-caption font-semibold text-slate-500 dark:text-slate-400">
        Vehicles that can go together may be tapped in either order<span className="desktop-only"> (or press their letters)</span>.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {Array.from({ length: n }, (_, i) => (
          <span
            key={i}
            className={`flex h-12 w-12 items-center justify-center rounded-md border-2 font-mono text-title3 font-bold ${
              sequence[i] ? 'border-brand-green bg-brand-greenSoft text-brand-green dark:border-brand-greenBright dark:bg-brand-green/15 dark:text-brand-greenBright' : 'border-dashed border-slate-300 text-slate-400 dark:border-cockpit-line dark:text-slate-500'
            }`}
          >
            {sequence[i] ?? i + 1}
          </span>
        ))}
        {!revealed && sequence.length > 0 && (
          <button type="button" className="btn-ghost h-12 w-12 px-0" onClick={onUndo} aria-label="Undo last tap">
            <Undo2 size={20} />
          </button>
        )}
      </div>
      {revealed && !checkAnswer(question, { kind: 'order', sequence }) && (
        <p className="mt-3 text-callout text-slate-700 dark:text-slate-300">
          Correct order: <span className="font-mono font-bold">{question.answer.map((s) => s.join(' + ')).join('  →  ')}</span>
        </p>
      )}
    </div>
  )
}
