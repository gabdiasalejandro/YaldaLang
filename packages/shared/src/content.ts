import { z } from 'zod'
export { PUNCTUATION, isPunctuation } from './tokens'

const text = z.string().trim().min(1)
export const localized = z.object({ es: text })
export const tokenSchema = z.object({ surface: text, reading: text, lemmaId: text })
export const sentenceSchema = z.object({
  tokens: z.array(tokenSchema).min(1),
  translation: localized,
  grammarIds: z.array(text).min(1),
})
export const kanjiSchema = z.object({ symbol: text, reading: text, meaning: localized, hint: localized })
export const wordSource = z.object({
  id: text, surface: text, reading: text, meaning: localized,
  forms: z.array(z.object({ surface: text, reading: text })).optional(),
  examples: z.array(sentenceSchema).min(1).max(2),
})
export const wordSchema = wordSource.extend({ kanji: z.array(kanjiSchema), audio: text.optional() })
export const grammarSchema = z.object({
  id: text, title: localized, minnaLessons: z.array(z.number().int().min(1).max(50)).min(1),
  pattern: text, brief: localized.optional(), casual: localized, formal: localized,
  /** Optional note to recognize rougher anime speech; never required to produce it. */
  anime: localized.optional(),
  examples: z.array(sentenceSchema).min(2),
})
/** Illustration paths are served from the web app's public folder (see docs/design/assets.md). */
const image = (folder: 'characters' | 'scenes' | 'panels' | 'monsters' | 'arcs') =>
  z.string().regex(new RegExp(`^/${folder}/[a-z0-9-]+\\.webp$`))
/** A speaker's face for one line; `neutral` is the character's own portrait. */
export const expressions = ['neutral', 'determined', 'shaken', 'smirk', 'angry', 'calm', 'serious'] as const
export const lineSource = sentenceSchema.extend({
  id: text, speaker: text, register: z.enum(['casual', 'formal']),
  expression: z.enum(expressions).optional(),
  /** Key illustration shown inline at this line, the dramatic peak of a scene. */
  panel: image('panels').optional(),
  /** Hidden-creature illustration shown while this line plays. */
  monster: image('monsters').optional(),
})
const portrait = image('characters')
export const lineSchema = lineSource.extend({ audio: text, portrait })
export const characterSchema = z.object({ id: text, name: text, voice: text, portrait })

/** Where an exercise appears: right after a word card, after the scene, as grammar practice, or after the reading. */
const stage = z.union([z.string().regex(/^word:[a-z0-9-]+$/), z.enum(['scene', 'practice', 'reading'])])
const exerciseBase = { id: text, after: stage, prompt: localized, feedback: localized }
const choiceSchema = z.object({
  ...exerciseBase,
  kind: z.enum(['meaning', 'reading', 'listening', 'cloze', 'comprehension']), wordId: text, lineId: text.optional(),
  options: z.array(localized).min(2), answer: z.number().int().nonnegative(),
})
const buildSchema = z.object({
  ...exerciseBase,
  kind: z.literal('build'), lineId: text, distractors: z.array(text).default([]),
})
const exerciseSchema = z.discriminatedUnion('kind', [choiceSchema, buildSchema])
/**
 * A `lesson` (default) teaches 1–6 cards and one grammar point in a scene of up to 6 lines.
 * An `episode` closes an arc: a 10–15 line listening scene with nothing new. The compiler
 * enforces the per-kind limits.
 */
const comicBlock = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('panel'),
    image: z.union([image('scenes'), image('panels'), image('monsters'), image('characters')]),
    alt: localized,
    fit: z.enum(['wide', 'full']).optional(),
  }),
  z.object({ kind: z.literal('caption'), text: localized }),
  z.object({ kind: z.literal('intro'), wordIds: z.array(text), grammarIds: z.array(text) }),
  z.object({ kind: z.literal('dialogue'), lineIds: z.array(text).min(1) }),
  z.object({ kind: z.literal('exercise'), exerciseId: text }),
])
const comicPage = z.object({ blocks: z.array(comicBlock).min(1) })
export type ComicBlock = z.infer<typeof comicBlock>
export type ComicPage = z.infer<typeof comicPage>

export const lessonKinds = ['lesson', 'episode', 'practice'] as const
export const lessonSource = z.object({
  id: text, title: localized, goal: localized, intro: localized,
  kind: z.enum(lessonKinds).optional(),
  /** Establishing illustration of the scene. */
  scene: image('scenes').optional(),
  pages: z.array(comicPage).min(1).optional(),
  vocab: z.array(text), cards: z.array(text).max(6), grammar: z.array(text),
  story: z.array(lineSource).min(1).max(15), exercises: z.array(exerciseSchema).min(1),
  reading: z.array(sentenceSchema).max(4),
})
export const lessonSchema = lessonSource.extend({
  vocab: z.array(wordSchema), grammar: z.array(grammarSchema), story: z.array(lineSchema),
})
/** Groups lessons into the arcs of the path, in course order. */
export const arcSchema = z.object({ id: text, title: localized, cover: image('arcs'), lessons: z.array(text).min(1) })
export type Arc = z.infer<typeof arcSchema>
export type Lesson = z.infer<typeof lessonSchema>
export type Word = z.infer<typeof wordSchema>
export type Token = z.infer<typeof tokenSchema>
export type Sentence = z.infer<typeof sentenceSchema>
export type Line = z.infer<typeof lineSchema>
export type Exercise = z.infer<typeof exerciseSchema>
export type ChoiceExercise = z.infer<typeof choiceSchema>
export type BuildExercise = z.infer<typeof buildSchema>
