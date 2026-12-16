import { GLOSSARY, type GlossaryEntry } from '../content'

export type Segment = { text: string; entry?: GlossaryEntry }

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// longest terms first so "priority road" wins over "road"
const TERMS = GLOSSARY.flatMap((g) => [g.en, ...(g.aliases ?? [])].map((t) => ({ t, g }))).sort((a, b) => b.t.length - a.t.length)
const BY_TERM = new Map(TERMS.map(({ t, g }) => [t.toLowerCase(), g]))
const PATTERN = new RegExp(`\\b(${TERMS.map(({ t }) => escape(t)).join('|')})\\b`, 'gi')

/**
 * Splits text into plain and glossary-linked segments. Each entry is linked only on its
 * first occurrence so a paragraph is not covered in underlines.
 */
export function linkTerms(text: string): Segment[] {
  const out: Segment[] = []
  const seen = new Set<string>()
  let last = 0
  for (const m of text.matchAll(PATTERN)) {
    const entry = BY_TERM.get(m[0].toLowerCase())
    if (!entry || seen.has(entry.id) || m.index === undefined) continue
    seen.add(entry.id)
    if (m.index > last) out.push({ text: text.slice(last, m.index) })
    out.push({ text: m[0], entry })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
}
