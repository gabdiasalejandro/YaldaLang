import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { joinTokens } from '@yalda/shared/language-pack'
import { russian } from './index'

const word = (surface: string, reading: string, forms?: { surface: string; reading: string }[]) =>
  ({ id: 'zamok', surface, reading, meaning: { es: 'castillo' }, examples: [], ...(forms ? { forms } : {}) })

describe('Russian language pack', () => {
  it('needs the stress aid only when the reading carries a stress mark', () => {
    const { needsAid } = russian.readingAid
    expect(needsAid({ surface: 'замок', reading: 'за́мок', lemmaId: 'zamok' })).toBe(true)
    expect(needsAid({ surface: 'и', reading: 'и', lemmaId: 'i' })).toBe(false)
  })

  it('never needs the stress aid when the surface already is the reading, even with a word entry', () => {
    expect(russian.readingAid.needsAid({ surface: 'ёж', reading: 'ёж', lemmaId: 'ru:w:yozh' }, word('ёж', 'ёж'))).toBe(false)
  })

  it('renders the stressed form while the aid is visible and the bare surface once hidden', () => {
    const token = { surface: 'замок', reading: 'за́мок', lemmaId: 'zamok' }
    const props = (visible: boolean) => (russian.readingAid.render(token, visible) as ReactElement<{ lang: string; children: string }>).props
    expect(props(true)).toEqual({ lang: 'ru', children: 'за́мок' })
    expect(props(false)).toEqual({ lang: 'ru', children: 'замок' })
  })

  it('joins words with spaces but keeps punctuation and guillemets attached', () => {
    const tokens = ['Он', 'сказал', ':', '«', 'Привет', ',', 'друг', '!', '»', 'Да', '?']
      .map(surface => ({ surface, reading: surface, lemmaId: /\p{L}/u.test(surface) ? surface : 'punct' }))
    expect(joinTokens(russian, tokens)).toBe('Он сказал: «Привет, друг!» Да?')
  })

  it('checks at compile time that the reading is the surface plus stress marks', () => {
    const enrich = russian.enrichment.createEnricher({})
    expect(enrich(word('замок', 'за́мок', [{ surface: 'замка', reading: 'за́мка' }]))).toBeUndefined()
    expect(enrich(word('ёж', 'ёж'))).toBeUndefined()
    expect(() => enrich(word('замок', 'зaмо́к'))).toThrow('Lectura con acento distinta de la superficie: зaмо́к ≠ замок (zamok)')
    expect(() => enrich(word('замок', 'за́мок', [{ surface: 'замка', reading: 'за́мки' }])))
      .toThrow('Lectura con acento distinta de la superficie: за́мки ≠ замка (zamok)')
  })

  it('rejects any word.extra', () => {
    expect(russian.wordExtra.safeParse(undefined).success).toBe(true)
    expect(russian.wordExtra.safeParse({ gender: 'm' }).success).toBe(false)
  })

  it('accepts only Russian punctuation', () => {
    expect(['.', ',', '!', '?', ';', ':', '«', '»', '—', '…'].every(mark => russian.punctuation.test(mark))).toBe(true)
    expect(russian.punctuation.test('„')).toBe(false)
  })
})
