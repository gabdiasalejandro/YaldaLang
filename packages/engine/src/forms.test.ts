import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  deriveProgress,
  drillRating,
  filterByMode,
  isFormsCard,
  isGrammarCard,
  isWordCard,
  lessonCardIds,
  pickFormExample,
  practiceModes,
  type CourseLesson,
  type Event,
} from './index'

const deviceId = '00000000-0000-4000-8000-000000000000'
const day = (date: number, hour = 12) => new Date(2026, 10, date, hour)
const event = (occurredAt: Date, data: Pick<Event, 'type' | 'payload'>): Event =>
  ({ id: randomUUID(), deviceId, occurredAt: occurredAt.toISOString(), ...data }) as Event

const lessonId = 'tokyo-ja-c01-l1'
const pastForm = 'ja:f:godan-ku-ta'
const iku = 'ja:f:iku-te-ta'
const identity = 'ja:g:identity'
const newGrammar = 'ja:g:new-point'
/** The course as it is declared today: the lesson now also introduces forms, a word and grammar. */
const today: CourseLesson[] = [
  { id: lessonId, cards: lessonCardIds({ cards: ['ja:w:nakama', 'ja:w:new'], grammar: [identity, newGrammar] }), forms: [pastForm, iku] },
  { id: 'tokyo-ja-c01-l2', cards: ['ja:w:teki'], forms: ['ja:f:later'] },
]
const knownCards = [identity, newGrammar]

describe('forms cards', () => {
  it('are unlocked retroactively for a lesson completed with a snapshot that lacks them', () => {
    const completion = event(day(20), { type: 'lesson-completed', payload: { lessonId, cards: ['ja:w:nakama', identity] } })
    const progress = deriveProgress([completion], today, { now: day(21), knownCards })
    expect(progress.forms).toEqual([pastForm, iku])
    expect(progress.unlocked).toEqual(expect.arrayContaining([pastForm, iku]))
    expect(progress.due).toEqual(expect.arrayContaining([pastForm, iku]))
    expect(progress.unlocked).not.toContain('ja:f:later')
  })

  it('are unlocked retroactively for a lesson completed without a snapshot', () => {
    const completion = event(day(20), { type: 'lesson-completed', payload: { lessonId } })
    expect(deriveProgress([completion], today, { now: day(21), knownCards }).forms).toEqual([pastForm, iku])
  })

  it('never credit words or grammar retroactively from the course', () => {
    const completion = event(day(20), { type: 'lesson-completed', payload: { lessonId, cards: ['ja:w:nakama', identity] } })
    const progress = deriveProgress([completion], today, { now: day(21), knownCards })
    expect(progress.unlocked).toEqual(['ja:w:nakama', identity, pastForm, iku])
    expect(progress.unlocked).not.toContain('ja:w:new')
    expect(progress.grammar).toEqual([identity])
  })

  it('are reviewed on their own: FSRS state derives only from their own reviews', () => {
    const completion = event(day(20), { type: 'lesson-completed', payload: { lessonId, cards: ['ja:w:nakama', identity] } })
    const review = event(day(21), { type: 'card-reviewed', payload: { cardId: pastForm, rating: drillRating(true) } })
    // A first Good review schedules the card a few minutes later, so it is not due right away.
    const progress = deriveProgress([completion, review], today, { now: day(21), knownCards })
    expect(Object.keys(progress.cards)).toEqual([pastForm])
    expect(progress.cards[pastForm]!.reps).toBe(1)
    expect(progress.due).not.toContain(pastForm)
    expect(progress.due).toEqual(expect.arrayContaining(['ja:w:nakama', identity, iku]))

    const withoutForms = deriveProgress([completion], today.map(lesson => ({ id: lesson.id, cards: lesson.cards })), { now: day(21, 13), knownCards })
    expect(withoutForms.forms).toEqual([])
    expect(withoutForms.cards).toEqual({})
    expect(withoutForms.unlocked).toEqual(['ja:w:nakama', identity])
  })

  it('cannot be reviewed before the lesson that introduces them is completed', () => {
    const review = event(day(21), { type: 'card-reviewed', payload: { cardId: pastForm, rating: 3 } })
    const progress = deriveProgress([review], today, { now: day(21, 13), knownCards })
    expect(progress.unlocked).toEqual([])
    expect(progress.forms).toEqual([])
  })
})

describe('card kinds', () => {
  it('tells forms cards apart from words and grammar', () => {
    expect(isFormsCard(pastForm)).toBe(true)
    expect(isFormsCard('de:f:sein')).toBe(true)
    expect(isFormsCard(identity)).toBe(false)
    expect(isFormsCard('ja:w:nakama')).toBe(false)
    expect(isGrammarCard(identity)).toBe(true)
    expect(isGrammarCard(pastForm)).toBe(false)
    expect(isWordCard('ja:w:nakama')).toBe(true)
    expect(isWordCard('nakama')).toBe(true)
    expect(isWordCard(pastForm)).toBe(false)
    expect(isWordCard(identity)).toBe(false)
  })
})

describe('practice modes', () => {
  const deck = ['ja:w:b', iku, identity, 'ja:w:a', newGrammar, pastForm]

  it('lists the four modes, mixed first', () => {
    expect(practiceModes).toEqual(['mixed', 'forms', 'vocab', 'grammar'])
  })

  it('keeps only the cards of the chosen mode, in their original order', () => {
    expect(filterByMode(deck, 'mixed')).toEqual(deck)
    expect(filterByMode(deck, 'forms')).toEqual([iku, pastForm])
    expect(filterByMode(deck, 'vocab')).toEqual(['ja:w:b', 'ja:w:a'])
    expect(filterByMode(deck, 'grammar')).toEqual([identity, newGrammar])
  })
})

describe('forms examples', () => {
  const rule = { examples: ['first', 'second', 'third'] }

  it('rotate deterministically with the card reps', () => {
    expect([0, 1, 2, 3, 4].map(reps => pickFormExample(rule, reps))).toEqual(['first', 'second', 'third', 'first', 'second'])
    expect(pickFormExample(rule)).toBe('first')
    expect(pickFormExample(rule, 7)).toBe(pickFormExample(rule, 7))
    expect(pickFormExample({ examples: [] }, 2)).toBeUndefined()
  })
})
