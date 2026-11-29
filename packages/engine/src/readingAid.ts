/**
 * Adaptive reading aids (AGENTS.md §5.3). The engine decides WHEN an aid is shown;
 * each language pack decides WHAT the aid is (furigana, stress marks, gender hints...).
 */

export interface ReadingToken {
  surface: string
  reading: string
  lemmaId: string
}

/** `none`: the token has no aid; `shown`: the aid is visible; `hidden`: mastered, revealed on demand. */
export type ReadingAidState = 'none' | 'shown' | 'hidden'

/** Implemented by each language pack; `Rendered` is the UI node type (e.g. a React node). */
export interface ReadingAid<Rendered> {
  /** Whether this token carries an aid at all in this language; `word` is the token's entry. */
  needsAid(token: ReadingToken, word?: unknown): boolean
  /** Renders the token with its aid visible or not. */
  render(token: ReadingToken, aidVisible: boolean, word?: unknown): Rendered
}

export interface ReadingAidContext {
  /** Word ids whose card reached the mastery threshold (`deriveProgress().mastered`). */
  mastered: ReadonlySet<string>
  needsAid: ReadingAid<unknown>['needsAid']
}

/** How long a tapped, mastered word keeps its aid visible. */
export const readingAidRevealMs = 2500

/**
 * Whether a token shows its aid. The pack alone decides which tokens carry one (a German noun reads
 * as written but still carries its gender), so it receives the token's word entry when known.
 */
export function readingAidState(token: ReadingToken, { mastered, needsAid }: ReadingAidContext, word?: unknown): ReadingAidState {
  if (!needsAid(token, word)) return 'none'
  return mastered.has(token.lemmaId) ? 'hidden' : 'shown'
}
