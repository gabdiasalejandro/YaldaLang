import { z } from 'zod'
import {
  arcSchema, characterSchema, grammarSchema, isPunctuation, kanjiSchema, lessonSource, wordSource,
  type Arc, type Lesson, type Sentence, type Word,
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

  function checkSentence(sentence: Sentence, vocabulary = knownWords, grammar = knownGrammar) {
    for (const token of sentence.tokens) {
      if (isPunctuation(token)) {
        if (!/^[、。！？]$/.test(token.surface) || token.reading !== token.surface) throw new Error(`Puntuación inválida: ${token.surface}`)
        continue
      }
      if (!vocabulary.has(token.lemmaId)) throw new Error(`Lema no introducido: ${token.lemmaId}`)
      const word = requireValue(words, token.lemmaId, 'Lema desconocido')
      if (![word, ...(word.forms ?? [])].some(f => f.surface === token.surface && f.reading === token.reading))
        throw new Error(`Forma sin registrar: ${token.surface} (${word.id})`)
    }
    for (const id of sentence.grammarIds) {
      if (!grammar.has(id)) throw new Error(`Gramática no introducida: ${id}`)
    }
  }

  return catalog.lessons.map(lesson => {
    const comic = lesson.pages !== undefined
    const recap = lesson.kind === 'episode' || lesson.kind === 'practice'
    if (recap && (lesson.vocab.length || lesson.cards.length || lesson.grammar.length)) {
      const label = lesson.kind === 'episode' ? 'Episodio' : 'Práctica'
      throw new Error(`${label} con contenido nuevo: ${lesson.id}`)
    }
    if (lesson.kind === 'episode' && lesson.story.length < (comic ? 4 : 10)) {
      throw new Error(`Episodio fuera de rango (${comic ? 4 : 10}–15 líneas): ${lesson.id}`)
    }
    if (lesson.kind === 'practice' && (!comic || lesson.exercises.length !== 3)) {
      throw new Error(`La práctica necesita un cómic y tres actividades: ${lesson.id}`)
    }
    if (comic && lesson.cards.length > 3) throw new Error(`Más de tres tarjetas: ${lesson.id}`)
    if (!comic && !recap) {
      if (!lesson.vocab.length || !lesson.cards.length || !lesson.grammar.length) throw new Error(`Lección sin contenido nuevo: ${lesson.id}`)
      if (lesson.story.length > 6) throw new Error(`Escena demasiado larga: ${lesson.id}`)
    }
    if (!comic && !lesson.reading.length) throw new Error(`Lectura ausente: ${lesson.id}`)
    checkImage(lesson.scene, options)
    const before = new Set(knownWords)
    const beforeGrammar = new Set(knownGrammar)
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
      return resolveWord(word, kanji, lesson.cards.includes(id) ? audio(`word-${id}`) : undefined)
    })
    const grammar = lesson.grammar.map(id => {
      const point = requireValue(points, id, 'Gramática desconocida')
      point.examples.forEach(example => checkSentence(example))
      return point
    })
    lesson.reading.forEach(sentence => checkSentence(sentence))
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
      if (!comic && !lesson.exercises.some(e => e.after === `word:${id}`)) throw new Error(`Palabra sin práctica: ${id}`)
    }
    const exercises = index(lesson.exercises, e => e.id)
    const panelStages = new Map<string, Set<string>>()
    if (lesson.pages) {
      const blocks = lesson.pages.flatMap(page => page.blocks)
      if (blocks[0]?.kind !== 'panel') throw new Error(`El cómic debe abrir con una viñeta: ${lesson.id}`)
      if (lesson.exercises.some(exercise => !['scene', 'practice'].includes(exercise.after))) {
        throw new Error(`Etapa de ejercicio incompatible con cómic: ${lesson.id}`)
      }
      const lines = index(story, line => line.id)
      const shownLines = new Set<string>()
      for (const block of blocks) {
        switch (block.kind) {
          case 'panel':
            checkImage(block.image, options)
            break
          case 'intro':
            for (const id of block.wordIds) {
              if (before.has(id) || !lesson.vocab.includes(id)) throw new Error(`Introducción de lema inesperada: ${id}`)
              before.add(id)
            }
            for (const id of block.grammarIds) {
              if (beforeGrammar.has(id) || !lesson.grammar.includes(id)) throw new Error(`Introducción de gramática inesperada: ${id}`)
              beforeGrammar.add(id)
            }
            for (const id of block.wordIds) {
              requireValue(words, id, 'Lema desconocido').examples.forEach(example => checkSentence(example, before, beforeGrammar))
            }
            for (const id of block.grammarIds) {
              requireValue(points, id, 'Gramática desconocida').examples.forEach(example => checkSentence(example, before, beforeGrammar))
            }
            break
          case 'dialogue':
            for (const id of block.lineIds) {
              if (story[shownLines.size]?.id !== id) throw new Error(`Diálogo fuera de orden: ${id}`)
              checkSentence(requireValue(lines, id, 'Línea desconocida'), before, beforeGrammar)
              shownLines.add(id)
            }
            break
          case 'exercise': {
            const exercise = requireValue(exercises, block.exerciseId, 'Ejercicio desconocido')
            if (panelStages.has(exercise.id)) throw new Error(`Ejercicio repetido en el cómic: ${exercise.id}`)
            if (exercise.lineId && !shownLines.has(exercise.lineId)) throw new Error(`Ejercicio anterior a su línea: ${exercise.id}`)
            panelStages.set(exercise.id, new Set(before))
            break
          }
        }
      }
      if (before.size !== knownWords.size || beforeGrammar.size !== knownGrammar.size) {
        throw new Error(`El cómic omite una introducción: ${lesson.id}`)
      }
      if (shownLines.size !== story.length) throw new Error(`El cómic omite una línea: ${lesson.id}`)
    }
    for (const exercise of lesson.exercises) {
      const stage = panelStages.get(exercise.id) ?? requireValue(stages, exercise.after, 'Etapa desconocida')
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
      if (new Set(exercise.options.map(option => option.es)).size !== exercise.options.length ||
          exercise.answer >= exercise.options.length) throw new Error(`Respuesta inválida: ${exercise.id}`)
      if (exercise.kind === 'comprehension') continue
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
      if (exercise.options[exercise.answer]?.es !== expected) throw new Error(`Respuesta inválida: ${exercise.id}`)
    }
    return { ...lesson, vocab, grammar, story }
  })
}

function resolveWord(
  word: Catalog['words'][number], kanji: Map<string, Catalog['kanji'][number]>, audio?: string,
): Word {
  const symbols = new Set(word.surface.match(/\p{Script=Han}/gu) ?? [])
  const notes = Array.from(symbols, symbol => requireValue(kanji, symbol, 'Falta ficha de kanji'))
  return { ...word, kanji: notes, ...(audio ? { audio } : {}) }
}

/** Retain the old card inventory so completed pilot sessions still confer their original cards. */
export function compileLegacyDeck(
  raw: unknown, catalog: Pick<Catalog, 'words' | 'kanji'>, audio: (id: string) => string,
) {
  const lessons = z.array(z.object({ id: z.string(), cards: z.array(z.string()) })).parse(raw)
  const byId = index(catalog.words, word => word.id)
  const kanji = index(catalog.kanji, entry => entry.symbol)
  const ids = new Set(lessons.flatMap(lesson => lesson.cards))
  const words = Array.from(ids, id => resolveWord(requireValue(byId, id, 'Tarjeta antigua desconocida'), kanji, audio(`word-${id}`)))
  return { lessons, words }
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
