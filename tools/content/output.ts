import { mkdir, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'

/**
 * Writes the compiled JSON without ever leaving `generated/` empty: each file is written to a
 * temporary name and renamed over the previous one, and stale files are removed only at the end.
 * The dev server resolves `import.meta.glob` over these folders; deleting them first made it
 * cache an empty glob (no chapters, no stories) until restarted.
 */
export class OutputWriter {
  private readonly written = new Set<string>()

  constructor(private readonly root: string, private readonly managed: readonly string[]) {}

  async write(path: string, data: unknown): Promise<void> {
    const target = join(this.root, path)
    await mkdir(dirname(target), { recursive: true })
    const temporary = `${target}.${process.pid}.tmp`
    await writeFile(temporary, JSON.stringify(data))
    await rename(temporary, target)
    this.written.add(path)
  }

  /** Removes files of the managed folders that this build did not write, then empty folders. */
  async prune(): Promise<void> {
    for (const folder of this.managed) {
      const dir = join(this.root, folder)
      const entries = await readdir(dir, { recursive: true, withFileTypes: true }).catch(() => [])
      for (const entry of entries) {
        if (!entry.isFile()) continue
        const path = relative(this.root, join(entry.parentPath, entry.name))
        if (!this.written.has(path)) await rm(join(this.root, path), { force: true })
      }
      const folders = entries.filter(entry => entry.isDirectory()).map(entry => join(entry.parentPath, entry.name))
      for (const path of folders.sort((a, b) => b.length - a.length)) {
        if (!(await readdir(path)).length) await rm(path, { recursive: true, force: true })
      }
    }
  }
}
