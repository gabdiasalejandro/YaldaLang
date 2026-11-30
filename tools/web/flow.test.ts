import { describe, expect, it } from 'vitest'
import type { Chapter, Exercise, Grammar, StoryIndex, Word } from '../../packages/shared/src/content'
import {
  buildTarget, buildTiles, chapterSteps, exerciseTarget, prepCards, isCorrect, lessonPreview, lessonStart, quotedLine, resumeStep, reviewPoints, shuffle,
} from '../../apps/web/src/flow'
import { availableSelections, chaptersOf, resolveSelection, studyContent } from '../../apps/web/src/course'

const token = (surface: string, lemmaId = `ja:w:${surface}`) => ({ surface, reading: surface, lemmaId })
const sentence = (...surfaces: string[]) => ({
  tokens: surfaces.map(surface => surface === '。' ? token(surface, 'punct') : token(surface)),
  translation: { es: 'x' }, grammarIds: [],
})
const base = { id: 'q', prompt: { es: 'p' }, feedback: { es: 'f' } }
const lesson = (n: number, grammar: string[] = [], cards: string[] = []) => ({
  id: `c-l${n}`, unit: 'u', title: { es: `L${n}` },
  prep: { grammar, vocab: cards, cards },
  scene: { lines: [{ id: `l${n}`, kind: 'dialogue' as const, speaker: 's', speakerName: 'S', portrait: '/p.webp', ...sentence('a') }] },
  questions: [],
})

describe('chapter steps', () => {
  it('chains recap, prep → scene → questions per lesson, closing, evaluation and summary', () => {
    const steps = chapterSteps({ recap: [lesson(1).scene.lines[0]!], lessons: [lesson(1), lesson(2)] } as unknown as Chapter)
    expect(steps.map(step => 'lesson' in step ? `${step.kind}${step.lesson}` : step.kind)).toEqual([
      'recap', 'prep0', 'scene0', 'questions0', 'prep1', 'scene1', 'questions1', 'closing', 'evaluation', 'summary',
    ])
    expect(lessonStart(steps, 1)).toBe(4)
  })

  it('skips the recap when the chapter has none', () => {
    expect(chapterSteps({ lessons: [lesson(1)] } as unknown as Chapter)[0]).toEqual({ kind: 'prep', lesson: 0 })
  })

  it('resumes a saved step and restarts a finished or invalid one', () => {
    const steps = chapterSteps({ lessons: [lesson(1)] } as unknown as Chapter)
    expect(resumeStep(steps, 2)).toBe(2)
    expect(resumeStep(steps, steps.length - 1)).toBe(0)
    expect(resumeStep(steps, 99)).toBe(0)
    expect(resumeStep(steps, undefined)).toBe(0)
  })
})

describe('preparation cards', () => {
  const word = (id: string) => ({ id, surface: id, reading: id, meaning: { es: id }, examples: [sentence(id)] }) as unknown as Word
  const point = (id: string, extra: Partial<Grammar> = {}) =>
    ({ id, title: { es: id }, pattern: 'p', explanation: { es: 'e' }, examples: [sentence('a'), sentence('b')], ...extra }) as unknown as Grammar
  const check = (id: string) => ({ ...base, id, kind: 'choice', options: [{ es: 'a' }, { es: 'b' }], answer: 0 }) as Extract<Exercise, { kind: 'choice' }>
  const words = new Map(['ja:w:x', 'ja:w:y'].map(id => [id, word(id)]))
  const describeCards = (cards: ReturnType<typeof prepCards>) =>
    cards.map(card => card.kind === 'word' ? `word:${card.word.id}` : card.kind === 'check' ? `check:${card.check.id}` : `${card.kind}:${card.point.id}`)

  it('teaches every new word first, then splits each grammar point into small cards', () => {
    const grammar = new Map([
      ['ja:g:a', point('ja:g:a', { notes: [{ kind: 'casual', text: { es: 'n' } }], conceptChecks: [check('c1'), check('c2')] } as Partial<Grammar>)],
      ['ja:g:b', point('ja:g:b')],
    ])
    const cards = prepCards(lesson(1, ['ja:g:a', 'ja:g:b'], ['ja:w:x', 'ja:w:y']) as unknown as Chapter['lessons'][number], words, grammar)
    expect(describeCards(cards)).toEqual([
      'word:ja:w:x', 'word:ja:w:y',
      'pattern:ja:g:a', 'notes:ja:g:a', 'examples:ja:g:a', 'check:c1', 'check:c2',
      'pattern:ja:g:b', 'examples:ja:g:b',
    ])
  })

  it('keeps structured explanation blocks between the pattern and practice', () => {
    const blocks: NonNullable<Grammar['explanationBlocks']> = [
      { kind: 'paragraph', title: { es: 'Uso' }, text: { es: 'Explicación' } },
      { kind: 'list', title: { es: 'Regla' }, items: [{ es: 'Paso' }] },
      { kind: 'table', title: { es: 'Contraste' }, columns: [{ es: 'Uso' }, { es: 'Ejemplo' }],
        rows: [[{ kind: 'text', text: { es: 'Caso' } }, { kind: 'example', sentence: sentence('a') }]] },
    ]
    const grammar = new Map([['ja:g:a', point('ja:g:a', { explanationBlocks: blocks, conceptChecks: [check('c1')] })]])
    const cards = prepCards(lesson(1, ['ja:g:a'], ['ja:w:x']) as unknown as Chapter['lessons'][number], words, grammar)
    expect(describeCards(cards)).toEqual(['word:ja:w:x', 'pattern:ja:g:a',
      'explanation:ja:g:a', 'explanation:ja:g:a', 'explanation:ja:g:a', 'examples:ja:g:a', 'check:c1'])
    expect(cards.filter(card => card.kind === 'explanation').map(card => card.block)).toEqual(blocks)
  })

  it('skips ids missing from the compiled content', () => {
    const cards = prepCards(lesson(1, ['ja:g:none'], ['ja:w:none']) as unknown as Chapter['lessons'][number], words, new Map())
    expect(cards).toEqual([])
  })
})

describe('exercises', () => {
  const build = { ...base, kind: 'build', sentence: sentence('これ', 'は', '写真', 'だ', '。'), distractors: ['ja:w:are'] } as Extract<Exercise, { kind: 'build' }>
  const words = new Map([['ja:w:are', { surface: 'あれ' }]])

  it('builds tiles from the words and distractors, without punctuation, shuffled the same way every time', () => {
    const tiles = buildTiles(build, words)
    expect(tiles.map(tile => tile.surface).sort()).toEqual(['あれ', 'これ', 'だ', 'は', '写真'].sort())
    expect(buildTiles(build, words)).toEqual(tiles)
    expect(buildTarget(build)).toEqual(['これ', 'は', '写真', 'だ'])
  })

  it('shows the meaning to build or complete, but never the meaning a choice asks for', () => {
    expect(exerciseTarget(build)).toBe(build.sentence.translation.es)
    const cloze = { ...base, kind: 'cloze', sentence: build.sentence, blank: 3, options: ['だ', 'じゃない'], answer: 0 } as Exercise
    expect(exerciseTarget(cloze)).toBe(build.sentence.translation.es)
    const choice = { ...base, kind: 'choice', sentence: build.sentence, options: [{ es: 'a' }, { es: 'b' }], answer: 0 } as Exercise
    expect(exerciseTarget(choice)).toBeUndefined()
  })

  it('accepts the build answer by surfaces, so repeated words may come in any tile order', () => {
    const tiles = buildTiles(build, words)
    const pick = (surface: string) => tiles.find(tile => tile.surface === surface)!.id
    expect(isCorrect(build, ['これ', 'は', '写真', 'だ'].map(pick), tiles)).toBe(true)
    expect(isCorrect(build, ['は', 'これ', '写真', 'だ'].map(pick), tiles)).toBe(false)
    expect(isCorrect(build, ['これ', 'は', '写真', 'だ', 'あれ'].map(pick), tiles)).toBe(false)
  })

  it('checks choice and cloze answers by option index', () => {
    const choice = { ...base, kind: 'choice', options: [{ es: 'a' }, { es: 'b' }], answer: 1 } as Exercise
    expect(isCorrect(choice, 1)).toBe(true)
    expect(isCorrect(choice, 0)).toBe(false)
    const cloze = { ...base, kind: 'cloze', sentence: sentence('は'), blank: 0, options: ['は', 'が'], answer: 0 } as Exercise
    expect(isCorrect(cloze, 0)).toBe(true)
  })

  it('never shuffles a list back into its original order', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e']) expect(shuffle(['1', '2'], seed)).toEqual(['2', '1'])
  })

  it('finds the scene line a question quotes', () => {
    const lines = lesson(1).scene.lines
    expect(quotedLine({ ...base, kind: 'choice', lineId: 'l1', options: [{ es: 'a' }, { es: 'b' }], answer: 0 }, lines)).toBe(lines[0])
    expect(quotedLine({ ...base, kind: 'choice', options: [{ es: 'a' }, { es: 'b' }], answer: 0 }, lines)).toBeUndefined()
  })
})

describe('path', () => {
  const grammar = new Map([
    ['ja:g:a', { id: 'ja:g:a', title: { es: 'A' } }],
    ['ja:g:b', { id: 'ja:g:b', title: { es: 'B' } }],
  ]) as unknown as Map<string, Grammar>
  const words = new Map([['ja:w:x', { id: 'ja:w:x', surface: 'x' }]]) as unknown as Map<string, Word>

  it('shows what a lesson teaches: grammar titles and new card words', () => {
    const preview = lessonPreview(lesson(1, ['ja:g:a'], ['ja:w:x']) as unknown as Chapter['lessons'][number], words, grammar)
    expect(preview.grammar.map(point => point.title.es)).toEqual(['A'])
    expect(preview.words.map(word => word.surface)).toEqual(['x'])
  })

  it('lists missed grammar in the order the chapter introduces it', () => {
    const chapter = { lessons: [lesson(1, ['ja:g:a']), lesson(2, ['ja:g:b'])] } as unknown as Chapter
    expect(reviewPoints(chapter, ['ja:g:b', 'ja:g:a'], grammar).map(point => point.id)).toEqual(['ja:g:a', 'ja:g:b'])
    expect(reviewPoints(chapter, undefined, grammar)).toEqual([])
  })
})

describe('study selection', () => {
  const index = [
    { id: 'tokyo', title: { es: 'T' }, languages: { ja: { from: 'a', to: 'b' } } },
    { id: 'fantasy', title: { es: 'F' }, languages: { ja: { from: 'a', to: 'b' }, de: { from: 'a', to: 'b' }, xx: { from: 'a', to: 'b' } } },
  ] as StoryIndex
  const compiled = new Map([['ja', { language: { name: { es: 'Japonés' } } }], ['de', { language: { name: { es: 'Alemán' } } }]]) as never
  const chapters = (story: string, language: string) => (story === 'fantasy' && language === 'de' ? [] : [{}]) as Chapter[]

  it('offers only declared story × language pairs that were compiled and have chapters', () => {
    expect(availableSelections(index, compiled, chapters).map(choice => `${choice.story}/${choice.language}`))
      .toEqual(['tokyo/ja', 'fantasy/ja'])
  })

  it('keeps a saved selection that still exists and falls back to ja + tokyo otherwise', () => {
    const choices = availableSelections(index, compiled, chapters)
    expect(resolveSelection({ language: 'ja', story: 'fantasy' }, choices)).toEqual({ language: 'ja', story: 'fantasy' })
    expect(resolveSelection({ language: 'de', story: 'fantasy' }, choices)).toEqual({ language: 'ja', story: 'tokyo' })
    // A language switch keeps the language and picks a story told in it.
    const withGerman = availableSelections(index, compiled, () => [{}] as Chapter[])
    expect(resolveSelection({ language: 'de', story: 'tokyo' }, withGerman)).toEqual({ language: 'de', story: 'fantasy' })
    expect(resolveSelection(undefined, choices)).toEqual({ language: 'ja', story: 'tokyo' })
    expect(resolveSelection(undefined, [])).toEqual({ language: 'ja', story: 'tokyo' })
  })

  it('builds one deck per language from every story told in it, earning words and grammar per lesson', () => {
    const study = studyContent({ language: 'ja', story: 'fantasy' })
    const tokyo = chaptersOf('tokyo', 'ja')[0]!.lessons[0]!
    const lessonIds = study.course.map(entry => entry.id)
    expect(lessonIds[0]).toMatch(/^fantasy-ja-/)
    expect(lessonIds).toContain(tokyo.id)
    expect(study.course.find(entry => entry.id === tokyo.id)!.cards).toEqual([...tokyo.prep.cards, ...tokyo.prep.grammar])
    expect(study.chapters.every(chapter => chapter.story === 'fantasy')).toBe(true)
    expect([...study.cardWords].every(id => id.startsWith('ja:w:'))).toBe(true)
  })
})
