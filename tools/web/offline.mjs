import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { buildManifest, cacheNameFor, workerSource } from './sw.mjs'

const dist = resolve('apps/web/dist')
const files = []
for (const entry of await readdir(dist, { recursive: true, withFileTypes: true })) {
  if (entry.isFile() && entry.name !== 'sw.js') {
    const path = resolve(entry.parentPath, entry.name).slice(dist.length)
    files.push({ path, bytes: await readFile(dist + path) })
  }
}
// Illustrations in apps/web/public are copied into dist by Vite and precached with the rest.
// One that is not drawn yet is simply absent from the list, and the app falls back without it.
const illustrations = files.filter(({ path }) => /^\/(characters|scenes|panels|monsters|arcs)\/.+\.webp$/.test(path))
const assets = buildManifest(files)
const cacheName = cacheNameFor(assets)
await writeFile(dist + '/sw.js', workerSource({ cacheName, assets }))
console.log(`Service worker ${cacheName}: ${files.length} files precached, ${illustrations.length} illustrations.`)
