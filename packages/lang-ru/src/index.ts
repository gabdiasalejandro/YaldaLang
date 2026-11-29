import type { ComponentType, ReactNode } from "react";
import type { WordSource } from "@yalda/shared/content";
import { spaceBetweenWords, type LanguagePack } from "@yalda/shared/language-pack";
import { russianNoteKinds, russianPunctuation, russianWordExtra, stressValidation } from "./data";
import { russianReadingAid } from "./Russian";

export { russianReadingAid };
export * from "./data";

/** Russian language pack (docs/arquitectura-remake.md §4). */
export const russian = {
  id: "ru",
  htmlLang: "ru",
  punctuation: russianPunctuation,
  wordExtra: russianWordExtra,
  grammarNoteKinds: russianNoteKinds,
  spaceBetween: spaceBetweenWords,
  readingAid: russianReadingAid,
  enrichment: stressValidation,
} satisfies LanguagePack<ReactNode, ComponentType<{ word: Pick<WordSource, "extra"> }>>;
