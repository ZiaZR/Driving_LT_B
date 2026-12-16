import { useState, type ReactNode } from 'react'
import { ArrowRight, ChevronDown, CircleCheck, CircleX } from 'lucide-react'

/**
 * The verdict banner shared by Learn sessions and the trainers: a compact bar pinned to the bottom of the
 * screen with the verdict, an optional line (e.g. the correct answer), an optional "Why" panel and one
 * Continue button that is always in reach.
 */
export default function FeedbackBanner({
  correct,
  title,
  detail,
  why,
  onContinue,
  continueLabel = 'Continue',
}: {
  correct: boolean
  title: string
  detail?: ReactNode
  why?: ReactNode
  onContinue: () => void
  continueLabel?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <div
      className={`animate-banner-up fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t-4 pb-safe shadow-e3 ${
        correct ? 'border-brand-green bg-[#EAF6EF] dark:border-brand-greenBright dark:bg-[#11261C]' : 'border-brand-red bg-[#FDF0F0] dark:border-rose-400 dark:bg-[#2A1517]'
      }`}
      role="status"
    >
      <div className="mx-auto max-w-xl px-5 pt-4">
        <div className="flex items-center gap-3">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${correct ? 'bg-brand-green text-white dark:bg-brand-greenBright dark:text-[#04150d]' : 'bg-brand-red text-white'}`}>
            {correct ? <CircleCheck size={26} className="animate-check-pop" /> : <CircleX size={26} />}
          </span>
          <p className={`flex-1 text-title2 font-black ${correct ? 'text-brand-green dark:text-brand-greenBright' : 'text-brand-red dark:text-rose-300'}`}>{title}</p>
          {why && (
            <button
              type="button"
              onClick={() => setOpen((w) => !w)}
              aria-expanded={open}
              className="flex min-h-[44px] items-center gap-1 rounded-full px-3 text-callout font-bold text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
            >
              Why <ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
        {detail && <div className="mt-2 text-body font-semibold text-ink dark:text-white">{detail}</div>}
        {why && open && <div className="mt-3 max-h-[32vh] overflow-y-auto rounded-lg bg-white/75 p-4 dark:bg-white/5">{why}</div>}
        <button type="button" onClick={onContinue} className="btn-primary btn-lg my-4 w-full" autoFocus>
          {continueLabel} <ArrowRight size={20} />
        </button>
      </div>
    </div>
  )
}
