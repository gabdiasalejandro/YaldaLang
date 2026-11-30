export interface Config {
  databasePath: string
  webOrigins: string[]
  port: number
  cookieSecure: boolean
  clientIpHeader: string | undefined
}

/** Production web app and the user's test site. Local development lists its own origin. */
export const defaultWebOrigins = ['https://lang.yaldapika.com', 'https://prueba.yaldapika.com']

/** Reads the configuration from the environment; see `.env.example` at the repository root. */
export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const port = Number(env.PORT ?? 8080)
  if (!Number.isInteger(port) || port <= 0 || port > 65535) throw new Error(`Invalid PORT: ${env.PORT}`)
  const webOrigins = (env.WEB_ORIGINS ?? defaultWebOrigins.join(','))
    .split(',').map((origin) => origin.trim()).filter(Boolean)
  for (const origin of webOrigins) {
    if (origin.includes('*')) throw new Error(`WEB_ORIGINS takes exact origins, not wildcards: ${origin}`)
  }
  return {
    databasePath: env.DATABASE_PATH ?? '/data/lang.sqlite',
    webOrigins,
    port,
    cookieSecure: env.COOKIE_SECURE !== 'false',
    clientIpHeader: env.CLIENT_IP_HEADER === '' ? undefined : (env.CLIENT_IP_HEADER ?? 'cf-connecting-ip').toLowerCase(),
  }
}
