/**
 * Merge a batch of new questions (a JSON array written by a content writer) into the question bank.
 *
 *   node scripts/merge-batch.mjs <batch.json> [--write]
 *
 * Without --write it only reports. Checks every question for the quality gates the content audit set:
 * unique ids, valid answer indexes, no giveaway answer lengths, house vocabulary, KET reference format,
 * and near-duplicate stems against the existing bank. Accepted questions are appended to
 * src/content/questions/<category>-more.json (one file per category), which content/index.ts loads.
 * Full schema validation then runs in `npm test`.
 */
import fs from 'node:fs'
import path from 'node:path'

import { fileURLToPath } from 'node:url'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const QDIR = path.join(ROOT, 'src/content/questions')
const [file, flag] = process.argv.slice(2)
if (!file) {
  console.error('usage: node scripts/merge-batch.mjs <batch.json> [--write]')
  process.exit(1)
}
const write = flag === '--write'
const batch = JSON.parse(fs.readFileSync(file, 'utf8'))

const existing = []
for (const f of fs.readdirSync(QDIR)) existing.push(...JSON.parse(fs.readFileSync(path.join(QDIR, f), 'utf8')))
const ids = new Set(existing.map((q) => q.id))
const norm = (s) => s.toLowerCase().replace(/select all that apply\.?/, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim()
const stems = new Map(existing.map((q) => [norm(q.question), q.id]))

const KETREF = /^(Annex \d+ (No |point )?)?\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*(\.\d+)*( ?[,–] ?(Annex \d+ (No |point )?)?\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*(\.\d+)*)*$/
const median = (a) => {
  const s = [...a].sort((x, y) => x - y)
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
}

const accepted = []
const rejected = []
for (const q of batch) {
  const why = []
  if (!/^[A-Z]\d-\d{2,3}$/.test(q.id ?? '')) why.push('bad id')
  if (ids.has(q.id)) why.push('id already used')
  if (!q.ketRef && !q.source) why.push('no ketRef or source')
  if (q.ketRef && !KETREF.test(q.ketRef)) why.push(`bad ketRef "${q.ketRef}"`)
  const text = JSON.stringify(q).toLowerCase()
  if (/\btrams?\b/.test(text)) why.push('mentions trams')
  if (/\bstanding\b/.test(text.replace(/is standing at the edge/g, ''))) why.push('uses "standing"')
  if (stems.has(norm(q.question ?? ''))) why.push(`duplicate of ${stems.get(norm(q.question))}`)
  if (q.type === 'single' || q.type === 'multi') {
    const n = q.options?.length ?? 0
    if (n < 3) why.push('fewer than 3 options')
    if (!Array.isArray(q.correct) || q.correct.some((i) => i < 0 || i >= n)) why.push('correct index out of range')
    if (q.type === 'single' && q.correct?.length !== 1) why.push('single needs exactly 1 correct')
    if (q.type === 'multi' && (q.correct?.length ?? 0) < 2) why.push('multi needs 2+ correct')
    if (q.type === 'single') {
      const right = q.options[q.correct[0]]?.length ?? 0
      const wrong = q.options.filter((_, i) => i !== q.correct[0]).map((o) => o.length)
      if (wrong.length && right > 1.3 * median(wrong) && right - median(wrong) > 12) why.push(`giveaway length (${right} vs median ${median(wrong)})`)
    }
  }
  if (why.length) rejected.push({ id: q.id, why })
  else {
    accepted.push(q)
    ids.add(q.id)
    stems.set(norm(q.question), q.id)
  }
}

console.log(`${path.basename(file)}: ${batch.length} questions, ${accepted.length} accepted, ${rejected.length} rejected`)
for (const r of rejected) console.log(`  ✗ ${r.id}: ${r.why.join('; ')}`)

if (write && accepted.length) {
  const byCat = new Map()
  for (const q of accepted) byCat.set(q.category, [...(byCat.get(q.category) ?? []), q])
  for (const [cat, list] of byCat) {
    const p = path.join(QDIR, `${cat}-more.json`)
    const cur = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : []
    fs.writeFileSync(p, JSON.stringify([...cur, ...list], null, 2).replace(/\n/g, '\r\n') + '\r\n')
    console.log(`  → ${list.length} added to ${path.relative(ROOT, p)}`)
  }
}
