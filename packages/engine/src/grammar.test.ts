import { randomUUID } from 'node:crypto'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  answerEvaluation,
  chapterMode,
  completeDiagnostic,
  deriveProgress,
  diagnosticItems,
  drillRating,
  lessonCardIds,
  loadEvents,
  masteryThreshold,
  pickDrill,
  scoreDiagnostic,
  type Event,
} from './index'

const deviceId = '00000000-0000-4000-8000-000000000000'
const day = (date: number, hour = 12) => new Date(2026, 10, date, hour)
const event = (occurredAt: Date, data: Pick<Event, 'type' | 'payload'>): Event =>
  ({ id: randomUUID(), deviceId, occurredAt: occurredAt.toISOString(), ...data }) as Event

const identity = 'ja:g:identity'
const negation = 'ja:g:negation'
const lesson = { id: 'tokyo-ja-c01-l1', cards: lessonCardIds({ cards: ['ja:w:nakama'], grammar: [identity] }) }
const course = [lesson, { id: 'tokyo-ja-c01-l2', cards: lessonCardIds({ cards: ['ja:w:teki'], grammar: [negation] }) }]
const knownCards = [identity, negation]

describe('grammar cards', () => {
  it('are earned with the lesson that introduces them, through the same card list as words', () => {
    expect(lesson.cards).toEqual(['ja:w:nakama', identity])
    const completion = event(day(20), { type: 'lesson-completed', payload: { lessonId: lesson.id, cards: lesson.cards } })
    const progress = deriveProgress([completion], course, { now: day(20), knownCards })
    expect(progress.unlocked).toEqual(['ja:w:nakama', identity])
    expect(progress.grammar).toEqual([identity])
    expect(progress.due).toContain(identity)
    expect(deriveProgress([], course, { now: day(20), knownCards }).grammar).toEqual([])
  })

  it('rate drills automatically: correct is Good, wrong is Again', () => {
    expect(drillRating(true)).toBe(3)
    expect(drillRating(false)).toBe(1)
  })

  it('count a failed evaluation answer as an Again review and a correct one as nothing', () => {
    const completion = event(day(18), { type: 'lesson-completed', payload: { lessonId: lesson.id, cards: lesson.cards } })
    const review = event(day(18, 13), { type: 'card-reviewed', payload: { cardId: identity, rating: 4 } })
    const failed = event(day(20), {
      type: 'evaluation-answered', payload: { chapterId: 'tokyo-ja-c01', grammarIds: [identity], correct: false },
    })
    const passed = { ...failed, id: randomUUID(), payload: { ...failed.payload, correct: true } } as Event
    const base = deriveProgress([completion, review], course, { now: day(20), knownCards })
    const afterPass = deriveProgress([completion, review, passed], course, { now: day(20), knownCards })
    const afterFail = deriveProgress([completion, review, failed], course, { now: day(20), knownCards })

    expect(afterPass.cards[identity]).toEqual(base.cards[identity])
    expect(afterFail.cards[identity]?.reps).toBe(2)
    expect(afterFail.cards[identity]?.lapses).toBe(1)
    // The relearning step brings the point back within the hour.
    expect(deriveProgress([completion, review, failed], course, { now: day(20, 13), knownCards }).due).toContain(identity)
    expect(base.due).not.toContain(identity)
    expect(afterFail.evaluationMisses).toEqual({ 'tokyo-ja-c01': [identity] })
    // A later correct answer on the same point clears the recommendation; it never locks anything.
    const retried = { ...passed, id: randomUUID(), occurredAt: day(21).toISOString() } as Event
    expect(deriveProgress([completion, review, failed, retried], course, { now: day(21), knownCards })
      .evaluationMisses).toEqual({})
  })
})

describe('diagnostic', () => {
  it('seeds each known grammar card as an Easy review, earned without any lesson', () => {
    const diagnostic = event(day(20), {
      type: 'diagnostic-completed', payload: { language: 'ja', knownGrammar: [identity] },
    })
    const progress = deriveProgress([diagnostic], course, { now: day(20), knownCards })
    expect(progress.completed).toEqual([])
    expect(progress.unlocked).toEqual([identity])
    expect(progress.grammar).toEqual([identity])
    expect(progress.knownGrammar).toEqual([identity])
    expect(progress.cards[identity]?.reps).toBe(1)
    expect(progress.due).toEqual([])
    expect(progress.mastery[identity]).toBeGreaterThanOrEqual(masteryThreshold)
  })

  const unit = (id: string, grammar: string[]) => ({ id, grammar })
  const choice = (id: string) => ({ id, kind: 'choice' as const })
  const syllabus = { units: [unit('n5-01', [identity]), unit('n5-02', [negation, 'ja:g:untested'])] }
  const grammar = [
    { id: identity, conceptChecks: [choice('why-wa'), choice('extra')], drills: [choice('d1'), choice('d2'), choice('d3')] },
    { id: negation, conceptChecks: [choice('neg-why')], drills: [choice('n1'), choice('n2'), choice('n3')] },
    { id: 'ja:g:untested' },
  ]

  it('draws a small set of items per unit from its grammar concept checks and drills', () => {
    const units = diagnosticItems(syllabus, grammar)
    expect(units.map(entry => entry.unit)).toEqual(['n5-01', 'n5-02'])
    expect(units[0]!.items.map(item => [item.grammarId, item.item.id])).toEqual([
      [identity, 'why-wa'], [identity, 'd1'],
    ])
    expect(units[1]!.items.map(item => item.key)).toEqual([`${negation}#neg-why`, `${negation}#n1`])
  })

  it('knows a grammar point only when every one of its items is answered correctly', () => {
    const items = diagnosticItems(syllabus, grammar).flatMap(entry => entry.items)
    const answers = { [`${identity}#why-wa`]: true, [`${identity}#d1`]: true, [`${negation}#neg-why`]: true }
    expect(scoreDiagnostic(items, answers)).toEqual([identity])
    expect(scoreDiagnostic(items, { ...answers, [`${negation}#n1`]: true })).toEqual([identity, negation])
    expect(scoreDiagnostic(items, { ...answers, [`${identity}#d1`]: false })).toEqual([])
  })
})

describe('chapter mode', () => {
  const chapter = { lessons: [{ prep: { grammar: [identity] } }, { prep: { grammar: [negation] } }] }

  it('is reading when every introduced point is known or mastered, otherwise study', () => {
    expect(chapterMode(chapter, { knownGrammar: [identity, negation], mastered: [] })).toBe('reading')
    expect(chapterMode(chapter, { knownGrammar: [identity], mastered: [negation] })).toBe('reading')
    expect(chapterMode(chapter, { knownGrammar: [identity], mastered: [] })).toBe('study')
    expect(chapterMode({ lessons: [{ prep: { grammar: [] } }] }, { knownGrammar: [], mastered: [] })).toBe('study')
  })

  it('follows the derived progress after a diagnostic', () => {
    const diagnostic = event(day(20), {
      type: 'diagnostic-completed', payload: { language: 'ja', knownGrammar: [identity, negation] },
    })
    expect(chapterMode(chapter, deriveProgress([diagnostic], course, { now: day(20), knownCards }))).toBe('reading')
  })
})

describe('drill selection', () => {
  const drill = (id: string, ...lemmas: string[]) =>
    ({ id, sentence: { tokens: lemmas.map(lemmaId => ({ lemmaId })) } })
  const drills = [
    drill('unknown', 'ja:w:nakama', 'ja:w:new'),
    drill('earned', 'ja:w:nakama', 'ja:w:watashi'),
    drill('earned-due', 'ja:w:teki', 'ja:w:watashi'),
    drill('earned-due-2', 'ja:w:teki', 'ja:w:nakama'),
  ]
  const earned = new Set(['ja:w:nakama', 'ja:w:watashi', 'ja:w:teki'])

  it('prefers drills with only earned words and, among them, those with due words', () => {
    const due = new Set(['ja:w:teki'])
    const picks = [0, 1, 2, 3].map(seed => pickDrill({ drills }, { earned, due, seed })?.id)
    expect(new Set(picks)).toEqual(new Set(['earned-due', 'earned-due-2']))
    expect(pickDrill({ drills }, { earned, due, seed: 5 })?.id).toBe(pickDrill({ drills }, { earned, due, seed: 5 })?.id)
    expect(pickDrill({ drills }, { earned, due: new Set(), seed: 0 })?.id).toBe('earned')
    expect(pickDrill({ drills: [drills[0]!] }, { earned, due, seed: 0 })?.id).toBe('unknown')
    expect(pickDrill({}, { earned, due, seed: 0 })).toBeUndefined()
  })

  it('ignores tokens without a card when told which words have one', () => {
    const withParticle = [drill('particle', 'ja:w:nakama', 'ja:w:wa'), drill('unknown', 'ja:w:new')]
    const cardWords = new Set(['ja:w:nakama', 'ja:w:new'])
    expect(pickDrill({ drills: withParticle }, { earned, due: new Set(), seed: 1, cardWords })?.id).toBe('particle')
  })
})

describe('grammar recorders', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    vi.stubGlobal('crypto', { randomUUID })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('append evaluation and diagnostic events to the same history', async () => {
    await answerEvaluation('tokyo-ja-c01', [identity], false)
    const history = await completeDiagnostic('ja', [negation])
    expect(history).toHaveLength(2)
    expect(history.map(entry => [entry.type, entry.payload])).toEqual(expect.arrayContaining([
      ['evaluation-answered', { chapterId: 'tokyo-ja-c01', grammarIds: [identity], correct: false }],
      ['diagnostic-completed', { language: 'ja', knownGrammar: [negation] }],
    ]))
    expect(new Set(history.map(entry => entry.deviceId)).size).toBe(1)
    expect(await loadEvents()).toEqual(history)
  })
})
