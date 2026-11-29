import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  defaultMasteryStabilityDays,
  deriveProgress,
  readingAidRevealMs,
  readingAidState,
  type Event,
} from './index'

const deviceId = '00000000-0000-4000-8000-000000000000'
const course = [{ id: 'lesson-1', cards: ['ja:w:taberu'] }]
const taberu = { surface: '食べる', reading: 'たべる', lemmaId: 'ja:w:taberu' }
// v1 reviews stored the bare id; the engine reads it as the namespaced card.
// Any token whose aid the language pack considers useful.
const always = () => true

function review(cardId: string, rating: 1 | 2 | 3 | 4, date: Date): Event {
  return {
    id: randomUUID(),
    deviceId,
    occurredAt: date.toISOString(),
    type: 'card-reviewed',
    payload: { cardId, rating },
  }
}

const twoEasyReviews = [
  {
    id: randomUUID(),
    deviceId,
    occurredAt: new Date(2026, 10, 21, 12).toISOString(),
    type: 'lesson-completed',
    payload: { lessonId: 'lesson-1' },
  } satisfies Event,
  review('taberu', 4, new Date(2026, 10, 21, 13)),
  review('taberu', 4, new Date(2026, 11, 1, 13)),
]

function masteredSet(masteryStabilityDays?: number) {
  return new Set(
    deriveProgress(twoEasyReviews, course, {
      now: new Date(2026, 11, 1, 14),
      masteryStabilityDays,
    }).mastered,
  )
}

describe('adaptive reading aids', () => {
  it('shows the aid of a carded word until its stability reaches the default threshold', () => {
    expect(defaultMasteryStabilityDays).toBe(7)
    expect(readingAidState(taberu, { mastered: new Set(), needsAid: always })).toBe('shown')
    expect(readingAidState(taberu, { mastered: masteredSet(), needsAid: always })).toBe('hidden')
  })

  it('uses the configured stability threshold', () => {
    expect(readingAidState(taberu, { mastered: masteredSet(10_000), needsAid: always })).toBe('shown')
    expect(readingAidState(taberu, { mastered: masteredSet(0.1), needsAid: always })).toBe('hidden')
  })

  it('keeps the aid of words that never became cards visible', () => {
    const name = { surface: '蓮', reading: 'れん', lemmaId: 'ja:w:ren' }
    const progress = deriveProgress([...twoEasyReviews, review('ren', 4, new Date(2026, 11, 1, 13))], course, {
      now: new Date(2026, 11, 1, 14),
    })
    expect(progress.mastered).not.toContain('ja:w:ren')
    expect(readingAidState(name, { mastered: new Set(progress.mastered), needsAid: always })).toBe('shown')
  })

  it('leaves tokens whose surface is the reading to the language pack', () => {
    // German nouns read as written but still carry the gender aid.
    const noun = { surface: 'Hund', reading: 'Hund', lemmaId: 'de:w:hund' }
    expect(readingAidState(noun, { mastered: new Set(), needsAid: always })).toBe('shown')
    expect(readingAidState(noun, { mastered: new Set(['de:w:hund']), needsAid: always })).toBe('hidden')
  })

  it('passes the token\'s word entry to the language pack', () => {
    const noun = { surface: 'Hund', reading: 'Hund', lemmaId: 'de:w:hund' }
    const word = { id: 'de:w:hund', extra: { gender: 'm' } }
    const seen: unknown[] = []
    const needsAid = (_token: unknown, entry?: unknown) => {
      seen.push(entry)
      return entry !== undefined
    }
    expect(readingAidState(noun, { mastered: new Set(), needsAid }, word)).toBe('shown')
    expect(readingAidState(noun, { mastered: new Set(), needsAid })).toBe('none')
    expect(seen).toEqual([word, undefined])
  })

  it('lets the language pack decide which tokens carry an aid', () => {
    expect(readingAidState(taberu, { mastered: new Set(), needsAid: () => false })).toBe('none')
  })

  it('reveals a hidden aid for a short, fixed time', () => {
    expect(readingAidRevealMs).toBe(2500)
  })
})
