import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { deriveProgress, normalizeCardId, type Event, type LegacyInventory } from './index'
import fixture from './fixtures/v1-deck.json'

/**
 * Deck preservation (docs/arquitectura-remake.md §6): `fixtures/v1-deck.json` holds a realistic
 * event log and the output the v1 `deriveProgress` produced for it with bare card ids. After the
 * migration the same log, read through the legacy inventory, must give the same deck.
 */
const prefix = (id: string) => `ja:w:${id}`
const prefixKeys = <T>(record: Record<string, T>) =>
  Object.fromEntries(Object.entries(record).map(([id, value]) => [prefix(id), value]))

function inventory(ids: (id: string) => string = id => id): LegacyInventory {
  const lists = (record: Record<string, string[]>) =>
    Object.fromEntries(Object.entries(record).map(([lesson, cards]) => [lesson, cards.map(ids)]))
  const { pilotLessons, chapters, deferred } = fixture.inventory
  return {
    pilotLessons: lists(pilotLessons),
    chapters: Object.fromEntries(chapters.map(chapter => [chapter.id, chapter.cards.map(ids)])),
    deferred: lists(deferred),
    exposures: Object.fromEntries(chapters.map(chapter => [chapter.id, Object.fromEntries(
      Object.entries(chapter.exposures).map(([id, count]) => [ids(id), count]))])),
  }
}

const events = fixture.events as Event[]
const now = new Date(fixture.now)
const expected = fixture.expected

describe('deck preservation across the remake migration', () => {
  for (const [label, ids] of [['bare', (id: string) => id], ['namespaced', prefix]] as const) {
    it(`derives the v1 deck from a v1 event log with a ${label} inventory`, () => {
      const progress = deriveProgress(events, [], { now, legacy: inventory(ids) })
      expect(progress.unlocked).toEqual(expected.unlocked.map(prefix))
      expect(progress.due).toEqual(expected.due.map(prefix))
      expect(progress.practice).toEqual(expected.practice.map(prefix))
      expect(progress.mastered).toEqual(expected.mastered.map(prefix))
      expect(progress.mastery).toEqual(prefixKeys(expected.mastery))
      expect(JSON.parse(JSON.stringify(progress.cards))).toEqual(prefixKeys(expected.cards))
      expect(progress.streak).toBe(expected.streak)
    })
  }

  it('keeps legacy cards next to the cards of current content', () => {
    const current = [{ id: 'tokyo-ja-c01-l1', cards: ['ja:w:nakama', 'ja:w:new-word'] }]
    const completion: Event = {
      id: randomUUID(), deviceId: 'device', occurredAt: '2026-06-19T10:00:00.000Z',
      type: 'lesson-completed', payload: { lessonId: 'tokyo-ja-c01-l1', cards: ['ja:w:nakama', 'ja:w:new-word'] },
    }
    const progress = deriveProgress([...events, completion], current, { now, legacy: inventory() })
    expect(progress.completed).toEqual(['tokyo-ja-c01-l1'])
    expect(progress.unlocked).toEqual([...expected.unlocked.map(prefix), 'ja:w:new-word'])
    expect(JSON.parse(JSON.stringify(progress.cards))).toEqual(prefixKeys(expected.cards))
  })
})

describe('card id normalization', () => {
  it('reads a bare v1 id as a Japanese word card and keeps namespaced ids', () => {
    expect(normalizeCardId('nakama')).toBe('ja:w:nakama')
    expect(normalizeCardId('ja:w:nakama')).toBe('ja:w:nakama')
    expect(normalizeCardId('ja:g:te-iru')).toBe('ja:g:te-iru')
    expect(normalizeCardId('de:w:haus')).toBe('de:w:haus')
  })

  it('treats a bare id and its namespaced form as the same card', () => {
    const event = (type: 'bare' | 'namespaced', day: number, rating: 1 | 3): Event => ({
      id: randomUUID(), deviceId: 'device', occurredAt: new Date(Date.UTC(2026, 5, day)).toISOString(),
      type: 'card-reviewed', payload: { cardId: type === 'bare' ? 'nakama' : 'ja:w:nakama', rating },
    })
    const completion: Event = {
      id: randomUUID(), deviceId: 'device', occurredAt: new Date(Date.UTC(2026, 5, 1)).toISOString(),
      type: 'lesson-completed', payload: { lessonId: 'ja-01', cards: ['nakama'] },
    }
    const lessons = [{ id: 'current', cards: ['ja:w:nakama'] }]
    const mixed = deriveProgress([completion, event('bare', 2, 3), event('namespaced', 5, 1)], lessons, { now })
    const prefixed = deriveProgress([completion, event('namespaced', 2, 3), event('namespaced', 5, 1)], lessons, { now })
    expect(mixed.unlocked).toEqual(['ja:w:nakama'])
    expect(mixed.cards['ja:w:nakama']?.reps).toBe(2)
    expect(mixed).toEqual(prefixed)
  })
})
