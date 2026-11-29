/**
 * Grammar cards, the diagnostic and reading mode (docs/arquitectura-remake.md §5.4–§5.5).
 * Everything here is pure and language-agnostic: inputs are structural, so the compiled content
 * types of `@yalda/shared` fit without the engine depending on them.
 */
import type { Rating } from './index'

/** Grammar card ids follow `<lang>:g:<slug>` (§3.1). */
export const isGrammarCard = (id: string) => /^[a-z]+:g:/.test(id)

/**
 * The cards a lesson earns: its word cards and the grammar points its preparation introduces.
 * Use it both for the course passed to `deriveProgress` and for the `completeLesson` snapshot so
 * words and grammar are earned through one code path.
 */
export function lessonCardIds(prep: { cards: readonly string[]; grammar: readonly string[] }): string[] {
  return [...prep.cards, ...prep.grammar]
}

/** Drill answers are rated automatically: correct counts as Good, wrong as Again. */
export function drillRating(correct: boolean): Rating {
  return correct ? 3 : 1
}

export interface DrillLike { sentence: { tokens: readonly { lemmaId: string }[] } }

export interface DrillChoice {
  /** Word ids already earned (unlocked word cards). */
  earned: ReadonlySet<string>
  /** Word ids whose cards are due. */
  due: ReadonlySet<string>
  /** Breaks ties among equally good drills; the same seed always picks the same drill. */
  seed?: number
  /**
   * Word ids that have a card. When given, tokens outside it (particles, names, punctuation)
   * are ignored, since they can never be earned. Without it every token is checked.
   */
  cardWords?: ReadonlySet<string>
}

/**
 * Picks the drill shown when reviewing a grammar card: drills whose words are all earned come
 * first and, among them, those containing a due word. Ties are broken by `seed`.
 */
export function pickDrill<D extends DrillLike>(
  grammar: { drills?: readonly D[] },
  { earned, due, seed = 0, cardWords }: DrillChoice,
): D | undefined {
  const drills = grammar.drills ?? []
  const score = (drill: D) => {
    const words = drill.sentence.tokens.map(token => token.lemmaId)
      .filter(id => cardWords === undefined || cardWords.has(id))
    return (words.every(id => earned.has(id)) ? 2 : 0) + (words.some(id => due.has(id)) ? 1 : 0)
  }
  const scores = drills.map(score)
  const best = Math.max(...scores)
  const candidates = drills.filter((_, index) => scores[index] === best)
  if (!candidates.length) return undefined
  const index = Math.abs(Math.trunc(seed)) % candidates.length
  return candidates[index]
}

export interface DiagnosticItem<I> {
  /** `<grammarId>#<item id>`; the key of the item's answer in `scoreDiagnostic`. */
  key: string
  grammarId: string
  item: I
}

/**
 * Diagnostic items per syllabus unit, drawn from its grammar (no separate diagnostic data):
 * the first concept check and the first drill of each point. Points with neither are skipped,
 * so they can never be marked known.
 */
export function diagnosticItems<I extends { id: string }>(
  syllabus: { units: readonly { id: string; grammar: readonly string[] }[] },
  grammar: readonly { id: string; conceptChecks?: readonly I[]; drills?: readonly I[] }[],
): { unit: string; items: DiagnosticItem<I>[] }[] {
  const points = new Map(grammar.map(point => [point.id, point]))
  return syllabus.units.map(unit => ({
    unit: unit.id,
    items: unit.grammar.flatMap(grammarId => {
      const point = points.get(grammarId)
      return [point?.conceptChecks?.[0], point?.drills?.[0]]
        .filter((item): item is I => item !== undefined)
        .map(item => ({ key: `${grammarId}#${item.id}`, grammarId, item }))
    }),
  }))
}

/**
 * Turns diagnostic answers (correct or not, by item key) into `knownGrammar`: a point is known
 * when every one of its items was answered correctly; an unanswered item counts as wrong.
 */
export function scoreDiagnostic(
  items: readonly DiagnosticItem<unknown>[],
  answers: Readonly<Record<string, boolean>>,
): string[] {
  const known = new Map<string, boolean>()
  for (const { key, grammarId } of items) {
    known.set(grammarId, (known.get(grammarId) ?? true) && answers[key] === true)
  }
  return [...known].filter(([, correct]) => correct).map(([id]) => id)
}

/**
 * A chapter is read in reading mode when it introduces grammar and every introduced point is
 * known through the diagnostic or already mastered (mastery score ≥ `masteryThreshold`).
 */
export function chapterMode(
  chapter: { lessons: readonly { prep: { grammar: readonly string[] } }[] },
  progress: { knownGrammar: readonly string[]; mastered: readonly string[] },
): 'study' | 'reading' {
  const known = new Set([...progress.knownGrammar, ...progress.mastered])
  const introduced = chapter.lessons.flatMap(lesson => lesson.prep.grammar)
  return introduced.length > 0 && introduced.every(id => known.has(id)) ? 'reading' : 'study'
}
