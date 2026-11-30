import type { Event } from './index'

/** The progress database: `events` (keyed by event id) and `metadata` (device id, bookmarks, sync state). */
const databaseName = 'yaldalang-progress'

export function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function openDatabase(): Promise<IDBDatabase> {
  const request = indexedDB.open(databaseName, 1)
  request.onupgradeneeded = () => {
    request.result.createObjectStore('events', { keyPath: 'id' })
    request.result.createObjectStore('metadata')
  }
  return requestResult(request)
}

export function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error ?? new Error('Progress transaction aborted'))
  })
}

export function compareEvents(first: Event, second: Event): number {
  return Date.parse(first.occurredAt) - Date.parse(second.occurredAt) ||
    first.id.localeCompare(second.id)
}
