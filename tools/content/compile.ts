import {
  chapterId, chapterSchema, characterSchema, formRuleSchema, grammarId, grammarSchema, isInterfaceLine, isPunctuation,
  languageSchema, lessonId, loreSchema, mapExplanationSentences, storySchema, syllabusSchema, wordId, wordSchema,
  type Chapter, type ChapterSource, type Character, type CompiledLanguage, type CompiledLine, type Exercise, type FormRule,
  type Grammar, type Line, type Lore, type LoreSection, type LoreSource, type Sentence, type SentenceTiming, type Story,
  type Unit, type Word, type WordSource,
} from '../../packages/shared/src/content'
import { formsId, lineAudioKey, loreId, sectionAudioKey, wordAudioKey } from '../../packages/shared/src/ids'
import type { LanguagePack } from '../../packages/shared/src/languagePack'

/**
 * Content compiler (docs/arquitectura-remake.md §3.7). Pure functions: `build.ts` discovers the
 * folders, reads the files and writes `generated/`. Validation works on source slugs; the output
 * carries namespaced ids (§3.1).
 */
export type Pack = Pick<LanguagePack, 'id' | 'punctuation' | 'wordExtra' | 'grammarNoteKinds' | 'enrichment'>

/** Resolves an audio key of the manifest to its served path; `undefined` when it is missing. */
export type AudioLookup = (key: string) => string | undefined
/** Sentence timings of a section clip (`generated/audio/timings.json`); `undefined` when missing. */
export type TimingsLookup = (key: string) => SentenceTiming[] | undefined

export interface CompileOptions {
  /**
   * Registered illustrations (docs/design/assets.md and docs/stories/<story>/arte.md). When given,
   * every cover, panel, background and expression portrait must be on it; cast portraits are
   * always accepted. The files themselves may not exist yet: the app falls back while drawn.
   */
  images?: ReadonlySet<string>
  /**
   * Transition flag (`pnpm content --allow-missing-audio`): report missing line and card audio of
   * v2 stories as warnings instead of errors until the TTS pipeline writes the new keys.
   */
  allowMissingAudio?: boolean
  /** Sentence timings of the lore section clips; a section without them counts as missing audio. */
  timings?: TimingsLookup
}

export interface LanguageSource {
  language: unknown
  syllabus: unknown
  grammar: unknown[]
  /** Forms rules and irregulars (`forms/`); absent when the language has none yet. */
  forms?: unknown[]
  words: unknown[]
  /** Pack data folders (e.g. `kanji`) as flat entry lists. */
  data: Record<string, unknown[]>
}

/** A validated language: source maps for i+1 checks plus the namespaced output. */
export interface LanguageCatalog {
  pack: Pack
  units: Unit[]
  words: ReadonlyMap<string, WordSource>
  grammar: ReadonlyMap<string, Grammar>
  /** Forms rules by source slug; their examples are checked for i+1 at the lesson that declares them. */
  forms: ReadonlyMap<string, FormRule>
  /** Syllabus position of each grammar slug. */
  grammarUnit: ReadonlyMap<string, number>
  compiled: CompiledLanguage
}

function index<T>(items: readonly T[], key: (item: T) => string) {
  const map = new Map<string, T>()
  for (const item of items) {
    const id = key(item)
    if (map.has(id)) throw new Error(`Identificador duplicado: ${id}`)
    map.set(id, item)
  }
  return map
}

function requireValue<T>(map: ReadonlyMap<string, T>, key: string, label: string): T {
  const value = map.get(key)
  if (value === undefined) throw new Error(`${label}: ${key}`)
  return value
}

/** Prefixes lemma and grammar ids of a sentence; punctuation keeps its lemma id. */
export function namespaceSentence(sentence: Sentence, language: string): Sentence {
  return {
    ...sentence,
    tokens: sentence.tokens.map(token => isPunctuation(token) ? token : { ...token, lemmaId: wordId(language, token.lemmaId) }),
    grammarIds: sentence.grammarIds.map(id => grammarId(language, id)),
  }
}

function namespaceExercise<T extends Exercise>(exercise: T, language: string): T {
  return {
    ...exercise,
    ...(exercise.sentence ? { sentence: namespaceSentence(exercise.sentence, language) } : {}),
    ...(exercise.grammarIds ? { grammarIds: exercise.grammarIds.map(id => grammarId(language, id)) } : {}),
    ...(exercise.kind === 'build' ? { distractors: exercise.distractors.map(id => wordId(language, id)) } : {}),
  }
}

export function compileLanguage(source: LanguageSource, pack: Pack, audio: AudioLookup): LanguageCatalog {
  const language = languageSchema.parse(source.language)
  if (language.id !== pack.id) throw new Error(`El paquete ${pack.id} no corresponde al idioma ${language.id}`)
  const syllabus = syllabusSchema.parse(source.syllabus)
  if (syllabus.language !== language.id) throw new Error(`Temario de otro idioma: ${syllabus.language}`)
  const grammar = index(grammarSchema.array().parse(source.grammar), point => point.id)
  const words = index(wordSchema.array().parse(source.words), word => word.id)
  const forms = index(formRuleSchema.array().parse(source.forms ?? []), rule => rule.id)
  const levels = new Set(language.levels)
  for (const point of grammar.values()) {
    if (!levels.has(point.level)) throw new Error(`Nivel desconocido: ${point.level} (${point.id})`)
    for (const note of point.notes ?? []) {
      if (!pack.grammarNoteKinds.includes(note.kind)) throw new Error(`Tipo de nota desconocido: ${note.kind} (${point.id})`)
    }
  }
  // Lesson-independent checks of forms rules; i+1 waits for the lesson that declares each rule.
  for (const rule of forms.values()) {
    if (!grammar.has(rule.grammar)) throw new Error(`Gramática desconocida en formas: ${rule.grammar} (${rule.id})`)
    for (const example of rule.examples) {
      if (new Set(example.options).size !== example.options.length) throw new Error(`Opciones repetidas en formas: ${rule.id}`)
      const target = example.sentence.tokens[example.blank]
      if (!target || isPunctuation(target) || example.options[example.answer] !== target.surface) {
        throw new Error(`Respuesta inválida en formas: ${rule.id}`)
      }
    }
  }
  index(syllabus.units, unit => unit.id)
  const grammarUnit = new Map<string, number>()
  syllabus.units.forEach((unit, position) => {
    if (!levels.has(unit.level)) throw new Error(`Nivel desconocido: ${unit.level} (${unit.id})`)
    for (const id of unit.grammar) {
      requireValue(grammar, id, 'Gramática desconocida en el temario')
      if (grammarUnit.has(id)) throw new Error(`Gramática en dos unidades: ${id}`)
      grammarUnit.set(id, position)
    }
    for (const id of unit.vocab) {
      if (requireValue(words, id, 'Palabra desconocida en el temario').kind === 'name') {
        throw new Error(`Nombre propio en el vocabulario del temario: ${id}`)
      }
    }
  })

  const enrich = pack.enrichment?.createEnricher(source.data)
  const compiledWords: Word[] = [...words.values()].map(word => {
    const extra = enrich ? enrich(word) : word.extra
    if (extra !== undefined) pack.wordExtra.parse(extra)
    const sound = audio(wordAudioKey(language.id, word.id)) ?? audio(`word-${word.id}`)
    return {
      ...word,
      id: wordId(language.id, word.id),
      examples: word.examples.map(example => namespaceSentence(example, language.id)),
      ...(extra !== undefined ? { extra } : {}),
      ...(sound ? { audio: sound } : {}),
    }
  })
  const compiledGrammar: Grammar[] = [...grammar.values()].map(point => ({
    ...point,
    id: grammarId(language.id, point.id),
    examples: point.examples.map(example => namespaceSentence(example, language.id)),
    ...(point.explanationBlocks ? {
      explanationBlocks: mapExplanationSentences(point.explanationBlocks, sentence => namespaceSentence(sentence, language.id)),
    } : {}),
    ...(point.conceptChecks ? { conceptChecks: point.conceptChecks.map(check => namespaceExercise(check, language.id)) } : {}),
    ...(point.drills ? { drills: point.drills.map(drill => namespaceExercise(drill, language.id)) } : {}),
  }))
  const compiledForms: FormRule[] = [...forms.values()].map(rule => ({
    ...rule,
    id: formsId(language.id, rule.id),
    grammar: grammarId(language.id, rule.grammar),
    explanationBlocks: mapExplanationSentences(rule.explanationBlocks, sentence => namespaceSentence(sentence, language.id)),
    examples: rule.examples.map(example => ({ ...example, sentence: namespaceSentence(example.sentence, language.id) })),
  }))
  return {
    pack, units: syllabus.units, words, grammar, forms, grammarUnit,
    compiled: {
      language,
      syllabus: {
        ...syllabus,
        units: syllabus.units.map(unit => ({
          ...unit,
          grammar: unit.grammar.map(id => grammarId(language.id, id)),
          vocab: unit.vocab.map(id => wordId(language.id, id)),
        })),
      },
      grammar: compiledGrammar,
      forms: compiledForms,
      words: compiledWords,
    },
  }
}

export interface StorySource {
  story: unknown
  characters: unknown[]
  /** Chapter files of one language in order; `number` comes from the file name (`01.json`). */
  chapters: { number: number; data: unknown }[]
  /** Lore files of the same language (`lore/01.json`); absent or empty when the story has none. */
  lore?: { number: number; data: unknown }[]
}

export interface StoryResult { story: Story; chapters: Chapter[]; lore: Lore[]; warnings: string[] }

/** Compiles one story in one language with the i+1 rules of §3.7. */
export function compileStory(
  source: StorySource, catalog: LanguageCatalog, audio: AudioLookup, options: CompileOptions = {},
): StoryResult {
  const story = storySchema.parse(source.story)
  const lang = catalog.pack.id
  const range = story.languages[lang]
  if (!range) throw new Error(`La historia ${story.id} no declara el idioma ${lang}`)
  const characters = index(characterSchema.array().parse(source.characters), character => character.id)
  const unitIndex = new Map(catalog.units.map((unit, position) => [unit.id, position]))
  const from = requireValue(unitIndex, range.from, 'Unidad desconocida')
  const to = requireValue(unitIndex, range.to, 'Unidad desconocida')
  if (to < from) throw new Error(`Tramo del temario invertido: ${range.from}–${range.to}`)

  const warnings: string[] = []
  const missingAudio = (key: string) => {
    if (!options.allowMissingAudio) throw new Error(`Falta audio para ${key}`)
    warnings.push(key)
  }
  const checkImage = (path: string | undefined) => {
    if (path !== undefined && options.images && !options.images.has(path)) throw new Error(`Imagen no registrada: ${path}`)
  }

  // Units before `from` are known; their core vocabulary and grammar can be used anywhere.
  // `let`: a lore story is checked against a copy of the sets as they were at the end of its chapter.
  let knownWords = new Set(catalog.units.slice(0, from).flatMap(unit => unit.vocab))
  let knownGrammar = new Set(catalog.units.slice(0, from).flatMap(unit => unit.grammar))
  /** What is known at the end of each chapter, by chapter number, for the lore stories. */
  const knownAfter = new Map<number, { words: ReadonlySet<string>; grammar: ReadonlySet<string> }>()
  const lineIds = new Set<string>()
  // A forms rule is introduced once per story × language, like grammar and vocabulary.
  const introducedForms = new Set<string>()
  // Proper names are not vocabulary: their tokens need no introduction (§3.7).
  const isName = (id: string) => catalog.words.get(id)?.kind === 'name'
  const isKnown = (id: string) => knownWords.has(id) || isName(id)

  function checkSentence(sentence: Sentence, where: string) {
    for (const token of sentence.tokens) {
      if (isPunctuation(token)) {
        if (!catalog.pack.punctuation.test(token.surface) || token.reading !== token.surface) {
          throw new Error(`Puntuación inválida: ${token.surface} (${where})`)
        }
        continue
      }
      const word = requireValue(catalog.words, token.lemmaId, 'Lema desconocido')
      if (!isKnown(token.lemmaId)) throw new Error(`Lema no introducido: ${token.lemmaId} (${where})`)
      if (![word, ...(word.forms ?? [])].some(form => form.surface === token.surface && form.reading === token.reading)) {
        throw new Error(`Forma sin registrar: ${token.surface} (${word.id})`)
      }
    }
    for (const id of sentence.grammarIds) {
      requireValue(catalog.grammar, id, 'Gramática desconocida')
      if (!knownGrammar.has(id)) throw new Error(`Gramática no introducida: ${id} (${where})`)
    }
  }

  function checkExercise(exercise: Exercise, lines: ReadonlyMap<string, Line>) {
    if (exercise.sentence) checkSentence(exercise.sentence, exercise.id)
    for (const id of exercise.grammarIds ?? []) {
      if (!knownGrammar.has(id)) throw new Error(`Gramática no introducida: ${id} (${exercise.id})`)
    }
    if (exercise.kind === 'build') {
      for (const id of exercise.distractors) {
        if (!isKnown(id)) throw new Error(`Opción adelantada: ${id} (${exercise.id})`)
        if (exercise.sentence.tokens.some(token => token.lemmaId === id)) throw new Error(`Distractor repetido: ${exercise.id}`)
      }
      return
    }
    const answers = exercise.kind === 'choice' ? exercise.options.map(option => option.es) : exercise.options
    if (new Set(answers).size !== answers.length || exercise.answer >= answers.length) {
      throw new Error(`Respuesta inválida: ${exercise.id}`)
    }
    if (exercise.kind === 'choice') {
      if (exercise.lineId !== undefined && !lines.has(exercise.lineId)) throw new Error(`Falta línea: ${exercise.id}`)
      return
    }
    const target = exercise.sentence.tokens[exercise.blank]
    if (!target || isPunctuation(target) || exercise.options[exercise.answer] !== target.surface) {
      throw new Error(`Respuesta inválida: ${exercise.id}`)
    }
  }

  function compileLine(line: Line): CompiledLine {
    if (lineIds.has(line.id)) throw new Error(`Identificador duplicado: ${line.id}`)
    lineIds.add(line.id)
    const character = requireValue(characters, line.speaker, 'Personaje desconocido')
    const speakerName = character.names[lang]
    if (!speakerName) throw new Error(`Personaje sin nombre en ${lang}: ${character.id}`)
    const portrait = portraitOf(character, line.expression)
    // Cast portraits are always accepted; expression portraits must be registered art.
    if (portrait !== character.portraits.neutral) checkImage(portrait)
    if (isInterfaceLine(line)) return { ...line, speakerName, portrait }
    checkSentence(line, line.id)
    if (!character.voices[lang]) throw new Error(`Personaje sin voz en ${lang}: ${character.id}`)
    const key = lineAudioKey(story.id, lang, line.id)
    const sound = audio(key)
    if (!sound) missingAudio(key)
    return { ...namespaceSentence(line, lang), ...lineFields(line), speakerName, portrait, ...(sound ? { audio: sound } : {}) }
  }

  /**
   * Adds a prep's words to the known set and checks its cards; `where` is appended to the
   * reintroduction error. Every prep word, card or not, needs its word audio: the prep shows a
   * card for each one.
   */
  function introduceVocab(prep: { vocab: string[]; cards: string[] }, where: string) {
    for (const id of prep.vocab) {
      if (requireValue(catalog.words, id, 'Lema desconocido').kind === 'name') throw new Error(`Nombre propio en el vocabulario: ${id}`)
      if (knownWords.has(id)) throw new Error(`Lema reintroducido: ${id}${where}`)
      knownWords.add(id)
    }
    index(prep.cards, id => id)
    for (const id of prep.cards) {
      if (isName(id)) throw new Error(`Nombre propio como tarjeta: ${id}`)
      if (!prep.vocab.includes(id)) throw new Error(`Tarjeta fuera del vocabulario: ${id}`)
    }
    for (const id of prep.vocab) {
      const key = wordAudioKey(lang, id)
      if (!audio(key) && !audio(`word-${id}`)) missingAudio(key)
    }
  }

  /** Word examples pass i+1 once their prep is known (grammar examples wait for the lesson's grammar). */
  function checkVocabExamples(vocab: readonly string[]) {
    for (const id of vocab) {
      for (const example of catalog.words.get(id)!.examples) {
        checkSentence(example, `ejemplo de ${id}`)
        if (!example.tokens.some(token => token.lemmaId === id)) throw new Error(`Ejemplo sin lema: ${id}`)
      }
    }
  }

  const chapters = source.chapters.map(({ number, data }): Chapter => {
    const chapter: ChapterSource = chapterSchema.parse(data)
    const expectedId = chapterId(story.id, lang, number)
    if (chapter.id !== expectedId) throw new Error(`Identificador de capítulo inesperado: ${chapter.id} (se esperaba ${expectedId})`)
    checkImage(chapter.cover)
    checkImage(chapter.opening)
    checkImage(chapter.closing.panel)
    const recap = chapter.recap?.map(compileLine)
    const lessons = chapter.lessons.map((lesson, position) => {
      const expectedLesson = lessonId(chapter.id, position + 1)
      if (lesson.id !== expectedLesson) throw new Error(`Identificador de lección inesperado: ${lesson.id} (se esperaba ${expectedLesson})`)
      const unit = requireValue(unitIndex, lesson.unit, 'Unidad desconocida')
      if (unit < from || unit > to) throw new Error(`Unidad fuera del tramo de la historia: ${lesson.unit} (${lesson.id})`)
      for (const id of lesson.prep.grammar) {
        const point = requireValue(catalog.grammar, id, 'Gramática desconocida')
        const pointUnit = catalog.grammarUnit.get(id)
        if (pointUnit === undefined) throw new Error(`Gramática fuera del temario: ${id}`)
        if (pointUnit > unit) throw new Error(`Gramática de una unidad posterior: ${id} (${lesson.id})`)
        if (knownGrammar.has(id)) throw new Error(`Gramática reintroducida: ${id}`)
        if (!point.conceptChecks?.length || (point.drills?.length ?? 0) < 3) {
          throw new Error(`La gramática necesita preguntas de concepto y tres ejercicios: ${id}`)
        }
        knownGrammar.add(id)
      }
      introduceVocab(lesson.prep, '')
      checkVocabExamples(lesson.prep.vocab)
      for (const id of lesson.prep.grammar) {
        const point = catalog.grammar.get(id)!
        point.examples.forEach(example => checkSentence(example, `ejemplo de ${id}`))
        mapExplanationSentences(point.explanationBlocks ?? [], sentence => {
          checkSentence(sentence, `explicación de ${id}`)
          return sentence
        })
        for (const exercise of [...point.conceptChecks!, ...point.drills!]) checkExercise(exercise, new Map())
      }
      // Forms are checked after this lesson's grammar and vocabulary are known, like grammar examples.
      index(lesson.prep.forms, id => id)
      for (const id of lesson.prep.forms) {
        const rule = requireValue(catalog.forms, id, 'Formas desconocidas')
        if (introducedForms.has(id)) throw new Error(`Formas reintroducidas: ${id} (${lesson.id})`)
        introducedForms.add(id)
        if (!knownGrammar.has(rule.grammar)) throw new Error(`Gramática de formas no introducida: ${rule.grammar} (${id}, ${lesson.id})`)
        rule.examples.forEach(example => checkSentence(example.sentence, `ejemplo de formas ${id}`))
        mapExplanationSentences(rule.explanationBlocks, sentence => {
          checkSentence(sentence, `explicación de formas ${id}`)
          return sentence
        })
      }
      checkImage(lesson.scene.panel)
      checkImage(lesson.scene.background)
      const lines = lesson.scene.lines.map(compileLine)
      const sceneLines = index(lesson.scene.lines, line => line.id)
      lesson.questions.forEach(question => checkExercise(question, sceneLines))
      return {
        ...lesson,
        prep: {
          grammar: lesson.prep.grammar.map(id => grammarId(lang, id)),
          vocab: lesson.prep.vocab.map(id => wordId(lang, id)),
          cards: lesson.prep.cards.map(id => wordId(lang, id)),
          forms: lesson.prep.forms.map(id => formsId(lang, id)),
        },
        scene: { ...lesson.scene, lines },
        questions: lesson.questions.map(question => namespaceExercise(question, lang)),
      }
    })
    // The closing prose and its evaluation introduce nothing new.
    chapter.closing.prose.flat().forEach((sentence, i) => checkSentence(sentence, `${chapter.id} cierre ${i + 1}`))
    const allLines = new Map(chapter.lessons.flatMap(lesson => lesson.scene.lines.map(line => [line.id, line] as const)))
    chapter.closing.evaluation.forEach(exercise => checkExercise(exercise, allLines))
    knownAfter.set(number, { words: new Set(knownWords), grammar: new Set(knownGrammar) })
    return {
      id: chapter.id, title: chapter.title, cover: chapter.cover,
      ...(chapter.opening ? { opening: chapter.opening } : {}),
      story: story.id,
      language: lang,
      ...(recap ? { recap } : {}),
      lessons,
      closing: {
        ...(chapter.closing.panel ? { panel: chapter.closing.panel } : {}),
        prose: chapter.closing.prose.map(paragraph => paragraph.map(sentence => namespaceSentence(sentence, lang))),
        evaluation: chapter.closing.evaluation.map(exercise => namespaceExercise(exercise, lang)),
      },
    }
  })

  // Lore stories (§3.7): after every chapter, so their words never become known to later chapters.
  const lore = (source.lore ?? []).map(({ number, data }): Lore => {
    const entry: LoreSource = loreSchema.parse(data)
    const expectedId = loreId(story.id, lang, number)
    if (entry.id !== expectedId) throw new Error(`Identificador de lore inesperado: ${entry.id} (se esperaba ${expectedId})`)
    const known = knownAfter.get(entry.after)
    if (!known) throw new Error(`Capítulo desconocido en el lore: ${entry.after} (${entry.id})`)
    const featuring = entry.featuring.map(id => {
      const character = characters.get(id)
      if (!character) throw new Error(`Personaje desconocido en featuring: ${id} (${entry.id})`)
      const name = character.names[lang]
      if (!name) throw new Error(`Personaje sin nombre en ${lang}: ${id}`)
      return { id, name, portrait: character.portraits.neutral! }
    })
    knownWords = new Set(known.words)
    knownGrammar = new Set(known.grammar)
    checkImage(entry.cover)
    introduceVocab(entry.prep, ` (${entry.id})`)
    checkVocabExamples(entry.prep.vocab)
    const sections = entry.sections.map((section, index): LoreSection => {
      checkImage(section.panel)
      const lines = section.lines.map(compileLine)
      // The joined clip of the section plays the story continuously (§3.7); line clips stay.
      const key = sectionAudioKey(story.id, lang, entry.id, index)
      const sound = audio(key)
      const timings = sound ? options.timings?.(key) : undefined
      if (timings && timings.length !== lines.length) throw new Error(`Tiempos desalineados: ${key}`)
      if (!sound || !timings) missingAudio(key)
      return { ...section, lines, ...(sound && timings ? { audio: sound, timings } : {}) }
    })
    const lines = index(entry.sections.flatMap(section => section.lines), line => line.id)
    entry.questions.forEach(question => checkExercise(question, lines))
    return {
      ...entry,
      story: story.id,
      language: lang,
      featuring,
      prep: {
        grammar: [],
        vocab: entry.prep.vocab.map(id => wordId(lang, id)),
        cards: entry.prep.cards.map(id => wordId(lang, id)),
        forms: [],
      },
      sections,
      questions: entry.questions.map(question => namespaceExercise(question, lang)),
    }
  })
  return { story, chapters, lore, warnings }
}

/**
 * Forms rules of a language that no lesson of any of its stories declares. `build.ts` reports
 * them as a warning instead of failing: a rule can be written ahead of the lesson that will teach
 * it, and an undeclared rule never reaches the deck, so it cannot break i+1 for the learner.
 */
export function undeclaredForms(language: CompiledLanguage, chapters: readonly Chapter[]): string[] {
  const declared = new Set(chapters.flatMap(chapter => chapter.lessons.flatMap(lesson => lesson.prep.forms)))
  return language.forms.map(rule => rule.id).filter(id => !declared.has(id))
}

function lineFields(line: Exclude<Line, { text: unknown }>) {
  const { id, kind, speaker, expression } = line
  return { id, kind, speaker, ...(expression ? { expression } : {}) }
}

function portraitOf(character: Character, expression = 'neutral'): string {
  const portrait = character.portraits[expression]
  if (!portrait) throw new Error(`Expresión sin retrato: ${character.id}-${expression}`)
  return portrait
}
