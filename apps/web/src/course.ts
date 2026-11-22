import type { Arc, ComicPage, Exercise, Lesson, Word } from "@yalda/shared/content";

/** Pure course logic for the web app: player steps, the arc path and image fallbacks. */

export type Step =
  | { kind: "goal" }
  | { kind: "word"; word: Word }
  | { kind: "scene"; pages?: ComicPage[] }
  | { kind: "grammar"; grammar: Lesson["grammar"][number] }
  | { kind: "reading" }
  | { kind: "exercise"; exercise: Exercise };

export const isEpisode = (lesson: Pick<Lesson, "kind">) => lesson.kind === "episode";

/**
 * Busuu-style order: goal, word cards (each with a quick check), scene, grammar, practice, reading.
 * An episode teaches nothing new, so it has no word cards and no grammar screens.
 */
export function lessonSteps(lesson: Lesson): Step[] {
  if (lesson.pages) {
    const steps: Step[] = [];
    const inline = new Set<string>();
    let pages: ComicPage[] = [];
    for (const page of lesson.pages) {
      let blocks: ComicPage["blocks"] = [];
      for (const block of page.blocks) {
        if (block.kind !== "exercise") {
          blocks.push(block);
          continue;
        }
        if (blocks.length) pages.push({ blocks });
        if (pages.length) steps.push({ kind: "scene", pages });
        pages = [];
        blocks = [];
        inline.add(block.exerciseId);
        steps.push({ kind: "exercise", exercise: lesson.exercises.find(item => item.id === block.exerciseId)! });
      }
      if (blocks.length) pages.push({ blocks });
    }
    if (pages.length) steps.push({ kind: "scene", pages });
    for (const exercise of lesson.exercises) {
      if (!inline.has(exercise.id)) steps.push({ kind: "exercise", exercise });
    }
    return steps;
  }
  const episode = isEpisode(lesson);
  const steps: Step[] = [{ kind: "goal" }];
  const practice = (after: string) => {
    for (const exercise of lesson.exercises.filter((e) => e.after === after))
      steps.push({ kind: "exercise", exercise });
  };
  if (!episode) {
    for (const id of lesson.cards) {
      steps.push({ kind: "word", word: lesson.vocab.find((w) => w.id === id)! });
      practice(`word:${id}`);
    }
  }
  steps.push({ kind: "scene" });
  practice("scene");
  if (!episode) for (const grammar of lesson.grammar) steps.push({ kind: "grammar", grammar });
  practice("practice");
  steps.push({ kind: "reading" });
  practice("reading");
  return steps;
}

export type NodeState = "done" | "current" | "locked";
export type PathNode = { lesson: Lesson; index: number; state: NodeState };
export type PathArc = { arc: Arc; number: number; nodes: PathNode[]; done: number };

/**
 * Groups the course into its arcs. Unlocking follows course order: the first lesson not
 * completed is the current one and every later lesson stays locked. A lesson missing from
 * the arc list joins the arc of the lesson before it, so no lesson ever disappears.
 */
export function arcPath(
  arcs: readonly Arc[],
  lessons: readonly Lesson[],
  completed: ReadonlySet<string>,
): PathArc[] {
  const current = lessons.findIndex((l) => !completed.has(l.id));
  const owner = new Map(arcs.flatMap((arc, a) => arc.lessons.map((id) => [id, a] as const)));
  const groups: PathArc[] = arcs.map((arc, a) => ({ arc, number: a + 1, nodes: [], done: 0 }));
  let last = 0;
  lessons.forEach((lesson, index) => {
    last = owner.get(lesson.id) ?? last;
    const group = groups[last];
    if (!group) return;
    const state: NodeState = completed.has(lesson.id)
      ? "done"
      : index === current
        ? "current"
        : "locked";
    group.nodes.push({ lesson, index, state });
    if (state === "done") group.done++;
  });
  return groups.filter((g) => g.nodes.length);
}

/**
 * Portraits to try in order for a line: its expression, the character's cast portrait and
 * the bare `/characters/<id>.webp`. The id is the file name up to the first hyphen.
 */
export function portraitChain(
  portrait: string,
  cast: readonly { id: string; portrait: string }[],
): string[] {
  const id = /^\/characters\/([a-z0-9]+)/.exec(portrait)?.[1];
  const base = cast.find((c) => c.id === id)?.portrait;
  return [...new Set([portrait, ...(base ? [base] : []), ...(id ? [`/characters/${id}.webp`] : [])])];
}
