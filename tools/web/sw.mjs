/**
 * Service worker of the built app: the pure pieces (revisions, cache keys, install plan) and the
 * worker source generated from them. `offline.mjs` writes `dist/sw.js` with `workerSource`.
 *
 * Every file is cached under `<path>?rev=<first 16 hex of the sha256 of its bytes>`. A new version
 * copies the entries whose path and bytes did not change from the previous cache and downloads
 * only the rest, so an update does not fetch the audio again.
 */
import { createHash } from 'node:crypto'

const sha256 = data => createHash('sha256').update(data).digest('hex')

/** Revision of a file: the first 16 hex characters of the sha256 of its bytes. */
export const revision = bytes => sha256(bytes).slice(0, 16)

/** `{ path: revision }` for the given files, sorted by path. */
export function buildManifest(files) {
  return Object.fromEntries(files.map(({ path, bytes }) => [path, revision(bytes)]).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
}

/** Cache name of a version: changes whenever a path or a revision changes. */
export function cacheNameFor(manifest) {
  return 'yaldalang-' + sha256(Object.entries(manifest).map(([path, rev]) => path + ' ' + rev).join('\n')).slice(0, 16)
}

/** Key under which a file is cached; the worker turns it into a same-origin URL. */
export function assetKey(path, rev) {
  return path + '?rev=' + rev
}

/**
 * Which files of the new version can be copied from earlier caches and which must be downloaded.
 * `existing` maps a cache key (`path?rev=…`) to the name of the cache that holds it.
 */
export function planInstall(assets, existing) {
  const reuse = []
  const download = []
  for (const [path, rev] of Object.entries(assets)) {
    const key = assetKey(path, rev)
    const from = existing.get(key)
    if (from) reuse.push({ path, key, from })
    else download.push({ path, key })
  }
  return { reuse, download }
}

/** Source of `sw.js`: it skips waiting only when the page asks (the «Actualizar» button). */
export function workerSource({ cacheName, assets, parallel = 8 }) {
  return `
const cacheName = ${JSON.stringify(cacheName)}
const assets = ${JSON.stringify(assets)}
const parallel = ${JSON.stringify(parallel)}
${assetKey.toString()}
${planInstall.toString()}
const keyOf = request => { const url = new URL(request.url); return url.pathname + url.search }
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    // Entries of earlier versions, plus this version's own if an earlier install was interrupted.
    const existing = new Map()
    for (const name of await caches.keys()) {
      if (!name.startsWith('yaldalang-')) continue
      for (const request of await (await caches.open(name)).keys()) {
        if (!existing.has(keyOf(request)) || name === cacheName) existing.set(keyOf(request), name)
      }
    }
    const { reuse, download } = planInstall(assets, existing)
    const jobs = [
      ...reuse.map(({ key, from }) => async () => {
        if (from === cacheName) return
        const response = await (await caches.open(from)).match(key)
        if (!response) throw new Error('Missing cached ' + key)
        await cache.put(key, response)
      }),
      ...download.map(({ path, key }) => async () => {
        const response = await fetch(path, { cache: 'reload' })
        if (!response.ok) throw new Error('Could not download ' + path + ': ' + response.status)
        await cache.put(key, response)
      }),
    ]
    // A failed file rejects the install, so a half-filled cache never activates.
    let next = 0
    const worker = async () => { while (next < jobs.length) await jobs[next++]() }
    await Promise.all(Array.from({ length: Math.min(parallel, jobs.length) }, worker))
  })())
})
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('yaldalang-') && name !== cacheName) await caches.delete(name)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const {request} = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  const path = request.mode === 'navigate' ? '/index.html' : new URL(request.url).pathname
  const rev = assets[path]
  if (!rev) return
  event.respondWith((async () => {
    const asset = await (await caches.open(cacheName)).match(assetKey(path, rev), { ignoreVary: true })
    return asset || fetch(request)
  })())
})
`
}
