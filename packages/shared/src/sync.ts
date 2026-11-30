import { z } from 'zod'

/**
 * Accounts and event sync between the web app and apps/api (AGENTS.md §5.2, §7). Events are
 * immutable and identified by a client UUID, so syncing is idempotent: the client uploads what the
 * server lacks and downloads what other devices wrote after its cursor. The payload is opaque to
 * the server; only the engine interprets it.
 */
export const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,32}$/)
export const passwordSchema = z.string().min(8).max(200)
export const credentialsSchema = z.object({ username: usernameSchema, password: passwordSchema })
export type Credentials = z.infer<typeof credentialsSchema>

/** One event exactly as the engine stores it. `type` is not restricted, so new event types sync. */
export const syncEventSchema = z.object({
  id: z.string().uuid(),
  type: z.string().min(1).max(64),
  payload: z.record(z.string(), z.unknown()),
  occurredAt: z.string().datetime(),
  deviceId: z.string().min(1).max(64),
})
export type SyncEvent = z.infer<typeof syncEventSchema>

/** Most events one request uploads; the client sends the rest in later requests. */
export const maxEventsPerSync = 500

export const syncRequestSchema = z.object({
  /** The server sequence the client has already received; 0 the first time. */
  cursor: z.number().int().nonnegative(),
  events: z.array(syncEventSchema).max(maxEventsPerSync),
})
export type SyncRequest = z.infer<typeof syncRequestSchema>

export interface SyncResponse {
  /** Events of this account with a server sequence above the request cursor, oldest first. */
  events: SyncEvent[]
  /** The new cursor: the highest server sequence returned, or the request cursor. */
  cursor: number
  /** True when more events wait above `cursor`; the client syncs again. */
  more: boolean
}

export interface Account { username: string }

/** Error codes the API answers with (`{ error: code }`); the web maps them to i18n messages. */
export type ApiError = 'invalid' | 'taken' | 'credentials' | 'unauthorized' | 'rate-limited'
