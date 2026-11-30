import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Event } from '../../packages/engine/src/index'
import { maxEventsPerSync, type SyncRequest } from '../../packages/shared/src/sync'
import { createAccountClient, validateCredentials, type SyncStore } from '../../apps/web/src/sync'

const base = 'https://api.example.test'
let counter = 0
const event = (deviceId = 'this-device'): Event => ({
  id: `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`,
  type: 'card-reviewed',
  payload: { cardId: 'ja:w:first', rating: 3 },
  occurredAt: new Date(Date.UTC(2026, 0, 1, 0, 0, counter)).toISOString(),
  deviceId,
})

/** In-memory stand-in for the engine's IndexedDB sync storage. */
function memoryStore(initial: Event[] = []) {
  const state = {
    events: [...initial],
    synced: new Set<string>(),
    cursor: 0,
    account: undefined as string | undefined,
    cleared: 0,
  }
  const store: SyncStore = {
    pendingEvents: async () => state.events.filter(item => !state.synced.has(item.id)),
    markSynced: async ids => { ids.forEach(id => state.synced.add(id)) },
    importEvents: async events => {
      let added = 0
      for (const item of events) {
        state.synced.add(item.id)
        if (state.events.some(stored => stored.id === item.id)) continue
        state.events.push(item)
        added += 1
      }
      return added
    },
    loadSyncCursor: async () => state.cursor,
    saveSyncCursor: async cursor => { state.cursor = cursor },
    loadSyncAccount: async () => state.account,
    bindSyncAccount: async username => {
      if (state.account !== username) { state.synced.clear(); state.cursor = 0 }
      state.account = username
    },
    clearProgress: async () => { state.events = []; state.synced.clear(); state.cursor = 0; state.account = undefined; state.cleared += 1 },
  }
  return { state, store }
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/** A fake API holding `serverEvents` with sequence = index + 1, paging downloads by `page`. */
function fakeApi(serverEvents: Event[] = [], { page = 2, account = 'ren' } = {}) {
  const requests: { path: string; init: RequestInit; body?: unknown }[] = []
  const fetch = vi.fn(async (url: string | URL | Request, init: RequestInit = {}) => {
    const path = String(url).slice(base.length)
    const body = init.body ? JSON.parse(String(init.body)) : undefined
    requests.push({ path, init, body })
    if (path === '/auth/login' || path === '/auth/register') return json(200, { username: body.username })
    if (path === '/auth/me') return json(200, { username: account })
    // The API answers sign-out with 204 and no body.
    if (path === '/auth/logout') return new Response(null, { status: 204 })
    if (path === '/sync') {
      const request = body as SyncRequest
      for (const item of request.events) {
        if (!serverEvents.some(stored => stored.id === item.id)) serverEvents.push(item as Event)
      }
      const above = serverEvents.slice(request.cursor)
      const events = above.slice(0, page)
      const cursor = request.cursor + events.length
      return json(200, { events, cursor, more: cursor < serverEvents.length })
    }
    return json(404, { error: 'invalid' })
  })
  return { fetch, requests, serverEvents }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('account client', () => {
  it('is absent without an API URL, so nothing is fetched and no account UI shows', () => {
    const fetch = vi.fn()
    expect(createAccountClient(undefined, { fetch, store: memoryStore().store })).toBeUndefined()
    expect(createAccountClient('', { fetch, store: memoryStore().store })).toBeUndefined()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('uploads every local event in batches and downloads until no more remain', async () => {
    const local = Array.from({ length: maxEventsPerSync + 3 }, () => event())
    const other = [event('other-device'), event('other-device'), event('other-device')]
    const { state, store } = memoryStore(local)
    const api = fakeApi([...other], { page: 2 })
    const client = createAccountClient(base, { fetch: api.fetch, store })!

    const signedIn = await client.login({ username: 'Ren', password: 'long enough' })
    expect(signedIn).toEqual({ ok: true, account: { username: 'ren' } })
    // Signing in syncs in the background.
    await vi.waitFor(() => expect(client.getState().status).toBe('synced'))

    const syncs = api.requests.filter(request => request.path === '/sync')
    const uploaded = syncs.map(request => (request.body as SyncRequest).events.length)
    expect(uploaded.slice(0, 2)).toEqual([maxEventsPerSync, 3])
    expect(uploaded.slice(2).every(count => count === 0)).toBe(true)
    for (const request of api.requests) expect(request.init.credentials).toBe('include')
    // Each request sends the cursor the previous one returned (pages of 2).
    expect(syncs.map(request => (request.body as SyncRequest).cursor)).toEqual(syncs.map((_, i) => i * 2))

    expect(state.cursor).toBe(api.serverEvents.length)
    expect(state.events).toHaveLength(local.length + other.length)
    expect(await store.pendingEvents()).toEqual([])
    expect(client.getState()).toMatchObject({ account: { username: 'ren' }, status: 'synced' })
  })

  it('uploads only what the server has not received', async () => {
    const { state, store } = memoryStore([event()])
    const api = fakeApi()
    const client = createAccountClient(base, { fetch: api.fetch, store })!
    await client.login({ username: 'ren', password: 'long enough' })
    await vi.waitFor(() => expect(client.getState().status).toBe('synced'))
    state.events.push(event())
    api.requests.length = 0

    expect((await client.syncNow()).status).toBe('synced')
    const sent = api.requests.flatMap(request => (request.body as SyncRequest).events.map(item => item.id))
    expect(sent).toEqual([state.events[1]!.id])
  })

  it('runs a single sync at a time and coalesces triggers into one more pass', async () => {
    const { store } = memoryStore([event()])
    const api = fakeApi()
    let release!: () => void
    const gate = new Promise<void>(resolve => { release = resolve })
    let active = 0
    let peak = 0
    const slowFetch = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      active += 1
      peak = Math.max(peak, active)
      if (String(url).endsWith('/sync')) await gate
      try { return await api.fetch(url, init) } finally { active -= 1 }
    })
    const client = createAccountClient(base, { fetch: slowFetch, store })!
    await store.bindSyncAccount('ren')

    const first = client.syncNow()
    const second = client.syncNow()
    const third = client.syncNow()
    release()
    await Promise.all([first, second, third])

    expect(peak).toBe(1)
    // One pass plus one coalesced pass for the triggers that arrived meanwhile.
    expect(api.requests.filter(request => request.path === '/sync')).toHaveLength(2)
  })

  it('never throws: a network failure reports offline and keeps events pending', async () => {
    const { store } = memoryStore([event()])
    const fetch = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    const client = createAccountClient(base, { fetch, store })!
    await store.bindSyncAccount('ren')

    expect((await client.syncNow()).status).toBe('offline')
    expect(await store.pendingEvents()).toHaveLength(1)
    expect(await client.login({ username: 'ren', password: 'long enough' })).toEqual({ ok: false, error: 'network' })
  })

  it('maps API error codes and server failures', async () => {
    const { store } = memoryStore()
    const answers = [json(401, { error: 'credentials' }), json(409, { error: 'taken' }), json(429, { error: 'rate-limited' }), json(500, 'oops')]
    const fetch = vi.fn(async () => answers.shift()!)
    const client = createAccountClient(base, { fetch, store })!
    const credentials = { username: 'ren', password: 'long enough' }

    expect(await client.login(credentials)).toEqual({ ok: false, error: 'credentials' })
    expect(await client.register(credentials)).toEqual({ ok: false, error: 'taken' })
    expect(await client.login(credentials)).toEqual({ ok: false, error: 'rate-limited' })
    expect(await client.login(credentials)).toEqual({ ok: false, error: 'server' })
  })

  it('validates credentials with the shared schemas before any request', async () => {
    expect(validateCredentials('ab', 'long enough')).toEqual({ ok: false, errors: { username: true } })
    expect(validateCredentials('ren', 'short')).toEqual({ ok: false, errors: { password: true } })
    expect(validateCredentials(' Ren_1 ', 'long enough')).toEqual({ ok: true, credentials: { username: 'ren_1', password: 'long enough' } })

    const fetch = vi.fn()
    const client = createAccountClient(base, { fetch, store: memoryStore().store })!
    expect(await client.login({ username: 'no spaces', password: 'long enough' })).toEqual({ ok: false, error: 'invalid' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('restores the session on start, signs out when the server forgets it, and syncs on start', async () => {
    const { store } = memoryStore([event()])
    const api = fakeApi()
    const client = createAccountClient(base, { fetch: api.fetch, store })!
    const stop = client.start({ onImported: () => undefined })
    await vi.waitFor(() => expect(client.getState().status).toBe('synced'))
    expect(client.getState().account).toEqual({ username: 'ren' })
    expect(await store.pendingEvents()).toEqual([])
    stop()

    const signedOut = createAccountClient(base, { fetch: vi.fn(async () => json(401, { error: 'unauthorized' })), store: memoryStore().store })!
    signedOut.start({ onImported: () => undefined })
    await vi.waitFor(() => expect(signedOut.getState().checked).toBe(true))
    expect(signedOut.getState().account).toBeUndefined()
  })

  it('debounces syncs after recorded events and reports imports', async () => {
    vi.useFakeTimers()
    const { store } = memoryStore()
    const api = fakeApi([event('other-device')])
    const onImported = vi.fn()
    const client = createAccountClient(base, { fetch: api.fetch, store })!
    await client.login({ username: 'ren', password: 'long enough' })
    client.start({ onImported, checkSession: false })
    await vi.waitFor(() => expect(client.getState().status).toBe('synced'))
    api.requests.length = 0

    client.scheduleSync()
    client.scheduleSync()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(api.requests).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(1_500)
    expect(api.requests.filter(request => request.path === '/sync')).toHaveLength(1)
  })

  it('calls onImported when a sync brings remote events', async () => {
    const { store } = memoryStore()
    const api = fakeApi([event('other-device')])
    const onImported = vi.fn()
    const client = createAccountClient(base, { fetch: api.fetch, store })!
    client.start({ onImported, checkSession: false })
    await client.login({ username: 'ren', password: 'long enough' })
    await vi.waitFor(() => expect(onImported).toHaveBeenCalledTimes(1))
  })

  it('signs out by syncing first, then clearing local progress; refuses while events stay unsynced', async () => {
    const { state, store } = memoryStore([event()])
    const api = fakeApi()
    const client = createAccountClient(base, { fetch: api.fetch, store })!
    await client.login({ username: 'ren', password: 'long enough' })
    const late = event()
    state.events.push(late)

    expect(await client.logout()).toEqual({ ok: true })
    expect(api.serverEvents.map(item => item.id)).toContain(late.id)
    expect(api.requests.map(request => request.path).slice(-2)).toEqual(['/sync', '/auth/logout'])
    expect(state.cleared).toBe(1)
    expect(state.events).toEqual([])
    expect(client.getState().account).toBeUndefined()

    const offline = memoryStore([event()])
    const failing = createAccountClient(base, { fetch: vi.fn(async () => { throw new TypeError('offline') }), store: offline.store })!
    await offline.store.bindSyncAccount('ren')
    expect(await failing.logout()).toEqual({ ok: false, error: 'unsynced' })
    expect(offline.state.cleared).toBe(0)
  })
})
