import { catalogSignSchema, flashcardSchema, glossarySchema, questionSchema, referenceSchema } from './schema'
import { CATEGORIES, CHOICE_QUESTIONS, FLASHCARD_DECKS, FLASHCARDS, GLOSSARY, QUESTIONS, REFERENCE, SIGN_CATALOG } from './index'

/** Returns a list of human-readable problems; empty means the content is valid. */
export function validateContent(): string[] {
  const problems: string[] = []
  const report = (where: string, issues: { path: PropertyKey[]; message: string }[]) => {
    for (const i of issues) problems.push(`${where} ${i.path.map(String).join('.')}: ${i.message}`)
  }

  const ids = new Set<string>()
  for (const q of QUESTIONS) {
    const r = questionSchema.safeParse(q)
    if (!r.success) report(`question ${q.id ?? '?'}`, r.error.issues)
    if (ids.has(q.id)) problems.push(`question ${q.id}: duplicate id`)
    ids.add(q.id)
  }
  for (const c of CATEGORIES) {
    const n = CHOICE_QUESTIONS.filter((q) => q.category === c.id).length
    if (n < c.weight) problems.push(`category ${c.id}: has ${n} choice questions but the exam draws ${c.weight}`)
  }

  const cardIds = new Set<string>()
  for (const f of FLASHCARDS) {
    const r = flashcardSchema.safeParse(f)
    if (!r.success) report(`flashcard ${f.id ?? '?'}`, r.error.issues)
    if (!(FLASHCARD_DECKS as readonly string[]).includes(f.deck)) problems.push(`flashcard ${f.id}: unknown deck "${f.deck}"`)
    if (cardIds.has(f.id)) problems.push(`flashcard ${f.id}: duplicate id`)
    cardIds.add(f.id)
  }

  const refIds = new Set<string>()
  for (const it of REFERENCE) {
    const r = referenceSchema.safeParse(it)
    if (!r.success) report(`reference ${it.id ?? '?'}`, r.error.issues)
    if (refIds.has(it.id)) problems.push(`reference ${it.id}: duplicate id`)
    refIds.add(it.id)
  }
  const signNos = new Set<string>()
  for (const s of SIGN_CATALOG) {
    const r = catalogSignSchema.safeParse(s)
    if (!r.success) report(`sign ${s.no ?? '?'}`, r.error.issues)
    if (signNos.has(s.no)) problems.push(`sign ${s.no}: duplicate`)
    signNos.add(s.no)
  }

  const terms = new Map<string, string>()
  for (const g of GLOSSARY) {
    const r = glossarySchema.safeParse(g)
    if (!r.success) report(`glossary ${g.id ?? '?'}`, r.error.issues)
    for (const t of [g.en, ...(g.aliases ?? [])]) {
      const k = t.toLowerCase()
      if (terms.has(k)) problems.push(`glossary ${g.id}: term "${t}" already used by ${terms.get(k)}`)
      terms.set(k, g.id)
    }
  }
  return problems
}
