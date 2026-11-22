import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const dist = resolve('apps/web/dist')
const files = []
for (const entry of await readdir(dist, { recursive: true, withFileTypes: true })) {
  if (entry.isFile() && entry.name !== 'sw.js') files.push(resolve(entry.parentPath, entry.name).slice(dist.length))
}
// Illustrations in apps/web/public are copied into dist by Vite and precached with the rest.
// One that is not drawn yet is simply absent from the list, and the app falls back without it.
const illustrations = files.filter(file => /^\/(characters|scenes|panels|monsters|arcs)\/.+\.webp$/.test(file))
const hash = createHash('sha256')
for (const file of files.sort()) hash.update(file).update(await readFile(dist + file))
const cache = 'yaldalang-' + hash.digest('hex').slice(0, 16)
await writeFile(dist + '/sw.js', `
const cacheName = ${JSON.stringify(cache)}
const assets = ${JSON.stringify(files)}
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)))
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
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const path = request.mode === 'navigate' ? '/index.html' : new URL(request.url).pathname
    if (assets.includes(path)) {
      const asset = await cache.match(path, { ignoreVary: true })
      if (asset) return asset
    }
    return fetch(request)
  })())
})
`)
console.log(`Service worker: ${files.length} files precached, ${illustrations.length} illustrations.`)
