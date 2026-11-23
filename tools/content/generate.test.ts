import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { expand, readLexicon, resolveToken, serialize } from './generate'

const lexicon = readLexicon()
const read = (path: string) => readFileSync(path, 'utf8')

describe('generador de sesiones', () => {
  it.each([
    ['c10-01', 'content/ja/chapters/10/01.json'], // lección con ejercicios de elección y de armado
    ['c10-05', 'content/ja/chapters/10/05.json'], // práctica con viñetas
    ['c07-03', 'content/ja/chapters/07/03.json'], // línea con monstruo
  ])('reproduce %s byte a byte', (name, committed) => {
    const script = JSON.parse(read(`tools/content/fixtures/${name}.script.json`))
    expect(serialize(expand(script, lexicon))).toBe(read(committed))
  })

  it('deja el japonés sin escapar y cierra con salto de línea', () => {
    const out = serialize({ a: '食べる' })
    expect(out).toBe('{\n  "a": "食べる"\n}\n')
  })

  it('resuelve lecturas del catálogo, incluidas las formas', () => {
    expect(resolveToken('は', lexicon)).toEqual({ surface: 'は', reading: 'わ', lemmaId: 'wa' })
    expect(resolveToken('何:nani|なん', lexicon)).toEqual({ surface: '何', reading: 'なん', lemmaId: 'nani' })
    expect(resolveToken('。', lexicon)).toEqual({ surface: '。', reading: '。', lemmaId: 'punct' })
  })

  it('falla con un lema desconocido', () => {
    expect(() => resolveToken('食:no-existe', lexicon)).toThrow('Lema desconocido: no-existe')
  })

  it('falla con una lectura ambigua sin sobrescritura', () => {
    expect(() => resolveToken('何:nani', lexicon)).toThrow(/Lectura ambigua.*何:nani\|なに.*何:nani\|なん/)
  })

  it('falla con una forma que no está en el catálogo', () => {
    expect(() => resolveToken('ぬぬぬ', lexicon)).toThrow('Forma sin registrar')
  })
})
