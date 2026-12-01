import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { OutputWriter } from './output'

const dirs: string[] = []
const scratch = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yalda-output-'))
  dirs.push(dir)
  return dir
}
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })))
})

describe('OutputWriter', () => {
  it('replaces existing files in place, never leaving the folder empty', async () => {
    const out = await scratch()
    await mkdir(join(out, 'stories/fantasy/ja'), { recursive: true })
    await writeFile(join(out, 'stories/fantasy/ja/chapters.json'), '"old"')
    const writer = new OutputWriter(out, ['stories'])
    await writer.write('stories/fantasy/ja/chapters.json', 'new')
    expect(JSON.parse(await readFile(join(out, 'stories/fantasy/ja/chapters.json'), 'utf8'))).toBe('new')
    expect(await readdir(join(out, 'stories/fantasy/ja'))).toEqual(['chapters.json'])
  })

  it('removes only the files of the managed folders that this build did not write', async () => {
    const out = await scratch()
    await mkdir(join(out, 'stories/tokyo/ja'), { recursive: true })
    await mkdir(join(out, 'audio'), { recursive: true })
    await writeFile(join(out, 'stories/tokyo/ja/lore.json'), '[]')
    await writeFile(join(out, 'audio/manifest.json'), '{}')
    const writer = new OutputWriter(out, ['stories'])
    await writer.write('stories/index.json', [])
    await writer.prune()
    expect(await readdir(join(out, 'stories'))).toEqual(['index.json'])
    expect(await readdir(join(out, 'audio'))).toEqual(['manifest.json'])
  })
})
