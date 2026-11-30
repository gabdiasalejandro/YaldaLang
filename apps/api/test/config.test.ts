import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.ts'
import { readConfig } from '../src/config.ts'
import { openDatabase } from '../src/db.ts'

describe('config', () => {
  it('defaults to the production and test web origins and secure cookies', () => {
    const config = readConfig({})
    expect(config.webOrigins).toEqual(['https://lang.yaldapika.com', 'https://prueba.yaldapika.com'])
    expect(config.cookieSecure).toBe(true)
    expect(config.databasePath).toBe('/data/lang.sqlite')
  })

  it('reads a trimmed, comma-separated WEB_ORIGINS list and rejects wildcards', () => {
    expect(readConfig({ WEB_ORIGINS: ' http://localhost:5173 , https://lang.yaldapika.com ,' }).webOrigins)
      .toEqual(['http://localhost:5173', 'https://lang.yaldapika.com'])
    expect(() => readConfig({ WEB_ORIGINS: 'https://*.yaldapika.com' })).toThrow(/wildcards/)
  })

  it('allows CORS from both default origins and rejects an unlisted one', async () => {
    const db = openDatabase(':memory:')
    const app = createApp({ db, webOrigins: readConfig({}).webOrigins, cookieSecure: true })
    const preflight = (origin: string) => app.request('/sync', {
      method: 'OPTIONS',
      headers: { origin, 'access-control-request-method': 'POST' },
    })
    for (const origin of ['https://lang.yaldapika.com', 'https://prueba.yaldapika.com']) {
      expect((await preflight(origin)).headers.get('access-control-allow-origin')).toBe(origin)
    }
    for (const origin of ['https://evil.yaldapika.com', 'http://localhost:5173']) {
      expect((await preflight(origin)).headers.get('access-control-allow-origin')).toBeNull()
      const write = await app.request('/auth/login', {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify({ username: 'ren_01', password: 'secret-pass' }),
      })
      expect(write.status).toBe(403)
    }
    db.close()
  })
})
