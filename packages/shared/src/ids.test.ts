import { describe, expect, it } from 'vitest'
import { formsId, grammarId, lineAudioKey, parseCardId, wordAudioKey, wordId } from './ids'

describe('card ids', () => {
  it('builds and parses forms ids as <lang>:f:<slug>', () => {
    expect(formsId('ja', 'godan-ku-ta')).toBe('ja:f:godan-ku-ta')
    expect(parseCardId('ja:f:godan-ku-ta')).toEqual({ language: 'ja', kind: 'forms', slug: 'godan-ku-ta' })
  })

  it('keeps parsing word and grammar ids as before', () => {
    expect(parseCardId(wordId('ja', 'nakama'))).toEqual({ language: 'ja', kind: 'word', slug: 'nakama' })
    expect(parseCardId(grammarId('de', 'sein'))).toEqual({ language: 'de', kind: 'grammar', slug: 'sein' })
    expect(parseCardId('nakama')).toBeUndefined()
    expect(parseCardId('ja:x:nakama')).toBeUndefined()
  })
})

describe('audio manifest keys', () => {
  it('keeps the word and line key formats of tools/tts/generate.py', () => {
    expect(wordAudioKey('ja', 'watashi')).toBe('ja/word/watashi')
    expect(lineAudioKey('tokyo', 'ja', 'c01-l1-ren')).toBe('tokyo/ja/c01-l1-ren')
  })
})
