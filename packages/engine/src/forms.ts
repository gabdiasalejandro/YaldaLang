/**
 * Forms cards and practice modes (docs/roadmap-anime.md §5). Pure and language-agnostic: a forms
 * card practises one transformation rule or irregular; which forms exist belongs to the content.
 */
import { parseCardId } from '@yalda/shared/ids'
import { isGrammarCard } from './grammar'
import { normalizeCardId } from './index'

/** Forms card ids follow `<lang>:f:<slug>`. */
export const isFormsCard = (id: string) => parseCardId(id)?.kind === 'forms'

/** Word card ids follow `<lang>:w:<slug>`; a bare v1 id reads as a Japanese word. */
export const isWordCard = (id: string) => parseCardId(normalizeCardId(id))?.kind === 'word'

/** What the Flashcards section practises; `mixed` is the whole deck, as in "Mi mazo". */
export type PracticeMode = 'mixed' | 'forms' | 'vocab' | 'grammar'
export const practiceModes: readonly PracticeMode[] = ['mixed', 'forms', 'vocab', 'grammar']

const inMode: Record<PracticeMode, (id: string) => boolean> = {
  mixed: () => true,
  forms: isFormsCard,
  vocab: isWordCard,
  grammar: isGrammarCard,
}

/**
 * The card ids of one practice mode, in their original order (e.g. of `due` or `practice`).
 * A mode only narrows the queue: reviewing records the same `card-reviewed` event in any mode.
 */
export function filterByMode(ids: readonly string[], mode: PracticeMode): string[] {
  return ids.filter(inMode[mode])
}

/**
 * The example shown when reviewing a forms card. It rotates with the card's FSRS `reps`, so
 * successive reviews show the rule's examples in turn. Answers are rated with `drillRating`.
 */
export function pickFormExample<E>(rule: { examples: readonly E[] }, reps = 0): E | undefined {
  const { examples } = rule
  if (!examples.length) return undefined
  return examples[Math.abs(Math.trunc(reps)) % examples.length]
}
