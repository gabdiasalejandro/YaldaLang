import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

const audioDir = resolve('generated/audio')
function audioFiles(): string[] {
  return [...new Set(Object.values<string>(JSON.parse(readFileSync(resolve(audioDir, 'manifest.json'), 'utf8'))))]
}

export default defineConfig({
  root: 'apps/web',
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
