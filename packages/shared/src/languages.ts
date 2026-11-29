import { japanese } from '../../lang-ja/src/index'
import type { LanguagePack } from './languagePack'

/**
 * The single registry of studied languages. The web app and the content compiler pick a pack
 * from here; a new language is one pack plus one entry.
 */
export const languagePacks = { ja: japanese } as const satisfies Record<string, LanguagePack>
export type LanguageId = keyof typeof languagePacks

export function languagePack(id: string): (typeof languagePacks)[LanguageId] {
  const pack = (languagePacks as Record<string, (typeof languagePacks)[LanguageId]>)[id]
  if (!pack) throw new Error(`Idioma sin paquete: ${id}`)
  return pack
}
