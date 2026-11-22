import { describe, expect, it } from 'vitest'
import { imageStatus } from './images'

describe('estado de una ilustración en el build', () => {
  it('trata como pendiente el retrato de un personaje nuevo que aún no existe', () => {
    expect(imageStatus(undefined, true)).toBe('pending')
  })

  it('rechaza un retrato del reparto que existe pero está vacío', () => {
    expect(imageStatus(0, true)).toBe('empty-portrait')
  })

  it('trata como pendiente una viñeta ausente o vacía', () => {
    expect(imageStatus(undefined, false)).toBe('pending')
    expect(imageStatus(0, false)).toBe('pending')
  })

  it('acepta un archivo con contenido', () => {
    expect(imageStatus(2048, true)).toBe('present')
    expect(imageStatus(2048, false)).toBe('present')
  })
})
