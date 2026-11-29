import { z } from 'zod'
import { wordId, type Word } from '../../packages/shared/src/content'

/**
 * Archived v1 content (docs/arquitectura-remake.md §5.3, §6). It is no longer playable: the
 * build only extracts the cards each archived session conferred and the story appearances that
 * count towards mastery. The words themselves stay in the language catalog
 * (`content/languages/<lang>/vocab`), which the deck reads; every legacy card must be there.
 */
const session = z.object({
  id: z.string().min(1),
  cards: z.array(z.string().min(1)),
  story: z.array(z.object({ tokens: z.array(z.object({ lemmaId: z.string() })) })).default([]),
})
const arcs = z.array(z.object({ id: z.string(), lessons: z.array(z.string()).min(1) }))
const deferredSchema = z.record(z.string(), z.array(z.string()))

export interface LegacyArchive {
  /** `legacy/lessons/*.json`: the first pilot sessions. */
  pilotLessons: unknown[]
  /** `legacy/chapters/<NN>/*.json`: the sessions of chapters 1–18. */
  chapters: unknown[]
  /** `legacy/arcs.json`: the old course order of the chapter sessions. */
  arcs: unknown
  /** `legacy/pilot-deferred-cards.json`. */
  deferred: unknown
}

/** Shape read by `deriveProgress` (`LegacyInventory` in packages/engine). */
export interface CompiledInventory {
  pilotLessons: Record<string, string[]>
  chapters: Record<string, string[]>
  deferred: Record<string, string[]>
  exposures: Record<string, Record<string, number>>
}

function unique<T extends { id: string }>(items: T[]) {
  const map = new Map<string, T>()
  for (const item of items) {
    if (map.has(item.id)) throw new Error(`Identificador duplicado: ${item.id}`)
    map.set(item.id, item)
  }
  return map
}

/**
 * Builds the unified inventory with namespaced card ids. Chapter sessions keep the old course
 * order, so the deck lists cards as v1 did. `words` is the compiled catalog of the language.
 */
export function compileLegacy(archive: LegacyArchive, language: string, words: readonly Pick<Word, 'id'>[]) {
  const ns = (id: string) => wordId(language, id)
  const pilot = unique(z.array(session).parse(archive.pilotLessons))
  const chapters = unique(z.array(session).parse(archive.chapters))
  const order = arcs.parse(archive.arcs).flatMap(arc => arc.lessons)
  if (order.length !== chapters.size || order.some(id => !chapters.has(id))) {
    throw new Error('Cada sesión archivada debe pertenecer a un capítulo archivado')
  }
  const deferred = deferredSchema.parse(archive.deferred)
  const inventory: CompiledInventory = {
    pilotLessons: Object.fromEntries([...pilot.values()].map(lesson => [lesson.id, lesson.cards.map(ns)])),
    chapters: Object.fromEntries(order.map(id => [id, chapters.get(id)!.cards.map(ns)])),
    deferred: Object.fromEntries(Object.entries(deferred).map(([id, cards]) => [id, cards.map(ns)])),
    exposures: {},
  }
  const cardIds = new Set([
    ...Object.values(inventory.pilotLessons), ...Object.values(inventory.chapters), ...Object.values(inventory.deferred),
  ].flat())
  // Only card words gain mastery from appearances, so other lemmas are left out.
  for (const id of order) {
    const counts: Record<string, number> = {}
    for (const token of chapters.get(id)!.story.flatMap(line => line.tokens)) {
      const card = ns(token.lemmaId)
      if (cardIds.has(card)) counts[card] = (counts[card] ?? 0) + 1
    }
    if (Object.keys(counts).length) inventory.exposures[id] = counts
  }
  const catalog = new Set(words.map(word => word.id))
  for (const id of cardIds) {
    if (!catalog.has(id)) throw new Error(`Tarjeta antigua desconocida: ${id}`)
  }
  return inventory
}
