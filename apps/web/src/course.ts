import type { CSSProperties } from "react";
import { languagePack } from "@yalda/shared/languages";
import type { Chapter, CompiledLanguage, FormRule, Grammar, StoryIndex, Word } from "@yalda/shared/content";
import { isWordCard, lessonCardIds, normalizeCardId, type CourseLesson, type LegacyInventory } from "@yalda/engine";

/**
 * Compiled content for the web app (docs/arquitectura-remake.md §3.8): every language and every
 * story × language found in `generated/`. Nothing here names a concrete language or story.
 */
const languageFiles = import.meta.glob<CompiledLanguage>("../../../generated/content/*/language.json", { eager: true, import: "default" });
const inventoryFiles = import.meta.glob<LegacyInventory>("../../../generated/content/*/legacy-inventory.json", { eager: true, import: "default" });
const chapterFiles = import.meta.glob<Chapter[]>("../../../generated/stories/*/*/chapters.json", { eager: true, import: "default" });
const storyFiles = import.meta.glob<StoryIndex>("../../../generated/stories/index.json", { eager: true, import: "default" });

const folder = (path: string, depth: number) => path.split("/").at(-depth)!;
export const languages = new Map(Object.entries(languageFiles).map(([path, data]) => [folder(path, 2), data]));
export const inventories = new Map(Object.entries(inventoryFiles).map(([path, data]) => [folder(path, 2), data]));
export const stories: StoryIndex = Object.values(storyFiles)[0] ?? [];
export const chaptersOf = (story: string, language: string): Chapter[] =>
  chapterFiles[`../../../generated/stories/${story}/${language}/chapters.json`] ?? [];

/** What the viewer studies: one language and one story told in it (§7). */
export interface Selection { language: string; story: string }
export const defaultSelection: Selection = { language: "ja", story: "tokyo" };

/** A selectable story × language: declared by the story, compiled, and with chapters. */
export interface Choice extends Selection {
  storyTitle: Story["title"];
  languageName: CompiledLanguage["language"]["name"];
}
type Story = StoryIndex[number];

export function availableSelections(
  index: StoryIndex = stories,
  compiled: ReadonlyMap<string, CompiledLanguage> = languages,
  chapters: (story: string, language: string) => readonly Chapter[] = chaptersOf,
): Choice[] {
  return index.flatMap(story => Object.keys(story.languages).flatMap(language => {
    const data = compiled.get(language);
    if (!data || !chapters(story.id, language).length) return [];
    return [{ language, story: story.id, storyTitle: story.title, languageName: data.language.name }];
  }));
}

/**
 * The saved selection when it exists; otherwise a story told in the saved language (the default
 * story first), then the default selection, then the first available one.
 */
export function resolveSelection(saved: Partial<Selection> | undefined, choices: readonly Choice[]): Selection {
  const exists = (selection: Partial<Selection> | undefined) =>
    choices.find(choice => choice.language === selection?.language && choice.story === selection?.story);
  const found = exists(saved) ?? exists({ language: saved?.language, story: defaultSelection.story }) ??
    choices.find(choice => choice.language === saved?.language) ?? exists(defaultSelection) ?? choices[0];
  return found ? { language: found.language, story: found.story } : defaultSelection;
}

/** The course of a lesson as the engine sees it: its cards, its forms and its story appearances. */
function courseLesson(lesson: Chapter["lessons"][number]): CourseLesson {
  const exposures: Record<string, number> = {};
  for (const line of lesson.scene.lines) {
    if (!("tokens" in line)) continue;
    for (const token of line.tokens) exposures[token.lemmaId] = (exposures[token.lemmaId] ?? 0) + 1;
  }
  // One earning path: words and grammar, exactly as `completeLesson` records them. Forms are
  // derived by the engine from what the course declares, never from the event snapshot.
  return { id: lesson.id, cards: lessonCardIds(lesson.prep), forms: lesson.prep.forms, exposures };
}

/**
 * Everything the app derives from a selection. The deck belongs to the language, so the course
 * spans every story told in it; `chapters` are the selected story's.
 */
export function studyContent({ language, story }: Selection, index: StoryIndex = stories) {
  const compiled = languages.get(language);
  if (!compiled) throw new Error(`Missing compiled language: ${language}`);
  const chapters = chaptersOf(story, language);
  const storyIds = [story, ...index.map(entry => entry.id).filter(id => id !== story)];
  const course = storyIds.flatMap(id => chaptersOf(id, language))
    .flatMap(chapter => chapter.lessons.map(courseLesson));
  const words = new Map<string, Word>(compiled.words.map(word => [word.id, word]));
  const grammar = new Map<string, Grammar>(compiled.grammar.map(point => [point.id, point]));
  const forms = new Map<string, FormRule>((compiled.forms ?? []).map(rule => [rule.id, rule]));
  const legacy = inventories.get(language);
  // Words that can ever be cards; drills ignore the rest (particles, names) when picking.
  const cardWords = new Set([
    ...course.flatMap(lesson => lesson.cards),
    ...[legacy?.pilotLessons, legacy?.chapters, legacy?.deferred]
      .flatMap(lists => Object.values(lists ?? {}).flat()).map(normalizeCardId),
  ].filter(isWordCard));
  return {
    pack: languagePack(language),
    language: compiled,
    chapters,
    words,
    grammar,
    forms,
    course,
    legacy,
    cardWords,
    grammarCards: compiled.grammar.map(point => point.id),
  };
}
export type StudyContent = ReturnType<typeof studyContent>;

export const imageVar = (name: string, src: string | undefined) =>
  (src ? { [name]: `url("${src}")` } : {}) as CSSProperties;
