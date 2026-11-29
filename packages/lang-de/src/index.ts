import type { ComponentType, ReactNode } from "react";
import type { WordSource } from "@yalda/shared/content";
import { spaceBetweenWords, type LanguagePack } from "@yalda/shared/language-pack";
import { germanNoteKinds, germanPunctuation, germanWordExtra } from "./data";
import { germanReadingAid } from "./German";

export { germanReadingAid };
export * from "./data";

/** German language pack (docs/arquitectura-remake.md §4). */
export const german = {
  id: "de",
  htmlLang: "de",
  punctuation: germanPunctuation,
  wordExtra: germanWordExtra,
  grammarNoteKinds: germanNoteKinds,
  spaceBetween: spaceBetweenWords,
  readingAid: germanReadingAid,
} satisfies LanguagePack<ReactNode, ComponentType<{ word: Pick<WordSource, "extra"> }>>;
