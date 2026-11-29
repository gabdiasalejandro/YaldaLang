import type { ZodType } from 'zod'
import type { Token, WordSource } from './content'

/**
 * Everything the app and the compiler need to know about one studied language
 * (docs/arquitectura-remake.md §4). Outside `packages/lang-*` no code branches on a language id:
 * it asks the pack from the registry (`./languages`).
 *
 * `Node` is the UI node type (a React node in the web app) and `Notes` the word-notes component.
 */
export interface LanguagePack<Node = unknown, Notes = unknown> {
  id: string
  /** BCP 47 tag for `lang` attributes. */
  htmlLang: string
  /** Surfaces allowed for punctuation tokens (`lemmaId: 'punct'`). */
  punctuation: RegExp
  /** Validates `word.extra` after enrichment. */
  wordExtra: ZodType
  /** Allowed `grammar.notes[].kind` values. */
  grammarNoteKinds: readonly string[]
  readingAid: PackReadingAid<Node>
  /** Extra detail of a word shown in its sheet (ja: kanji notes). */
  WordNotes?: Notes
  /** Compile-time hook that fills `word.extra` from pack data folders. */
  enrichment?: WordEnrichment
}

export interface PackReadingAid<Node> {
  /** Whether this token carries an aid at all in this language. */
  needsAid(token: Token, word?: WordSource): boolean
  /** Renders the token with its aid visible or not. */
  render(token: Token, aidVisible: boolean, word?: WordSource): Node
}

/**
 * The compiler reads every folder in `dataFolders` under `content/languages/<lang>/` as a flat
 * list of JSON entries and passes them to `createEnricher`. The enricher returns the word's
 * `extra` (merging any `extra` written in the source) or throws when pack data is missing.
 */
export interface WordEnrichment {
  dataFolders: readonly string[]
  createEnricher(data: Readonly<Record<string, readonly unknown[]>>): (word: WordSource) => unknown
}
