import { describe, expect, it } from 'vitest'
import type { Lore } from '../../packages/shared/src/content'
import { libraryEntries, loreAfter, loreCourseLesson, loreLesson, loreSteps } from '../../apps/web/src/lore'
import { chaptersOf, studyContent } from '../../apps/web/src/course'

const line = (id: string, ...lemmas: string[]) => ({
  id, kind: 'narration' as const, speaker: 'v', speakerName: 'V', portrait: '/p.webp',
  tokens: lemmas.map(lemmaId => ({ surface: lemmaId, reading: lemmaId, lemmaId })),
  translation: { es: 't' }, grammarIds: [],
})
const lore = (n: number, after: number, cards = [`ja:w:w${n}`]): Lore => ({
  id: `fantasy-ja-lore${String(n).padStart(2, '0')}`, title: { es: `Leyenda ${n}` }, cover: `/c${n}.webp`, after,
  story: 'fantasy', language: 'ja',
  prep: { grammar: [], vocab: cards, cards, forms: [] },
  sections: [
    { panel: `/p${n}.webp`, lines: [line('a', 'ja:w:x', `ja:w:w${n}`)] },
    { lines: [line('b', 'ja:w:x')] },
  ],
  questions: [{ id: 'q', kind: 'choice', prompt: { es: 'p' }, feedback: { es: 'f' }, options: [{ es: 'a' }, { es: 'b' }], answer: 0 }],
} as Lore)

describe('lore placement', () => {
  const all = [lore(1, 2), lore(2, 5), lore(3, 2)]

  it('places each lore story right after the chapter it is recommended after', () => {
    expect(loreAfter(all, 1)).toEqual([])
    expect(loreAfter(all, 2).map(item => item.id)).toEqual(['fantasy-ja-lore01', 'fantasy-ja-lore03'])
    expect(loreAfter(all, 5).map(item => item.id)).toEqual(['fantasy-ja-lore02'])
  })

  it('lists every lore story in the library, read or recommended after its chapter, nothing locked', () => {
    const entries = libraryEntries(all, new Set(['fantasy-ja-lore02']))
    expect(entries.map(entry => [entry.lore.id, entry.read, entry.after])).toEqual([
      ['fantasy-ja-lore01', false, 2],
      ['fantasy-ja-lore02', true, 5],
      ['fantasy-ja-lore03', false, 2],
    ])
  })

  it('gives a story without lore no nodes and no library', () => {
    expect(loreAfter([], 1)).toEqual([])
    expect(libraryEntries([], new Set())).toEqual([])
  })
})

describe('lore as a lesson', () => {
  it('has a lesson-shaped prep with new words only, its lines and its questions', () => {
    const source = { ...lore(1, 2), prep: { vocab: ['ja:w:w1', 'ja:w:y'], cards: ['ja:w:w1'] } } as unknown as Lore
    const lesson = loreLesson(source)
    expect(lesson.id).toBe('fantasy-ja-lore01')
    expect(lesson.prep).toEqual({ grammar: [], forms: [], vocab: ['ja:w:w1', 'ja:w:y'], cards: ['ja:w:w1'] })
    expect(lesson.scene.lines.map(item => item.id)).toEqual(['a', 'b'])
    expect(lesson.questions).toBe(source.questions)
  })

  it('earns its cards and counts its appearances like a lesson', () => {
    expect(loreCourseLesson(lore(1, 2))).toEqual({
      id: 'fantasy-ja-lore01', cards: ['ja:w:w1'], forms: [], exposures: { 'ja:w:x': 2, 'ja:w:w1': 1 },
    })
  })

  it('reads preparation, then the sections, then the questions; without new words it starts reading', () => {
    expect(loreSteps(lore(1, 2))).toEqual(['prep', 'reading', 'questions'])
    expect(loreSteps(lore(1, 2, []))).toEqual(['reading', 'questions'])
  })
})

describe('lore in the course', () => {
  it('adds every story lore to the language deck, after its chapter', () => {
    const fantasy = [lore(1, 1, ['ja:w:loreonly'])]
    const study = studyContent({ language: 'ja', story: 'tokyo' }, undefined, (story, language) =>
      story === 'fantasy' && language === 'ja' ? fantasy : [])
    const ids = study.course.map(entry => entry.id)
    const firstChapter = chaptersOf('fantasy', 'ja')[0]!
    const at = ids.indexOf('fantasy-ja-lore01')
    expect(at).toBeGreaterThan(-1)
    expect(ids[at - 1]).toBe(firstChapter.lessons.at(-1)!.id)
    expect(study.course[at]!.cards).toEqual(['ja:w:loreonly'])
    expect(study.cardWords.has('ja:w:loreonly')).toBe(true)
    expect(study.lore).toEqual([])
  })

  it('exposes the selected story lore', () => {
    const fantasy = [lore(1, 1)]
    const study = studyContent({ language: 'ja', story: 'fantasy' }, undefined, (story) => story === 'fantasy' ? fantasy : [])
    expect(study.lore).toBe(fantasy)
  })
})
