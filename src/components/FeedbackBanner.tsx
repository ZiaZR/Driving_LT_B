import { useState, type ReactNode } from 'react'
import { ArrowRight, ChevronDown, CircleCheck, CircleDot, CircleX } from 'lucide-react'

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
  partial = false,
}: {
  correct: boolean
  /** Partly right (e.g. 2 of 3 in a multi-select): shown in yellow, as progress rather than failure. */
  partial?: boolean
  title: string
  detail?: ReactNode
  why?: ReactNode
  onContinue: () => void
  continueLabel?: string
}) {
  const [open, setOpen] = useState(false)
  const tone = correct ? 'good' : partial ? 'part' : 'bad'
  const panel = { good: 'border-brand-green bg-[#EAF6EF] dark:border-brand-greenBright dark:bg-[#11261C]', part: 'border-brand-yellow bg-[#FFF8E1] dark:border-amber-400 dark:bg-[#2A2210]', bad: 'border-brand-red bg-[#FDF0F0] dark:border-rose-400 dark:bg-[#2A1517]' }[tone]
  const badge = { good: 'bg-brand-green text-white dark:bg-brand-greenBright dark:text-[#04150d]', part: 'bg-brand-yellow text-amber-950', bad: 'bg-brand-red text-white' }[tone]
  const heading = { good: 'text-brand-green dark:text-brand-greenBright', part: 'text-amber-700 dark:text-amber-300', bad: 'text-brand-red dark:text-rose-300' }[tone]
  // The whole banner states the verdict, the Continue button included.
  const button = {
    good: 'btn-primary',
    part: 'btn bg-brand-yellow text-amber-950 shadow-[0_4px_0_#B7860B] active:translate-y-[2px] active:shadow-[0_2px_0_#B7860B]',
    bad: 'btn bg-gradient-to-b from-[#D9363C] to-brand-red text-white shadow-[0_4px_0_#9F1D22] active:translate-y-[2px] active:shadow-[0_2px_0_#9F1D22]',
  }[tone]
  return (
    <div className={`animate-banner-up fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t-4 pb-safe shadow-e3 ${panel}`} role="status">
      <div className="mx-auto max-w-xl px-5 pt-4">
        <div className="flex items-center gap-3">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${badge}`}>
            {tone === 'good' ? <CircleCheck size={26} className="animate-check-pop" /> : tone === 'part' ? <CircleDot size={26} /> : <CircleX size={26} />}
          </span>
          <p className={`flex-1 text-title2 font-black ${heading}`}>{title}</p>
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
        <button type="button" onClick={onContinue} className={`${button} btn-lg my-4 w-full`} autoFocus>
          {continueLabel} <ArrowRight size={20} />
        </button>
      </div>
    </div>
  )
}
