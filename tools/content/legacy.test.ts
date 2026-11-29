import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { deriveProgress, type Event } from '../../packages/engine/src/index'
import fixture from '../../packages/engine/src/fixtures/v1-deck.json'
import { compileLegacy } from './legacy'
import { studyContent } from '../../apps/web/src/course'

const root = 'content/languages/ja/legacy'
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'))
const list = (dir: string) => readdirSync(dir).filter(file => file.endsWith('.json')).sort().map(file => read(join(dir, file)))
const archive = () => ({
  pilotLessons: list(join(root, 'lessons')),
  chapters: readdirSync(join(root, 'chapters')).sort().flatMap(chapter => list(join(root, 'chapters', chapter))),
  arcs: read(join(root, 'arcs.json')),
  deferred: read(join(root, 'pilot-deferred-cards.json')),
})
const words = () => readdirSync('content/languages/ja/vocab').flatMap(file =>
  (read(join('content/languages/ja/vocab', file)) as { id: string }[]).map(word => ({ id: `ja:w:${word.id}` })))
const prefix = (id: string) => `ja:w:${id}`

describe('legacy inventory', () => {
  const inventory = compileLegacy(archive(), 'ja', words())

  it('gathers pilot sessions, archived chapters and deferred cards with namespaced ids', () => {
    const lists = (record: Record<string, string[]>) =>
      Object.fromEntries(Object.entries(record).map(([id, cards]) => [id, cards.map(prefix)]))
    expect(inventory.pilotLessons).toEqual(lists(fixture.inventory.pilotLessons))
    expect(inventory.deferred).toEqual(lists(fixture.inventory.deferred))
    // Archived chapters keep the old course order.
    expect(Object.keys(inventory.chapters)).toEqual(fixture.inventory.chapters.map(chapter => chapter.id))
    expect(inventory.chapters['ja-c3-01']).toEqual(fixture.inventory.chapters.find(c => c.id === 'ja-c3-01')!.cards.map(prefix))
  })

  it('reproduces the v1 deck of the recorded event log from the archived files', () => {
    const progress = deriveProgress(fixture.events as Event[], [], { now: new Date(fixture.now), legacy: inventory })
    const { expected } = fixture
    expect(progress.unlocked).toEqual(expected.unlocked.map(prefix))
    expect(progress.due).toEqual(expected.due.map(prefix))
    expect(progress.practice).toEqual(expected.practice.map(prefix))
    expect(progress.mastery).toEqual(Object.fromEntries(Object.entries(expected.mastery).map(([id, n]) => [prefix(id), n])))
    expect(JSON.parse(JSON.stringify(progress.cards))).toEqual(
      Object.fromEntries(Object.entries(expected.cards).map(([id, card]) => [prefix(id), card])))
  })

  it('reproduces the v1 deck through the inputs the web app derives progress from', () => {
    // The same course, legacy inventory and known cards the app passes to deriveProgress (L4).
    for (const story of ['tokyo', 'fantasy']) {
      const { course, legacy, grammarCards } = studyContent({ language: 'ja', story })
      const progress = deriveProgress(fixture.events as Event[], course, { now: new Date(fixture.now), legacy, knownCards: grammarCards })
      const { expected } = fixture
      expect(progress.unlocked).toEqual(expected.unlocked.map(prefix))
      expect(progress.due).toEqual(expected.due.map(prefix))
      expect(progress.practice).toEqual(expected.practice.map(prefix))
      expect(progress.mastery).toEqual(Object.fromEntries(Object.entries(expected.mastery).map(([id, n]) => [prefix(id), n])))
      expect(JSON.parse(JSON.stringify(progress.cards))).toEqual(
        Object.fromEntries(Object.entries(expected.cards).map(([id, card]) => [prefix(id), card])))
    }
  })

  it('fails when a legacy card is missing from the language catalog', () => {
    expect(() => compileLegacy(archive(), 'ja', words().filter(word => word.id !== 'ja:w:nakama')))
      .toThrow('Tarjeta antigua desconocida: ja:w:nakama')
  })

  it('fails when an archived session belongs to no archived chapter', () => {
    const broken = archive()
    broken.arcs = (broken.arcs as { lessons: string[] }[]).map((arc, i) => i ? arc : { ...arc, lessons: arc.lessons.slice(1) })
    expect(() => compileLegacy(broken, 'ja', words())).toThrow('Cada sesión archivada')
  })
})
