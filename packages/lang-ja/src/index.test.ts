import { describe, expect, it } from 'vitest'
import { joinTokens } from '@yalda/shared/language-pack'
import { japanese } from './index'

const word = (surface: string, id = 'w') => ({ id, surface, reading: surface, meaning: { es: id }, examples: [] })

describe('Japanese language pack', () => {
  it('needs furigana only for tokens written with kanji', () => {
    const { needsAid } = japanese.readingAid
    expect(needsAid({ surface: '食べる', reading: 'たべる', lemmaId: 'taberu' })).toBe(true)
    expect(needsAid({ surface: 'ね', reading: 'ね', lemmaId: 'ne' })).toBe(false)
    expect(needsAid({ surface: 'カフェ', reading: 'かふぇ', lemmaId: 'cafe' })).toBe(false)
    expect(needsAid({ surface: '。', reading: '。', lemmaId: 'punct' })).toBe(false)
  })

  it('never needs furigana when the surface already is the reading', () => {
    expect(japanese.readingAid.needsAid({ surface: 'わたし', reading: 'わたし', lemmaId: 'ja:w:watashi' }, word('わたし'))).toBe(false)
  })

  it('joins tokens without spaces, as written Japanese does', () => {
    const tokens = ['俺', 'は', '行く', '。'].map(surface => ({ surface, reading: surface, lemmaId: surface === '。' ? 'punct' : surface }))
    expect(joinTokens(japanese, tokens)).toBe('俺は行く。')
  })

  it('accepts only Japanese punctuation', () => {
    expect(['、', '。', '！', '？'].every(mark => japanese.punctuation.test(mark))).toBe(true)
    expect(japanese.punctuation.test('.')).toBe(false)
  })

  it('enriches a word with one kanji sheet per distinct kanji, at compile time', () => {
    const sheet = (symbol: string) => ({ symbol, reading: 'x', meaning: { es: symbol }, hint: { es: symbol } })
    const enrich = japanese.enrichment.createEnricher({ kanji: [sheet('仲'), sheet('間')] })
    const extra = enrich(word('仲間仲', 'nakama'))
    expect(japanese.wordExtra.parse(extra)).toEqual({ kanji: [sheet('仲'), sheet('間')] })
    expect(enrich(word('ね'))).toEqual({ kanji: [] })
    expect(() => enrich(word('私', 'watashi'))).toThrow('Falta ficha de kanji: 私 (watashi)')
  })
})
