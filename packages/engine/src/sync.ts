import { compareEvents, openDatabase, requestResult, transactionComplete } from './database'
import type { Event } from './index'

/**
 * Local side of the account sync (AGENTS.md §5.2). Events only accumulate, so the client tracks
 * which ids the server already holds (`synced:<id>` keys in `metadata`) instead of comparing
 * timestamps, which come from device clocks and may arrive out of order. The download position is
 * the server cursor. This module never talks to the network: the web app's sync client does.
 */
const cursorKey = 'sync:cursor'
const accountKey = 'sync:account'
const syncedPrefix = 'synced:'
const syncedKeys = () => IDBKeyRange.bound(syncedPrefix, syncedPrefix + '￿')

async function withStores<T>(
  stores: ('events' | 'metadata')[],
  mode: IDBTransactionMode,
  work: (transaction: IDBTransaction) => Promise<T>,
): Promise<T> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(stores, mode)
    const completed = transactionComplete(transaction)
    const [result] = await Promise.all([work(transaction), completed])
    return result
  } finally {
    database.close()
  }
}

/** Local events the server has not acknowledged yet, oldest first. */
export function pendingEvents(): Promise<Event[]> {
  return withStores(['events', 'metadata'], 'readonly', async transaction => {
    const keys = await requestResult(transaction.objectStore('metadata').getAllKeys(syncedKeys()))
    const synced = new Set(keys.map(key => String(key).slice(syncedPrefix.length)))
    const events: Event[] = await requestResult(transaction.objectStore('events').getAll())
    return events.filter(event => !synced.has(event.id)).sort(compareEvents)
  })
}

/** Records that the server holds these events, so they are not uploaded again. */
export function markSynced(ids: readonly string[]): Promise<void> {
  return withStores(['metadata'], 'readwrite', async transaction => {
    const metadata = transaction.objectStore('metadata')
    await Promise.all(ids.map(id => requestResult(metadata.put(true, syncedPrefix + id))))
  })
}

/**
 * Stores events downloaded from the server. An id already stored is kept as it is, so importing
 * twice changes nothing. Every imported id counts as synced. Returns how many events were new.
 */
export function importEvents(events: readonly Event[]): Promise<number> {
  return withStores(['events', 'metadata'], 'readwrite', async transaction => {
    const store = transaction.objectStore('events')
    const metadata = transaction.objectStore('metadata')
    let added = 0
    for (const event of events) {
      await requestResult(metadata.put(true, syncedPrefix + event.id))
      if (await requestResult(store.count(event.id))) continue
      await requestResult(store.add(event))
      added += 1
    }
    return added
  })
}

/** The server sequence already downloaded; 0 before the first sync. */
export function loadSyncCursor(): Promise<number> {
  return withStores(['metadata'], 'readonly', async transaction =>
    (await requestResult(transaction.objectStore('metadata').get(cursorKey))) ?? 0)
}

export function saveSyncCursor(cursor: number): Promise<void> {
  return withStores(['metadata'], 'readwrite', async transaction => {
    await requestResult(transaction.objectStore('metadata').put(cursor, cursorKey))
  })
}

/** The account the sync state belongs to, if any. */
export function loadSyncAccount(): Promise<string | undefined> {
  return withStores(['metadata'], 'readonly', async transaction =>
    requestResult(transaction.objectStore('metadata').get(accountKey)))
}

function forgetSyncState(metadata: IDBObjectStore): Promise<unknown> {
  return Promise.all([
    requestResult(metadata.delete(syncedKeys())),
    requestResult(metadata.delete(cursorKey)),
  ])
}

/**
 * Ties the sync state to an account. Another account starts from cursor 0 and uploads every local
 * event again, so the progress on this device merges into it.
 */
export function bindSyncAccount(username: string): Promise<void> {
  return withStores(['metadata'], 'readwrite', async transaction => {
    const metadata = transaction.objectStore('metadata')
    if ((await requestResult(metadata.get(accountKey))) === username) return
    await forgetSyncState(metadata)
    await requestResult(metadata.put(username, accountKey))
  })
}

/** Deletes local progress and sync state on sign out. The device id and settings stay. */
export function clearProgress(): Promise<void> {
  return withStores(['events', 'metadata'], 'readwrite', async transaction => {
    const metadata = transaction.objectStore('metadata')
    await Promise.all([
      requestResult(transaction.objectStore('events').clear()),
      forgetSyncState(metadata),
      requestResult(metadata.delete(accountKey)),
    ])
  })
}
