import { z } from 'zod'
import type { WordEnrichment } from '@yalda/shared/language-pack'

/** Russian words carry no `extra`. */
export const russianWordExtra = z.undefined()
export const russianPunctuation = /^[.,!?;:«»—…]$/u
export const russianNoteKinds = ['usage', 'formal', 'casual'] as const

/** Combining acute accent (U+0301) that marks the stressed vowel in a reading. */
export const stressMark = '́'
export const stripStress = (text: string) => text.replaceAll(stressMark, '')

/**
 * Compile-time hook with no data folders: checks that the reading of the word and of each form
 * is its surface plus stress marks. Tokens must match a word form, so they inherit the check.
 */
export const stressValidation: WordEnrichment = {
  dataFolders: [],
  createEnricher() {
    return (word) => {
      for (const form of [word, ...(word.forms ?? [])]) {
        if (stripStress(form.reading) !== form.surface) {
          throw new Error(`Lectura con acento distinta de la superficie: ${form.reading} ≠ ${form.surface} (${word.id})`)
        }
      }
      return word.extra
    }
  },
}
