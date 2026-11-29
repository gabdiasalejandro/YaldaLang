/**
 * Namespaced identifiers (docs/arquitectura-remake.md §3.1). A card id never changes once
 * published: `<lang>:w:<slug>` for words and `<lang>:g:<slug>` for grammar points.
 */
export const wordId = (language: string, slug: string) => `${language}:w:${slug}`
export const grammarId = (language: string, slug: string) => `${language}:g:${slug}`
export const chapterId = (story: string, language: string, number: number) =>
  `${story}-${language}-c${String(number).padStart(2, '0')}`
export const lessonId = (chapter: string, number: number) => `${chapter}-l${number}`

export interface CardRef { language: string; kind: 'word' | 'grammar'; slug: string }

/** Splits a namespaced card id; `undefined` for anything else. */
export function parseCardId(id: string): CardRef | undefined {
  const match = /^([a-z]+):([wg]):(.+)$/.exec(id)
  if (!match) return undefined
  return { language: match[1]!, kind: match[2] === 'w' ? 'word' : 'grammar', slug: match[3]! }
}
