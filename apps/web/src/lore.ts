/**
 * Pure helpers for lore stories (docs/roadmap-anime.md §7.1): optional readings set in the story's
 * world, placed after a chapter in the path and listed in the story's library. No React and no
 * language knowledge: they work on the compiled shapes.
 */
import { lessonCardIds, type CourseLesson } from "@yalda/engine";
import type { CompiledLesson, CompiledLine, Lore } from "@yalda/shared/content";

/** Times each word id appears in some lines; counted once the lesson (or lore) is completed. */
export function lineExposures(lines: readonly CompiledLine[]): Record<string, number> {
  const exposures: Record<string, number> = {};
  for (const line of lines) {
    if (!("tokens" in line)) continue;
    for (const token of line.tokens) exposures[token.lemmaId] = (exposures[token.lemmaId] ?? 0) + 1;
  }
  return exposures;
}

/**
 * A lore story shaped as a lesson, so the preparation, the questions and the earning path are
 * the lessons' own. It teaches new words only: no grammar and no forms.
 */
export function loreLesson(lore: Lore): CompiledLesson {
  return {
    id: lore.id,
    unit: "",
    title: lore.title,
    prep: { grammar: [], forms: [], vocab: lore.prep.vocab, cards: lore.prep.cards },
    scene: { panel: lore.cover, lines: lore.sections.flatMap(section => section.lines) },
    questions: lore.questions,
  };
}

/** The lore story as the engine sees it: completing it earns its cards like a lesson. */
export function loreCourseLesson(lore: Lore): CourseLesson {
  const lesson = loreLesson(lore);
  return { id: lore.id, cards: lessonCardIds(lesson.prep), forms: [], exposures: lineExposures(lesson.scene.lines) };
}

/** Lore stories recommended after a chapter (1-based number), shown right after it in the path. */
export const loreAfter = (lore: readonly Lore[], chapter: number): Lore[] => lore.filter(item => item.after === chapter);

/** One library entry: every lore story is open; it is either read or recommended after a chapter. */
export interface LibraryEntry { lore: Lore; read: boolean; after: number }

export function libraryEntries(lore: readonly Lore[], completed: ReadonlySet<string>): LibraryEntry[] {
  return lore.map(item => ({ lore: item, read: completed.has(item.id), after: item.after }));
}

/** The lore reader: preparation of its new words (when it has any), the reading and the questions. */
export type LoreStep = "prep" | "reading" | "questions";

export function loreSteps(lore: Pick<Lore, "prep">): LoreStep[] {
  return [...(lore.prep.vocab.length ? (["prep"] as const) : []), "reading", "questions"];
}
