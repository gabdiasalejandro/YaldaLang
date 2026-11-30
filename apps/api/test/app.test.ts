import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { afterEach, describe, expect, it } from 'vitest'
import type { SyncEvent, SyncResponse } from '@yalda/shared/sync'
import { createApp, type AppOptions } from '../src/app.ts'
import { RateLimiter } from '../src/rateLimit.ts'
import { openDatabase } from '../src/db.ts'

const webOrigin = 'https://lang.example.test'
const day = 24 * 60 * 60 * 1000
const opened: { close(): void }[] = []

afterEach(() => {
  for (const db of opened.splice(0)) db.close()
})

function setup(overrides: Partial<AppOptions> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'yalda-api-test-'))
  const db = openDatabase(join(dir, 'test.sqlite'))
  opened.push(db)
  const clock = { now: Date.parse('2026-11-30T12:00:00Z') }
  const app = createApp({
    db,
    webOrigins: [webOrigin],
    cookieSecure: true,
    now: () => clock.now,
    clientIpHeader: 'cf-connecting-ip',
    ...overrides,
  })
  let ipCounter = 0
  async function send(method: string, path: string, init: {
    body?: unknown; cookie?: string; origin?: string; ip?: string; rawBody?: string
  } = {}) {
    const headers: Record<string, string> = {
      'cf-connecting-ip': init.ip ?? `198.51.100.${(ipCounter++ % 250) + 1}`,
    }
    if (init.body !== undefined || init.rawBody !== undefined) headers['content-type'] = 'application/json'
    if (init.cookie) headers.cookie = init.cookie
    if (init.origin) headers.origin = init.origin
    const body = init.rawBody ?? (init.body === undefined ? undefined : JSON.stringify(init.body))
    return app.request(path, { method, headers, body })
  }
  async function register(username = 'ren_01', password = 'secret-pass') {
    const response = await send('POST', '/auth/register', { body: { username, password } })
    expect(response.status).toBe(201)
    return sessionCookie(response)
  }
  return { app, db, dir, clock, send, register }
}

function sessionCookie(response: Response): string {
  const header = response.headers.get('set-cookie') ?? ''
  const match = /lang_session=([^;]*)/.exec(header)
  if (!match || !match[1]) throw new Error(`no session cookie in: ${header}`)
  return `lang_session=${match[1]}`
}

function event(overrides: Partial<SyncEvent> = {}): SyncEvent {
  return {
    id: randomUUID(),
    type: 'card-reviewed',
    payload: { cardId: 'ja:w:taberu', rating: 3 },
    occurredAt: '2026-11-30T11:00:00.000Z',
    deviceId: 'device-a',
    ...overrides,
  }
}

describe('auth', () => {
  it('registers, reads the account, logs out and logs back in', async () => {
    const { send } = setup()
    const registered = await send('POST', '/auth/register', { body: { username: '  Ren_01 ', password: 'secret-pass' } })
    expect(registered.status).toBe(201)
    expect(await registered.json()).toEqual({ username: 'ren_01' })
    const setCookie = registered.headers.get('set-cookie') ?? ''
    expect(setCookie).toMatch(/lang_session=[A-Za-z0-9_-]{43}/)
    expect(setCookie).toMatch(/HttpOnly/i)
    expect(setCookie).toMatch(/Secure/i)
    expect(setCookie).toMatch(/SameSite=Lax/i)
    expect(setCookie).toMatch(/Path=\//)
    const cookie = sessionCookie(registered)

    const me = await send('GET', '/auth/me', { cookie })
    expect(me.status).toBe(200)
    expect(await me.json()).toEqual({ username: 'ren_01' })

    const logout = await send('POST', '/auth/logout', { cookie })
    expect(logout.status).toBe(204)
    expect(logout.headers.get('set-cookie')).toMatch(/lang_session=;.*Max-Age=0/i)
    const afterLogout = await send('GET', '/auth/me', { cookie })
    expect(afterLogout.status).toBe(401)
    expect(await afterLogout.json()).toEqual({ error: 'unauthorized' })

    const login = await send('POST', '/auth/login', { body: { username: 'REN_01', password: 'secret-pass' } })
    expect(login.status).toBe(200)
    expect(await login.json()).toEqual({ username: 'ren_01' })
    const again = await send('GET', '/auth/me', { cookie: sessionCookie(login) })
    expect(again.status).toBe(200)
  })

  it('stores only a hash of the session token and an scrypt hash with its parameters', async () => {
    const { db, register } = setup()
    const cookie = await register()
    const token = cookie.split('=')[1]
    const sessions = db.prepare('SELECT token_hash FROM session').all() as { token_hash: string }[]
    expect(sessions).toHaveLength(1)
    expect(sessions[0]?.token_hash).not.toBe(token)
    expect(sessions[0]?.token_hash).toMatch(/^[0-9a-f]{64}$/)
    const user = db.prepare('SELECT password_hash FROM user').get() as { password_hash: string }
    expect(user.password_hash).toMatch(/^scrypt\$\d+\$\d+\$\d+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/)
    expect(user.password_hash).not.toContain('secret-pass')
  })

  it('omits Secure on the cookie when cookies are not secure (local development)', async () => {
    const { send } = setup({ cookieSecure: false })
    const response = await send('POST', '/auth/register', { body: { username: 'ren_01', password: 'secret-pass' } })
    expect(response.headers.get('set-cookie')).not.toMatch(/Secure/i)
  })

  it('rejects a taken username with 409', async () => {
    const { send, register } = setup()
    await register('ren_01')
    const response = await send('POST', '/auth/register', { body: { username: 'REN_01', password: 'other-pass' } })
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: 'taken' })
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  it('answers 401 credentials for a wrong password and for an unknown user alike', async () => {
    const { send, register } = setup()
    await register('ren_01', 'secret-pass')
    const wrong = await send('POST', '/auth/login', { body: { username: 'ren_01', password: 'wrong-pass' } })
    expect(wrong.status).toBe(401)
    expect(await wrong.json()).toEqual({ error: 'credentials' })
    const unknown = await send('POST', '/auth/login', { body: { username: 'sui_02', password: 'secret-pass' } })
    expect(unknown.status).toBe(401)
    expect(await unknown.json()).toEqual({ error: 'credentials' })
    expect(wrong.headers.get('set-cookie')).toBeNull()
    expect(unknown.headers.get('set-cookie')).toBeNull()
  })

  it.each([
    ['a short username', { username: 'ab', password: 'secret-pass' }],
    ['a username with invalid characters', { username: 'ren-01', password: 'secret-pass' }],
    ['a short password', { username: 'ren_01', password: 'short' }],
    ['a missing password', { username: 'ren_01' }],
    ['a non-object body', ['ren_01']],
  ])('rejects %s with 400 invalid', async (_case, body) => {
    const { send } = setup()
    for (const path of ['/auth/register', '/auth/login']) {
      const response = await send('POST', path, { body })
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({ error: 'invalid' })
    }
  })

  it('rejects malformed JSON with 400 invalid', async () => {
    const { send } = setup()
    const response = await send('POST', '/auth/register', { rawBody: '{"username":' })
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'invalid' })
  })

  it('answers 401 unauthorized on /auth/me without a session', async () => {
    const { send } = setup()
    const response = await send('GET', '/auth/me')
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({ error: 'unauthorized' })
  })

  it('logs out with 204 even without a session', async () => {
    const { send } = setup()
    const response = await send('POST', '/auth/logout')
    expect(response.status).toBe(204)
  })

  it('rejects an expired session and slides the expiry of a used one', async () => {
    const { send, register, clock } = setup()
    const cookie = await register()
    clock.now += 179 * day
    const used = await send('GET', '/auth/me', { cookie })
    expect(used.status).toBe(200)
    expect(used.headers.get('set-cookie')).toMatch(/Max-Age=15552000/)
    clock.now += 179 * day
    expect((await send('GET', '/auth/me', { cookie })).status).toBe(200)
    clock.now += 181 * day
    const expired = await send('GET', '/auth/me', { cookie })
    expect(expired.status).toBe(401)
    expect(await expired.json()).toEqual({ error: 'unauthorized' })
  })

  it('rate limits login attempts per username across IPs with 429', async () => {
    const { send, register } = setup({ rateLimit: { limit: 3, windowMs: 60_000 } })
    await register('ren_01')
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await send('POST', '/auth/login', { body: { username: 'ren_01', password: 'wrong-pass' } })
      expect(response.status).toBe(401)
    }
    const limited = await send('POST', '/auth/login', { body: { username: 'ren_01', password: 'secret-pass' } })
    expect(limited.status).toBe(429)
    expect(await limited.json()).toEqual({ error: 'rate-limited' })
  })

  it('rate limits register and login per IP and recovers after the window', async () => {
    const { send, clock } = setup({ rateLimit: { limit: 3, windowMs: 60_000 } })
    const ip = '203.0.113.7'
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await send('POST', '/auth/login', { ip, body: { username: `user_${attempt}`, password: 'secret-pass' } })
      expect(response.status).toBe(401)
    }
    const limited = await send('POST', '/auth/register', { ip, body: { username: 'fresh_user', password: 'secret-pass' } })
    expect(limited.status).toBe(429)
    expect(await limited.json()).toEqual({ error: 'rate-limited' })
    clock.now += 60_001
    const later = await send('POST', '/auth/register', { ip, body: { username: 'fresh_user', password: 'secret-pass' } })
    expect(later.status).toBe(201)
  })

  it('ignores a client IP header that is not an IP, so spoofed values share one bucket', async () => {
    const { send } = setup({ rateLimit: { limit: 3, windowMs: 60_000 } })
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await send('POST', '/auth/login', { ip: `spoof-${attempt}`, body: { username: `user_${attempt}`, password: 'secret-pass' } })
      expect(response.status).toBe(401)
    }
    const limited = await send('POST', '/auth/login', { ip: 'x'.repeat(8000), body: { username: 'other_user', password: 'secret-pass' } })
    expect(limited.status).toBe(429)
  })

  it('keeps the rate limiter bounded however many keys it sees', () => {
    const limiter = new RateLimiter(10, 60_000, 3)
    for (let key = 0; key < 50; key++) limiter.hit([`ip:${key}`], 0)
    expect(limiter.size).toBeLessThanOrEqual(3)
  })

  it('only reads bodies whose media type is exactly application/json', async () => {
    const { app } = setup()
    const response = await app.request('/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'text/plain; x=application/json', 'cf-connecting-ip': '198.51.100.9' },
      body: JSON.stringify({ username: 'plain_text', password: 'secret-pass' }),
    })
    expect(response.status).toBe(400)
  })

  it('rejects bodies over the size limit', async () => {
    const { send } = setup()
    const response = await send('POST', '/auth/login', {
      body: { username: 'ren_01', password: 'x'.repeat(2 * 1024 * 1024) },
    })
    expect(response.status).toBe(413)
    expect(await response.json()).toEqual({ error: 'invalid' })
  })
})

describe('cors', () => {
  it('allows the web origin with credentials, including the preflight', async () => {
    const { app, send } = setup()
    const preflight = await app.request('/sync', {
      method: 'OPTIONS',
      headers: {
        origin: webOrigin,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      },
    })
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('access-control-allow-origin')).toBe(webOrigin)
    expect(preflight.headers.get('access-control-allow-credentials')).toBe('true')
    expect(preflight.headers.get('access-control-allow-methods')).toContain('POST')
    const me = await send('GET', '/auth/me', { origin: webOrigin })
    expect(me.headers.get('access-control-allow-origin')).toBe(webOrigin)
    expect(me.headers.get('access-control-allow-credentials')).toBe('true')
  })

  it('gives other origins no CORS headers and refuses their writes', async () => {
    const { app, send, register } = setup()
    const evil = 'https://evil.example.test'
    const preflight = await app.request('/sync', {
      method: 'OPTIONS',
      headers: { origin: evil, 'access-control-request-method': 'POST' },
    })
    expect(preflight.headers.get('access-control-allow-origin')).toBeNull()
    const cookie = await register()
    const write = await send('POST', '/sync', { origin: evil, cookie, body: { cursor: 0, events: [event()] } })
    expect(write.status).toBe(403)
    expect(write.headers.get('access-control-allow-origin')).toBeNull()
    expect(await write.json()).toEqual({ error: 'forbidden' })
    const sync = await send('POST', '/sync', { cookie, body: { cursor: 0, events: [] } })
    expect(((await sync.json()) as SyncResponse).events).toEqual([])
  })
})

describe('sync', () => {
  it('requires a session', async () => {
    const { send } = setup()
    const response = await send('POST', '/sync', { body: { cursor: 0, events: [] } })
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({ error: 'unauthorized' })
  })

  it('rejects an invalid request with 400 invalid', async () => {
    const { send, register } = setup()
    const cookie = await register()
    for (const body of [
      { cursor: -1, events: [] },
      { cursor: 0, events: [{ ...event(), id: 'not-a-uuid' }] },
      { cursor: 0, events: Array.from({ length: 501 }, () => event()) },
    ]) {
      const response = await send('POST', '/sync', { cookie, body })
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({ error: 'invalid' })
    }
  })

  it('stores uploaded events, returns them above the cursor and ignores re-uploads', async () => {
    const { send, register } = setup()
    const cookie = await register()
    const first = event({ type: 'lesson-completed', payload: { lessonId: 'tokyo-1', cards: ['ja:w:taberu'] } })
    const second = event({ occurredAt: '2026-11-30T11:05:00.000Z' })
    const upload = await send('POST', '/sync', { cookie, body: { cursor: 0, events: [first, second] } })
    expect(upload.status).toBe(200)
    const uploaded = await upload.json() as SyncResponse
    expect(uploaded.events).toEqual([first, second])
    expect(uploaded.more).toBe(false)
    expect(uploaded.cursor).toBeGreaterThan(0)

    const changed = { ...first, payload: { lessonId: 'tampered' } }
    const again = await send('POST', '/sync', { cookie, body: { cursor: uploaded.cursor, events: [changed, second] } })
    expect(await again.json()).toEqual({ events: [], cursor: uploaded.cursor, more: false })

    const fromStart = await send('POST', '/sync', { cookie, body: { cursor: 0, events: [] } })
    expect(((await fromStart.json()) as SyncResponse).events).toEqual([first, second])
  })

  it('pages with at most 500 events and more while events remain', async () => {
    const { send, register } = setup()
    const cookie = await register()
    const events = Array.from({ length: 501 }, (_, index) => event({ deviceId: `device-${index}` }))
    await send('POST', '/sync', { cookie, body: { cursor: 0, events: events.slice(0, 500) } })
    const last = events[500] as SyncEvent
    const page1 = await (await send('POST', '/sync', { cookie, body: { cursor: 0, events: [last] } })).json() as SyncResponse
    expect(page1.events).toHaveLength(500)
    expect(page1.events).toEqual(events.slice(0, 500))
    expect(page1.more).toBe(true)
    const page2 = await (await send('POST', '/sync', { cookie, body: { cursor: page1.cursor, events: [] } })).json() as SyncResponse
    expect(page2.events).toEqual([last])
    expect(page2.more).toBe(false)
    const page3 = await (await send('POST', '/sync', { cookie, body: { cursor: page2.cursor, events: [] } })).json() as SyncResponse
    expect(page3).toEqual({ events: [], cursor: page2.cursor, more: false })
  })

  it('never overwrites or leaks an event id owned by another user', async () => {
    const { send, register, db } = setup()
    const ren = await register('ren_01')
    const sui = await register('sui_02')
    const owned = event({ payload: { cardId: 'ja:w:ren-only', rating: 4 } })
    await send('POST', '/sync', { cookie: ren, body: { cursor: 0, events: [owned] } })

    const stolen = { ...owned, payload: { cardId: 'ja:w:sui-claims', rating: 1 } }
    const suiSync = await send('POST', '/sync', { cookie: sui, body: { cursor: 0, events: [stolen] } })
    expect(suiSync.status).toBe(200)
    expect(await suiSync.json()).toEqual({ events: [], cursor: 0, more: false })

    const renSync = await (await send('POST', '/sync', { cookie: ren, body: { cursor: 0, events: [] } })).json() as SyncResponse
    expect(renSync.events).toEqual([owned])
    const rows = db.prepare('SELECT count(*) AS n FROM event').get() as { n: number }
    expect(rows.n).toBe(1)
  })

  it('never returns the events of one user to another', async () => {
    const { send, register } = setup()
    const ren = await register('ren_01')
    const sui = await register('sui_02')
    const renEvent = event({ deviceId: 'ren-phone' })
    const suiEvent = event({ deviceId: 'sui-phone' })
    await send('POST', '/sync', { cookie: ren, body: { cursor: 0, events: [renEvent] } })
    await send('POST', '/sync', { cookie: sui, body: { cursor: 0, events: [suiEvent] } })
    const renView = await (await send('POST', '/sync', { cookie: ren, body: { cursor: 0, events: [] } })).json() as SyncResponse
    const suiView = await (await send('POST', '/sync', { cookie: sui, body: { cursor: 0, events: [] } })).json() as SyncResponse
    expect(renView.events).toEqual([renEvent])
    expect(suiView.events).toEqual([suiEvent])
  })
})

describe('health', () => {
  it('answers 200', async () => {
    const { send } = setup()
    const response = await send('GET', '/health')
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
  })
})
