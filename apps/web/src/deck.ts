import { filterByMode, isWordCard, practiceModes, type PracticeMode } from "@yalda/engine";

/** Cards per extra-practice round once nothing is due. */
export const practiceRound = 10;

/**
 * The cards of one review round: every due card of the mode or, when none is due, the first
 * practice round of the mode. "Mi mazo" on home always uses `mixed`, the whole deck.
 */
export function reviewQueue(
  due: readonly string[],
  practice: readonly string[],
  mode: PracticeMode = "mixed",
  round = practiceRound,
): string[] {
  const dueInMode = filterByMode(due, mode);
  return dueInMode.length ? dueInMode : filterByMode(practice, mode).slice(0, round);
}

export interface ModeSummary { cards: number; due: number }

/** How many deck cards and due reviews each practice mode has. */
export function modeSummaries(deck: readonly string[], due: readonly string[]): Record<PracticeMode, ModeSummary> {
  return Object.fromEntries(practiceModes.map(mode =>
    [mode, { cards: filterByMode(deck, mode).length, due: filterByMode(due, mode).length }])) as Record<PracticeMode, ModeSummary>;
}

/** The word cards of a list of card ids; grammar and forms cards are not words. */
export const deckWordIds = (ids: readonly string[]) => ids.filter(isWordCard);

export const isPracticeMode = (value: unknown): value is PracticeMode =>
  practiceModes.includes(value as PracticeMode);
