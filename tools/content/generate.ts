import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'

/** A catalog entry as far as reading resolution needs it. */
export interface LexiconWord { id: string; surface: string; reading: string; forms?: { surface: string; reading: string }[] }
export type Lexicon = ReadonlyMap<string, LexiconWord>

export function readLexicon(directory = 'content/ja/vocab'): Lexicon {
  const words = new Map<string, LexiconWord>()
  for (const file of readdirSync(directory).filter(f => f.endsWith('.json')).sort()) {
    for (const word of JSON.parse(readFileSync(join(directory, file), 'utf8')) as LexiconWord[]) words.set(word.id, word)
  }
  return words
}

const text = z.string().min(1)
const lineScript = z.object({
  id: text, speaker: text, register: z.enum(['casual', 'formal']), expression: text.optional(),
  text, es: text, grammar: z.array(text).min(1), panel: text.optional(), monster: text.optional(),
}).strict()
const readingScript = z.object({ text, es: text, grammar: z.array(text).min(1) }).strict()
const exerciseScript = z.object({
  id: text, after: text.default('scene'),
  kind: z.enum(['meaning', 'reading', 'listening', 'cloze', 'comprehension', 'build']),
  word: text.optional(), line: text.optional(), prompt: text, options: z.array(text).optional(),
  answer: z.number().int().optional(), feedback: text, distractors: z.array(text).optional(),
}).strict()
export const scriptSchema = z.object({
  id: text, kind: z.enum(['lesson', 'episode', 'practice']).optional(),
  title: text, goal: text, intro: text,
  vocab: z.array(text).default([]), cards: z.array(text).default([]), grammar: z.array(text).default([]),
  story: z.array(lineScript), exercises: z.array(exerciseScript), reading: z.array(readingScript).default([]),
  pages: z.array(z.array(text)).optional(),
}).strict()
export type Script = z.infer<typeof scriptSchema>

const PUNCT = /^[、。！？]$/
const es = (value: string) => ({ es: value })

/** Candidate (lemma, surface, reading) triples for every written form in the lexicon. */
function candidates(lexicon: Lexicon, surface: string) {
  const out: { lemmaId: string; reading: string }[] = []
  for (const word of lexicon.values()) {
    for (const form of [word, ...(word.forms ?? [])]) {
      if (form.surface === surface) out.push({ lemmaId: word.id, reading: form.reading })
    }
  }
  return out
}

/** `surface[:lemmaId][|reading]`: lemma and reading are only needed when the surface is ambiguous. */
export function resolveToken(spec: string, lexicon: Lexicon) {
  const [head = '', reading] = spec.split('|') as [string, string?]
  const [surface = '', lemma] = head.split(':') as [string, string?]
  if (PUNCT.test(surface)) return { surface, reading: surface, lemmaId: 'punct' }
  if (lemma !== undefined && !lexicon.has(lemma)) throw new Error(`Lema desconocido: ${lemma} (en «${spec}»)`)
  const found = candidates(lexicon, surface)
    .filter(c => (lemma === undefined || c.lemmaId === lemma) && (reading === undefined || c.reading === reading))
  if (found.length === 0) throw new Error(`Forma sin registrar: «${spec}»`)
  if (found.length > 1) {
    const options = found.map(c => `${surface}:${c.lemmaId}|${c.reading}`).join(', ')
    throw new Error(`Lectura ambigua en «${spec}»; indica una de: ${options}`)
  }
  return { surface, reading: found[0]!.reading, lemmaId: found[0]!.lemmaId }
}

const tokens = (line: string, lexicon: Lexicon) => line.trim().split(/\s+/).map(spec => resolveToken(spec, lexicon))

function block(entry: string) {
  const at = entry.indexOf(':')
  const head = entry.slice(0, at).trim()
  const rest = entry.slice(at + 1).trim()
  if (at < 0) throw new Error(`Bloque inválido: «${entry}»`)
  const [kind = '', fit] = head.split(/\s+/) as [string, string?]
  if (kind === 'panel') {
    const [image = '', alt = ''] = rest.split('|').map(part => part.trim())
    return { kind, image, alt: es(alt), ...(fit ? { fit } : {}) }
  }
  if (kind === 'caption') return { kind, text: es(rest) }
  if (kind === 'dialogue') return { kind, lineIds: rest.split(/\s+/) }
  if (kind === 'exercise') return { kind, exerciseId: rest }
  if (kind === 'intro') {
    const [words = '', grammar = ''] = rest.split(';')
    return { kind, wordIds: words.split(/\s+/).filter(Boolean), grammarIds: grammar.split(/\s+/).filter(Boolean) }
  }
  throw new Error(`Bloque desconocido: «${entry}»`)
}

function exercise(e: Script['exercises'][number]) {
  if (e.kind === 'build') {
    return {
      id: e.id, after: e.after, kind: e.kind, lineId: e.line, prompt: es(e.prompt), feedback: es(e.feedback),
      distractors: e.distractors ?? [],
    }
  }
  return {
    id: e.id, after: e.after, kind: e.kind, wordId: e.word, prompt: es(e.prompt),
    options: (e.options ?? []).map(es), answer: e.answer, feedback: es(e.feedback),
    ...(e.line ? { lineId: e.line } : {}),
  }
}

/** Expands a compact session script into the session JSON the content build reads. */
export function expand(input: unknown, lexicon: Lexicon) {
  const s = scriptSchema.parse(input)
  const sentence = (item: { text: string; es: string; grammar: string[] }) =>
    ({ tokens: tokens(item.text, lexicon), translation: es(item.es), grammarIds: item.grammar })
  return {
    id: s.id, title: es(s.title), goal: es(s.goal), intro: es(s.intro),
    ...(s.kind ? { kind: s.kind } : {}),
    vocab: s.vocab, cards: s.cards, grammar: s.grammar,
    story: s.story.map(line => ({
      id: line.id, speaker: line.speaker, register: line.register,
      ...(line.expression ? { expression: line.expression } : {}),
      ...sentence(line),
      ...(line.monster ? { monster: line.monster } : {}),
      ...(line.panel ? { panel: line.panel } : {}),
    })),
    exercises: s.exercises.map(exercise),
    reading: s.reading.map(sentence),
    ...(s.pages ? { pages: s.pages.map(page => ({ blocks: page.map(block) })) } : {}),
  }
}

/** Same bytes as the committed sessions: two-space JSON, raw UTF-8, trailing newline. */
export const serialize = (value: unknown) => JSON.stringify(value, null, 2) + '\n'
