import type { ReactNode } from 'react'
import { Check, Lightbulb, X } from 'lucide-react'
import { getCategory, type Question } from '../content'
import { OPTION_KEYS } from '../lib/quiz'
import TrafficSceneRenderer from './TrafficSceneRenderer'

/**
 * Renders a question with its options.
 * `revealed` switches to feedback mode:
 *   selected & correct   → emerald
 *   selected & wrong     → crimson
 *   missed correct       → amber
 */
interface Props {
  question: Question
  selected: number[]
  onToggle: (index: number) => void
  revealed?: boolean
  number?: number
  total?: number
  headerRight?: ReactNode
}

type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'missed'

export default function QuestionCard({ question, selected, onToggle, revealed = false, number, total, headerRight }: Props) {
  const cat = getCategory(question.category)
  const correct = new Set(question.correct)

  const optionState = (i: number): OptionState => {
    const isSel = selected.includes(i)
    if (!revealed) return isSel ? 'selected' : 'idle'
    if (isSel && correct.has(i)) return 'correct'
    if (isSel && !correct.has(i)) return 'wrong'
    if (!isSel && correct.has(i)) return 'missed'
    return 'idle'
  }

  const styles: Record<OptionState, string> = {
    idle: 'border-slate-200 bg-white hover:border-sky-400 hover:bg-sky-50 dark:border-cockpit-line dark:bg-cockpit-bg/40 dark:hover:border-sky-500/60 dark:hover:bg-sky-500/5',
    selected: 'border-sky-500 bg-sky-50 ring-1 ring-sky-500 dark:bg-sky-500/10',
    correct: 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500 dark:bg-emerald-500/10',
    wrong: 'border-rose-500 bg-rose-50 ring-1 ring-rose-500 dark:bg-rose-500/10',
    missed: 'border-amber-500 bg-amber-50 ring-1 ring-amber-500 dark:bg-amber-500/10',
  }
  const badge: Record<OptionState, string> = {
    idle: 'border-slate-300 text-slate-500 dark:border-slate-600 dark:text-slate-400',
    selected: 'border-sky-500 bg-sky-500 text-white',
    correct: 'border-emerald-500 bg-emerald-500 text-white',
    wrong: 'border-rose-500 bg-rose-500 text-white',
    missed: 'border-amber-500 bg-amber-500 text-slate-900',
  }

  return (
    <article className="card overflow-hidden">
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
        <span
          className={`chip ${question.type === 'multi' ? 'border-violet-400/60 text-violet-600 dark:text-violet-300' : 'border-slate-300 text-slate-500 dark:border-cockpit-line dark:text-slate-400'}`}
        >
          {question.type === 'multi' ? 'Multi-select · all correct required' : 'Single choice'}
        </span>
        <span className="ml-auto">{headerRight}</span>
      </header>

      <div className={`grid gap-5 p-5 ${question.scene ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]' : ''}`}>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-snug text-slate-900 dark:text-white">{question.question}</h2>
          <ul className="mt-4 space-y-2.5" role={question.type === 'multi' ? 'group' : 'radiogroup'}>
            {question.options.map((opt, i) => {
              const st = optionState(i)
              return (
                <li key={i}>
                  <button
                    type="button"
                    role={question.type === 'multi' ? 'checkbox' : 'radio'}
                    aria-checked={selected.includes(i)}
                    disabled={revealed}
                    onClick={() => onToggle(i)}
                    className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-left text-sm transition-colors disabled:cursor-default ${styles[st]}`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border font-mono text-xs font-bold ${question.type === 'multi' ? 'rounded-md' : 'rounded-full'} ${badge[st]}`}
                    >
                      {st === 'correct' ? <Check size={14} /> : st === 'wrong' ? <X size={14} /> : OPTION_KEYS[i]}
                    </span>
                    <span className="flex-1 text-slate-800 dark:text-slate-200">
                      {opt}
                      {revealed && question.optionNotes?.[i] && (
                        <span className="mt-1 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">{question.optionNotes[i]}</span>
                      )}
                    </span>
                    {st === 'missed' && <span className="shrink-0 text-xs font-semibold text-amber-600 dark:text-amber-400">missed</span>}
                    <span className="kbd hidden shrink-0 sm:inline">{i + 1}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
        {question.scene && (
          <div className="min-w-0">
            <TrafficSceneRenderer scene={question.scene} revealed={revealed} />
          </div>
        )}
      </div>

      {revealed && (
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-cockpit-line dark:bg-cockpit-raised/50">
          <div className="flex items-start gap-3">
            <Lightbulb size={18} className="mt-0.5 shrink-0 text-amber-500" />
            <div>
              <p className="label-caps">{question.rule}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{question.explanation}</p>
            </div>
          </div>
        </div>
      )}
    </article>
  )
}
