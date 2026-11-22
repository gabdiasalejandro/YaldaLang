import { describe, expect, it } from 'vitest'
import { japaneseReadingAid } from './index'

describe('Japanese reading aid (furigana)', () => {
  it('needs furigana only for tokens written with kanji', () => {
    expect(japaneseReadingAid.needsAid({ surface: '食べる', reading: 'たべる', lemmaId: 'taberu' })).toBe(true)
    expect(japaneseReadingAid.needsAid({ surface: 'ね', reading: 'ね', lemmaId: 'ne' })).toBe(false)
    expect(japaneseReadingAid.needsAid({ surface: 'カフェ', reading: 'かふぇ', lemmaId: 'cafe' })).toBe(false)
    expect(japaneseReadingAid.needsAid({ surface: '。', reading: '。', lemmaId: 'punct' })).toBe(false)
  })
})
