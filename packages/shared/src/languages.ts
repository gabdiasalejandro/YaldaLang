import type { ComponentType, ReactNode } from 'react'
import { german } from '../../lang-de/src/index'
import { japanese } from '../../lang-ja/src/index'
import { russian } from '../../lang-ru/src/index'
import type { WordSource } from './content'
import type { LanguagePack } from './languagePack'

/** A pack as the web app consumes it: React nodes and an optional word-notes component. */
export type StudiedLanguagePack = LanguagePack<ReactNode, ComponentType<{ word: Pick<WordSource, 'extra'> }>>

/**
 * The single registry of studied languages. The web app and the content compiler pick a pack
 * from here; a new language is one pack plus one entry.
 */
export const languagePacks = { ja: japanese, de: german, ru: russian } as const satisfies Record<string, StudiedLanguagePack>
export type LanguageId = keyof typeof languagePacks

export function languagePack(id: string): StudiedLanguagePack {
  const pack = (languagePacks as Record<string, StudiedLanguagePack>)[id]
  if (!pack) throw new Error(`Idioma sin paquete: ${id}`)
  return pack
}
