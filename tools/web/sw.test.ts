import { describe, expect, it } from 'vitest'

type Manifest = Record<string, string>
type File = { path: string; bytes: string | Uint8Array }
type Plan = { reuse: { path: string; key: string; from: string }[]; download: { path: string; key: string }[] }
// sw.mjs is plain JavaScript run by Node at build time; the types live here.
const sw = (await import(new URL('./sw.mjs', import.meta.url).href)) as {
  revision(bytes: File['bytes']): string
  buildManifest(files: File[]): Manifest
  cacheNameFor(manifest: Manifest): string
  assetKey(path: string, rev: string): string
  planInstall(assets: Manifest, existing: Map<string, string>): Plan
  workerSource(options: { cacheName: string; assets: Manifest; parallel?: number }): string
}

const versionA = [
  { path: '/index.html', bytes: '<p>A</p>' },
  { path: '/audio/line.mp3', bytes: 'audio bytes' },
  { path: '/scenes/park.webp', bytes: 'old drawing' },
  { path: '/old.js', bytes: 'removed later' },
]
const versionB = [
  { path: '/index.html', bytes: '<p>B</p>' },
  { path: '/audio/line.mp3', bytes: 'audio bytes' },
  { path: '/scenes/park.webp', bytes: 'new drawing' },
]
/** Keys of a manifest as the worker finds them in a cache called `name`. */
const cached = (manifest: Manifest, name: string) =>
  new Map(Object.entries(manifest).map(([path, rev]) => [sw.assetKey(path, rev), name]))

describe('revision manifest', () => {
  it('gives an unchanged file the same revision and a replaced one a new revision', () => {
    const a = sw.buildManifest(versionA)
    const b = sw.buildManifest(versionB)
    expect(a['/audio/line.mp3']).toMatch(/^[0-9a-f]{16}$/)
    expect(b['/audio/line.mp3']).toBe(a['/audio/line.mp3'])
    expect(b['/scenes/park.webp']).not.toBe(a['/scenes/park.webp'])
    expect(b).not.toHaveProperty('/old.js')
    expect(Object.keys(b)).toEqual(['/audio/line.mp3', '/index.html', '/scenes/park.webp'])
  })

  it('names the cache after the paths and revisions', () => {
    const a = sw.buildManifest(versionA)
    expect(sw.cacheNameFor(a)).toMatch(/^yaldalang-[0-9a-f]{16}$/)
    expect(sw.cacheNameFor(sw.buildManifest([...versionA].reverse()))).toBe(sw.cacheNameFor(a))
    expect(sw.cacheNameFor(sw.buildManifest(versionB))).not.toBe(sw.cacheNameFor(a))
  })
})

describe('install plan', () => {
  it('reuses unchanged files and downloads replaced or new ones', () => {
    const a = sw.buildManifest(versionA)
    const b = sw.buildManifest(versionB)
    const plan = sw.planInstall(b, cached(a, 'yaldalang-a'))
    expect(plan.reuse).toEqual([{ path: '/audio/line.mp3', key: '/audio/line.mp3?rev=' + a['/audio/line.mp3'], from: 'yaldalang-a' }])
    expect(plan.download.map(item => item.path)).toEqual(['/index.html', '/scenes/park.webp'])
    expect(plan.download[1].key).toBe('/scenes/park.webp?rev=' + b['/scenes/park.webp'])
  })

  it('downloads everything when only unversioned entries exist', () => {
    const b = sw.buildManifest(versionB)
    const plan = sw.planInstall(b, new Map(Object.keys(b).map(path => [path, 'yaldalang-old'])))
    expect(plan.reuse).toEqual([])
    expect(plan.download).toHaveLength(3)
  })
})

/** Runs the generated worker against in-memory caches and a fake network. */
function runWorker(source: string, caches: Map<string, Map<string, string>>, network: Record<string, string>) {
  const fetched: string[] = []
  const listeners: Record<string, (event: unknown) => void> = {}
  const origin = 'https://lang.example'
  const open = async (name: string) => {
    if (!caches.has(name)) caches.set(name, new Map())
    const cache = caches.get(name)!
    return {
      keys: async () => [...cache.keys()].map(key => ({ url: origin + key })),
      match: async (key: string) => cache.has(key) ? { body: cache.get(key) } : undefined,
      put: async (key: string, response: { body: string }) => void cache.set(key, response.body),
    }
  }
  const self = {
    location: { origin },
    addEventListener: (type: string, listener: (event: unknown) => void) => { listeners[type] = listener },
    skipWaiting: () => { skipped = true },
    clients: { claim: async () => undefined },
  }
  let skipped = false
  const fetch = async (path: string) => {
    fetched.push(path)
    return path in network ? { ok: true, body: network[path] } : { ok: false, status: 404 }
  }
  const cacheStorage = { open, keys: async () => [...caches.keys()], delete: async (name: string) => caches.delete(name) }
  new Function('self', 'caches', 'fetch', source)(self, cacheStorage, fetch)
  const lifecycle = async (type: string) => {
    let done: Promise<unknown> = Promise.resolve()
    listeners[type]({ waitUntil: (promise: Promise<unknown>) => { done = promise } })
    await done
  }
  return { fetched, lifecycle, message: (data: unknown) => listeners.message({ data }), skipped: () => skipped }
}

describe('generated worker', () => {
  const a = sw.buildManifest(versionA)
  const b = sw.buildManifest(versionB)
  const nameA = sw.cacheNameFor(a)
  const nameB = sw.cacheNameFor(b)
  const network = Object.fromEntries(versionB.map(file => [file.path, String(file.bytes)]))

  it('copies unchanged files from the previous cache and downloads only the rest', async () => {
    const caches = new Map([[nameA, new Map(versionA.map(file => [sw.assetKey(file.path, a[file.path]), String(file.bytes)]))]])
    const worker = runWorker(sw.workerSource({ cacheName: nameB, assets: b, parallel: 2 }), caches, network)
    await worker.lifecycle('install')
    expect(worker.fetched.sort()).toEqual(['/index.html', '/scenes/park.webp'])
    expect(caches.get(nameB)).toEqual(new Map([
      [sw.assetKey('/audio/line.mp3', b['/audio/line.mp3']), 'audio bytes'],
      [sw.assetKey('/index.html', b['/index.html']), '<p>B</p>'],
      [sw.assetKey('/scenes/park.webp', b['/scenes/park.webp']), 'new drawing'],
    ]))
    // The old version keeps working until the page asks for the update.
    expect(caches.has(nameA)).toBe(true)
    expect(worker.skipped()).toBe(false)
    worker.message({ type: 'other' })
    expect(worker.skipped()).toBe(false)
    worker.message({ type: 'SKIP_WAITING' })
    expect(worker.skipped()).toBe(true)
    await worker.lifecycle('activate')
    expect([...caches.keys()]).toEqual([nameB])
  })

  it('fails the install when a file cannot be downloaded', async () => {
    const caches = new Map<string, Map<string, string>>()
    const worker = runWorker(sw.workerSource({ cacheName: nameB, assets: b }), caches, { '/index.html': '<p>B</p>' })
    await expect(worker.lifecycle('install')).rejects.toThrow(/Could not download/)
  })
})
