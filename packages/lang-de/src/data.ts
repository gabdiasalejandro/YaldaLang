import { z } from 'zod'
import type { WordSource } from '@yalda/shared/content'

/** German-only content data; generic code never sees these shapes. */
export const genders = ['m', 'f', 'n'] as const
export type Gender = (typeof genders)[number]
/** Definite article shown as the non-colour gender cue. */
export const articles: Record<Gender, string> = { m: 'der', f: 'die', n: 'das' }

/** `word.extra` of a German noun; every other word has no `extra`. */
export const germanWordExtra = z.strictObject({ gender: z.enum(genders), plural: z.string().min(1).optional() })
export type GermanWordExtra = z.infer<typeof germanWordExtra>

export const germanPunctuation = /^[.,!?;:„“«»–…]$/u
export const germanNoteKinds = ['usage', 'formal', 'casual'] as const

/** The gender of a compiled word; undefined for non-nouns or when the word is unknown. */
export function wordGender(word: Pick<WordSource, 'extra'> | undefined): Gender | undefined {
  const parsed = germanWordExtra.safeParse(word?.extra)
  return parsed.success ? parsed.data.gender : undefined
}

/**
 * Gender colours: at least 4.5:1 on the ink surfaces (#121726, #1b2236, #0e1220) and on paper
 * (#ece7da, inside `.paper`). Blue masculine, red feminine, green neuter; the article cue covers
 * colour-blind readers.
 */
export const genderStyles = `
.de-noun { --de-m: #7fb2ff; --de-f: #ff8a8a; --de-n: #6fd68f; }
.paper .de-noun { --de-m: #1f4f9e; --de-f: #a32630; --de-n: #1b6634; }
.de-gender-m { color: var(--de-m); }
.de-gender-f { color: var(--de-f); }
.de-gender-n { color: var(--de-n); }
.de-article { font-size: 0.55em; font-weight: 600; margin-left: 1px; }
`
