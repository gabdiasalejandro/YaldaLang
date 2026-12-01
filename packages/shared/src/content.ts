import { z } from 'zod'
export { PUNCTUATION, isPunctuation } from './tokens'
export * from './ids'

/**
 * Generic content contracts (docs/arquitectura-remake.md §3). Nothing here knows a concrete
 * language: language packs validate `word.extra` and define grammar note kinds and punctuation.
 * Source files write slugs without prefix; the compiler namespaces every id (§3.1).
 */
const text = z.string().trim().min(1)
const slug = z.string().regex(/^[a-z0-9][a-z0-9-]*$/)
/** Interface-language text. `es` is the source of truth; other interface languages join here. */
export const localized = z.object({ es: text })
export type Localized = z.infer<typeof localized>

export const tokenSchema = z.object({ surface: text, reading: text, lemmaId: text })
export const sentenceSchema = z.object({
  tokens: z.array(tokenSchema).min(1),
  translation: localized,
  grammarIds: z.array(text),
})

/** Illustration paths are served from the web app's public folder, e.g. `/scenes/platform.webp`. */
export const imagePath = z.string().regex(/^(\/[a-z0-9-]+)+\.webp$/)

// ── Language and syllabus (§3.2) ────────────────────────────────────────────────────────────
export const languageSchema = z.object({ id: slug, name: localized, levels: z.array(text).min(1) })
export const unitSchema = z.object({
  id: slug, level: text, title: localized, grammar: z.array(slug), vocab: z.array(slug),
})
export const syllabusSchema = z.object({ language: slug, units: z.array(unitSchema).min(1) })

// ── Exercises ───────────────────────────────────────────────────────────────────────────────
const exerciseBase = {
  id: text, prompt: localized, feedback: localized,
  /** Grammar points the exercise checks; required in a chapter evaluation. */
  grammarIds: z.array(text).optional(),
}
/** Pick one option. It may quote a scene line (`lineId`) or carry its own sentence. */
const choiceSchema = z.object({
  ...exerciseBase, kind: z.literal('choice'),
  lineId: text.optional(), sentence: sentenceSchema.optional(),
  options: z.array(localized).min(2), answer: z.number().int().nonnegative(),
})
/** Fill the token at `blank` choosing among surfaces. */
const clozeSchema = z.object({
  ...exerciseBase, kind: z.literal('cloze'), sentence: sentenceSchema,
  blank: z.number().int().nonnegative(), options: z.array(text).min(2), answer: z.number().int().nonnegative(),
})
/** Order the tokens of the sentence; `distractors` are extra word slugs. */
const buildSchema = z.object({
  ...exerciseBase, kind: z.literal('build'), sentence: sentenceSchema, distractors: z.array(text).default([]),
})
export const exerciseSchema = z.discriminatedUnion('kind', [choiceSchema, clozeSchema, buildSchema])
/** A drill always carries a tokenized sentence (§3.3). */
export const drillSchema = z.discriminatedUnion('kind', [
  choiceSchema.extend({ sentence: sentenceSchema }), clozeSchema, buildSchema,
])
const evaluationSchema = z.discriminatedUnion('kind', [
  choiceSchema.extend({ grammarIds: z.array(text).min(1) }),
  clozeSchema.extend({ grammarIds: z.array(text).min(1) }),
  buildSchema.extend({ grammarIds: z.array(text).min(1) }),
])

// ── Grammar (§3.3) and words (§3.4) ─────────────────────────────────────────────────────────
export const grammarNoteSchema = z.object({ kind: slug, text: localized })
/** Prose is localized; studied-language examples retain the normal sentence/i+1 contract. */
export const explanationCellSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('text'), text: localized }),
  z.object({ kind: z.literal('example'), sentence: sentenceSchema }),
])
export const explanationBlockSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('paragraph'), title: localized, text: localized }),
  z.object({ kind: z.literal('list'), title: localized, items: z.array(localized).min(1) }),
  z.object({
    kind: z.literal('table'), title: localized,
    columns: z.array(localized).min(2),
    rows: z.array(z.array(explanationCellSchema).min(2)).min(1),
  }),
]).superRefine((block, context) => {
  if (block.kind !== 'table') return
  block.rows.forEach((row, index) => {
    if (row.length !== block.columns.length) {
      context.addIssue({ code: 'custom', message: 'La fila debe tener una celda por columna', path: ['rows', index] })
    }
    if (row[0]?.kind !== 'text') {
      context.addIssue({ code: 'custom', message: 'La primera celda es la etiqueta de la fila', path: ['rows', index, 0] })
    }
  })
})
export type ExplanationBlock = z.infer<typeof explanationBlockSchema>
export type ExplanationCell = z.infer<typeof explanationCellSchema>

/** One traversal shared by validation and namespacing, including every example cell. */
export function mapExplanationSentences(
  blocks: readonly ExplanationBlock[], map: (sentence: z.infer<typeof sentenceSchema>) => z.infer<typeof sentenceSchema>,
): ExplanationBlock[] {
  return blocks.map(block => block.kind !== 'table' ? block : {
    ...block,
    rows: block.rows.map(row => row.map(cell => cell.kind === 'example' ? { ...cell, sentence: map(cell.sentence) } : cell)),
  })
}
export const grammarSchema = z.object({
  id: text, level: text, title: localized, pattern: text,
  /** The preparation section of the lesson that introduces the point. */
  explanation: localized,
  /** When present, replaces the plain explanation in the teaching UI. Old content still works. */
  explanationBlocks: z.array(explanationBlockSchema).min(1).optional(),
  /** Kinds are defined by the language pack (ja: casual, formal, anime). */
  notes: z.array(grammarNoteSchema).optional(),
  examples: z.array(sentenceSchema).min(2),
  /**
   * Optional at schema level so archived points still parse; the compiler requires them for
   * every point a story lesson introduces.
   */
  conceptChecks: z.array(choiceSchema).min(1).optional(),
  drills: z.array(drillSchema).min(3).optional(),
})
// ── Forms cards (docs/roadmap-anime.md §5, phase 3) ─────────────────────────────────────────
/**
 * One example of a forms card: the token at `blank` is the target form. `options` are surfaces
 * of other forms of the same word, and `base` is the hint shown next to the gap (e.g. 食べる).
 */
export const formExampleSchema = z.object({
  sentence: sentenceSchema,
  blank: z.number().int().nonnegative(),
  base: text,
  options: z.array(text).min(3).max(4),
  answer: z.number().int().nonnegative(),
})
/** A transformation family (`rule`) or one key irregular (`irregular`), with 1–3 rotating examples. */
export const formRuleSchema = z.object({
  id: slug, title: localized,
  kind: z.enum(['rule', 'irregular']),
  /** The grammar point that teaches the form; the lesson introducing the rule must know it. */
  grammar: slug,
  pattern: text,
  explanationBlocks: z.array(explanationBlockSchema).min(1),
  examples: z.array(formExampleSchema).min(1).max(3),
})
/** Token recognition only: a surface variant of a word, without pedagogical features. */
export const formSchema = z.object({ surface: text, reading: text })
export const wordSchema = z.object({
  id: text, surface: text, reading: text, meaning: localized,
  /**
   * `name`: a proper name (character, kingdom, place). It is not vocabulary to learn: it never
   * appears in a lesson's vocabulary or as a card, and its tokens need no introduction (§3.7).
   */
  kind: z.literal('name').optional(),
  forms: z.array(formSchema).optional(),
  examples: z.array(sentenceSchema).min(1).max(2),
  /** Validated by the language pack (`LanguagePack.wordExtra`). */
  extra: z.unknown().optional(),
})

// ── Stories (§3.6) ──────────────────────────────────────────────────────────────────────────
export const storySchema = z.object({
  id: slug, title: localized,
  languages: z.record(slug, z.object({ from: slug, to: slug })),
})
export const characterSchema = z.object({
  id: slug,
  portraits: z.record(slug, imagePath).refine(p => 'neutral' in p, 'Falta el retrato neutral'),
  names: z.record(slug, text),
  voices: z.record(slug, text),
})
const lineBase = { id: text, speaker: slug, expression: slug.optional() }
/** A line in the studied language; dialogue is always this shape. */
export const studiedLineSchema = sentenceSchema.extend({
  ...lineBase, kind: z.enum(['dialogue', 'narration']),
})
/**
 * Mentor narration in the interface language: no tokens, no i+1 and no studied-language audio.
 * Narration shifts to the studied language as the grammar allows.
 */
export const interfaceLineSchema = z.object({ ...lineBase, kind: z.literal('narration'), text: localized })
export const lineSchema = z.union([studiedLineSchema, interfaceLineSchema])
export const isInterfaceLine = (line: z.infer<typeof lineSchema>): line is z.infer<typeof interfaceLineSchema> =>
  'text' in line && !('tokens' in line)

export const chapterLessonSchema = z.object({
  id: text, unit: slug, title: localized,
  prep: z.object({
    grammar: z.array(slug), vocab: z.array(slug), cards: z.array(slug),
    /** Forms rules and irregulars the lesson introduces; they join the deck when it is completed. */
    forms: z.array(slug).default([]),
  }),
  scene: z.object({ panel: imagePath.optional(), background: imagePath.optional(), lines: z.array(lineSchema).min(1) }),
  questions: z.array(exerciseSchema).min(1).max(4),
})
export const chapterSchema = z.object({
  id: text, title: localized, cover: imagePath,
  /** The cold-open panel, shown large before the recap narration. */
  opening: imagePath.optional(),
  recap: z.array(lineSchema).optional(),
  lessons: z.array(chapterLessonSchema).min(1),
  closing: z.object({
    /** The closing panel, shown above the closing prose. */
    panel: imagePath.optional(),
    /** Each paragraph is a list of sentences; the prose introduces nothing new. */
    prose: z.array(z.array(sentenceSchema).min(1)).min(1),
    evaluation: z.array(evaluationSchema).min(3),
  }),
})

// ── Lore stories (docs/roadmap-anime.md §7) ─────────────────────────────────────────────────
/**
 * An optional reading set in the story's world: new words only (no new grammar), sections of
 * narrated lines with an illustration, and comprehension questions with retry. It is checked for
 * i+1 against what is known at the end of chapter `after`, and its words never count as known for
 * later chapters, since nothing is locked and the story may be skipped.
 */
export const loreSchema = z.object({
  id: text, title: localized, cover: imagePath,
  /** The chapter number it is recommended after; it appears after that chapter in the path. */
  after: z.number().int().positive(),
  /**
   * `legend`: lore of the world, also shown in the path after its chapter. `story`: a review story
   * that recycles known words; it is listed only in the Historias section.
   */
  kind: z.enum(['legend', 'story']).default('legend'),
  /** Character ids (`characters.json`) the story features, for the Historias filter. */
  featuring: z.array(slug).default([]),
  prep: z.object({ vocab: z.array(slug), cards: z.array(slug) }),
  sections: z.array(z.object({
    panel: imagePath.optional(),
    lines: z.array(studiedLineSchema).min(1),
  })).min(1),
  questions: z.array(exerciseSchema).min(1).max(4),
})

export type Token = z.infer<typeof tokenSchema>
export type Sentence = z.infer<typeof sentenceSchema>
export type Language = z.infer<typeof languageSchema>
export type Unit = z.infer<typeof unitSchema>
export type Syllabus = z.infer<typeof syllabusSchema>
export type Exercise = z.infer<typeof exerciseSchema>
export type Drill = z.infer<typeof drillSchema>
export type Grammar = z.infer<typeof grammarSchema>
export type FormExample = z.infer<typeof formExampleSchema>
export type FormRule = z.infer<typeof formRuleSchema>
export type WordSource = z.infer<typeof wordSchema>
export type Story = z.infer<typeof storySchema>
export type Character = z.infer<typeof characterSchema>
export type Line = z.infer<typeof lineSchema>
export type ChapterSource = z.infer<typeof chapterSchema>
export type ChapterLessonSource = z.infer<typeof chapterLessonSchema>
export type LoreSource = z.infer<typeof loreSchema>

// ── Compiled output (generated/, read by the web app) ──────────────────────────────────────
/** A word with namespaced ids, its pack-enriched `extra` and, for card words, its audio. */
export type Word = WordSource & { audio?: string }
export type CompiledLine = Line & { speakerName: string; portrait: string; audio?: string }
export type CompiledLesson = Omit<ChapterLessonSource, 'scene'> & {
  scene: Omit<ChapterLessonSource['scene'], 'lines'> & { lines: CompiledLine[] }
}
export type Chapter = Omit<ChapterSource, 'recap' | 'lessons'> & {
  story: string; language: string; recap?: CompiledLine[]; lessons: CompiledLesson[]
}
/** Where one sentence sounds inside a section clip, in seconds from its start. */
export interface SentenceTiming { start: number; end: number }
/**
 * A compiled lore section. `audio` joins its line clips for continuous playback and `timings`
 * has one entry per line, in order; both are absent only under `--allow-missing-audio`.
 */
export interface LoreSection { panel?: string; lines: CompiledLine[]; audio?: string; timings?: SentenceTiming[] }
/** `generated/stories/<story>/<lang>/lore.json`: one entry per lore story, in number order. */
/** A featured character with its name in the studied language and its neutral portrait. */
export interface FeaturedCharacter { id: string; name: string; portrait: string }
export type LoreKind = LoreSource['kind']
export type Lore = Omit<LoreSource, 'prep' | 'sections' | 'featuring'> & {
  story: string; language: string
  featuring: FeaturedCharacter[]
  /** Lesson-shaped prep, so the preparation and earning paths are the lessons' own. */
  prep: { grammar: string[]; vocab: string[]; cards: string[]; forms: string[] }
  sections: LoreSection[]
}
/** `generated/content/<lang>/language.json`. */
export interface CompiledLanguage {
  language: Language
  syllabus: Syllabus
  grammar: Grammar[]
  /** Forms rules and irregulars with namespaced ids (`<lang>:f:<slug>`). */
  forms: FormRule[]
  words: Word[]
}
/** `generated/stories/index.json`. */
export type StoryIndex = Story[]
