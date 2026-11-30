import { randomUUID } from 'node:crypto'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  bindSyncAccount, clearProgress, completeLesson, deriveProgress, importEvents, loadBookmark, loadEvents,
  loadSyncAccount, loadSyncCursor, markSynced, pendingEvents, reviewCard, saveBookmark, saveSyncCursor, type Event,
} from './index'

const remote = (id: string, occurredAt: string): Event => ({
  id, type: 'card-reviewed', payload: { cardId: 'ja:w:first', rating: 3 }, occurredAt, deviceId: 'other-device',
})

describe('event sync storage', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    vi.stubGlobal('IDBKeyRange', IDBKeyRange)
    vi.stubGlobal('crypto', { randomUUID })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('imports remote events idempotently and never overwrites an existing id', async () => {
    const [local] = await completeLesson('lesson-1')
    const first = remote(randomUUID(), '2026-01-01T10:00:00.000Z')

    expect(await importEvents([first])).toBe(1)
    expect(await importEvents([first])).toBe(0)
    // Same id as a local event with different content: the stored one stays.
    const clash = { ...remote(local!.id, '2020-01-01T00:00:00.000Z') }
    expect(await importEvents([clash])).toBe(0)

    const stored = await loadEvents()
    expect(stored).toHaveLength(2)
    expect(stored.find(event => event.id === local!.id)).toEqual(local)
    expect(stored.find(event => event.id === first.id)).toEqual(first)
  })

  it('lists local events the server has not received until they are marked synced', async () => {
    const [completed] = await completeLesson('lesson-1')
    const history = await reviewCard('ja:w:first', 3)
    const reviewed = history.find(event => event.type === 'card-reviewed')!

    // Events written in the same millisecond are ordered by id, so compare them as a set.
    expect((await pendingEvents()).map(event => event.id).sort()).toEqual([completed!.id, reviewed.id].sort())
    await markSynced([completed!.id])
    expect((await pendingEvents()).map(event => event.id)).toEqual([reviewed.id])

    // Imported events came from the server, so they are never pending.
    await importEvents([remote(randomUUID(), '2026-01-01T10:00:00.000Z')])
    expect((await pendingEvents()).map(event => event.id)).toEqual([reviewed.id])

    // An event recorded with an older clock than the synced ones is still pending.
    await markSynced([reviewed.id])
    const late = remote(randomUUID(), '2000-01-01T00:00:00.000Z')
    await importEvents([late])
    expect(await pendingEvents()).toEqual([])
  })

  it('keeps the download cursor, starting at 0', async () => {
    expect(await loadSyncCursor()).toBe(0)
    await saveSyncCursor(42)
    expect(await loadSyncCursor()).toBe(42)
  })

  it('resets the cursor and synced marks when another account signs in, keeping local events', async () => {
    const [completed] = await completeLesson('lesson-1')
    await bindSyncAccount('ren')
    await markSynced([completed!.id])
    await saveSyncCursor(7)

    await bindSyncAccount('ren')
    expect(await loadSyncCursor()).toBe(7)
    expect(await pendingEvents()).toEqual([])
    expect(await loadSyncAccount()).toBe('ren')

    await bindSyncAccount('sui')
    expect(await loadSyncCursor()).toBe(0)
    expect((await pendingEvents()).map(event => event.id)).toEqual([completed!.id])
    expect(await loadSyncAccount()).toBe('sui')
  })

  it('clears progress and sync state on sign out but keeps the device id', async () => {
    const [completed] = await completeLesson('lesson-1')
    await bindSyncAccount('ren')
    await markSynced([completed!.id])
    await saveSyncCursor(3)
    await saveBookmark('lesson-1', { step: 2 })

    await clearProgress()

    expect(await loadEvents()).toEqual([])
    expect(await loadSyncCursor()).toBe(0)
    expect(await loadSyncAccount()).toBeUndefined()
    expect(await loadBookmark('lesson-1')).toEqual({ step: 2 })
    const [next] = await completeLesson('lesson-2')
    expect(next!.deviceId).toBe(completed!.deviceId)
    expect((await pendingEvents()).map(event => event.id)).toEqual([next!.id])
  })
})

describe('progress derivation with synced events', () => {
  it('ignores event types this version does not know', () => {
    const events = [
      { id: 'a', type: 'lesson-completed', payload: { lessonId: 'lesson-1' }, occurredAt: '2026-01-01T10:00:00.000Z', deviceId: 'd' },
      { id: 'b', type: 'future-event', payload: { anything: true }, occurredAt: '2026-01-01T11:00:00.000Z', deviceId: 'd' },
    ] as unknown as Event[]
    const progress = deriveProgress(events, [{ id: 'lesson-1', cards: ['ja:w:first'] }], { now: new Date('2026-01-01T12:00:00.000Z') })
    expect(progress.completed).toEqual(['lesson-1'])
    expect(progress.unlocked).toEqual(['ja:w:first'])
  })
})
