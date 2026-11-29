import type { CSSProperties } from "react";
import { languagePack } from "@yalda/shared/languages";
import type { Chapter, CompiledLanguage, StoryIndex, Word } from "@yalda/shared/content";
import type { LegacyInventory } from "@yalda/engine";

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
export const stories = Object.values(storyFiles)[0] ?? [];
export const chaptersOf = (story: string, language: string): Chapter[] =>
  chapterFiles[`../../../generated/stories/${story}/${language}/chapters.json`] ?? [];

/** Study selection; later a settings screen picks among `stories` (§7). */
export interface Selection { language: string; story: string }
export const defaultSelection: Selection = { language: "ja", story: "tokyo" };

export function studyContent({ language, story }: Selection) {
  const compiled = languages.get(language);
  if (!compiled) throw new Error(`Missing compiled language: ${language}`);
  const chapters = chaptersOf(story, language);
  const words = new Map<string, Word>(compiled.words.map(word => [word.id, word]));
  // Story appearances add to a word's mastery once its lesson is completed.
  const course = chapters.flatMap(chapter => chapter.lessons.map(lesson => {
    const exposures: Record<string, number> = {};
    for (const line of lesson.scene.lines) {
      if (!("tokens" in line)) continue;
      for (const token of line.tokens) exposures[token.lemmaId] = (exposures[token.lemmaId] ?? 0) + 1;
    }
    return { id: lesson.id, cards: lesson.prep.cards, exposures };
  }));
  return {
    pack: languagePack(language),
    language: compiled,
    chapters,
    words,
    course,
    legacy: inventories.get(language),
    grammarCards: compiled.grammar.map(point => point.id),
  };
}

export const imageVar = (name: string, src: string | undefined) =>
  (src ? { [name]: `url("${src}")` } : {}) as CSSProperties;
