import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { catalogSchema, compile, compileArcs } from './compile'
import pilot from './fixtures/pilot-lexicon.json'

function data(directory: string, file = '01.json'): unknown {
  if ((directory === 'vocab' || directory === 'grammar') && Object.hasOwn(pilot[directory], file)) {
    // Old session fixtures retain their original lexical examples while the live course changes.
    return structuredClone(pilot[directory][file as keyof typeof pilot.vocab])
  }
  return JSON.parse(readFileSync(`content/ja/${directory}/${file}`, 'utf8'))
}
function source() {
  return catalogSchema.parse({
    lessons: [data('lessons')], words: data('vocab'), grammar: data('grammar'),
    kanji: data('kanji'), characters: data('characters', 'cast.json'),
  })
}
const audio = (id: string) => `/audio/${id}.wav`

describe('compilación del contenido', () => {
  it('resuelve personajes, voces y fichas por palabra', () => {
    const [lesson] = compile(source(), audio)
    expect(lesson!.story[0]).toMatchObject({speaker:'Ren', audio:'/audio/ren-intro.wav'})
    expect(lesson!.vocab.find(w => w.id === 'nakama')?.kanji.map(k => k.symbol)).toEqual(['仲','間'])
  })
  it('rechaza una palabra que existe en el catálogo pero se enseña después', () => {
    const catalog = source()
    catalog.lessons[0]!.vocab = catalog.lessons[0]!.vocab.filter(id => id !== 'da')
    expect(() => compile(catalog, audio)).toThrow('Lema no introducido')
  })
  it('exige que los ejemplos de una palabra la contengan', () => {
    const catalog = source()
    catalog.words[0]!.examples = [catalog.lessons[0]!.reading[0]!]
    expect(() => compile(catalog, audio)).toThrow('Ejemplo sin lema')
  })
  it('comprueba la gramática de la lectura', () => {
    const catalog = source()
    catalog.lessons[0]!.reading[0]!.grammarIds.push('future')
    expect(() => compile(catalog, audio)).toThrow('Gramática no introducida')
  })
  it('rechaza una respuesta marcada que contradice el contenido', () => {
    const catalog = source()
    const exercise = catalog.lessons[0]!.exercises[0]!
    if (exercise.kind === 'build') throw new Error('tipo inesperado')
    exercise.answer = 100
    expect(() => compile(catalog, audio)).toThrow('Respuesta inválida')
  })
  it('da audio solo a las palabras con tarjeta', () => {
    const [lesson] = compile(source(), audio)
    expect(lesson!.vocab.find(w => w.id === 'nakama')?.audio).toBe('/audio/word-nakama.wav')
    expect(lesson!.vocab.find(w => w.id === 'wa')?.audio).toBeUndefined()
  })
  it('exige un ejercicio justo después de cada tarjeta', () => {
    const catalog = source()
    catalog.lessons[0]!.exercises = catalog.lessons[0]!.exercises.filter(e => e.after !== 'word:teki')
    expect(() => compile(catalog, audio)).toThrow('Palabra sin práctica: teki')
  })
  it('exige que cada palabra con tarjeta aparezca en la escena', () => {
    const catalog = source()
    catalog.lessons[0]!.story = catalog.lessons[0]!.story.filter(l => l.id !== 'sui-enemy')
    catalog.lessons[0]!.exercises = catalog.lessons[0]!.exercises.filter(e => e.kind !== 'build')
    expect(() => compile(catalog, audio)).toThrow('Palabra ausente de la escena: teki')
  })
  it('impide practicar una tarjeta que todavía no se mostró', () => {
    const catalog = source()
    const early = { ...catalog.lessons[0]!.exercises.find(e => e.id === 'check-hito')!, id: 'early', after: 'word:watashi' }
    catalog.lessons[0]!.exercises.push(early)
    expect(() => compile(catalog, audio)).toThrow('Ejercicio con lema desconocido')
  })
  it('impide usar una línea de la escena antes de escucharla', () => {
    const catalog = source()
    catalog.lessons[0]!.exercises.find(e => e.id === 'listen-ally')!.after = 'word:ano'
    expect(() => compile(catalog, audio)).toThrow('Escena adelantada')
  })
  it('valida también los distractores de un hueco', () => {
    const catalog = source()
    const exercise = catalog.lessons[0]!.exercises.find(e => e.id === 'topic')!
    if (exercise.kind === 'build') throw new Error('tipo inesperado')
    exercise.options[0]!.es = 'から'
    expect(() => compile(catalog, audio)).toThrow('Opción adelantada')
  })
  it('rechaza un distractor de armar la oración que ya está en la frase', () => {
    const catalog = source()
    const exercise = catalog.lessons[0]!.exercises.find(e => e.id === 'build-enemy')!
    if (exercise.kind !== 'build') throw new Error('tipo inesperado')
    exercise.distractors = ['teki']
    expect(() => compile(catalog, audio)).toThrow('Distractor repetido')
  })
  it('rechaza una tarjeta que no está en el vocabulario de la lección', () => {
    const catalog = source()
    catalog.lessons[0]!.cards.push('kare')
    expect(() => compile(catalog, audio)).toThrow('Tarjeta fuera del vocabulario: kare')
  })
  it('rechaza una traducción ausente', () => {
    const catalog = source()
    Object.assign(catalog.words[0]!, {meaning:{}})
    expect(() => compile(catalog, audio)).toThrow()
  })

  it('compila una lección sin los campos nuevos igual que antes', () => {
    const catalog = source()
    delete catalog.lessons[0]!.scene
    const [lesson] = compile(catalog, audio)
    expect(Object.keys(lesson!).sort()).toEqual(
      ['cards','exercises','goal','grammar','id','intro','reading','story','title','vocab'])
    for (const line of lesson!.story) {
      expect(Object.keys(line).sort()).toEqual(
        ['audio','grammarIds','id','portrait','register','speaker','tokens','translation'])
    }
    expect(lesson!.story[0]!.portrait).toBe('/characters/ren.webp')
  })
})

describe('escenas ilustradas', () => {
  const images = new Set(['/characters/ren-determined.webp', '/panels/arc1-kai-watching.webp', '/scenes/platform.webp'])
  it('resuelve el retrato de una expresión y deja el neutral en el retrato del personaje', () => {
    const catalog = source()
    catalog.lessons[0]!.story[0]!.expression = 'determined'
    catalog.lessons[0]!.story[1]!.expression = 'neutral'
    const [lesson] = compile(catalog, audio, { images })
    expect(lesson!.story[0]).toMatchObject({ expression: 'determined', portrait: '/characters/ren-determined.webp' })
    expect(lesson!.story[1]!.portrait).toBe('/characters/sui.webp')
  })
  it('rechaza una expresión desconocida', () => {
    const raw = { ...source() }
    Object.assign(raw.lessons[0]!.story[0]!, { expression: 'happy' })
    expect(() => compile(raw, audio)).toThrow()
  })
  it('rechaza una ilustración que no está en la lista de recursos', () => {
    const catalog = source()
    catalog.lessons[0]!.story[0]!.expression = 'smirk'
    expect(() => compile(catalog, audio, { images })).toThrow('Imagen no registrada: /characters/ren-smirk.webp')
    const other = source()
    other.lessons[0]!.story[0]!.panel = '/panels/unknown.webp'
    expect(() => compile(other, audio, { images })).toThrow('Imagen no registrada: /panels/unknown.webp')
  })
  it('acepta fondo, viñeta y nanashi sin exigir que el archivo exista', () => {
    const catalog = source()
    catalog.lessons[0]!.scene = '/scenes/platform.webp'
    catalog.lessons[0]!.story[2]!.panel = '/panels/arc1-kai-watching.webp'
    const [lesson] = compile(catalog, audio, { images })
    expect(lesson!.scene).toBe('/scenes/platform.webp')
    expect(lesson!.story[2]!.panel).toBe('/panels/arc1-kai-watching.webp')
  })
  it('mantiene el límite de seis líneas en una lección normal', () => {
    const catalog = source()
    const story = catalog.lessons[0]!.story
    catalog.lessons[0]!.story = [...story, ...story.slice(0, 3).map(l => ({ ...l, id: `${l.id}-again` }))]
    expect(() => compile(catalog, audio)).toThrow('Escena demasiado larga: ja-01')
  })
})

describe('episodios', () => {
  function withEpisode(lines = 10) {
    const catalog = source()
    const first = catalog.lessons[0]!
    const story = Array.from({ length: lines }, (_, i) => ({ ...first.story[i % first.story.length]!, id: `episode-${i}` }))
    catalog.lessons.push({
      id: 'ja-e1', kind: 'episode', title: { es: 'Episodio' }, goal: { es: 'Entender la escena.' },
      intro: { es: 'Emboscada.' }, vocab: [], cards: [], grammar: [], story,
      exercises: [{
        id: 'listen-episode', after: 'scene', kind: 'listening', wordId: 'teki', lineId: 'episode-3',
        prompt: { es: '¿Qué dice Sui?' }, feedback: { es: 'Dice 敵.' },
        options: [{ es: '¡Aquella persona es un enemigo!' }, { es: 'Soy Ren.' }], answer: 0,
      }],
      reading: [first.reading[0]!],
    })
    return catalog
  }
  it('compila un episodio que solo usa lo visto en el arco', () => {
    const lessons = compile(withEpisode(), audio)
    expect(lessons[1]).toMatchObject({ id: 'ja-e1', kind: 'episode', cards: [] })
    expect(lessons[1]!.story).toHaveLength(10)
  })
  it('rechaza una tarjeta nueva en un episodio', () => {
    const catalog = withEpisode()
    const episode = catalog.lessons[1]!
    episode.vocab = ['gakusei']
    episode.cards = ['gakusei']
    expect(() => compile({ ...catalog, words: [...catalog.words, ...data('vocab', '02.json') as never[]] }, audio))
      .toThrow('Episodio con contenido nuevo: ja-e1')
  })
  it('rechaza gramática nueva en un episodio', () => {
    const catalog = withEpisode()
    catalog.lessons[1]!.grammar = ['negation']
    expect(() => compile({ ...catalog, grammar: [...catalog.grammar, ...data('grammar', '02.json') as never[]] }, audio))
      .toThrow('Episodio con contenido nuevo: ja-e1')
  })
  it('aplica i+1 a las líneas del episodio', () => {
    const catalog = withEpisode()
    catalog.lessons[1]!.story[0]!.tokens.push({ surface: '君', reading: 'きみ', lemmaId: 'kimi' })
    expect(() => compile({ ...catalog, words: [...catalog.words, ...data('vocab', '03.json') as never[]] }, audio))
      .toThrow('Lema no introducido: kimi')
  })
  it('exige entre 10 y 15 líneas en un episodio', () => {
    expect(() => compile(withEpisode(16), audio)).toThrow()
    expect(() => compile(withEpisode(9), audio)).toThrow('Episodio fuera de rango (10–15 líneas): ja-e1')
  })
})

describe('arcos', () => {
  const lessons = () => compile(catalogSchema.parse({
    lessons: ['01.json', '02.json', '03.json'].map(f => data('lessons', f)),
    words: ['01.json', '02.json', '03.json'].flatMap(f => data('vocab', f) as unknown[]),
    grammar: ['01.json', '02.json', '03.json'].flatMap(f => data('grammar', f) as unknown[]),
    kanji: ['01.json', '02.json', '03.json'].flatMap(f => data('kanji', f) as unknown[]),
    characters: data('characters', 'cast.json'),
  }), audio)
  const arc = (ids: string[]) => [{ id: 'arc-1', title: { es: 'Primera misión' }, cover: '/arcs/arc-1.webp', lessons: ids }]
  it('agrupa lecciones existentes en orden', () => {
    expect(compileArcs(arc(['ja-01', 'ja-02', 'ja-03']), lessons())).toEqual(arc(['ja-01', 'ja-02', 'ja-03']))
  })
  it('rechaza una lección que no existe', () => {
    expect(() => compileArcs(arc(['ja-01', 'ja-99']), lessons())).toThrow('Lección desconocida en arco: ja-99')
  })
  it('rechaza lecciones fuera de orden o repetidas', () => {
    expect(() => compileArcs(arc(['ja-02', 'ja-01']), lessons())).toThrow('Arco fuera de orden: ja-01')
    expect(() => compileArcs(arc(['ja-01', 'ja-01']), lessons())).toThrow('Arco fuera de orden: ja-01')
  })
  it('valida la portada contra la lista de recursos', () => {
    const bad = [{ ...arc(['ja-01'])[0]!, cover: '/arcs/arc-9.webp' }]
    expect(() => compileArcs(bad, lessons(), { images: new Set(['/arcs/arc-1.webp']) })).toThrow('Imagen no registrada: /arcs/arc-9.webp')
  })
})


describe('sesiones de manga', () => {
  function chapters() {
    const records = (directory: string) => readdirSync(`content/ja/${directory}`).sort()
      .filter(file => file.endsWith('.json'))
      .flatMap(file => JSON.parse(readFileSync(`content/ja/${directory}/${file}`, 'utf8')) as unknown[])
    return catalogSchema.parse({
      lessons: readdirSync('content/ja/chapters', { withFileTypes: true }).filter(entry => entry.isDirectory())
        .map(entry => entry.name).sort().flatMap(name => records(`chapters/${name}`)),
      words: records('vocab'), grammar: records('grammar'), kanji: records('kanji'),
      characters: records('characters'),
    })
  }

  it('compila los capítulos publicados con su clímax y sus actividades de cierre', () => {
    const lessons = compile(chapters(), audio)
    const arcs = compileArcs(data('.', 'arcs.json'), lessons)
    expect(arcs.slice(0, 10).map(arc => arc.lessons.length)).toEqual([5, 6, 7, 6, 5, 7, 6, 6, 5, 5])
    expect(arcs.flatMap(arc => arc.lessons)).toHaveLength(lessons.length)
    for (const arc of arcs) {
      expect(lessons.find(lesson => lesson.id === arc.lessons.at(-2))?.kind).toBe('episode')
      expect(lessons.find(lesson => lesson.id === arc.lessons.at(-1))).toMatchObject({
        kind: 'practice', cards: [], grammar: [],
      })
    }
  })

  it('recupera cada tarjeta de los capítulos en una sesión posterior', () => {
    const lessons = compile(chapters(), audio)
    for (const [position, lesson] of lessons.entries()) {
      const laterWords = new Set(lessons.slice(position + 1).flatMap(next =>
        next.story.flatMap(line => line.tokens.map(token => token.lemmaId))))
      expect(lesson.cards.filter(id => !laterWords.has(id))).toEqual([])
    }
  })

  it('rechaza una intervención situada antes de su introducción', () => {
    const catalog = chapters()
    const first = catalog.lessons[0]!
    const blocks = first.pages!.flatMap(page => page.blocks)
    const intro = blocks.filter(block => block.kind === 'intro')
    first.pages = [{ blocks: [...blocks.filter(block => block.kind !== 'intro'), ...intro] }]
    expect(() => compile(catalog, audio)).toThrow('Lema no introducido')
  })

  it('rechaza una práctica de cierre con enseñanzas nuevas', () => {
    const catalog = chapters()
    catalog.lessons[4]!.vocab = ['palabra-nueva']
    expect(() => compile(catalog, audio)).toThrow('Práctica con contenido nuevo')
  })
})
