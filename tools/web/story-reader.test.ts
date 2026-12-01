import { describe, expect, it } from 'vitest'
import type { Lore } from '../../packages/shared/src/content'
import {
  activeSentence, bubblePosition, cancelsLongPress, canPlayContinuously, canSeek, longPressMs, previousSentence, scrollTarget,
} from '../../apps/web/src/lore'

const timings = [
  [{ start: 0, end: 2 }, { start: 2.7, end: 5 }],
  [{ start: 0, end: 3 }],
]

describe('story mode playback', () => {
  it('finds the sentence sounding at a time, keeping the last one during the pause after it', () => {
    expect(activeSentence(timings[0]!, 0)).toBe(0)
    expect(activeSentence(timings[0]!, 1.9)).toBe(0)
    expect(activeSentence(timings[0]!, 2.3)).toBe(0)
    expect(activeSentence(timings[0]!, 2.7)).toBe(1)
    expect(activeSentence(timings[0]!, 9)).toBe(1)
    expect(activeSentence([], 1)).toBe(-1)
  })

  it('goes back one sentence, across sections, or restarts the current one after a while', () => {
    expect(previousSentence({ section: 0, line: 1 }, 3, timings)).toEqual({ section: 0, line: 0 })
    expect(previousSentence({ section: 1, line: 0 }, 0.4, timings)).toEqual({ section: 0, line: 1 })
    expect(previousSentence({ section: 0, line: 0 }, 0.2, timings)).toEqual({ section: 0, line: 0 })
    // Well into a sentence, «previous» first goes back to its start, as music players do.
    expect(previousSentence({ section: 0, line: 1 }, 4.5, timings)).toEqual({ section: 0, line: 1 })
  })

  it('plays continuously only when every section has its clip and timings', () => {
    const lore = (sections: Lore['sections']) => ({ sections }) as Pick<Lore, 'sections'>
    const line = { id: 'a' } as Lore['sections'][number]['lines'][number]
    expect(canPlayContinuously(lore([{ lines: [line], audio: '/a.wav', timings: [{ start: 0, end: 1 }] }]))).toBe(true)
    expect(canPlayContinuously(lore([{ lines: [line], audio: '/a.wav', timings: [{ start: 0, end: 1 }] }, { lines: [line] }])))
      .toBe(false)
  })

  it('seeks only into a loaded range, except to the very start', () => {
    expect(canSeek([], 0)).toBe(true)
    expect(canSeek([], 3)).toBe(false)
    expect(canSeek([[0, 2]], 3)).toBe(false)
    expect(canSeek([[0, 2], [2.5, 9]], 3)).toBe(true)
  })

  it('scrolls only when the spoken sentence leaves the band between the header and the player', () => {
    const band = { top: 60, bottom: 700 }
    expect(scrollTarget({ top: 100, bottom: 140 }, band)).toBe(false)
    expect(scrollTarget({ top: 680, bottom: 720 }, band)).toBe(true)
    expect(scrollTarget({ top: 20, bottom: 70 }, band)).toBe(true)
  })
})

describe('story mode gestures', () => {
  it('holds about half a second for a long press and cancels it when the finger moves', () => {
    expect(longPressMs).toBe(500)
    expect(cancelsLongPress(3, 4)).toBe(false)
    expect(cancelsLongPress(12, 0)).toBe(true)
  })

  it('places a bubble under its word, inside the 16px gutters, or above it near the bottom', () => {
    const view = { width: 390, height: 844 }
    const size = { width: 240, height: 120 }
    expect(bubblePosition({ left: 100, right: 130, top: 200, bottom: 230 }, size, view)).toEqual({ left: 16, top: 238 })
    expect(bubblePosition({ left: 360, right: 380, top: 200, bottom: 230 }, size, view)).toEqual({ left: 134, top: 238 })
    expect(bubblePosition({ left: 100, right: 130, top: 700, bottom: 730 }, size, view, 90)).toEqual({ left: 16, top: 572 })
  })
})
