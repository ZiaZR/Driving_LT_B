import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { GLOSSARY, QUESTION_BY_ID, REFERENCE, SIGN_CATALOG, type GlossaryEntry, type ReferenceItem } from '../content'
import { SpeakButton } from '../components/GlossaryText'
import { DashLight, RoadSign } from '../components/TrafficSceneRenderer'
import { DASH_COLORS } from '../components/dashColors'
import { Sheet } from '../components/Sheet'
import { SearchEmptyArt } from '../components/Illustrations'

const TABS = [
  ['all', 'All'],
  ['sign', 'Signs'],
  ['dash', 'Dashboard'],
  ['glossary', 'Terms'],
] as const

const GROUP_LABEL: Record<string, string> = {
  warning: 'Danger warning',
  priority: 'Priority',
  prohibitory: 'Prohibitory',
  mandatory: 'Mandatory (directional)',
  information: 'Information and special regulation',
  panel: 'Additional panels',
}

/** Official KET Annex 1 signs first, then extra reference items and dashboard lights. */
const ALL_ITEMS: ReferenceItem[] = [
  ...SIGN_CATALOG.map(
    (s): ReferenceItem => ({
      id: `n${s.no}`,
      kind: 'sign',
      render: `n${s.no}`,
      group: GROUP_LABEL[s.group],
      name: `${s.name} (No ${s.no})`,
      description: s.meaning,
      tags: [s.no, s.group],
    }),
  ),
  ...REFERENCE,
]

export default function Encyclopedia({ termHints, onTermHints, onPractise }: { termHints: boolean; onTermHints: (v: boolean) => void; onPractise?: (ids: string[]) => void }) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'all' | 'sign' | 'dash' | 'glossary'>('all')
  const [open, setOpen] = useState<ReferenceItem | null>(null)

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ALL_ITEMS.filter((it) => {
      if (tab === 'glossary' || (tab !== 'all' && it.kind !== tab)) return false
      if (!q) return true
      return [it.name, it.group, it.description, ...(it.tags || [])].join(' ').toLowerCase().includes(q)
    })
  }, [query, tab])

  const groups = useMemo(() => {
    const m = new Map<string, ReferenceItem[]>()
    for (const it of items) {
      const key = `${it.kind === 'sign' ? 'Signs' : 'Dashboard'} · ${it.group}`
      if (!m.has(key)) m.set(key, [])
      m.get(key)!.push(it)
    }
    return [...m.entries()]
  }, [items])

  // Similar = same group, closest sign numbers first (e.g. 333 → 332, 334, 335).
  const num = (it: ReferenceItem) => (it.render.startsWith('n') ? Number(it.render.slice(1)) : NaN)
  const related = open
    ? ALL_ITEMS.filter((it) => it.kind === open.kind && it.group === open.group && it.id !== open.id)
        .sort((a, b) => (Number.isNaN(num(open)) ? 0 : Math.abs(num(a) - num(open)) - Math.abs(num(b) - num(open))))
        .slice(0, 4)
    : []
  const practiceId = open?.kind === 'sign' && open.render.startsWith('n') ? `S3-${open.render.slice(1)}` : null
  const canPractise = !!practiceId && !!QUESTION_BY_ID[practiceId] && !!onPractise

  return (
    <div className="space-y-6">
      {/* search and filters stay in reach while scrolling */}
      <div className="sticky top-14 z-20 -mx-4 space-y-3 bg-app/95 px-4 pb-3 pt-1 backdrop-blur dark:bg-cockpit-bg/95">
        <label className="relative block">
          <span className="sr-only">Search signs, lights and terms</span>
          <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: priority, parking, oil…"
            className="min-h-[48px] w-full rounded-md border border-slate-200 bg-white pl-12 pr-12 text-body text-slate-900 shadow-e1 placeholder:text-slate-400 focus:border-brand-green focus:outline-none dark:border-cockpit-line dark:bg-cockpit-surface dark:text-white"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-cockpit-raised" aria-label="Clear search">
              <X size={20} />
            </button>
          )}
        </label>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="tablist">
          {TABS.map(([k, l]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={`chip-tap ${tab === k ? 'border-brand-green bg-brand-green text-white dark:border-brand-greenBright dark:bg-brand-greenBright dark:text-[#04150d]' : 'border-slate-200 bg-white text-slate-600 dark:border-cockpit-line dark:bg-cockpit-surface dark:text-slate-300'}`}
            >
              {l}
            </button>
          ))}
        </div>
        {tab !== 'glossary' && groups.length > 1 && (
          <div className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4" aria-label="Jump to group">
            {groups.map(([title]) => (
              <a key={title} href={`#${slug(title)}`} className="chip-tap border-slate-200 bg-white text-slate-600 dark:border-cockpit-line dark:bg-cockpit-surface dark:text-slate-300">
                {shortGroup(title)}
              </a>
            ))}
          </div>
        )}
      </div>

      {tab === 'glossary' && <Glossary query={query} termHints={termHints} onTermHints={onTermHints} />}

      {tab !== 'glossary' && groups.length === 0 && (
        <div className="card flex flex-col items-center p-8 text-center">
          <SearchEmptyArt />
          <p className="mt-3 text-title3 font-bold">No matches for “{query}”</p>
          <p className="mt-1 text-callout text-slate-500 dark:text-slate-400">Try a sign number (e.g. 332) or a word like “parking”.</p>
          <button type="button" onClick={() => setQuery('')} className="btn-ghost mt-4">
            Clear search
          </button>
        </div>
      )}

      {groups.map(([title, list]) => (
        <section key={title} id={slug(title)} className="scroll-mt-56">
          <h2 className="mb-3 text-title3 font-black">{title.replace('Signs · ', '').replace('Dashboard · ', 'Dashboard: ')}</h2>
          <ul className="stagger grid grid-cols-3 gap-2 sm:grid-cols-4">
            {list.map((it) => (
              <li key={it.id}>
                <button type="button" onClick={() => setOpen(it)} className="card flex h-full w-full flex-col items-center gap-2 px-1.5 pb-3 pt-3 text-center transition active:scale-[0.97]">
                  <span className={`flex h-[72px] w-[72px] items-center justify-center rounded-md ${it.kind === 'sign' ? '' : 'bg-[#05070c]'}`}>
                    {it.kind === 'sign' ? <RoadSign type={it.render} size={64} title={it.name} /> : <DashLight type={it.render} size={68} />}
                  </span>
                  <span className="line-clamp-3 text-caption font-bold leading-tight">{shortName(it.name)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Sheet open={!!open} onClose={() => setOpen(null)} label={open?.name}>
        {open && (
          <div>
            <div className={`mx-auto flex h-44 w-44 items-center justify-center rounded-2xl ${open.kind === 'sign' ? 'bg-slate-50 dark:bg-cockpit-surface' : 'bg-[#05070c]'}`}>
              {open.kind === 'sign' ? <RoadSign type={open.render} size={150} title={open.name} /> : <DashLight type={open.render} size={150} />}
            </div>
            <p className="mt-5 text-caption font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{open.group}</p>
            <h2 className="mt-1 text-title2 font-extrabold leading-snug">{open.name}</h2>
            {open.kind === 'dash' && (
              <span className="mt-2 inline-flex items-center gap-1.5 text-caption font-semibold text-slate-500 dark:text-slate-400">
                <span className="h-3 w-3 rounded-full" style={{ background: DASH_COLORS[open.render] }} />
                Colour tells you how urgent it is
              </span>
            )}
            <p className="mt-3 text-body leading-relaxed text-slate-700 dark:text-slate-200">{open.description}</p>
            {open.kind === 'sign' && open.render.startsWith('n') && <p className="mt-2 text-caption font-semibold text-slate-500 dark:text-slate-400">KET Annex 1, sign No {open.render.slice(1)}</p>}
            {canPractise && (
              <button
                type="button"
                className="btn-primary btn-lg mt-5 w-full"
                onClick={() => {
                  setOpen(null)
                  onPractise!([practiceId!])
                }}
              >
                Practise this sign
              </button>
            )}
            {related.length > 0 && (
              <>
                <h3 className="mt-6 text-callout font-bold text-slate-600 dark:text-slate-300">Similar {open.kind === 'sign' ? 'signs' : 'lights'}</h3>
                <ul className="mt-2 grid grid-cols-4 gap-2">
                  {related.map((r) => (
                    <li key={r.id}>
                      <button type="button" onClick={() => setOpen(r)} className="flex w-full flex-col items-center gap-1 rounded-md p-1.5 text-center hover:bg-slate-50 dark:hover:bg-cockpit-surface" aria-label={r.name}>
                        {r.kind === 'sign' ? <RoadSign type={r.render} size={52} title={r.name} /> : <DashLight type={r.render} size={52} />}
                        <span className="line-clamp-2 text-caption font-semibold leading-tight text-slate-600 dark:text-slate-300">{shortName(r.name)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </Sheet>
    </div>
  )
}

function slug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}
/** Short, unique labels for the jump index. */
function shortGroup(title: string): string {
  const map: Record<string, string> = {
    'Signs · Danger warning': 'Warning',
    'Signs · Priority': 'Priority',
    'Signs · Prohibitory': 'Prohibitory',
    'Signs · Mandatory (directional)': 'Mandatory',
    'Signs · Information and special regulation': 'Info & rules',
    'Signs · Information': 'Services',
    'Signs · Additional panels': 'Panels',
    'Dashboard · Red — stop': 'Dash red',
    'Dashboard · Amber — check': 'Dash amber',
    'Dashboard · Information': 'Dash info',
  }
  return map[title] ?? title.replace('Signs · ', '').replace('Dashboard · ', 'Dash ')
}

/** Grid labels drop the "(No 123)" suffix; the number is in the detail sheet. */
function shortName(name: string): string {
  return name.replace(/\s*\(No \d+\)$/, '')
}

function Glossary({ query, termHints, onTermHints }: { query: string; termHints: boolean; onTermHints: (v: boolean) => void }) {
  const q = query.trim().toLowerCase()
  const list = GLOSSARY.filter((g) => !q || [g.en, g.lt, g.ru, ...(g.aliases ?? [])].join(' ').toLowerCase().includes(q))
  const groups = new Map<string, GlossaryEntry[]>()
  for (const g of list) groups.set(g.group, [...(groups.get(g.group) ?? []), g])
  return (
    <div className="space-y-5">
      <label className="card flex min-h-[64px] cursor-pointer items-center gap-3 p-4 text-callout">
        <input type="checkbox" checked={termHints} onChange={(e) => onTermHints(e.target.checked)} className="h-5 w-5 accent-[#0A7D4F]" />
        <span>
          <span className="font-semibold text-slate-900 dark:text-white">Show term hints in questions</span>
          <span className="block text-caption text-slate-500 dark:text-slate-400">Key terms get a dotted underline; hover or tap to see the Lithuanian and Russian words you will meet on signs and from instructors.</span>
        </span>
      </label>
      {list.length === 0 && <p className="card p-8 text-center text-callout text-slate-500 dark:text-slate-400">No terms match “{query}”.</p>}
      {[...groups.entries()].map(([group, entries]) => (
        <section key={group}>
          <h2 className="label-caps mb-2">{group}</h2>
          <div className="card overflow-hidden">
            <table className="w-full text-left text-callout">
              <thead className="hidden bg-slate-50 text-micro uppercase tracking-wider text-slate-500 sm:table-header-group dark:bg-cockpit-raised/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2 font-semibold">English</th>
                  <th className="px-4 py-2 font-semibold">Lietuviškai</th>
                  <th className="px-4 py-2 font-semibold">По-русски</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-cockpit-line">
                {entries.map((g) => (
                  <tr key={g.id} className="grid grid-cols-1 gap-0.5 px-4 py-2.5 sm:table-row sm:p-0">
                    <td className="font-semibold text-slate-900 sm:px-4 sm:py-2.5 dark:text-white">
                      {g.en}
                      {g.note && <span className="block text-caption font-normal text-slate-500 dark:text-slate-400">{g.note}</span>}
                    </td>
                    <td className="text-slate-700 sm:px-4 sm:py-2.5 dark:text-slate-300">
                      <span className="mr-1 font-mono text-micro font-bold text-slate-400 sm:hidden">LT</span>
                      {g.lt} <SpeakButton text={g.lt} lang="lt" />
                    </td>
                    <td className="text-slate-700 sm:px-4 sm:py-2.5 dark:text-slate-300">
                      <span className="mr-1 font-mono text-micro font-bold text-slate-400 sm:hidden">RU</span>
                      {g.ru} <SpeakButton text={g.ru} lang="ru" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <p className="text-caption text-slate-500 dark:text-slate-400">Translations are study aids. The legally binding wording is the Lithuanian text of the KET.</p>
    </div>
  )
}
