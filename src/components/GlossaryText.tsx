import { useContext, useMemo, useState } from 'react'
import { Volume2 } from 'lucide-react'
import type { GlossaryEntry } from '../content'
import { linkTerms } from '../lib/glossary'
import { speak, voiceFor } from '../lib/speech'
import { TermHintsContext } from './termHints'

export function SpeakButton({ text, lang }: { text: string; lang: 'lt' | 'ru' }) {
  if (!voiceFor(lang)) return null
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        speak(text, lang)
      }}
      className="-m-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:text-brand-green"
      aria-label={`Pronounce ${text}`}
    >
      <Volume2 size={16} />
    </button>
  )
}

function Term({ text, entry }: { text: string; entry: GlossaryEntry }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="relative inline-block" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        onBlur={() => setOpen(false)}
        aria-expanded={open}
        className="-my-2.5 cursor-help py-2.5 underline decoration-brand-green/60 decoration-dotted decoration-2 underline-offset-4 dark:decoration-brand-greenBright/60"
      >
        {text}
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-0 z-50 mb-2 w-64 max-w-[80vw] rounded-md border border-slate-200 bg-white p-3 text-left text-caption font-normal leading-relaxed text-slate-700 shadow-xl dark:border-cockpit-line dark:bg-cockpit-raised dark:text-slate-300"
        >
          <span className="block font-semibold text-slate-900 dark:text-white">{entry.en}</span>
          <span className="mt-1 flex items-center gap-1.5">
            <span className="w-5 font-mono text-micro font-bold text-slate-400">LT</span>
            <span className="flex-1">{entry.lt}</span>
            <SpeakButton text={entry.lt} lang="lt" />
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-5 font-mono text-micro font-bold text-slate-400">RU</span>
            <span className="flex-1">{entry.ru}</span>
            <SpeakButton text={entry.ru} lang="ru" />
          </span>
          {entry.note && <span className="mt-1.5 block text-slate-500 dark:text-slate-400">{entry.note}</span>}
        </span>
      )}
    </span>
  )
}

/** Renders text with glossary terms linked to Lithuanian / Russian hints. */
export default function GlossaryText({ text }: { text: string }) {
  const enabled = useContext(TermHintsContext)
  const segments = useMemo(() => (enabled ? linkTerms(text) : [{ text }]), [text, enabled])
  return (
    <>
      {segments.map((s, i) => (s.entry ? <Term key={i} text={s.text} entry={s.entry} /> : <span key={i}>{s.text}</span>))}
    </>
  )
}
