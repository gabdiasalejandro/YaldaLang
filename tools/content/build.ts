import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { languagePack } from '../../packages/shared/src/languages'
import { compileLanguage, compileStory, undeclaredForms, type AudioLookup, type LanguageCatalog, type TimingsLookup } from './compile'
import type { Chapter } from '../../packages/shared/src/content'
import { imageStatus } from './images'
import { compileLegacy } from './legacy'

/**
 * `pnpm content`: discovers languages (`content/languages/<lang>/`) and stories
 * (`content/stories/<story>/`), compiles every (story × language) pair and writes `generated/`.
 * Output paths are listed in docs/arquitectura-remake.md §3.8.
 */
const allowMissingAudio = process.argv.includes('--allow-missing-audio')
const contentRoot = 'content'
const out = 'generated'

const readJson = async (path: string): Promise<unknown> => JSON.parse(await readFile(path, 'utf8'))
async function exists(path: string) {
  try { await stat(path); return true } catch { return false }
}
async function folders(path: string) {
  if (!await exists(path)) return []
  return (await readdir(path, { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name).sort()
}
async function jsonFiles(path: string) {
  if (!await exists(path)) return []
  return (await readdir(path)).filter(file => file.endsWith('.json')).sort()
}
/** Every `.json` of a folder, concatenated in file-name order. */
async function readList(path: string): Promise<unknown[]> {
  const files = await jsonFiles(path)
  return (await Promise.all(files.map(file => readJson(join(path, file))))).flat()
}

/** `NN.json` files of a folder in number order; the number comes from the file name. */
async function numberedFiles(path: string, label: string) {
  return Promise.all((await jsonFiles(path)).map(async file => {
    const number = Number(/^(\d+)\.json$/.exec(file)?.[1])
    if (!Number.isInteger(number)) throw new Error(`Nombre de ${label} inválido: ${join(path, file)}`)
    return { number, data: await readJson(join(path, file)) }
  }))
}

// The manifest is optional: without it legacy words simply have no audio.
const manifestPath = join(out, 'audio/manifest.json')
const manifest: Record<string, string> = await exists(manifestPath)
  ? z.record(z.string(), z.string().regex(/^[\w-]+\.(wav|mp3|ogg)$/)).parse(await readJson(manifestPath))
  : {}
if (!await exists(manifestPath)) console.warn(`No existe ${manifestPath}: se compila sin audio.`)
const audio: AudioLookup = key => manifest[key] && '/audio/' + manifest[key]
// Sentence timings of the lore section clips, written beside the manifest by the same pipeline.
const timingsPath = join(out, 'audio/timings.json')
const sectionTimings: Record<string, { start: number; end: number }[]> = await exists(timingsPath)
  ? z.record(z.string(), z.array(z.object({ start: z.number().min(0), end: z.number().min(0) }))).parse(await readJson(timingsPath))
  : {}
const timings: TimingsLookup = key => sectionTimings[key]

// Illustrations are registered by path in the art documents, e.g. `scenes/platform.webp`.
const artDocs = ['docs/design/assets.md', ...(await folders('docs/stories')).map(story => `docs/stories/${story}/arte.md`)]
const images = new Set<string>()
for (const doc of artDocs) {
  if (!await exists(doc)) continue
  for (const match of (await readFile(doc, 'utf8')).matchAll(/`((?:[a-z0-9-]+\/)+[a-z0-9-]+\.webp)`/g)) images.add('/' + match[1])
}

await rm(join(out, 'content'), { recursive: true, force: true })
await rm(join(out, 'stories'), { recursive: true, force: true })
const writeOut = async (path: string, data: unknown) => {
  await mkdir(join(out, path, '..'), { recursive: true })
  await writeFile(join(out, path), JSON.stringify(data))
}

const catalogs = new Map<string, LanguageCatalog>()
const audioFiles = new Set<string>()
for (const lang of await folders(join(contentRoot, 'languages'))) {
  const dir = join(contentRoot, 'languages', lang)
  const pack = languagePack(lang)
  const data: Record<string, unknown[]> = {}
  for (const folder of pack.enrichment?.dataFolders ?? []) data[folder] = await readList(join(dir, folder))
  const catalog = compileLanguage({
    language: await readJson(join(dir, 'language.json')),
    syllabus: await readJson(join(dir, 'syllabus.json')),
    grammar: await readList(join(dir, 'grammar')),
    // `readList` tolerates a missing folder: a language without forms rules (e.g. ru) compiles as before.
    forms: await readList(join(dir, 'forms')),
    words: await readList(join(dir, 'vocab')),
    data,
  }, pack, audio)
  catalogs.set(lang, catalog)
  await writeOut(`content/${lang}/language.json`, catalog.compiled)
  if (await exists(join(dir, 'legacy'))) {
    const legacyDir = join(dir, 'legacy')
    const chapters = (await Promise.all((await folders(join(legacyDir, 'chapters')))
      .map(chapter => readList(join(legacyDir, 'chapters', chapter))))).flat()
    const inventory = compileLegacy({
      pilotLessons: await readList(join(legacyDir, 'lessons')),
      chapters,
      arcs: await readJson(join(legacyDir, 'arcs.json')),
      deferred: await readJson(join(legacyDir, 'pilot-deferred-cards.json')),
    }, lang, catalog.compiled.words)
    await writeOut(`content/${lang}/legacy-inventory.json`, inventory)
  }
  for (const word of catalog.compiled.words) if (word.audio) audioFiles.add(word.audio)
}

const index = []
const pending = new Set<string>()
const castPortraits = new Set<string>()
const usedImages = new Set<string>()
const missingAudio: string[] = []
const chaptersByLanguage = new Map<string, Chapter[]>()
for (const storyId of await folders(join(contentRoot, 'stories'))) {
  const dir = join(contentRoot, 'stories', storyId)
  const story = await readJson(join(dir, 'story.json'))
  const characters = z.array(z.unknown()).parse(await readJson(join(dir, 'characters.json')))
  for (const character of characters as { portraits?: { neutral?: string } }[]) {
    if (character.portraits?.neutral) castPortraits.add(character.portraits.neutral)
  }
  const languages = Object.keys(z.object({ languages: z.record(z.string(), z.unknown()) }).parse(story).languages)
  let declared: ReturnType<typeof compileStory>['story'] | undefined
  for (const lang of languages) {
    const catalog = catalogs.get(lang)
    if (!catalog) throw new Error(`La historia ${storyId} usa un idioma sin carpeta: ${lang}`)
    const chapterDir = join(dir, lang, 'chapters')
    const chapters = await numberedFiles(chapterDir, 'capítulo')
    // Lore stories are optional: a missing `lore/` folder compiles as before and writes `[]`.
    const lore = await numberedFiles(join(dir, lang, 'lore'), 'lore')
    const result = compileStory({ story, characters, chapters, lore }, catalog, audio, { images, allowMissingAudio, timings })
    if (result.story.id !== storyId) throw new Error(`La carpeta ${storyId} declara la historia ${result.story.id}`)
    declared = result.story
    missingAudio.push(...result.warnings)
    chaptersByLanguage.set(lang, [...chaptersByLanguage.get(lang) ?? [], ...result.chapters])
    await writeOut(`stories/${storyId}/${lang}/chapters.json`, result.chapters)
    await writeOut(`stories/${storyId}/${lang}/lore.json`, result.lore)
    for (const entry of result.lore) {
      usedImages.add(entry.cover)
      for (const section of entry.sections) {
        if (section.panel) usedImages.add(section.panel)
        if (section.audio) audioFiles.add(section.audio)
        for (const line of section.lines) {
          usedImages.add(line.portrait)
          if (line.audio) audioFiles.add(line.audio)
        }
      }
    }
    for (const chapter of result.chapters) {
      usedImages.add(chapter.cover)
      for (const line of [...chapter.recap ?? [], ...chapter.lessons.flatMap(lesson => lesson.scene.lines)]) {
        usedImages.add(line.portrait)
        if (line.audio) audioFiles.add(line.audio)
      }
      for (const lesson of chapter.lessons) {
        if (lesson.scene.panel) usedImages.add(lesson.scene.panel)
        if (lesson.scene.background) usedImages.add(lesson.scene.background)
      }
    }
  }
  if (declared) index.push(declared)
}
await writeOut('stories/index.json', index)

// A forms rule no story declares never reaches the deck; it is a warning (see `undeclaredForms`).
for (const [lang, catalog] of catalogs) {
  const unused = undeclaredForms(catalog.compiled, chaptersByLanguage.get(lang) ?? [])
  if (unused.length) console.warn(`Formas sin lección que las declare (${lang}): ${unused.join(', ')}`)
}

// A missing illustration is pending (the reader falls back); an empty cast portrait is an error (see images.ts).
for (const path of usedImages) {
  let bytes: number | undefined
  try { bytes = (await stat(join('apps/web/public', path))).size } catch { bytes = undefined }
  const status = imageStatus(bytes, castPortraits.has(path))
  if (status === 'empty-portrait') throw new Error(`Retrato vacío: ${path}`)
  if (status === 'pending') pending.add(path)
}
if (pending.size) console.warn(`Ilustraciones pendientes (la app usa un respaldo): ${[...pending].sort().join(', ')}`)
for (const path of audioFiles) {
  const file = await stat(join(out, path)).catch(() => undefined)
  if (!file?.isFile() || !file.size) throw new Error(`Audio vacío o ausente: ${path}`)
}
if (missingAudio.length) {
  console.warn(`Audio pendiente (--allow-missing-audio, solo durante la transición): ${missingAudio.length} claves, p. ej. ${missingAudio.slice(0, 3).join(', ')}`)
}
