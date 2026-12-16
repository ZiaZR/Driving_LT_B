import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { GLOSSARY, REFERENCE, SIGN_CATALOG, type GlossaryEntry, type ReferenceItem } from '../content'
import { SpeakButton } from '../components/GlossaryText'
import { DashLight, RoadSign } from '../components/TrafficSceneRenderer'
import { DASH_COLORS } from '../components/dashColors'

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

export default function Encyclopedia({ termHints, onTermHints }: { termHints: boolean; onTermHints: (v: boolean) => void }) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'all' | 'sign' | 'dash' | 'glossary'>('all')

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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <p className="text-[0.95rem] text-slate-600 dark:text-slate-300">{tab === 'glossary' ? 'Key traffic terms in English, Lithuanian and Russian.' : 'Every sign shown with its official KET number.'}</p>
        </div>
        <div className="ml-auto flex w-full flex-wrap gap-2 sm:w-auto">
          <label className="relative flex-1 sm:w-72 sm:flex-none">
            <span className="sr-only">Search</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search: priority, oil, winter…"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 dark:border-cockpit-line dark:bg-cockpit-surface dark:text-white"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </label>
          <div className="flex gap-1 rounded-lg border border-slate-200 p-0.5 dark:border-cockpit-line">
            {TABS.map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${tab === k ? 'bg-slate-200 text-slate-900 dark:bg-cockpit-raised dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'glossary' && <Glossary query={query} termHints={termHints} onTermHints={onTermHints} />}

      {tab !== 'glossary' && groups.length === 0 && <p className="card p-8 text-center text-sm text-slate-500 dark:text-slate-400">No matches for “{query}”.</p>}

      {groups.map(([title, list]) => (
        <section key={title}>
          <h2 className="mb-3 text-[1rem] font-bold">{title.replace('Signs · ', '').replace('Dashboard · ', 'Dashboard: ')}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {list.map((it) => (
              <li key={it.id} className="card flex flex-col items-center p-4 text-center">
                <div className={`flex h-24 w-24 items-center justify-center rounded-2xl ${it.kind === 'sign' ? 'bg-slate-50 dark:bg-cockpit-raised' : 'bg-[#05070c]'}`}>
                  {it.kind === 'sign' ? <RoadSign type={it.render} size={76} title={it.name} /> : <DashLight type={it.render} size={80} />}
                </div>
                <p className="mt-3 text-[0.95rem] font-bold leading-snug">{it.name}</p>
                {it.kind === 'dash' && (
                  <span className="mt-1 inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-slate-500 dark:text-slate-400">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: DASH_COLORS[it.render] }} />
                    {it.group}
                  </span>
                )}
                <p className="mt-1.5 text-[0.85rem] leading-snug text-slate-600 dark:text-slate-400">{it.description}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function Glossary({ query, termHints, onTermHints }: { query: string; termHints: boolean; onTermHints: (v: boolean) => void }) {
  const q = query.trim().toLowerCase()
  const list = GLOSSARY.filter((g) => !q || [g.en, g.lt, g.ru, ...(g.aliases ?? [])].join(' ').toLowerCase().includes(q))
  const groups = new Map<string, GlossaryEntry[]>()
  for (const g of list) groups.set(g.group, [...(groups.get(g.group) ?? []), g])
  return (
    <div className="space-y-5">
      <label className="card flex cursor-pointer items-center gap-3 p-4 text-sm">
        <input type="checkbox" checked={termHints} onChange={(e) => onTermHints(e.target.checked)} className="h-4 w-4 accent-sky-500" />
        <span>
          <span className="font-semibold text-slate-900 dark:text-white">Show term hints in questions</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">Key terms get a dotted underline; hover or tap to see the Lithuanian and Russian words you will meet on signs and from instructors.</span>
        </span>
      </label>
      {list.length === 0 && <p className="card p-8 text-center text-sm text-slate-500 dark:text-slate-400">No terms match “{query}”.</p>}
      {[...groups.entries()].map(([group, entries]) => (
        <section key={group}>
          <h2 className="label-caps mb-2">{group}</h2>
          <div className="card overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="hidden bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 sm:table-header-group dark:bg-cockpit-raised/60 dark:text-slate-400">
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
                      {g.note && <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">{g.note}</span>}
                    </td>
                    <td className="text-slate-700 sm:px-4 sm:py-2.5 dark:text-slate-300">
                      <span className="mr-1 font-mono text-[10px] font-bold text-slate-400 sm:hidden">LT</span>
                      {g.lt} <SpeakButton text={g.lt} lang="lt" />
                    </td>
                    <td className="text-slate-700 sm:px-4 sm:py-2.5 dark:text-slate-300">
                      <span className="mr-1 font-mono text-[10px] font-bold text-slate-400 sm:hidden">RU</span>
                      {g.ru} <SpeakButton text={g.ru} lang="ru" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <p className="text-xs text-slate-500 dark:text-slate-400">Translations are study aids. The legally binding wording is the Lithuanian text of the KET.</p>
    </div>
  )
}
