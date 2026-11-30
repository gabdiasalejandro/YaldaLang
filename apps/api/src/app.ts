import { isIP } from 'node:net'
import { createHash, randomBytes } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { cors } from 'hono/cors'
import { getConnInfo } from '@hono/node-server/conninfo'
import {
  credentialsSchema,
  maxEventsPerSync,
  syncRequestSchema,
  type ApiError,
  type SyncEvent,
  type SyncResponse,
} from '@yalda/shared/sync'
import { transaction } from './db.ts'
import { hashPassword, verifyPassword } from './password.ts'
import { RateLimiter } from './rateLimit.ts'

export interface AppOptions {
  db: DatabaseSync
  /** Exact browser origins allowed to call the API with credentials (CORS) and to send writes. */
  webOrigins: readonly string[]
  /** Adds `Secure` to the session cookie; false only for local development over http. */
  cookieSecure: boolean
  /** Clock in milliseconds; tests replace it. */
  now?: () => number
  /** Header that carries the client IP set by the trusted proxy (Cloudflare: `cf-connecting-ip`). */
  clientIpHeader?: string
  /** Attempts allowed per IP and per username on register and login. */
  rateLimit?: { limit: number; windowMs: number }
}

export const sessionCookieName = 'lang_session'
const day = 24 * 60 * 60 * 1000
export const sessionLifetimeMs = 180 * day
/** A used session is extended at most once a day, so reads do not write on every request. */
const sessionRefreshMs = day
const maxBodyBytes = 1024 * 1024

type Session = { userId: number; username: string }
type Env = { Variables: { session: Session } }

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** Removes expired sessions; the server runs it on start and periodically. */
export function deleteExpiredSessions(db: DatabaseSync, now: number): void {
  db.prepare('DELETE FROM session WHERE expires_at <= ?').run(now)
}

export function createApp(options: AppOptions): Hono<Env> {
  const { db, webOrigins, cookieSecure } = options
  const now = options.now ?? Date.now
  const limiter = new RateLimiter(options.rateLimit?.limit ?? 10, options.rateLimit?.windowMs ?? 60_000)
  // Unknown usernames are checked against this hash so both failure paths cost one scrypt.
  const dummyHash = hashPassword(randomBytes(16).toString('hex'))

  const statements = {
    userByName: db.prepare('SELECT id, password_hash FROM user WHERE username = ?'),
    insertUser: db.prepare('INSERT INTO user (username, password_hash, created_at) VALUES (?, ?, ?)'),
    insertSession: db.prepare('INSERT INTO session (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'),
    sessionByHash: db.prepare(
      'SELECT session.user_id, session.expires_at, user.username FROM session JOIN user ON user.id = session.user_id WHERE session.token_hash = ?',
    ),
    refreshSession: db.prepare('UPDATE session SET expires_at = ? WHERE token_hash = ?'),
    deleteSession: db.prepare('DELETE FROM session WHERE token_hash = ?'),
    insertEvent: db.prepare(
      `INSERT INTO event (id, user_id, type, payload, occurred_at, device_id, received_at)
       VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`,
    ),
    eventsAfter: db.prepare(
      `SELECT server_seq, id, type, payload, occurred_at, device_id FROM event
       WHERE user_id = ? AND server_seq > ? ORDER BY server_seq LIMIT ?`,
    ),
  }

  const fail = (c: Context, error: ApiError, status: 400 | 401 | 409 | 413 | 429) => c.json({ error }, status)

  function writeSessionCookie(c: Context, token: string): void {
    setCookie(c, sessionCookieName, token, {
      httpOnly: true,
      secure: cookieSecure,
      sameSite: 'Lax',
      path: '/',
      maxAge: sessionLifetimeMs / 1000,
    })
  }

  function startSession(c: Context, userId: number): void {
    const token = randomBytes(32).toString('base64url')
    const current = now()
    statements.insertSession.run(hashToken(token), userId, current + sessionLifetimeMs, current)
    writeSessionCookie(c, token)
  }

  /** Reads the session cookie, rejects expired sessions and slides the expiry of valid ones. */
  function readSession(c: Context): Session | null {
    const token = getCookie(c, sessionCookieName)
    if (!token) return null
    const tokenHash = hashToken(token)
    const row = statements.sessionByHash.get(tokenHash) as
      | { user_id: number; expires_at: number; username: string }
      | undefined
    if (!row) return null
    const current = now()
    if (row.expires_at <= current) {
      statements.deleteSession.run(tokenHash)
      return null
    }
    if (current + sessionLifetimeMs - row.expires_at >= sessionRefreshMs) {
      statements.refreshSession.run(current + sessionLifetimeMs, tokenHash)
      writeSessionCookie(c, token)
    }
    return { userId: row.user_id, username: row.username }
  }

  function clientIp(c: Context): string {
    // Only a well-formed IP is trusted: anything else (spoofed or garbage) falls back to the
    // socket address, so it can neither split the per-IP limit nor grow the limiter.
    const header = options.clientIpHeader ? c.req.header(options.clientIpHeader)?.trim() : undefined
    if (header && isIP(header)) return header
    try {
      return getConnInfo(c).remote.address ?? 'unknown'
    } catch {
      return 'unknown'
    }
  }

  async function readJson(c: Context): Promise<unknown> {
    const mediaType = c.req.header('content-type')?.split(';')[0]?.trim().toLowerCase()
    if (mediaType !== 'application/json') return undefined
    try {
      return await c.req.json()
    } catch {
      return undefined
    }
  }

  /** Validates credentials and applies the per-IP and per-username rate limits. */
  async function credentialsRequest(c: Context, route: 'login' | 'register') {
    if (!limiter.hit([`ip:${clientIp(c)}`], now())) return { response: fail(c, 'rate-limited', 429) }
    const parsed = credentialsSchema.safeParse(await readJson(c))
    if (!parsed.success) return { response: fail(c, 'invalid', 400) }
    if (!limiter.hit([`${route}:${parsed.data.username}`], now())) return { response: fail(c, 'rate-limited', 429) }
    return { credentials: parsed.data }
  }

  const app = new Hono<Env>()

  app.use(
    '*',
    cors({
      origin: (origin) => (webOrigins.includes(origin) ? origin : null),
      credentials: true,
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type'],
      maxAge: 600,
    }),
  )

  // The session cookie is SameSite=Lax, which still lets sibling subdomains send it. Browsers
  // always send Origin on cross-origin writes, so any write from another origin is refused.
  app.use('*', async (c, next) => {
    const origin = c.req.header('origin')
    if (c.req.method === 'POST' && origin && !webOrigins.includes(origin)) {
      return c.json({ error: 'forbidden' }, 403)
    }
    await next()
  })

  app.use('*', bodyLimit({ maxSize: maxBodyBytes, onError: (c) => fail(c, 'invalid', 413) }))

  app.onError((error, c) => {
    console.error(error)
    return c.json({ error: 'server' }, 500)
  })

  app.get('/health', (c) => {
    db.prepare('SELECT 1').get()
    return c.json({ ok: true })
  })

  app.post('/auth/register', async (c) => {
    const request = await credentialsRequest(c, 'register')
    if (request.response) return request.response
    const { username, password } = request.credentials
    if (statements.userByName.get(username)) return fail(c, 'taken', 409)
    const passwordHash = await hashPassword(password)
    let userId: number
    try {
      userId = Number(statements.insertUser.run(username, passwordHash, now()).lastInsertRowid)
    } catch (error) {
      // Another request registered the same name while this one was hashing.
      if ((error as { errcode?: number }).errcode === 2067) return fail(c, 'taken', 409)
      throw error
    }
    startSession(c, userId)
    return c.json({ username }, 201)
  })

  app.post('/auth/login', async (c) => {
    const request = await credentialsRequest(c, 'login')
    if (request.response) return request.response
    const { username, password } = request.credentials
    const user = statements.userByName.get(username) as { id: number; password_hash: string } | undefined
    const valid = await verifyPassword(password, user?.password_hash ?? (await dummyHash))
    if (!user || !valid) return fail(c, 'credentials', 401)
    startSession(c, user.id)
    return c.json({ username })
  })

  app.post('/auth/logout', (c) => {
    const token = getCookie(c, sessionCookieName)
    if (token) statements.deleteSession.run(hashToken(token))
    deleteCookie(c, sessionCookieName, { path: '/', secure: cookieSecure, httpOnly: true, sameSite: 'Lax' })
    return c.body(null, 204)
  })

  app.use('/auth/me', async (c, next) => {
    const session = readSession(c)
    if (!session) return fail(c, 'unauthorized', 401)
    c.set('session', session)
    await next()
  })
  app.use('/sync', async (c, next) => {
    const session = readSession(c)
    if (!session) return fail(c, 'unauthorized', 401)
    c.set('session', session)
    await next()
  })

  app.get('/auth/me', (c) => c.json({ username: c.get('session').username }))

  /**
   * Inserts the uploaded events and returns this account's events above the cursor. Events the
   * request just uploaded come back too (they are above the cursor); the client imports by id, so
   * the echo is harmless and keeps the cursor simple. An id that already exists, for this or another
   * account, is left untouched, and only this account's events are ever returned.
   */
  app.post('/sync', async (c) => {
    const parsed = syncRequestSchema.safeParse(await readJson(c))
    if (!parsed.success) return fail(c, 'invalid', 400)
    const { cursor, events } = parsed.data
    const { userId } = c.get('session')
    const received = now()
    const rows = transaction(db, () => {
      for (const event of events) {
        statements.insertEvent.run(
          event.id, userId, event.type, JSON.stringify(event.payload), event.occurredAt, event.deviceId, received,
        )
      }
      return statements.eventsAfter.all(userId, cursor, maxEventsPerSync + 1) as {
        server_seq: number; id: string; type: string; payload: string; occurred_at: string; device_id: string
      }[]
    })
    const page = rows.slice(0, maxEventsPerSync)
    const response: SyncResponse = {
      events: page.map((row): SyncEvent => ({
        id: row.id,
        type: row.type,
        payload: JSON.parse(row.payload) as SyncEvent['payload'],
        occurredAt: row.occurred_at,
        deviceId: row.device_id,
      })),
      cursor: page.at(-1)?.server_seq ?? cursor,
      more: rows.length > maxEventsPerSync,
    }
    return c.json(response)
  })

  return app
}
