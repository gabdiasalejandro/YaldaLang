import { randomUUID } from 'node:crypto'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { completeLesson, deriveProgress, loadBookmark, loadEvents, masteryThreshold, reviewCard, saveBookmark, type Event } from './index'

const lessonId = 'lesson-1'
const wordIds = ['ja:w:first', 'ja:w:second'] as const
const course = [{ id: lessonId, cards: wordIds }, { id: 'lesson-2', cards: ['ja:w:third'] }]

describe('progress storage', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    vi.stubGlobal('crypto', { randomUUID })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('persists lesson completions and reviews under a stable device ID', async () => {
    expect(await loadEvents()).toEqual([])

    const [completed] = await completeLesson(lessonId)
    const history = await reviewCard(wordIds[0], 3)
    const review = history.find((event) => event.type === 'card-reviewed')

    expect(completed).toMatchObject({ type: 'lesson-completed', payload: { lessonId } })
    expect(review).toMatchObject({
      type: 'card-reviewed',
      payload: { cardId: wordIds[0], rating: 3 },
      deviceId: completed?.deviceId,
    })
    expect(review?.id).not.toBe(completed?.id)
    expect(await loadEvents()).toEqual(history)
  })

  it('stores the last comic panel independently of completion events', async () => {
    expect(await loadBookmark(lessonId)).toBeUndefined()
    await saveBookmark(lessonId, { step: 2, panel: '1-3' })
    const [saved] = await completeLesson(lessonId, ['ja:w:first'])
    expect(saved?.payload).toMatchObject({ cards: ['ja:w:first'] })
    expect(await loadBookmark(lessonId)).toEqual({ step: 2, panel: '1-3' })
  })

  it('retains both events when saves run concurrently', async () => {
    const saves = await Promise.all([completeLesson(lessonId), reviewCard(wordIds[0], 4)])
    const history = await loadEvents()

    expect(saves.map((events) => events.length).sort()).toEqual([1, 2])
    expect(history).toHaveLength(2)
    expect(new Set(history.map((event) => event.deviceId)).size).toBe(1)
  })
})

const deviceId = '00000000-0000-4000-8000-000000000000'

function completion(lesson: string, date: Date): Event {
  return {
    id: randomUUID(),
    deviceId,
    occurredAt: date.toISOString(),
    type: 'lesson-completed',
    payload: { lessonId: lesson },
  }
}

describe('progress derivation', () => {
  const today = new Date(2026, 10, 21, 12)

  it('makes new cards due after completing their lesson', () => {
    expect(deriveProgress([], course, { now: today })).toEqual({
      completed: [],
      unlocked: [],
      due: [],
      practice: [],
      mastery: {},
      mastered: [],
      cards: {},
      grammar: [],
      forms: [],
      knownGrammar: [],
      evaluationMisses: {},
      streak: 0,
    })

    const events = [completion(lessonId, today)]
    expect(deriveProgress(events, course, { now: today })).toEqual({
      completed: [lessonId],
      unlocked: wordIds,
      due: wordIds,
      practice: wordIds,
      mastery: { 'ja:w:first': 0, 'ja:w:second': 0 },
      mastered: [],
      cards: {},
      grammar: [],
      forms: [],
      knownGrammar: [],
      evaluationMisses: {},
      streak: 1,
    })
  })

  it('keeps the cards of a lesson out of the deck until that lesson is completed', () => {
    const events = [completion('lesson-2', today)]
    expect(deriveProgress(events, course, { now: today })).toMatchObject({
      completed: ['lesson-2'],
      due: ['ja:w:third'],
    })
  })

  it('preserves old cards while new sessions unlock only their explicit snapshots', () => {
    const revised = [{ id: lessonId, cards: ['ja:w:new'] }, { id: 'ending', cards: ['ja:w:new'] }]
    const freshStart = completion(lessonId, today)
    freshStart.payload = { lessonId, cards: [] }
    expect(deriveProgress([freshStart], revised, { now: today }).unlocked).toEqual([])
    const events = [freshStart, completion(lessonId, today), completion('removed', today)]
    const legacy = { pilotLessons: { [lessonId]: ['first'], removed: ['second'] }, chapters: {}, deferred: {} }
    expect(deriveProgress(events, revised, { now: today, legacy }).unlocked).toEqual(wordIds)
  })

  it('recovers previously deferred cards without crediting new words retroactively', () => {
    const previous = completion(lessonId, today)
    previous.payload = { lessonId, cards: [] }
    const revised = [{ id: lessonId, cards: ['ja:w:first', 'ja:w:new'] }]
    const legacy = { pilotLessons: {}, chapters: {}, deferred: { [lessonId]: ['first'] } }
    expect(deriveProgress([previous], revised, { now: today, legacy }).due).toEqual(['ja:w:first'])

    const revisedCompletion = completion(lessonId, today)
    revisedCompletion.payload = { lessonId, cards: ['ja:w:first', 'ja:w:new'] }
    expect(deriveProgress([previous, revisedCompletion], revised, { now: today, legacy }).due).toEqual(['ja:w:first', 'ja:w:new'])
  })

  it('replays FSRS reviews chronologically to derive due dates and mastery', () => {
    const reviewedAt = new Date(2026, 10, 21, 13)
    const firstReview: Event = {
      id: randomUUID(),
      deviceId,
      occurredAt: reviewedAt.toISOString(),
      type: 'card-reviewed',
      payload: { cardId: wordIds[0], rating: 4 },
    }
    const secondReview: Event = {
      ...firstReview,
      id: randomUUID(),
      occurredAt: new Date(2026, 11, 1, 13).toISOString(),
    }
    const events = [secondReview, firstReview, completion(lessonId, today)]
    const now = new Date(secondReview.occurredAt)

    expect(deriveProgress(events, course, { now })).toMatchObject({
      due: [wordIds[1]],
      mastered: [wordIds[0]],
    })
    expect(deriveProgress(events, course, {
      now: new Date(2028, 0, 1),
    }).due).toEqual(wordIds)
  })

  it('offers every unlocked card for extra practice, soonest due first', () => {
    const review = (cardId: string, rating: 1 | 4): Event => ({
      id: randomUUID(),
      deviceId,
      occurredAt: today.toISOString(),
      type: 'card-reviewed',
      payload: { cardId, rating },
    })
    const events = [completion(lessonId, today), review('ja:w:first', 4), review('ja:w:second', 1)]
    const progress = deriveProgress(events, course, { now: today })

    expect(progress.due).toEqual([])
    expect(progress.practice).toEqual(['ja:w:second', 'ja:w:first'])
  })

  it('masters a word from a recalled card plus enough story appearances', () => {
    const story = [{ id: lessonId, cards: wordIds, exposures: { 'ja:w:first': 8, 'ja:w:particle': 30 } }]
    const reviewedAt = new Date(2026, 10, 20, 12)
    const events: Event[] = [completion(lessonId, reviewedAt), ...wordIds.map(cardId => ({
      id: randomUUID(),
      deviceId,
      occurredAt: reviewedAt.toISOString(),
      type: 'card-reviewed' as const,
      payload: { cardId, rating: 3 as const },
    }))]
    const progress = deriveProgress(events, story, { now: today })

    expect(progress.mastery['ja:w:first']).toBeGreaterThanOrEqual(masteryThreshold)
    expect(progress.mastery['ja:w:second']).toBeLessThan(masteryThreshold)
    expect(progress.mastered).toEqual(['ja:w:first'])
    // Words without a card never master, however often they appear.
    expect(progress.mastery['ja:w:particle']).toBeUndefined()
    // Appearances alone, without a recalled card, are not enough.
    const unreviewed = deriveProgress([completion(lessonId, today)], story, { now: today })
    expect(unreviewed.mastery['ja:w:first']).toBeLessThan(masteryThreshold)
  })

  it('counts story appearances only from completed sessions', () => {
    const story = [
      { id: lessonId, cards: wordIds, exposures: { 'ja:w:first': 2 } },
      { id: 'lesson-2', cards: ['ja:w:third'], exposures: { 'ja:w:first': 6 } },
    ]
    const early = deriveProgress([completion(lessonId, today)], story, { now: today })
    const later = deriveProgress([completion(lessonId, today), completion('lesson-2', today)], story, { now: today })
    expect(later.mastery['ja:w:first']).toBeGreaterThan(early.mastery['ja:w:first']!)
  })

  it('rotates extra practice: cards reviewed today go after the rest', () => {
    const three = [{ id: lessonId, cards: ['ja:w:first', 'ja:w:second', 'ja:w:third'] }]
    const review = (cardId: string, at: Date, rating: 1 | 4 = 4): Event => ({
      id: randomUUID(),
      deviceId,
      occurredAt: at.toISOString(),
      type: 'card-reviewed',
      payload: { cardId, rating },
    })
    const yesterday = new Date(2026, 10, 20, 12)
    const events = [
      completion(lessonId, yesterday),
      ...['ja:w:first', 'ja:w:second', 'ja:w:third'].map(id => review(id, yesterday)),
      review('ja:w:first', today, 1),
    ]
    const progress = deriveProgress(events, three, { now: new Date(2026, 10, 21, 12, 0, 30) })

    expect(progress.due).toEqual([])
    expect(progress.practice.at(-1)).toBe('ja:w:first')
  })

  it('keeps the streak open through today and breaks it at a missed day', () => {
    const events = [
      completion('one', new Date(2026, 10, 17, 23)),
      completion('two', new Date(2026, 10, 19, 23)),
      completion('three', new Date(2026, 10, 20, 1)),
      completion('four', new Date(2026, 10, 20, 23)),
    ]

    expect(deriveProgress(events, course, { now: today }).streak).toBe(2)
    expect(deriveProgress(events, course, {
      now: new Date(2026, 10, 22),
    }).streak).toBe(0)
  })
})
