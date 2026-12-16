import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { REFERENCE, type ReferenceItem } from '../content'
import { DashLight, RoadSign } from '../components/TrafficSceneRenderer'
import { DASH_COLORS } from '../components/dashColors'

const TABS = [
  ['all', 'All'],
  ['sign', 'Road signs'],
  ['dash', 'Dashboard lights'],
] as const

export default function Encyclopedia() {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'all' | 'sign' | 'dash'>('all')

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    return REFERENCE.filter((it) => {
      if (tab !== 'all' && it.kind !== tab) return false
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
          <p className="label-caps">Reference</p>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Lithuanian road signs & dashboard warning lights</h1>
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

      {groups.length === 0 && <p className="card p-8 text-center text-sm text-slate-500 dark:text-slate-400">No matches for “{query}”.</p>}

      {groups.map(([title, list]) => (
        <section key={title}>
          <h2 className="label-caps mb-2">{title}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((it) => (
              <li key={it.id} className="card flex gap-4 p-4">
                <div
                  className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-lg ${it.kind === 'sign' ? 'bg-slate-100 dark:bg-cockpit-bg' : 'bg-[#05070c]'}`}
                >
                  {it.kind === 'sign' ? <RoadSign type={it.render} size={64} title={it.name} /> : <DashLight type={it.render} size={72} />}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold leading-tight text-slate-900 dark:text-white">{it.name}</p>
                  {it.kind === 'dash' && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span className="h-2 w-2 rounded-full" style={{ background: DASH_COLORS[it.render] }} />
                      {it.group}
                    </span>
                  )}
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">{it.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
