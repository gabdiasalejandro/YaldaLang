import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { japanese } from '../../packages/lang-ja/src/index'
import type { CompiledLine } from '../../packages/shared/src/content'
import { compileLanguage, compileStory, undeclaredForms, type CompileOptions } from './compile'

const lang = 'content/languages/ja'
// Fixtures are mutated freely to break one rule at a time.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const read = (path: string): any => JSON.parse(readFileSync(path, 'utf8'))
const list = (dir: string) => readdirSync(dir).filter(f => f.endsWith('.json')).sort().flatMap(f => read(join(dir, f)))

function languageSource() {
  return {
    language: read(join(lang, 'language.json')), syllabus: read(join(lang, 'syllabus.json')),
    grammar: list(join(lang, 'grammar')), words: list(join(lang, 'vocab')), data: { kanji: list(join(lang, 'kanji')) },
  }
}
function storySource() {
  return {
    story: read('content/stories/tokyo/story.json'),
    characters: read('content/stories/tokyo/characters.json'),
    chapters: [{ number: 1, data: read('content/stories/tokyo/ja/chapters/01.json') }],
  }
}
const audio = (key: string) => `/audio/${key}.wav`
const silent = () => undefined
const catalog = (source = languageSource()) => compileLanguage(source, japanese, audio)
/** One sentence timing per section clip: the lore fixtures have one line per section. */
const timings = (key: string) => /\/s\d+$/.test(key) ? [{ start: 0, end: 1.5 }] : undefined
const compile = (source = storySource(), options: CompileOptions = {}, language = catalog()) =>
  compileStory(source, language, audio, { timings, ...options })
const lesson = (source: ReturnType<typeof storySource>) => source.chapters[0]!.data.lessons[0]

describe('language compilation', () => {
  it('namespaces word and grammar ids and enriches words with their kanji', () => {
    const { compiled } = catalog()
    const nakama = compiled.words.find(word => word.id === 'ja:w:nakama')!
    expect((nakama.extra as { kanji: { symbol: string }[] }).kanji.map(k => k.symbol)).toEqual(['仲', '間'])
    expect(nakama.examples[0]!.tokens[0]!.lemmaId).toMatch(/^ja:w:/)
    expect(compiled.grammar.find(point => point.id === 'ja:g:identity')?.examples[0]!.grammarIds).toEqual(['ja:g:identity'])
    expect(compiled.syllabus.units[0]!.grammar).toEqual(['ja:g:identity'])
  })

  it('rejects grammar note kinds the language pack does not define', () => {
    const source = languageSource()
    source.grammar[0].notes.push({ kind: 'slang', text: { es: 'x' } })
    expect(() => catalog(source)).toThrow('Tipo de nota desconocido: slang')
  })

  it('rejects a syllabus that lists the same grammar point in two units', () => {
    const source = languageSource()
    source.syllabus.units[1].grammar.push('identity')
    expect(() => catalog(source)).toThrow('Gramática en dos unidades: identity')
  })
})

describe('story compilation (story × language)', () => {
  it('compiles chapters with namespaced cards, resolved speakers and line audio', () => {
    const [chapter] = compile().chapters
    const first = chapter!.lessons[0]!
    expect(chapter!.id).toBe('tokyo-ja-c01')
    expect(first.prep.cards).toEqual(['ja:w:watashi', 'ja:w:nakama', 'ja:w:teki'])
    expect(first.scene.lines[1]).toMatchObject({ speakerName: 'Ren', audio: '/audio/tokyo/ja/c01-l1-ren.wav' })
    expect(first.scene.lines[1]).toMatchObject({ tokens: [{ lemmaId: 'ja:w:watashi' }, { lemmaId: 'ja:w:wa' }, {}, {}, { lemmaId: 'punct' }] })
  })

  it('keeps the opening and closing panels of a chapter, and omits them when absent', () => {
    const source = storySource()
    const plain = compile(source).chapters[0]!
    expect(plain).not.toHaveProperty('opening')
    expect(plain.closing).not.toHaveProperty('panel')
    const data = source.chapters[0]!.data
    data.opening = data.cover
    data.closing = { ...data.closing, panel: data.cover }
    const [chapter] = compile(source).chapters
    expect(chapter!.opening).toBe(data.cover)
    expect(chapter!.closing.panel).toBe(data.cover)
  })

  it('accepts mentor narration in the interface language without tokens or audio', () => {
    // Only studied-language lines and card words have audio here.
    const studied = (key: string) => /\/word\/|tokyo\/ja\/c01-/.test(key) ? audio(key) : undefined
    const [chapter] = compileStory(storySource(), catalog(), studied).chapters
    const narration = chapter!.lessons[0]!.scene.lines[0]!
    expect(narration).toMatchObject({ kind: 'narration', text: { es: expect.any(String) }, speakerName: 'Hayato' })
    expect(narration).not.toHaveProperty('audio')
  })

  it('treats units before the story range as known', () => {
    const source = storySource()
    source.story.languages.ja.from = 'n5-02'
    lesson(source).unit = 'n5-02'
    // identity (unit n5-01) is now known, so introducing it again is a reintroduction.
    expect(() => compile(source)).toThrow('Gramática reintroducida: identity')
  })

  it('rejects a word the story has not introduced yet (i+1)', () => {
    const source = storySource()
    lesson(source).prep.vocab = lesson(source).prep.vocab.filter((id: string) => id !== 'wa')
    expect(() => compile(source)).toThrow('Lema no introducido: wa')
  })

  describe('proper names (kind: name)', () => {
    const named = (id: string) => {
      const source = languageSource()
      source.words.find((word: { id: string }) => word.id === id).kind = 'name'
      return catalog(source)
    }
    const withoutName = (id: string) => {
      const source = storySource()
      for (const l of source.chapters[0]!.data.lessons) l.prep.vocab = l.prep.vocab.filter((v: string) => v !== id)
      return source
    }

    it('lets tokens use a name the story never introduces', () => {
      const [chapter] = compile(withoutName('sui'), {}, named('sui')).chapters
      expect(chapter!.lessons[0]!.prep.vocab).not.toContain('ja:w:sui')
    })

    it('still checks the surface and reading of a name token', () => {
      const source = withoutName('ren')
      const line = lesson(source).scene.lines.find((l: { tokens?: { lemmaId: string }[] }) => l.tokens?.some(t => t.lemmaId === 'ren'))
      line.tokens.find((t: { lemmaId: string }) => t.lemmaId === 'ren').surface = 'れん'
      expect(() => compile(source, {}, named('ren'))).toThrow('Forma sin registrar: れん (ren)')
    })

    it('rejects a name in the lesson vocabulary', () => {
      const source = storySource()
      if (!lesson(source).prep.vocab.includes('ren')) lesson(source).prep.vocab.push('ren')
      expect(() => compile(source, {}, named('ren'))).toThrow('Nombre propio en el vocabulario: ren')
    })

    it('rejects a name as a card', () => {
      const source = withoutName('ren')
      lesson(source).prep.cards.push('ren')
      expect(() => compile(source, {}, named('ren'))).toThrow('Nombre propio como tarjeta: ren')
    })

    it('rejects a name in the syllabus vocabulary', () => {
      const source = languageSource()
      source.words.find((word: { id: string }) => word.id === 'ren').kind = 'name'
      source.syllabus.units[0].vocab.push('ren')
      expect(() => catalog(source)).toThrow('Nombre propio en el vocabulario del temario: ren')
    })
  })

  it('rejects grammar from a later unit than the lesson', () => {
    const source = storySource()
    lesson(source).prep.grammar.push('negation')
    expect(() => compile(source)).toThrow('Gramática de una unidad posterior: negation')
  })

  it('rejects a lesson whose unit lies outside the story range', () => {
    const source = storySource()
    source.story.languages.ja.to = 'n5-01'
    source.story.languages.ja.from = 'n5-01'
    lesson(source).unit = 'n5-02'
    expect(() => compile(source)).toThrow('Unidad fuera del tramo de la historia: n5-02')
  })

  it('requires concept checks and three drills for every grammar point a lesson introduces', () => {
    const source = languageSource()
    const identity = source.grammar.find((point: { id: string }) => point.id === 'identity')
    delete identity.drills
    expect(() => compile(storySource(), {}, catalog(source))).toThrow('La gramática necesita preguntas de concepto y tres ejercicios: identity')
  })

  it('keeps the closing prose free of anything new', () => {
    const source = storySource()
    source.chapters[0]!.data.closing.prose[0][0].grammarIds.push('location')
    expect(() => compile(source)).toThrow('Gramática no introducida: location')
  })

  it('requires every evaluation question to declare its grammar', () => {
    const source = storySource()
    delete source.chapters[0]!.data.closing.evaluation[0].grammarIds
    expect(() => compile(source)).toThrow()
  })

  it('checks punctuation with the language pack', () => {
    const source = storySource()
    lesson(source).scene.lines[1].tokens.at(-1).surface = '.'
    lesson(source).scene.lines[1].tokens.at(-1).reading = '.'
    expect(() => compile(source)).toThrow('Puntuación inválida: .')
  })

  it('checks that a cloze answer is the blanked token', () => {
    const source = storySource()
    lesson(source).questions[1].answer = 1
    expect(() => compile(source)).toThrow('Respuesta inválida: c01-l1-q-topic')
  })

  it('requires the chapter id to follow <story>-<lang>-c<NN>', () => {
    const source = storySource()
    source.chapters[0]!.number = 2
    expect(() => compile(source)).toThrow('Identificador de capítulo inesperado')
  })

  it('fails on missing line audio unless the transition flag downgrades it to a warning', () => {
    const language = catalog()
    expect(() => compileStory(storySource(), language, silent)).toThrow('Falta audio para ja/word/watashi')
    const { warnings } = compileStory(storySource(), language, silent, { allowMissingAudio: true })
    expect(warnings).toContain('tokyo/ja/c01-l1-ren')
    expect(warnings).toContain('ja/word/nakama')
    expect(warnings.some(key => key.includes('c01-l1-arrive'))).toBe(false)
  })

  it('fails on missing audio of a prep word that is not a card', () => {
    const language = catalog()
    expect(lesson(storySource()).prep.cards).not.toContain('wa')
    const noParticle = (key: string) => ['ja/word/wa', 'word-wa'].includes(key) ? undefined : audio(key)
    expect(() => compileStory(storySource(), language, noParticle)).toThrow('Falta audio para ja/word/wa')
    expect(compileStory(storySource(), language, noParticle, { allowMissingAudio: true }).warnings).toEqual(['ja/word/wa'])
    const prep = compileStory(storySource(), language, audio).chapters[0]!.lessons[0]!.prep
    expect(prep.vocab).toContain('ja:w:wa')
    expect(language.compiled.words.find(word => word.id === 'ja:w:wa')!.audio).toBe('/audio/ja/word/wa.wav')
  })
})


describe('didactic explanation tables', () => {
  const fixture = () => {
    const source = languageSource()
    const point = source.grammar.find((g: { id: string }) => g.id === 'identity')
    const table = point.explanationBlocks.find((b: { kind: string }) => b.kind === 'table')
    return { source, table }
  }

  it('namespaces table examples just like other examples', () => {
    const point = catalog().compiled.grammar.find(g => g.id === 'ja:g:identity')!
    const table = point.explanationBlocks!.find(b => b.kind === 'table')!
    expect(table.kind).toBe('table')
    if (table.kind !== 'table') return
    const cell = table.rows[0]![1]!
    expect(cell.kind).toBe('example')
    if (cell.kind !== 'example') return
    expect(cell.sentence.grammarIds).toEqual(['ja:g:identity'])
    expect(cell.sentence.tokens.filter(t => t.lemmaId !== 'punct').every(t => t.lemmaId.startsWith('ja:w:'))).toBe(true)
  })

  it('rejects ragged tables and missing translations', () => {
    const { source, table } = fixture()
    table.rows[0].pop()
    expect(() => catalog(source)).toThrow()
    const second = fixture()
    second.table.columns[0] = {}
    expect(() => catalog(second.source)).toThrow()
  })

  it('requires text row headings', () => {
    const { source, table } = fixture()
    table.rows[0][0] = table.rows[0][1]
    expect(() => catalog(source)).toThrow()
  })

  it('rejects vocabulary not yet introduced in a table example', () => {
    const { source, table } = fixture()
    const word = source.words.find((w: { id: string }) => w.id === 'taberu')
    table.rows[0][1].sentence.tokens = [{ surface: word.surface, reading: word.reading, lemmaId: word.id }]
    expect(() => compile(storySource(), {}, catalog(source))).toThrow('Lema no introducido: taberu')
  })

  it('rejects future grammar and unregistered forms inside tables', () => {
    const { source, table } = fixture()
    table.rows[0][1].sentence.grammarIds.push('location')
    expect(() => compile(storySource(), {}, catalog(source))).toThrow('Gramática no introducida: location')
    const second = fixture()
    second.table.rows[0][1].sentence.tokens[0].surface = 'incorrecto'
    expect(() => compile(storySource(), {}, catalog(second.source))).toThrow('Forma sin registrar')
  })
})

describe('forms rules (prep.forms)', () => {
  const identityExample = () => languageSource().grammar.find((g: { id: string }) => g.id === 'identity').examples[0]
  // Lesson 1 of Tokyo introduces `identity`; だ is the token at index 3 of its first example.
  const rule = () => ({
    id: 'copula-da', title: { es: 'Cópula だ' }, kind: 'rule', grammar: 'identity', pattern: 'N + だ',
    explanationBlocks: [{
      kind: 'table', title: { es: 'Casual y formal' }, columns: [{ es: 'Registro' }, { es: 'Ejemplo' }],
      rows: [[{ kind: 'text', text: { es: 'Casual' } }, { kind: 'example', sentence: identityExample() }]],
    }],
    examples: [{ sentence: identityExample(), blank: 3, base: 'だ', options: ['だ', 'です', 'じゃない'], answer: 0 }],
  })
  const withRule = (edit: (r: ReturnType<typeof rule>) => void = () => {}) => {
    const source = { ...languageSource(), forms: [rule()] }
    edit(source.forms[0]!)
    return source
  }
  const declaring = (...forms: string[]) => {
    const source = storySource()
    lesson(source).prep.forms = forms
    return source
  }

  it('compiles a rule with namespaced ids and namespaces prep.forms', () => {
    const language = catalog(withRule())
    const compiled = language.compiled.forms[0]!
    expect(compiled.id).toBe('ja:f:copula-da')
    expect(compiled.grammar).toBe('ja:g:identity')
    expect(compiled.examples[0]!.sentence.tokens[0]!.lemmaId).toBe('ja:w:watashi')
    expect(compiled.examples[0]!.sentence.grammarIds).toEqual(['ja:g:identity'])
    const table = compiled.explanationBlocks[0]!
    if (table.kind !== 'table') throw new Error('expected a table')
    const cell = table.rows[0]![1]!
    expect(cell.kind === 'example' && cell.sentence.tokens[0]!.lemmaId).toBe('ja:w:watashi')
    const [chapter] = compile(declaring('copula-da'), {}, language).chapters
    expect(chapter!.lessons[0]!.prep.forms).toEqual(['ja:f:copula-da'])
  })

  it('still compiles a lesson without forms as before', () => {
    const [chapter] = compile().chapters
    const first = chapter!.lessons[0]!
    expect(first.prep).toEqual({
      grammar: ['ja:g:identity'],
      vocab: ['ja:w:watashi', 'ja:w:wa', 'ja:w:da', 'ja:w:desu', 'ja:w:nakama', 'ja:w:teki'],
      cards: ['ja:w:watashi', 'ja:w:nakama', 'ja:w:teki'],
      forms: [],
    })
    expect(catalog().compiled.forms).toEqual([])
  })

  it('rejects a forms example that breaks i+1 at the introducing lesson', () => {
    const language = catalog(withRule(r => { r.examples[0]!.sentence.grammarIds.push('negation') }))
    expect(() => compile(declaring('copula-da'), {}, language)).toThrow('Gramática no introducida: negation (ejemplo de formas copula-da)')
  })

  it('rejects an explanation-table example that breaks i+1 at the introducing lesson', () => {
    const language = catalog(withRule(r => {
      const cell = r.explanationBlocks[0]!.rows[0]![1] as { sentence: { tokens: unknown[] } }
      cell.sentence.tokens = [{ surface: '学生', reading: 'がくせい', lemmaId: 'gakusei' }]
    }))
    expect(() => compile(declaring('copula-da'), {}, language)).toThrow('Lema no introducido: gakusei (explicación de formas copula-da)')
  })

  it('rejects a blanked token whose surface is not the answer', () => {
    expect(() => catalog(withRule(r => { r.examples[0]!.answer = 1 }))).toThrow('Respuesta inválida en formas: copula-da')
    expect(() => catalog(withRule(r => { r.examples[0]!.blank = 4 }))).toThrow('Respuesta inválida en formas: copula-da')
    expect(() => catalog(withRule(r => { r.examples[0]!.blank = 9 }))).toThrow('Respuesta inválida en formas: copula-da')
  })

  it('rejects an answer out of range', () => {
    expect(() => catalog(withRule(r => { r.examples[0]!.answer = 3 }))).toThrow('Respuesta inválida en formas: copula-da')
  })

  it('rejects repeated options', () => {
    expect(() => catalog(withRule(r => { r.examples[0]!.options = ['だ', 'です', 'です'] }))).toThrow('Opciones repetidas en formas: copula-da')
  })

  it('rejects a lesson that declares an unknown forms rule', () => {
    expect(() => compile(declaring('ghost'), {}, catalog(withRule()))).toThrow('Formas desconocidas: ghost')
  })

  it('rejects a forms rule declared twice in a story × language', () => {
    const source = declaring('copula-da')
    source.chapters[0]!.data.lessons[1].prep.forms = ['copula-da']
    expect(() => compile(source, {}, catalog(withRule()))).toThrow('Formas reintroducidas: copula-da (tokyo-ja-c01-l2)')
  })

  it('rejects a rule whose grammar is not introduced at or before the lesson', () => {
    const language = catalog(withRule(r => { r.grammar = 'negation' }))
    expect(() => compile(declaring('copula-da'), {}, language)).toThrow('Gramática de formas no introducida: negation (copula-da, tokyo-ja-c01-l1)')
    const later = declaring()
    later.chapters[0]!.data.lessons[1].prep.forms = ['copula-da']
    expect(compile(later, {}, language).chapters[0]!.lessons[1]!.prep.forms).toEqual(['ja:f:copula-da'])
  })

  it('rejects a rule whose grammar does not exist', () => {
    expect(() => catalog(withRule(r => { r.grammar = 'ghost' }))).toThrow('Gramática desconocida en formas: ghost')
  })

  it('reports a rule no lesson declares as a warning, not an error', () => {
    const language = catalog(withRule())
    const unused = compile(storySource(), {}, language)
    expect(undeclaredForms(language.compiled, unused.chapters)).toEqual(['ja:f:copula-da'])
    const used = compile(declaring('copula-da'), {}, language)
    expect(undeclaredForms(language.compiled, used.chapters)).toEqual([])
  })
})

describe('lore stories', () => {
  // Chapter 1 of Tokyo knows kore, wa, watashi, no, desu and demonstratives/possession/identity;
  // 灯 (akari) is introduced only in chapter 2, so the lore can introduce it after chapter 1.
  const loreLine = (id: string) => ({
    id, kind: 'narration', speaker: 'hayato',
    tokens: [
      { surface: 'これ', reading: 'これ', lemmaId: 'kore' }, { surface: 'は', reading: 'わ', lemmaId: 'wa' },
      { surface: '私', reading: 'わたし', lemmaId: 'watashi' }, { surface: 'の', reading: 'の', lemmaId: 'no' },
      { surface: '灯', reading: 'あかり', lemmaId: 'akari' }, { surface: 'です', reading: 'です', lemmaId: 'desu' },
      { surface: '。', reading: '。', lemmaId: 'punct' },
    ],
    translation: { es: 'Esta es mi luz.' }, grammarIds: ['demonstratives', 'possession', 'identity'],
  })
  const loreData = () => ({
    id: 'tokyo-ja-lore01', title: { es: 'La luz' }, cover: '/stories/tokyo/lore/cover.webp', after: 1,
    prep: { vocab: ['akari'], cards: ['akari'] },
    sections: [{ panel: '/stories/tokyo/lore/01.webp', lines: [loreLine('lore01-1')] }],
    questions: [{
      id: 'lore01-q1', kind: 'choice', prompt: { es: '¿De quién es la luz?' }, lineId: 'lore01-1',
      options: [{ es: 'De quien habla' }, { es: 'De un enemigo' }], answer: 0, feedback: { es: '私の灯.' },
    }],
  })
  const withLore = (edit: (l: ReturnType<typeof loreData>) => void = () => {}) => {
    const data = loreData()
    edit(data)
    return { ...storySource(), lore: [{ number: 1, data }] }
  }

  it('compiles a valid lore with namespaced prep, lines and audio', () => {
    const { lore } = compile(withLore())
    expect(lore).toHaveLength(1)
    const entry = lore[0]!
    expect(entry).toMatchObject({ id: 'tokyo-ja-lore01', story: 'tokyo', language: 'ja', after: 1 })
    expect(entry.prep).toEqual({ grammar: [], vocab: ['ja:w:akari'], cards: ['ja:w:akari'], forms: [] })
    expect(entry.sections[0]!.panel).toBe('/stories/tokyo/lore/01.webp')
    expect(entry.sections[0]!.lines[0]).toMatchObject({
      speakerName: 'Hayato', audio: '/audio/tokyo/ja/lore01-1.wav',
      grammarIds: ['ja:g:demonstratives', 'ja:g:possession', 'ja:g:identity'],
    })
    const line = entry.sections[0]!.lines[0]! as Extract<CompiledLine, { tokens: unknown }>
    expect(line.tokens.map(token => token.lemmaId))
      .toEqual(['ja:w:kore', 'ja:w:wa', 'ja:w:watashi', 'ja:w:no', 'ja:w:akari', 'ja:w:desu', 'punct'])
    expect(entry.questions[0]).toMatchObject({ id: 'lore01-q1', lineId: 'lore01-1' })
  })

  it('compiles a story without lore exactly as before', () => {
    const before = compile()
    expect(before.lore).toEqual([])
    expect(compile(withLore()).chapters).toEqual(before.chapters)
  })

  it('requires the lore id to follow <story>-<lang>-loreNN', () => {
    expect(() => compile(withLore(l => { l.id = 'tokyo-ja-lore02' }))).toThrow('Identificador de lore inesperado: tokyo-ja-lore02')
  })

  it('rejects an `after` that is not a chapter of the story × language', () => {
    expect(() => compile(withLore(l => { l.after = 7 }))).toThrow('Capítulo desconocido en el lore: 7 (tokyo-ja-lore01)')
  })

  it('rejects a word not known by the end of chapter `after` nor in its prep', () => {
    expect(() => compile(withLore(l => { l.prep = { vocab: [], cards: [] } }))).toThrow('Lema no introducido: akari (lore01-1)')
  })

  it('introduces no grammar', () => {
    expect(() => compile(withLore(l => { l.sections[0]!.lines[0]!.grammarIds.push('location') })))
      .toThrow('Gramática no introducida: location (lore01-1)')
  })

  it('rejects a word already known by then', () => {
    expect(() => compile(withLore(l => { l.prep.vocab.push('kore') }))).toThrow('Lema reintroducido: kore (tokyo-ja-lore01)')
  })

  it('rejects a card outside its vocabulary and a proper name', () => {
    expect(() => compile(withLore(l => { l.prep.cards.push('doko') }))).toThrow('Tarjeta fuera del vocabulario: doko')
    const source = languageSource()
    source.words.find((word: { id: string }) => word.id === 'ren').kind = 'name'
    expect(() => compile(withLore(l => { l.prep.vocab.push('ren') }), {}, catalog(source))).toThrow('Nombre propio en el vocabulario: ren')
  })

  it('keeps lore words out of the known words of later chapters', () => {
    const source = withLore()
    source.chapters.push({ number: 2, data: read('content/stories/tokyo/ja/chapters/02.json') })
    const language = compileLanguage({ ...languageSource(), forms: list(join(lang, 'forms')) }, japanese, audio)
    // Chapter 2 introduces 灯 itself: it is not a reintroduction although the lore taught it first.
    const { chapters, lore } = compile(source, {}, language)
    expect(chapters[1]!.lessons[3]!.prep.vocab).toContain('ja:w:akari')
    expect(lore[0]!.prep.vocab).toEqual(['ja:w:akari'])
  })

  it('attaches each section its joined clip and sentence timings', () => {
    const section = compile(withLore()).lore[0]!.sections[0]!
    expect(section.audio).toBe('/audio/tokyo/ja/tokyo-ja-lore01/s1.wav')
    expect(section.timings).toEqual([{ start: 0, end: 1.5 }])
    // The line clips stay, with their keys unchanged.
    expect(section.lines[0]!.audio).toBe('/audio/tokyo/ja/lore01-1.wav')
  })

  it('fails without a section clip or its timings, unless audio may be missing', () => {
    const language = catalog()
    const noSection = (key: string) => key.endsWith('/s1') ? undefined : audio(key)
    expect(() => compileStory(withLore(), language, noSection, { timings })).toThrow('Falta audio para tokyo/ja/tokyo-ja-lore01/s1')
    expect(() => compileStory(withLore(), language, audio)).toThrow('Falta audio para tokyo/ja/tokyo-ja-lore01/s1')
    const lenient = compileStory(withLore(), language, noSection, { timings, allowMissingAudio: true })
    expect(lenient.warnings).toEqual(['tokyo/ja/tokyo-ja-lore01/s1'])
    expect(lenient.lore[0]!.sections[0]).not.toHaveProperty('audio')
    expect(lenient.lore[0]!.sections[0]).not.toHaveProperty('timings')
    const misaligned = () => [{ start: 0, end: 1 }, { start: 1.2, end: 2 }]
    expect(() => compile(withLore(), { timings: misaligned })).toThrow('Tiempos desalineados: tokyo/ja/tokyo-ja-lore01/s1')
  })

  it('defaults a lore story without kind to a legend that features nobody', () => {
    const entry = compile(withLore()).lore[0]!
    expect(entry.kind).toBe('legend')
    expect(entry.featuring).toEqual([])
  })

  it('compiles a review story with its featured characters, named in the studied language', () => {
    const entry = compile(withLore(l => Object.assign(l, { kind: 'story', featuring: ['hayato'] }))).lore[0]!
    expect(entry.kind).toBe('story')
    expect(entry.featuring).toEqual([{ id: 'hayato', name: 'Hayato', portrait: '/characters/hayato-calm.webp' }])
  })

  it('rejects an unknown kind and an unknown featured character', () => {
    expect(() => compile(withLore(l => Object.assign(l, { kind: 'saga' })))).toThrow()
    expect(() => compile(withLore(l => Object.assign(l, { featuring: ['nadie'] }))))
      .toThrow('Personaje desconocido en featuring: nadie (tokyo-ja-lore01)')
  })

  it('checks a review story with the same i+1 rules as a legend', () => {
    expect(() => compile(withLore(l => Object.assign(l, { kind: 'story', prep: { vocab: [], cards: [] } }))))
      .toThrow('Lema no introducido: akari (lore01-1)')
  })

  it('checks line audio, card audio and images like chapters', () => {
    const language = catalog()
    const noLore = (key: string) => key.includes('lore') || key.includes('akari') ? undefined : audio(key)
    expect(() => compileStory(withLore(), language, noLore)).toThrow('Falta audio para ja/word/akari')
    expect(compileStory(withLore(), language, noLore, { allowMissingAudio: true }).warnings)
      .toEqual(['ja/word/akari', 'tokyo/ja/lore01-1', 'tokyo/ja/tokyo-ja-lore01/s1'])
    expect(() => compile(withLore(l => { l.sections[0]!.lines[0]!.id = 'c01-l1-ren' }))).toThrow('Identificador duplicado: c01-l1-ren')
    // Every illustration chapter 1 and the cast use is registered, plus the lore cover but not its panel.
    const used = JSON.stringify([storySource().chapters, storySource().characters]).match(/\/[a-z0-9/-]+\.webp/g)!
    const images = new Set([...used, '/stories/tokyo/lore/cover.webp'])
    expect(() => compile(withLore(), { images: new Set([...images, '/stories/tokyo/lore/01.webp']) })).not.toThrow()
    expect(() => compile(withLore(), { images })).toThrow('Imagen no registrada: /stories/tokyo/lore/01.webp')
  })
})
