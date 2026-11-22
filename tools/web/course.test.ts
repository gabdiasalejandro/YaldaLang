import { describe, expect, it } from "vitest";
import type { Arc, Lesson } from "../../packages/shared/src/content";
import { arcPath, lessonSteps, portraitChain } from "../../apps/web/src/course";

const word = (id: string) => ({ id, surface: id, reading: id, meaning: { es: id }, examples: [], kanji: [] });
const exercise = (id: string, after: string) => ({
  id, after, kind: "meaning", wordId: "a", options: [{ es: "x" }, { es: "y" }], answer: 0,
  prompt: { es: id }, feedback: { es: id },
});
function lesson(id: string, extra: Partial<Lesson> = {}): Lesson {
  return {
    id, title: { es: id }, goal: { es: id }, intro: { es: id },
    vocab: [word("a"), word("b")], cards: ["a", "b"],
    grammar: [{ id: "g" } as Lesson["grammar"][number]],
    story: [], reading: [],
    exercises: [exercise("e1", "word:a"), exercise("e2", "scene"), exercise("e3", "practice"), exercise("e4", "reading")],
    ...extra,
  } as unknown as Lesson;
}
const kinds = (l: Lesson) =>
  lessonSteps(l).map((s) => (s.kind === "exercise" ? "ex:" + s.exercise.id : s.kind));

describe("lessonSteps", () => {
  it("keeps every section of a regular lesson in order", () => {
    expect(kinds(lesson("l1"))).toEqual([
      "goal", "word", "ex:e1", "word", "scene", "ex:e2", "grammar", "ex:e3", "reading", "ex:e4",
    ]);
  });
  it("skips word cards and grammar in an episode", () => {
    const episode = lesson("ep", { kind: "episode" });
    expect(kinds(episode)).toEqual(["goal", "scene", "ex:e2", "ex:e3", "reading", "ex:e4"]);
  });
});

describe("arcPath", () => {
  const lessons = ["l1", "l2", "l3", "l4"].map((id) => lesson(id));
  const arcs: Arc[] = [
    { id: "arc-1", title: { es: "Uno" }, cover: "/arcs/arc-1.webp", lessons: ["l1", "l2"] },
    { id: "arc-2", title: { es: "Dos" }, cover: "/arcs/arc-2.webp", lessons: ["l3"] },
  ];
  it("groups lessons by arc and unlocks in course order", () => {
    const path = arcPath(arcs, lessons, new Set(["l1"]));
    expect(path.map((g) => [g.arc.id, g.number, g.done, g.nodes.map((n) => n.lesson.id + ":" + n.state)])).toEqual([
      ["arc-1", 1, 1, ["l1:done", "l2:current"]],
      ["arc-2", 2, 0, ["l3:locked", "l4:locked"]],
    ]);
    expect(path[1]!.nodes.map((n) => n.index)).toEqual([2, 3]);
  });
  it("marks everything done when the course is finished", () => {
    const path = arcPath(arcs, lessons, new Set(["l1", "l2", "l3", "l4"]));
    expect(path.flatMap((g) => g.nodes.map((n) => n.state))).toEqual(["done", "done", "done", "done"]);
  });
});

describe("portraitChain", () => {
  const cast = [{ id: "kai", portrait: "/characters/kai-neutral.webp" }];
  it("falls back from an expression to the cast portrait and the bare id", () => {
    expect(portraitChain("/characters/kai-angry.webp", cast)).toEqual([
      "/characters/kai-angry.webp", "/characters/kai-neutral.webp", "/characters/kai.webp",
    ]);
  });
  it("does not repeat the base portrait", () => {
    expect(portraitChain("/characters/ren.webp", [])).toEqual(["/characters/ren.webp"]);
  });
});
