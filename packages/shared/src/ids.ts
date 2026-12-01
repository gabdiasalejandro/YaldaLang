/**
 * Namespaced identifiers (docs/arquitectura-remake.md §3.1). A card id never changes once
 * published: `<lang>:w:<slug>` for words, `<lang>:g:<slug>` for grammar points and
 * `<lang>:f:<slug>` for forms rules and irregulars.
 */
export const wordId = (language: string, slug: string) => `${language}:w:${slug}`
export const grammarId = (language: string, slug: string) => `${language}:g:${slug}`
export const formsId = (language: string, slug: string) => `${language}:f:${slug}`
export const chapterId = (story: string, language: string, number: number) =>
  `${story}-${language}-c${String(number).padStart(2, '0')}`
export const lessonId = (chapter: string, number: number) => `${chapter}-l${number}`
/** A lore story: `<story>-<lang>-lore<NN>`. Completing it records `lesson-completed` with this id. */
export const loreId = (story: string, language: string, number: number) =>
  `${story}-${language}-lore${String(number).padStart(2, '0')}`

/**
 * Keys of the audio manifest written by tools/tts/generate.py: a clip per word of any lesson or
 * lore prep (`<lang>/word/<slug>`), per story line (`<story>/<lang>/<lineId>`) and per lore
 * section (`<story>/<lang>/<loreId>/s<N>`, its lines joined for continuous playback).
 */
export const wordAudioKey = (language: string, slug: string) => `${language}/word/${slug}`
export const lineAudioKey = (story: string, language: string, line: string) => `${story}/${language}/${line}`
/** `index` is the section's 0-based position; the key numbers sections from 1. */
export const sectionAudioKey = (story: string, language: string, lore: string, index: number) =>
  `${story}/${language}/${lore}/s${index + 1}`

export interface CardRef { language: string; kind: 'word' | 'grammar' | 'forms'; slug: string }

/** Splits a namespaced card id; `undefined` for anything else. */
export function parseCardId(id: string): CardRef | undefined {
  const match = /^([a-z]+):([wgf]):(.+)$/.exec(id)
  if (!match) return undefined
  const kind = match[2] === 'w' ? 'word' : match[2] === 'g' ? 'grammar' : 'forms'
  return { language: match[1]!, kind, slug: match[3]! }
}
