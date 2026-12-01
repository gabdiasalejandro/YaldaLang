import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

const audioDir = resolve('generated/audio')
/** Audio files of the manifest; none while `pnpm audio` has not run. */
function audioFiles(): string[] {
  if (!existsSync(resolve(audioDir, 'manifest.json'))) return []
  return [...new Set(Object.values<string>(JSON.parse(readFileSync(resolve(audioDir, 'manifest.json'), 'utf8'))))]
}

/** Build identifier shown in Ajustes: git short hash and build time in UTC, e.g. `901fae2 · 2026-12-01 12:30`. */
function appVersion(): string {
  let commit = 'dev'
  try {
    commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    // Outside a git checkout the build time alone identifies the build.
  }
  return commit + ' · ' + new Date().toISOString().slice(0, 16).replace('T', ' ')
}

export default defineConfig({
  root: 'apps/web',
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  esbuild: { jsx: 'automatic' },
  plugins: [{
    name: 'lesson-audio',
    configureServer(server) {
      server.middlewares.use('/audio', (req, res, next) => {
        const file = (req.url ?? '').slice(1)
        if (!audioFiles().includes(file)) return next()
        res.setHeader('Content-Type', file.endsWith('.wav') ? 'audio/wav' : file.endsWith('.ogg') ? 'audio/ogg' : 'audio/mpeg')
        res.end(readFileSync(resolve(audioDir, file)))
      })
    },
    generateBundle() {
      for (const name of audioFiles()) {
        this.emitFile({ type: 'asset', fileName: 'audio/' + name, source: readFileSync(resolve(audioDir, name)) })
      }
    },
  }],
})
