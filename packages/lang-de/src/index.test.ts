import { Fragment, isValidElement, type ReactElement, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { joinTokens } from '@yalda/shared/language-pack'
import { german } from './index'

const word = (extra?: unknown) => ({ id: 'hund', surface: 'Hund', reading: 'Hund', meaning: { es: 'perro' }, examples: [], extra })
/** Flattens a rendered element tree to `tag.class[attr]{text}` for structural assertions. */
function markup(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(markup).join('')
  if (!isValidElement(node)) throw new Error('Unexpected node')
  if (node.type === 'style') return ''
  if (node.type === Fragment) return markup((node as ReactElement<{ children: ReactNode }>).props.children)
  const { children, className, lang, ...rest } = (node as ReactElement<Record<string, unknown>>).props
  const attrs = Object.entries(rest).map(([key, value]) => `[${key}=${String(value)}]`).join('')
  return `<${String(node.type)}${className ? '.' + String(className).split(' ').join('.') : ''}${lang ? `[lang=${String(lang)}]` : ''}${attrs}>${markup(children as ReactNode)}</>`
}
const token = { surface: 'Hund', reading: 'Hund', lemmaId: 'hund' }

describe('German language pack', () => {
  it('needs the gender aid only for words that carry a gender', () => {
    const { needsAid } = german.readingAid
    expect(needsAid(token, word({ gender: 'm' }))).toBe(true)
    expect(needsAid({ surface: 'gehen', reading: 'gehen', lemmaId: 'gehen' }, word())).toBe(false)
    expect(needsAid(token)).toBe(false)
  })

  it('needs the gender aid even though a noun reads exactly as it is written', () => {
    expect(token.surface).toBe(token.reading)
    expect(german.readingAid.needsAid(token, word({ gender: 'n' }))).toBe(true)
  })

  it('colours a visible noun by gender and adds its article as a non-colour cue', () => {
    expect(markup(german.readingAid.render(token, true, word({ gender: 'f' }))))
      .toBe('<span.de-noun.de-gender-f[lang=de]>Hund<sup.de-article>die</></>')
    expect(markup(german.readingAid.render(token, true, word({ gender: 'm' })))).toContain('<sup.de-article>der</>')
    expect(markup(german.readingAid.render(token, true, word({ gender: 'n' })))).toContain('<sup.de-article>das</>')
  })

  it('ships its gender stylesheet once through a deduplicated, hoisted style element', () => {
    const [style] = (german.readingAid.render(token, true, word({ gender: 'm' })) as ReactElement<{ children: ReactElement<Record<string, unknown>>[] }>).props.children
    expect(style.type).toBe('style')
    expect(style.props).toMatchObject({ href: 'yalda-lang-de-gender', precedence: 'default' })
    expect(String(style.props.children)).toContain('.de-gender-m')
  })

  it('renders the bare surface once the aid is hidden (mastered)', () => {
    expect(markup(german.readingAid.render(token, false, word({ gender: 'n' })))).toBe('<span[lang=de]>Hund</>')
  })

  it('validates noun gender and optional plural in word.extra', () => {
    expect(german.wordExtra.parse({ gender: 'm', plural: 'Hunde' })).toEqual({ gender: 'm', plural: 'Hunde' })
    expect(german.wordExtra.safeParse({ gender: 'x' }).success).toBe(false)
    expect(german.wordExtra.safeParse({ gender: 'm', kanji: [] }).success).toBe(false)
  })

  it('joins words with spaces but keeps punctuation attached, as written German does', () => {
    const tokens = ['„', 'Hallo', ',', 'Mia', '!', '“', 'Er', 'geht', '(', 'schnell', ')', '–', 'ja', '…']
      .map(surface => ({ surface, reading: surface, lemmaId: /\w/.test(surface) ? surface : 'punct' }))
    expect(joinTokens(german, tokens)).toBe('„Hallo, Mia!“ Er geht (schnell) – ja…')
  })

  it('accepts only German punctuation', () => {
    expect(['.', ',', '!', '?', ';', ':', '„', '“', '«', '»', '–', '…'].every(mark => german.punctuation.test(mark))).toBe(true)
    expect(german.punctuation.test('。')).toBe(false)
    expect(german.punctuation.test('—')).toBe(false)
  })
})
