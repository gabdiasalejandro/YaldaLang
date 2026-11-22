import { z } from 'zod'
import {
  arcSchema, characterSchema, grammarSchema, isPunctuation, kanjiSchema, lessonSource, wordSource,
  type Arc, type Lesson, type Sentence,
} from '../../packages/shared/src/content'

export const catalogSchema = z.object({
  lessons: z.array(lessonSource).min(1), words: z.array(wordSource),
  grammar: z.array(grammarSchema), kanji: z.array(kanjiSchema), characters: z.array(characterSchema),
})
export type Catalog = z.infer<typeof catalogSchema>

/**
 * `images` lists the illustrations of docs/design/assets.md. When given, every scene, panel,
 * nanashi, expression portrait and arc cover must be on it; the files themselves may not exist
 * yet, because the app falls back while they are drawn. Cast portraits are always accepted.
 */
export interface CompileOptions { images?: ReadonlySet<string> }

function checkImage(path: string | undefined, options: CompileOptions) {
  if (path !== undefined && options.images && !options.images.has(path)) throw new Error(`Imagen no registrada: ${path}`)
}

function requireValue<T>(map: Map<string,T>, key: string, label: string): T {
  const value = map.get(key)
  if (value === undefined) throw new Error(`${label}: ${key}`)
  return value
}

function index<T>(items: T[], key: (item: T) => string) {
  const map = new Map<string,T>()
  for (const item of items) {
    const id = key(item)
    if (map.has(id)) throw new Error(`Identificador duplicado: ${id}`)
    map.set(id, item)
  }
  return map
}

export function compile(raw: unknown, audio: (id: string) => string, options: CompileOptions = {}): Lesson[] {
  const catalog = catalogSchema.parse(raw)
  const words = index(catalog.words, w => w.id)
  const points = index(catalog.grammar, g => g.id)
  const characters = index(catalog.characters, c => c.id)
  const kanji = index(catalog.kanji, k => k.symbol)
  const knownWords = new Set<string>()
  const knownGrammar = new Set<string>()
  index(catalog.lessons, l => l.id)
  index(catalog.lessons.flatMap(l => l.story), line => line.id)

  function checkSentence(sentence: Sentence) {
    for (const token of sentence.tokens) {
      if (isPunctuation(token)) {
        if (!/^[、。！？]$/.test(token.surface) || token.reading !== token.surface) throw new Error(`Puntuación inválida: ${token.surface}`)
        continue
      }
      if (!knownWords.has(token.lemmaId)) throw new Error(`Lema no introducido: ${token.lemmaId}`)
      const word = requireValue(words, token.lemmaId, 'Lema desconocido')
      if (![word, ...(word.forms ?? [])].some(f => f.surface === token.surface && f.reading === token.reading))
        throw new Error(`Forma sin registrar: ${token.surface} (${word.id})`)
    }
    for (const id of sentence.grammarIds) {
      if (!knownGrammar.has(id)) throw new Error(`Gramática no introducida: ${id}`)
    }
  }

  return catalog.lessons.map(lesson => {
    if (lesson.kind === 'episode') {
      if (lesson.vocab.length || lesson.cards.length || lesson.grammar.length) throw new Error(`Episodio con contenido nuevo: ${lesson.id}`)
      if (lesson.story.length < 10 || lesson.story.length > 15) throw new Error(`Episodio fuera de rango (10–15 líneas): ${lesson.id}`)
    } else {
      if (!lesson.vocab.length || !lesson.cards.length || !lesson.grammar.length) throw new Error(`Lección sin contenido nuevo: ${lesson.id}`)
      if (lesson.story.length > 6) throw new Error(`Escena demasiado larga: ${lesson.id}`)
    }
    checkImage(lesson.scene, options)
    const before = new Set(knownWords)
    for (const id of lesson.vocab) {
      if (knownWords.has(id)) throw new Error(`Lema reintroducido: ${id}`)
      knownWords.add(id)
    }
    for (const id of lesson.grammar) {
      if (knownGrammar.has(id)) throw new Error(`Gramática reintroducida: ${id}`)
      knownGrammar.add(id)
    }
    index(lesson.cards, id => id)
    const stages = new Map<string, Set<string>>()
    const shown = new Set(before)
    for (const id of lesson.cards) {
      if (!lesson.vocab.includes(id)) throw new Error(`Tarjeta fuera del vocabulario: ${id}`)
      shown.add(id)
      stages.set(`word:${id}`, new Set(shown))
    }
    for (const id of ['scene', 'practice', 'reading']) stages.set(id, new Set(knownWords))
    const vocab = lesson.vocab.map(id => {
      const word = requireValue(words, id, 'Lema desconocido')
      word.examples.forEach(example => {
        checkSentence(example)
        if (!example.tokens.some(t => t.lemmaId === id)) throw new Error(`Ejemplo sin lema: ${id}`)
      })
      const symbols = new Set(word.surface.match(/\p{Script=Han}/gu) ?? [])
      const kanjiNotes = Array.from(symbols, s => requireValue(kanji, s, 'Falta ficha de kanji'))
      return { ...word, kanji: kanjiNotes, ...(lesson.cards.includes(id) ? { audio: audio(`word-${id}`) } : {}) }
    })
    const grammar = lesson.grammar.map(id => {
      const point = requireValue(points, id, 'Gramática desconocida')
      point.examples.forEach(checkSentence)
      return point
    })
    lesson.reading.forEach(checkSentence)
    const story = lesson.story.map(line => {
      checkSentence(line)
      const character = requireValue(characters, line.speaker, 'Personaje desconocido')
      const portrait = line.expression === undefined || line.expression === 'neutral'
        ? character.portrait : `/characters/${character.id}-${line.expression}.webp`
      if (portrait !== character.portrait) checkImage(portrait, options)
      checkImage(line.panel, options)
      checkImage(line.monster, options)
      return { ...line, speaker: character.name, portrait, audio: audio(line.id) }
    })
    for (const id of lesson.cards) {
      if (!story.some(line => line.tokens.some(t => t.lemmaId === id))) throw new Error(`Palabra ausente de la escena: ${id}`)
      if (!lesson.exercises.some(e => e.after === `word:${id}`)) throw new Error(`Palabra sin práctica: ${id}`)
    }
    index(lesson.exercises, e => e.id)
    for (const exercise of lesson.exercises) {
      const stage = requireValue(stages, exercise.after, 'Etapa desconocida')
      const line = exercise.lineId === undefined ? undefined : story.find(l => l.id === exercise.lineId)
      if (exercise.lineId !== undefined) {
        if (!line) throw new Error(`Falta línea: ${exercise.id}`)
        if (exercise.after.startsWith('word:')) throw new Error(`Escena adelantada: ${line.id}`)
      }
      if (exercise.kind === 'build') {
        for (const id of exercise.distractors) {
          if (!stage.has(id)) throw new Error(`Opción adelantada: ${id}`)
          if (line!.tokens.some(t => t.lemmaId === id)) throw new Error(`Distractor repetido: ${exercise.id}`)
        }
        continue
      }
      if (!stage.has(exercise.wordId)) throw new Error(`Ejercicio con lema desconocido: ${exercise.id}`)
      const word = requireValue(words, exercise.wordId, 'Lema desconocido')
      let expected = word.meaning.es
      if (exercise.kind === 'reading') {
        expected = word.reading
        for (const option of exercise.options) {
          if (![...stage].some(id => words.get(id)?.reading === option.es))
            throw new Error(`Lectura no introducida: ${option.es}`)
        }
      }
      if (exercise.kind === 'listening' || exercise.kind === 'cloze') {
        if (!line) throw new Error(`Falta línea: ${exercise.id}`)
        expected = line.translation.es
        if (exercise.kind === 'cloze') {
          const target = line.tokens.filter(token => token.lemmaId === word.id)
          if (target.length !== 1) throw new Error(`Hueco ambiguo o ausente: ${exercise.id}`)
          expected = target[0]!.surface
          for (const option of exercise.options) {
            if (![...stage].some(id => words.get(id)?.surface === option.es)) throw new Error(`Opción adelantada: ${option.es}`)
          }
        }
      }
      if (new Set(exercise.options.map(o => o.es)).size !== exercise.options.length ||
          exercise.options[exercise.answer]?.es !== expected) throw new Error(`Respuesta inválida: ${exercise.id}`)
    }
    return { ...lesson, vocab, grammar, story }
  })
}

/** Validates the arc grouping: known lessons, each in one arc only, following course order. */
export function compileArcs(raw: unknown, lessons: Lesson[], options: CompileOptions = {}): Arc[] {
  const arcs = z.array(arcSchema).parse(raw)
  index(arcs, arc => arc.id)
  const order = new Map(lessons.map((lesson, i) => [lesson.id, i]))
  let last = -1
  for (const arc of arcs) {
    checkImage(arc.cover, options)
    for (const id of arc.lessons) {
      const position = requireValue(order, id, 'Lección desconocida en arco')
      if (position <= last) throw new Error(`Arco fuera de orden: ${id}`)
      last = position
    }
  }
  return arcs
}
