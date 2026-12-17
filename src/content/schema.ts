/**
 * Content schema — the single source of truth for every content file in src/content.
 *
 * Types are inferred from these schemas and imported with `import type`, so zod is
 * not shipped in the production bundle. Validation runs in tests (`npm test`) and
 * in the dev server (see content/index.ts).
 */
import { z } from 'zod'

export const APPROACHES = ['N', 'E', 'S', 'W'] as const
export const MOVES = ['straight', 'left', 'right', 'stop'] as const

export const SIGN_TYPES = [
  'priority',
  'priority-end',
  'giveway',
  'stop',
  'crossroads',
  'noentry',
  'no-overtaking',
  'no-stopping',
  'no-parking',
  'roundabout',
  'motorway',
  'builtup',
  'builtup-end',
  'ped-crossing',
  'residential',
  'children',
  'novice',
  'studs',
] as const

export const DASH_TYPES = [
  'oil',
  'battery',
  'coolant',
  'brake',
  'airbag',
  'seatbelt',
  'engine',
  'abs',
  'esp',
  'tpms',
  'glow',
  'fuel',
  'rearfog',
  'dipped',
  'frontfog',
  'highbeam',
] as const

export const CONTROLLER_POSES = ['arms-side', 'arm-forward', 'arm-up'] as const

/** Road markings from KET Annex 3 that the marking scene can draw. */
export const MARKING_KINDS = [
  'solid', 'double-solid', 'dashed', 'approach', 'solid-dashed', 'yellow-solid', 'yellow-dashed', 'zigzag',
  'stop-line', 'give-way-line', 'zebra', 'controlled-crossing', 'cycle-crossing', 'hatched', 'box', 'bus-lane', 'speed-bump',
] as const

const approach = z.enum(APPROACHES)
export const signTypeSchema = z.union([
  z.enum(SIGN_TYPES),
  z.string().regex(/^speed-\d{2,3}$/, 'speed sign must look like speed-50'),
  /** Official KET Annex 1 sign drawn by LtSigns, e.g. n325 */
  z.string().regex(/^n\d{3}$/, 'KET sign must look like n325'),
])
export const dashTypeSchema = z.enum(DASH_TYPES)

const vehicleSchema = z.strictObject({
  label: z.string().min(1).max(2),
  from: approach,
  move: z.enum(MOVES).optional(),
  you: z.boolean().optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  offset: z.number().optional(),
  emergency: z.boolean().optional(),
})

export const sceneSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('junction'),
    vehicles: z.array(vehicleSchema).optional(),
    signs: z.partialRecord(approach, signTypeSchema).optional(),
    main: z.array(approach).length(2).optional(),
    arms: z.array(approach).min(2).optional(),
    pedestrians: z.array(z.strictObject({ x: z.number(), y: z.number() })).optional(),
  }),
  z.strictObject({
    type: z.literal('roundabout'),
    vehicles: z.array(vehicleSchema).optional(),
    ring: z.array(z.strictObject({ label: z.string(), angle: z.number(), color: z.string().optional() })).optional(),
  }),
  z.strictObject({ type: z.literal('crossing'), hidden: z.boolean().optional() }),
  z.strictObject({ type: z.literal('corridor'), lanes: z.number().int().min(2).max(4).optional(), highlight: z.number().int().optional() }),
  z.strictObject({ type: z.literal('sign'), signs: z.array(signTypeSchema).min(1) }),
  z.strictObject({ type: z.literal('controller'), pose: z.enum(CONTROLLER_POSES), view: z.enum(['left', 'front']).optional() }),
  z.strictObject({ type: z.literal('dashboard'), lights: z.array(dashTypeSchema).min(1) }),
  z.strictObject({
    type: z.literal('view'),
    time: z.enum(['day', 'night', 'fog', 'snow']).optional(),
    area: z.enum(['town', 'rural', 'motorway']).optional(),
    centre: z.enum(['solid', 'dashed', 'double', 'none']).optional(),
    lanes: z.union([z.literal(1), z.literal(2)]).optional(),
    signs: z.array(z.strictObject({ sign: signTypeSchema, z: z.number().min(0).max(120), side: z.enum(['right', 'left']).optional() })).optional(),
    light: z
      .strictObject({ state: z.enum(['red', 'yellow', 'green', 'red-yellow', 'flashing-yellow', 'off']), z: z.number(), arrowPlate: z.boolean().optional() })
      .optional(),
    actors: z
      .array(
        z.strictObject({
          kind: z.enum(['car', 'car-oncoming', 'bus', 'school-bus', 'truck', 'tractor', 'pedestrian', 'child', 'cyclist', 'ball', 'ambulance']),
          u: z.number().min(-1.6).max(1.6),
          z: z.number().min(0).max(120),
          brake: z.boolean().optional(),
          indicate: z.enum(['left', 'right', 'hazard']).optional(),
          label: z.string().max(2).optional(),
        }),
      )
      .optional(),
    crossing: z.strictObject({ z: z.number() }).optional(),
    rails: z.strictObject({ z: z.number(), flashing: z.boolean().optional(), barrier: z.enum(['up', 'down', 'none']).optional() }).optional(),
    stopLine: z.strictObject({ z: z.number() }).optional(),
    box: z.strictObject({ z: z.number() }).optional(),
    parked: z.boolean().optional(),
    mirror: z.enum(['ambulance', 'car', 'empty']).optional(),
  }),
  z.strictObject({
    type: z.literal('marking'),
    kind: z.enum(MARKING_KINDS),
    /** For solid-dashed: which line is next to your lane. */
    nearLine: z.enum(['solid', 'dashed']).optional(),
  }),
])

const questionBase = {
  /** Stable id, e.g. "P4-03". Never reuse or renumber: learner progress is keyed on it. */
  id: z.string().regex(/^[A-Z]\d-\d{2,3}$/, 'id must look like P4-03'),
  category: z.number().int().min(1).max(9),
  question: z.string().min(10),
  explanation: z.string().min(20),
  /** Short rule label shown above the explanation. */
  rule: z.string().min(3),
  /** Trap tags for targeted drills, e.g. "novice", "level-crossing". */
  tags: z.array(z.string().regex(/^[a-z0-9-]+$/)).optional(),
  /** Paragraph(s) of the official KET (consolidated version from 1 January 2026), e.g. "131.2". */
  ketRef: z
    .string()
    .regex(/^(Annex \d+ (No |point )?)?\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*(\.\d+)*( ?[,–] ?(Annex \d+ (No |point )?)?\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*(\.\d+)*)*$/, 'ketRef must look like 131.2, 66¹⁰, 181¹.3, Annex 1 No 325, Annex 1 point 5 or 140.6, Annex 1 No 325')
    .optional(),
  /** For facts that are not in the KET (other laws, driving technique): where they come from. */
  source: z.string().optional(),
}

/** Single choice or multi-select (all correct options required). Used in mock exams. */
export const choiceQuestionSchema = z
  .strictObject({
    ...questionBase,
    type: z.enum(['single', 'multi']),
    options: z.array(z.string().min(1)).min(2).max(6),
    /** Indexes into `options`. */
    correct: z.array(z.number().int().min(0)).min(1),
    scene: sceneSchema.optional(),
    /** Optional per-option notes explaining why each option is right or wrong. */
    optionNotes: z.array(z.string()).optional(),
  })
  .superRefine((q, ctx) => {
    const bad = q.correct.filter((i) => i >= q.options.length)
    if (bad.length) ctx.addIssue({ code: 'custom', message: `correct index ${bad.join(',')} out of range`, path: ['correct'] })
    if (new Set(q.correct).size !== q.correct.length) ctx.addIssue({ code: 'custom', message: 'duplicate correct index', path: ['correct'] })
    if (q.type === 'single' && q.correct.length !== 1) ctx.addIssue({ code: 'custom', message: 'single-choice needs exactly 1 correct option', path: ['correct'] })
    if (q.type === 'multi' && q.correct.length < 2) ctx.addIssue({ code: 'custom', message: 'multi-select needs at least 2 correct options', path: ['correct'] })
    if (q.optionNotes && q.optionNotes.length !== q.options.length)
      ctx.addIssue({ code: 'custom', message: 'optionNotes must have one note per option', path: ['optionNotes'] })
    if (new Set(q.options).size !== q.options.length) ctx.addIssue({ code: 'custom', message: 'duplicate option text', path: ['options'] })
  })

/** Type in a number, e.g. a distance or a limit. Practice only — not used in mock exams. */
export const numericQuestionSchema = z.strictObject({
  ...questionBase,
  type: z.literal('numeric'),
  answer: z.number(),
  unit: z.string(),
  /** Accepted absolute difference from `answer` (default 0). */
  tolerance: z.number().min(0).optional(),
  scene: sceneSchema.optional(),
})

/** Tap the vehicles in the order they pass. Practice only — not used in mock exams. */
export const orderQuestionSchema = z
  .strictObject({
    ...questionBase,
    type: z.literal('order'),
    scene: sceneSchema.refine((s) => s.type === 'junction', 'order questions need a junction scene'),
    /** Passing stages; vehicles in the same stage may go in either order. */
    answer: z.array(z.array(z.string().min(1)).min(1)).min(2),
  })
  .superRefine((q, ctx) => {
    const labels = q.scene.type === 'junction' ? (q.scene.vehicles ?? []).map((v) => v.label) : []
    const flat = q.answer.flat()
    if (flat.length !== labels.length || !labels.every((l) => flat.includes(l)))
      ctx.addIssue({ code: 'custom', message: 'answer must list every vehicle exactly once', path: ['answer'] })
  })

export const questionSchema = z.union([choiceQuestionSchema, numericQuestionSchema, orderQuestionSchema])

export const flashcardSchema = z.strictObject({
  id: z.string().regex(/^F-\d{2,3}$/),
  deck: z.string(),
  front: z.string().min(3),
  back: z.string().min(1),
  detail: z.string().optional(),
})

export const referenceSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    id: z.string(),
    kind: z.literal('sign'),
    render: signTypeSchema,
    group: z.string(),
    name: z.string(),
    description: z.string(),
    tags: z.array(z.string()),
  }),
  z.strictObject({
    id: z.string(),
    kind: z.literal('dash'),
    render: dashTypeSchema,
    group: z.string(),
    name: z.string(),
    description: z.string(),
    tags: z.array(z.string()),
  }),
])

export const glossarySchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  en: z.string().min(2),
  lt: z.string().min(2),
  ru: z.string().min(2),
  group: z.string(),
  /** Other English forms that should also link to this entry in question text. */
  aliases: z.array(z.string()).optional(),
  note: z.string().optional(),
})

export type GlossaryEntry = z.infer<typeof glossarySchema>

/** A sign from KET Annex 1 that the app can draw (components/LtSigns.tsx). */
export const catalogSignSchema = z.strictObject({
  no: z.string().regex(/^\d{3}$/),
  group: z.enum(['warning', 'priority', 'prohibitory', 'mandatory', 'information', 'panel']),
  name: z.string().min(3),
  meaning: z.string().min(10),
})
export type CatalogSign = z.infer<typeof catalogSignSchema>
export type Approach = (typeof APPROACHES)[number]
export type Move = (typeof MOVES)[number]
export type SignType = (typeof SIGN_TYPES)[number] | `speed-${number}` | `n${number}`
export type DashType = (typeof DASH_TYPES)[number]
export type ControllerPose = (typeof CONTROLLER_POSES)[number]
export type Scene = z.infer<typeof sceneSchema>
export type SceneVehicle = z.infer<typeof vehicleSchema>
export type ChoiceQuestion = z.infer<typeof choiceQuestionSchema>
export type NumericQuestion = z.infer<typeof numericQuestionSchema>
export type OrderQuestion = z.infer<typeof orderQuestionSchema>
export type Question = ChoiceQuestion | NumericQuestion | OrderQuestion
export type Flashcard = z.infer<typeof flashcardSchema>
export type ReferenceItem = z.infer<typeof referenceSchema>
