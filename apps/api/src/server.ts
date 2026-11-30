import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { serve } from '@hono/node-server'
import { createApp, deleteExpiredSessions } from './app.ts'
import { readConfig } from './config.ts'
import { openDatabase } from './db.ts'

const config = readConfig()
mkdirSync(dirname(config.databasePath), { recursive: true })
const db = openDatabase(config.databasePath)
deleteExpiredSessions(db, Date.now())
const cleanup = setInterval(() => deleteExpiredSessions(db, Date.now()), 12 * 60 * 60 * 1000)
cleanup.unref()

const app = createApp({
  db,
  webOrigins: config.webOrigins,
  cookieSecure: config.cookieSecure,
  clientIpHeader: config.clientIpHeader,
})

const server = serve({ fetch: app.fetch, port: config.port, hostname: '0.0.0.0' }, (info) => {
  console.log(`lang-api listening on ${info.address}:${info.port}, origins ${config.webOrigins.join(', ')}`)
})

// Docker stops the container with SIGTERM; close the server and checkpoint the database first.
function shutdown(): void {
  clearInterval(cleanup)
  server.close(() => {
    db.close()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 5000).unref()
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
