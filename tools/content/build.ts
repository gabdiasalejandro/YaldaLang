import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { compile, compileArcs } from './compile'

async function readDirectory(directory: string) {
  const root = join('content/ja', directory)
  const files = (await readdir(root)).filter(f => f.endsWith('.json')).sort()
  return (await Promise.all(files.map(async file => JSON.parse(await readFile(join(root, file), 'utf8')) as unknown))).flat()
}

const [lessons, words, grammar, kanji, characters] = await Promise.all(
  ['lessons','vocab','grammar','kanji','characters'].map(readDirectory),
)
const manifest = z.record(z.string(), z.string().regex(/^[\w-]+\.(wav|mp3|ogg)$/)).parse(
  JSON.parse(await readFile('generated/audio/manifest.json', 'utf8')),
)
// Illustrations are registered by name in docs/design/assets.md, e.g. `scenes/platform.webp`.
const assetList = await readFile('docs/design/assets.md', 'utf8')
const images = new Set(Array.from(assetList.matchAll(/`((?:characters|monsters|scenes|panels|arcs)\/[a-z0-9-]+\.webp)`/g), m => '/' + m[1]))
const compiled = compile({ lessons, words, grammar, kanji, characters }, id => {
  const filename = manifest[id]
  if (!filename) throw new Error(`Falta audio para ${id}`)
  return '/audio/' + filename
}, { images })
const arcs = compileArcs(JSON.parse(await readFile('content/ja/arcs.json', 'utf8')), compiled, { images })
const castPortraits = new Set((characters as { portrait: string }[]).map(c => c.portrait))
const missing = new Set<string>()
async function exists(path: string) {
  try { return (await stat(join('apps/web/public', path))).size > 0 } catch { return false }
}
for (const path of [...arcs.map(a => a.cover), ...compiled.flatMap(l => [l.scene, ...l.story.flatMap(s => [s.portrait, s.panel, s.monster])])]) {
  if (path && !castPortraits.has(path) && !(await exists(path))) missing.add(path)
}
if (missing.size) console.warn(`Ilustraciones pendientes (la app usa un respaldo): ${[...missing].sort().join(', ')}`)
for (const lesson of compiled) {
  for (const word of lesson.vocab) {
    if (!word.audio) continue
    const file = await stat(join('generated', word.audio))
    if (!file.isFile() || !file.size) throw new Error(`Audio vacío: ${word.id}`)
  }
  for (const line of lesson.story) {
    if (castPortraits.has(line.portrait)) {
      const portrait = await stat(join('apps/web/public', line.portrait))
      if (!portrait.isFile() || !portrait.size) throw new Error(`Retrato vacío: ${line.portrait}`)
    }
    const file = await stat(join('generated', line.audio))
    if (!file.isFile() || !file.size) throw new Error(`Audio vacío: ${line.id}`)
  }
}
await mkdir('generated', { recursive: true })
await writeFile(join('generated', 'lessons.json'), JSON.stringify(compiled))
await writeFile(join('generated', 'arcs.json'), JSON.stringify(arcs))
