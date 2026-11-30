import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { completeLesson, loadEvents } from '../../packages/engine/src/index'
import { loadPracticeMode, loadSelection, savePracticeMode, saveSelection } from '../../apps/web/src/settings'

describe('per-viewer settings', () => {
  it('persists the study selection in the progress database the engine uses', async () => {
    expect(await loadSelection()).toBeUndefined()
    await saveSelection({ language: 'ja', story: 'fantasy' })
    expect(await loadSelection()).toEqual({ language: 'ja', story: 'fantasy' })
    // The engine still opens the same database and its stores.
    await completeLesson('l1', ['ja:w:nakama'])
    expect((await loadEvents()).map(event => event.type)).toEqual(['lesson-completed'])
    expect(await loadSelection()).toEqual({ language: 'ja', story: 'fantasy' })
  })
})

describe('practice mode setting', () => {
  it('remembers the chosen mode next to the selection', async () => {
    expect(await loadPracticeMode()).toBeUndefined()
    await savePracticeMode('forms')
    expect(await loadPracticeMode()).toBe('forms')
    await savePracticeMode('grammar')
    expect(await loadPracticeMode()).toBe('grammar')
    expect(await loadSelection()).toEqual({ language: 'ja', story: 'fantasy' })
  })
})
