import { z } from 'zod'
import { localized, type WordSource } from '@yalda/shared/content'
import type { WordEnrichment } from '@yalda/shared/language-pack'

/** Japanese-only content data; generic code never sees these shapes. */
export const kanjiSchema = z.object({ symbol: z.string().min(1), reading: z.string().min(1), meaning: localized, hint: localized })
export type Kanji = z.infer<typeof kanjiSchema>
/** `word.extra` of a compiled Japanese word: the mini-sheet of each kanji in its surface. */
export const japaneseWordExtra = z.object({ kanji: z.array(kanjiSchema) })
export type JapaneseWordExtra = z.infer<typeof japaneseWordExtra>

export const han = /\p{Script=Han}/u
export const japanesePunctuation = /^[、。！？]$/u
export const japaneseNoteKinds = ['casual', 'formal', 'anime'] as const

export const hasKanji = (surface: string) => han.test(surface)

/** Reads the kanji of a compiled word; empty when the word has none. */
export function wordKanji(word: Pick<WordSource, 'extra'>): Kanji[] {
  const parsed = japaneseWordExtra.safeParse(word.extra)
  return parsed.success ? parsed.data.kanji : []
}

/** Compile-time hook: attaches one kanji sheet per distinct kanji of the word's surface. */
export const kanjiEnrichment: WordEnrichment = {
  dataFolders: ['kanji'],
  createEnricher(data) {
    const sheets = new Map<string, Kanji>()
    for (const entry of z.array(kanjiSchema).parse(data.kanji ?? [])) {
      if (sheets.has(entry.symbol)) throw new Error(`Identificador duplicado: ${entry.symbol}`)
      sheets.set(entry.symbol, entry)
    }
    return (word) => {
      const symbols = new Set(word.surface.match(/\p{Script=Han}/gu) ?? [])
      const kanji = Array.from(symbols, symbol => {
        const sheet = sheets.get(symbol)
        if (!sheet) throw new Error(`Falta ficha de kanji: ${symbol} (${word.id})`)
        return sheet
      })
      return { ...(typeof word.extra === 'object' ? word.extra : {}), kanji }
    }
  },
}
