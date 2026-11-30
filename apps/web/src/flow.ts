/**
 * Pure helpers of the chapter player, exercises and path (docs/arquitectura-remake.md §7).
 * No React and no language knowledge: they work on the compiled content shapes.
 */
import { isPunctuation, type Chapter, type CompiledLine, type Exercise, type ExplanationBlock, type Grammar, type Word } from "@yalda/shared/content";

// ── Chapter steps ──────────────────────────────────────────────────────────────────────────
/**
 * A chapter is a flat list of steps (§4): the recap, then preparation → scene → questions per
 * lesson, then the closing prose, its evaluation and the summary of what to review.
 */
export type Step =
  | { kind: "recap" }
  | { kind: "prep" | "scene" | "questions"; lesson: number }
  | { kind: "closing" | "evaluation" | "summary" };

export function chapterSteps(chapter: Pick<Chapter, "recap" | "lessons">): Step[] {
  return [
    ...(chapter.recap?.length ? [{ kind: "recap" } as const] : []),
    ...chapter.lessons.flatMap((_, lesson) =>
      (["prep", "scene", "questions"] as const).map(kind => ({ kind, lesson }))),
    { kind: "closing" },
    { kind: "evaluation" },
    { kind: "summary" },
  ];
}

/** Index of the step where a lesson starts (its preparation). */
export function lessonStart(steps: readonly Step[], lesson: number): number {
  return Math.max(0, steps.findIndex(step => step.kind === "prep" && step.lesson === lesson));
}

/** A saved step to resume at, clamped to the chapter; the summary restarts the chapter. */
export function resumeStep(steps: readonly Step[], saved: number | undefined): number {
  if (saved === undefined || !Number.isInteger(saved) || saved < 0 || saved >= steps.length - 1) return 0;
  return saved;
}

// ── Preparation cards ──────────────────────────────────────────────────────────────────────
/**
 * A lesson's preparation as a sequence of small cards (§4, Busuu style): one card per new word
 * first, so the grammar examples only use words already shown, then each grammar point split
 * into its pattern and explanation, its notes, its examples and one card per concept check.
 */
export type PrepCard =
  | { kind: "word"; word: Word; card: boolean }
  | { kind: "pattern"; point: Grammar }
  | { kind: "explanation"; point: Grammar; block: ExplanationBlock }
  | { kind: "notes"; point: Grammar }
  | { kind: "examples"; point: Grammar }
  | { kind: "check"; point: Grammar; check: Exercise };

export function prepCards(
  lesson: Pick<Chapter["lessons"][number], "prep">,
  words: ReadonlyMap<string, Word>,
  grammar: ReadonlyMap<string, Grammar>,
): PrepCard[] {
  const cards = new Set(lesson.prep.cards);
  return [
    ...lesson.prep.vocab.flatMap(id => words.get(id) ?? []).map(word => ({ kind: "word", word, card: cards.has(word.id) }) as const),
    ...lesson.prep.grammar.flatMap(id => grammar.get(id) ?? []).flatMap((point): PrepCard[] => [
      { kind: "pattern", point },
      ...(point.explanationBlocks ?? []).map(block => ({ kind: "explanation", point, block }) as const),
      ...(point.notes?.length ? [{ kind: "notes", point } as const] : []),
      { kind: "examples", point },
      ...(point.conceptChecks ?? []).map(check => ({ kind: "check", point, check }) as const),
    ]),
  ];
}

// ── Exercises ──────────────────────────────────────────────────────────────────────────────
/** A choice or cloze answer is the option index; a build answer is the sequence of tile ids. */
export type Answer = number | readonly string[];

export interface Tile { id: string; surface: string }

/** Surfaces a build exercise expects, in order; punctuation is not a tile. */
export function buildTarget(exercise: Extract<Exercise, { kind: "build" }>): string[] {
  return exercise.sentence.tokens.filter(token => !isPunctuation(token)).map(token => token.surface);
}

/** Small deterministic PRNG, so the same exercise always shuffles the same way. */
function seeded(text: string): () => number {
  let state = 2166136261;
  for (const char of text) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822507) ^ Math.imul(state ^ (state >>> 13), 3266489909);
    return ((state ^= state >>> 16) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], seed: string): T[] {
  const random = seeded(seed);
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  // Never show the answer already in order when another order exists.
  const target = items.map(String).join("\n");
  if (copy.length > 1 && copy.map(String).join("\n") === target) copy.push(copy.shift()!);
  return copy;
}

/** The tiles of a build exercise: its words plus distractors (word ids), shuffled by exercise id. */
export function buildTiles(
  exercise: Extract<Exercise, { kind: "build" }>,
  words: ReadonlyMap<string, Pick<Word, "surface">>,
): Tile[] {
  const surfaces = [
    ...buildTarget(exercise),
    ...exercise.distractors.flatMap(id => words.get(id)?.surface ?? []),
  ];
  const tiles = surfaces.map((surface, index) => ({ id: String(index), surface }));
  const order = shuffle(tiles.map(tile => tile.id), exercise.id);
  return order.map(id => tiles[Number(id)]!);
}

export function isCorrect(exercise: Exercise, answer: Answer, tiles: readonly Tile[] = []): boolean {
  if (exercise.kind !== "build") return answer === exercise.answer;
  if (typeof answer === "number") return false;
  const surfaces = answer.map(id => tiles.find(tile => tile.id === id)?.surface);
  return surfaces.join("\n") === buildTarget(exercise).join("\n");
}

/**
 * The meaning the learner builds or completes, shown under the prompt. Without it a build or
 * cloze can have several correct answers (word order, register, tense); a choice may ask for
 * the meaning itself, so it never shows one.
 */
export function exerciseTarget(exercise: Exercise): string | undefined {
  return exercise.kind === "choice" ? undefined : exercise.sentence.translation.es;
}

/** The scene line a choice question quotes, when it quotes one. */
export function quotedLine(exercise: Exercise, lines: readonly CompiledLine[]): CompiledLine | undefined {
  return exercise.kind === "choice" && exercise.lineId ? lines.find(line => line.id === exercise.lineId) : undefined;
}

// ── Path ───────────────────────────────────────────────────────────────────────────────────
/** What a lesson node teaches (AGENTS.md §3.2): its grammar titles and a preview of its new words. */
export function lessonPreview(
  lesson: Chapter["lessons"][number],
  words: ReadonlyMap<string, Word>,
  grammar: ReadonlyMap<string, Grammar>,
) {
  return {
    grammar: lesson.prep.grammar.flatMap(id => grammar.get(id) ?? []),
    words: lesson.prep.cards.flatMap(id => words.get(id) ?? []),
  };
}

/** Grammar points to review, in the order the chapter introduces them. */
export function reviewPoints(
  chapter: Pick<Chapter, "lessons">,
  missed: readonly string[] | undefined,
  grammar: ReadonlyMap<string, Grammar>,
): Grammar[] {
  if (!missed?.length) return [];
  const set = new Set(missed);
  const ordered = [...new Set([...chapter.lessons.flatMap(lesson => lesson.prep.grammar), ...missed])];
  return ordered.filter(id => set.has(id)).flatMap(id => grammar.get(id) ?? []);
}
