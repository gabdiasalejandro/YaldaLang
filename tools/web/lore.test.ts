import { describe, expect, it } from 'vitest'
import type { Lore } from '../../packages/shared/src/content'
import {
  featuredCharacters, lastCompletedChapter, legendsAfter, libraryEntries, loreAfter, loreCourseLesson, loreKind, loreLesson,
  loreSteps, shelf,
} from '../../apps/web/src/lore'
import { chaptersOf, studyContent } from '../../apps/web/src/course'

const line = (id: string, ...lemmas: string[]) => ({
  id, kind: 'narration' as const, speaker: 'v', speakerName: 'V', portrait: '/p.webp',
  tokens: lemmas.map(lemmaId => ({ surface: lemmaId, reading: lemmaId, lemmaId })),
  translation: { es: 't' }, grammarIds: [],
})
const lore = (n: number, after: number, cards = [`ja:w:w${n}`]): Lore => ({
  id: `fantasy-ja-lore${String(n).padStart(2, '0')}`, title: { es: `Leyenda ${n}` }, cover: `/c${n}.webp`, after,
  kind: 'legend', featuring: [],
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
    expect(entries.map(entry => [entry.lore.id, entry.read, entry.after, entry.kind])).toEqual([
      ['fantasy-ja-lore01', false, 2, 'legend'],
      ['fantasy-ja-lore02', true, 5, 'legend'],
      ['fantasy-ja-lore03', false, 2, 'legend'],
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

const hero = { id: 'tsuru', name: 'ツル', portrait: '/tsuru.webp' }
const fox = { id: 'kitsune', name: 'キツネ', portrait: '/kitsune.webp' }
const story = (n: number, after: number, featuring = [hero]): Lore => ({ ...lore(n, after), kind: 'story', featuring })

describe('review stories', () => {
  const all = [lore(1, 2), story(2, 2), story(3, 1, [hero, fox]), lore(4, 6)]

  it('reads a lore story without kind as a legend', () => {
    const old: Partial<Lore> = lore(1, 2)
    delete old.kind
    expect(loreKind(old as Lore)).toBe('legend')
    expect(loreKind(story(2, 2))).toBe('story')
    expect(libraryEntries([old as Lore], new Set())[0]!.kind).toBe('legend')
  })

  it('keeps review stories out of the path: only legends follow their chapter', () => {
    expect(legendsAfter(all, 2).map(item => item.id)).toEqual(['fantasy-ja-lore01'])
    expect(legendsAfter(all, 1)).toEqual([])
    // The course still places them after their chapter, so their words join the deck in order.
    expect(loreAfter(all, 2).map(item => item.id)).toEqual(['fantasy-ja-lore01', 'fantasy-ja-lore02'])
  })

  it('finds the last chapter whose lessons are all completed, 0 when none', () => {
    const chapters = [{ lessons: [{ id: 'c1-l1' }, { id: 'c1-l2' }] }, { lessons: [{ id: 'c2-l1' }] }, { lessons: [{ id: 'c3-l1' }] }]
    expect(lastCompletedChapter(chapters, new Set())).toBe(0)
    expect(lastCompletedChapter(chapters, new Set(['c1-l1']))).toBe(0)
    expect(lastCompletedChapter(chapters, new Set(['c1-l1', 'c1-l2']))).toBe(1)
    // Nothing is locked: a later chapter completed out of order counts.
    expect(lastCompletedChapter(chapters, new Set(['c3-l1']))).toBe(3)
  })

  it('recommends unread stories whose chapter is completed, in chapter order', () => {
    const entries = libraryEntries(all, new Set(['fantasy-ja-lore01']))
    const ids = (filter: Parameters<typeof shelf>[1], last: number) => shelf(entries, filter, last).map(entry => entry.lore.id)
    expect(ids({ by: 'recommended' }, 0)).toEqual([])
    expect(ids({ by: 'recommended' }, 2)).toEqual(['fantasy-ja-lore03', 'fantasy-ja-lore02'])
    expect(ids({ by: 'recommended' }, 6)).toEqual(['fantasy-ja-lore03', 'fantasy-ja-lore02', 'fantasy-ja-lore04'])
  })

  it('lists everything, the read ones, or those featuring a character, never locking any', () => {
    const entries = libraryEntries(all, new Set(['fantasy-ja-lore01', 'fantasy-ja-lore03']))
    const ids = (filter: Parameters<typeof shelf>[1]) => shelf(entries, filter, 0).map(entry => entry.lore.id)
    expect(ids({ by: 'all' })).toEqual(['fantasy-ja-lore01', 'fantasy-ja-lore02', 'fantasy-ja-lore03', 'fantasy-ja-lore04'])
    expect(ids({ by: 'read' })).toEqual(['fantasy-ja-lore01', 'fantasy-ja-lore03'])
    expect(ids({ by: 'character', character: 'tsuru' })).toEqual(['fantasy-ja-lore02', 'fantasy-ja-lore03'])
    expect(ids({ by: 'character', character: 'kitsune' })).toEqual(['fantasy-ja-lore03'])
  })

  it('offers each featured character once, in order of first appearance', () => {
    expect(featuredCharacters(all)).toEqual([hero, fox])
    expect(featuredCharacters([lore(1, 1)])).toEqual([])
  })
})
