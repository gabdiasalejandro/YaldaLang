import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { kanjiSchema, wordSource } from '../../packages/shared/src/content'
import { compile, compileArcs, compileLegacyDeck } from './compile'

async function readDirectory(directory: string) {
  const root = join('content/ja', directory)
  const files = (await readdir(root)).filter(f => f.endsWith('.json')).sort()
  return (await Promise.all(files.map(async file => JSON.parse(await readFile(join(root, file), 'utf8')) as unknown))).flat()
}

async function readChapters() {
  const folders = await readdir('content/ja/chapters', { withFileTypes: true })
  return (await Promise.all(folders.filter(folder => folder.isDirectory())
    .map(folder => folder.name).sort().map(name => readDirectory(join('chapters', name))))).flat()
}

const [lessons, [words, grammar, kanji, characters, legacyLessons]] = await Promise.all([
  readChapters(), Promise.all(['vocab','grammar','kanji','characters','lessons'].map(readDirectory)),
])
const manifest = z.record(z.string(), z.string().regex(/^[\w-]+\.(wav|mp3|ogg)$/)).parse(
  JSON.parse(await readFile('generated/audio/manifest.json', 'utf8')),
)
// Illustrations are registered by name in docs/design/assets.md, e.g. `scenes/platform.webp`.
const assetList = await readFile('docs/design/assets.md', 'utf8')
const images = new Set(Array.from(assetList.matchAll(/`((?:characters|monsters|scenes|panels|arcs)\/[a-z0-9-]+\.webp)`/g), m => '/' + m[1]))
function audio(id: string) {
  const filename = manifest[id]
  if (!filename) throw new Error(`Falta audio para ${id}`)
  return '/audio/' + filename
}
const compiled = compile({ lessons, words, grammar, kanji, characters }, audio, { images })
const legacy = compileLegacyDeck(legacyLessons, {
  words: z.array(wordSource).parse(words), kanji: z.array(kanjiSchema).parse(kanji),
}, audio)
const arcs = compileArcs(JSON.parse(await readFile('content/ja/arcs.json', 'utf8')), compiled, { images })
const byId = new Map(compiled.map(lesson => [lesson.id, lesson]))
if (arcs.flatMap(arc => arc.lessons).length !== compiled.length) {
  throw new Error('Cada sesión debe pertenecer a un capítulo')
}
for (const arc of arcs) {
  const sessions = arc.lessons.map(id => byId.get(id)!)
  if (sessions.some(lesson => !lesson.pages) ||
      sessions.at(-2)?.kind !== 'episode' || sessions.at(-1)?.kind !== 'practice') {
    throw new Error(`El capítulo necesita viñetas, clímax y una práctica final: ${arc.id}`)
  }
}
const castPortraits = new Set((characters as { portrait: string }[]).map(c => c.portrait))
const missing = new Set<string>()
async function size(path: string) {
  try { return (await stat(join('apps/web/public', path))).size } catch { return undefined }
}
// A portrait of a new cast member may still be pending (the reader falls back); an empty file is an error below.
for (const path of [...arcs.map(a => a.cover), ...compiled.flatMap(l => [l.scene, ...l.story.flatMap(s => [s.portrait, s.panel, s.monster]),
    ...(l.pages ?? []).flatMap(page => page.blocks.flatMap(block => block.kind === 'panel' ? [block.image] : []))])]) {
  if (!path) continue
  const bytes = await size(path)
  if (bytes === undefined || (!castPortraits.has(path) && bytes === 0)) missing.add(path)
}
if (missing.size) console.warn(`Ilustraciones pendientes (la app usa un respaldo): ${[...missing].sort().join(', ')}`)
for (const word of [...legacy.words, ...compiled.flatMap(lesson => lesson.vocab)]) {
  if (!word.audio) continue
  const file = await stat(join('generated', word.audio))
  if (!file.isFile() || !file.size) throw new Error(`Audio vacío: ${word.id}`)
}
for (const lesson of compiled) {
  for (const line of lesson.story) {
    if (castPortraits.has(line.portrait) && !missing.has(line.portrait)) {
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
await writeFile(join('generated', 'legacy-deck.json'), JSON.stringify(legacy))
