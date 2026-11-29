import { describe, expect, it } from 'vitest'
import { languagePack } from './languages'

describe('language registry', () => {
  it('resolves every studied language by id', () => {
    expect(['ja', 'de', 'ru'].map(id => languagePack(id).id)).toEqual(['ja', 'de', 'ru'])
    expect(languagePack('de').htmlLang).toBe('de')
    expect(languagePack('ru').htmlLang).toBe('ru')
  })

  it('fails on an unknown language', () => {
    expect(() => languagePack('xx')).toThrow('Idioma sin paquete: xx')
  })
})
