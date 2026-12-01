/**
 * Pure helpers for lore stories (docs/roadmap-anime.md §7.1): optional readings set in the story's
 * world, placed after a chapter in the path and listed in the story's library. No React and no
 * language knowledge: they work on the compiled shapes.
 */
import { lessonCardIds, type CourseLesson } from "@yalda/engine";
import type { CompiledLesson, CompiledLine, FeaturedCharacter, Lore, LoreKind, SentenceTiming } from "@yalda/shared/content";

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

/** A legend or a review story; content compiled before `kind` existed is a legend. */
export const loreKind = (lore: Partial<Pick<Lore, "kind">>): LoreKind => lore.kind ?? "legend";

/** Lore stories recommended after a chapter (1-based number): the course places them after it. */
export const loreAfter = (lore: readonly Lore[], chapter: number): Lore[] => lore.filter(item => item.after === chapter);

/** The path shows only legends after their chapter; review stories live in the Historias section. */
export const legendsAfter = (lore: readonly Lore[], chapter: number): Lore[] =>
  loreAfter(lore, chapter).filter(item => loreKind(item) === "legend");

/** One Historias entry: every lore story is open; it is either read or recommended after a chapter. */
export interface LibraryEntry { lore: Lore; read: boolean; after: number; kind: LoreKind; featuring: FeaturedCharacter[] }

export function libraryEntries(lore: readonly Lore[], completed: ReadonlySet<string>): LibraryEntry[] {
  return lore.map(item => ({
    lore: item, read: completed.has(item.id), after: item.after, kind: loreKind(item), featuring: item.featuring ?? [],
  }));
}

/** The highest chapter number (1-based) whose lessons are all completed; 0 when none is. */
export function lastCompletedChapter(
  chapters: readonly { lessons: readonly { id: string }[] }[],
  completed: ReadonlySet<string>,
): number {
  let last = 0;
  chapters.forEach((chapter, index) => {
    if (chapter.lessons.length && chapter.lessons.every(lesson => completed.has(lesson.id))) last = index + 1;
  });
  return last;
}

/** The Historias filters. Nothing is locked: they only narrow the list. */
export type ShelfFilter = { by: "all" } | { by: "recommended" } | { by: "character"; character: string } | { by: "read" };

/**
 * The entries a filter shows. «Recomendadas» are the unread ones whose chapter (`after`) is at or
 * before the last completed chapter, in chapter order; the others keep the number order.
 */
export function shelf(entries: readonly LibraryEntry[], filter: ShelfFilter, lastCompleted: number): LibraryEntry[] {
  switch (filter.by) {
    case "all":
      return [...entries];
    case "read":
      return entries.filter(entry => entry.read);
    case "character":
      return entries.filter(entry => entry.featuring.some(character => character.id === filter.character));
    case "recommended":
      return entries
        .filter(entry => !entry.read && entry.after <= lastCompleted)
        .sort((a, b) => a.after - b.after);
  }
}

/** Each featured character once, in order of first appearance, for the «Por personaje» filter. */
export function featuredCharacters(lore: readonly Lore[]): FeaturedCharacter[] {
  const seen = new Map<string, FeaturedCharacter>();
  for (const item of lore) for (const character of item.featuring ?? []) if (!seen.has(character.id)) seen.set(character.id, character);
  return [...seen.values()];
}

/** The lore reader: preparation of its new words (when it has any), the reading and the questions. */
export type LoreStep = "prep" | "reading" | "questions";

export function loreSteps(lore: Pick<Lore, "prep">): LoreStep[] {
  return [...(lore.prep.vocab.length ? (["prep"] as const) : []), "reading", "questions"];
}

// ── Story mode (AGENTS.md §3.3): continuous playback of the section clips ───────────────────

/** A sentence of the story: its section and its line within that section's clip. */
export interface SentenceRef { section: number; line: number }

/** True when every section has its joined clip and timings, so the story can play continuously. */
export const canPlayContinuously = (lore: Pick<Lore, "sections">): boolean =>
  lore.sections.every(section => section.audio !== undefined && section.timings?.length === section.lines.length);

/**
 * The sentence sounding at `time` (seconds into its section clip): the last one whose start has
 * passed, so the highlight stays on a sentence through the pause after it. -1 without timings.
 */
export function activeSentence(timings: readonly SentenceTiming[], time: number): number {
  let active = timings.length ? 0 : -1;
  timings.forEach((timing, index) => {
    if (time >= timing.start) active = index;
  });
  return active;
}

/** Seconds into a sentence after which «previous» restarts it instead of going back one. */
export const restartAfterSeconds = 1.5;

/** «Previous sentence»: restart the current one once it has played a while, else the one before. */
export function previousSentence(
  at: SentenceRef,
  time: number,
  timings: readonly (readonly SentenceTiming[])[],
): SentenceRef {
  const start = timings[at.section]?.[at.line]?.start ?? 0;
  if (time - start > restartAfterSeconds) return at;
  if (at.line > 0) return { section: at.section, line: at.line - 1 };
  if (at.section > 0) return { section: at.section - 1, line: (timings[at.section - 1]?.length ?? 1) - 1 };
  return at;
}

/**
 * Whether `time` is inside a loaded range of the clip (`audio.seekable`). A clip served without
 * range requests (e.g. from the offline cache) is seekable only once loaded: until then a seek
 * would fall back to 0, so it waits.
 */
export const canSeek = (ranges: readonly (readonly [number, number])[], time: number): boolean =>
  time <= 0.01 || ranges.some(([start, end]) => start <= time && time <= end);

/** Whether the spoken sentence left the visible band (between the header and the player bar). */
export const scrollTarget = (rect: { top: number; bottom: number }, band: { top: number; bottom: number }): boolean =>
  rect.top < band.top || rect.bottom > band.bottom;

/** A long press on a sentence shows its translation; moving more than the slop is a scroll. */
export const longPressMs = 500;
const longPressSlop = 10;
export const cancelsLongPress = (dx: number, dy: number): boolean => Math.hypot(dx, dy) > longPressSlop;

/** Side gutter of the layout (AGENTS.md design rules: 16px at phone width). */
const gutter = 16;
const bubbleGap = 8;

/**
 * Where a bubble goes for an anchor (viewport coordinates): centred under it inside the gutters,
 * or above it when it would cover the fixed player (`bottomInset`) or leave the screen.
 */
export function bubblePosition(
  anchor: { left: number; right: number; top: number; bottom: number },
  size: { width: number; height: number },
  view: { width: number; height: number },
  bottomInset = 0,
): { left: number; top: number } {
  const centred = (anchor.left + anchor.right) / 2 - size.width / 2;
  const left = Math.max(gutter, Math.min(centred, view.width - gutter - size.width));
  const below = anchor.bottom + bubbleGap;
  const fits = below + size.height <= view.height - bottomInset;
  return { left, top: fits ? below : Math.max(gutter, anchor.top - bubbleGap - size.height) };
}
