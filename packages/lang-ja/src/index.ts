import type { ComponentType, ReactNode } from "react";
import type { WordSource } from "@yalda/shared/content";
import type { LanguagePack } from "@yalda/shared/language-pack";
import { japaneseNoteKinds, japanesePunctuation, japaneseWordExtra, kanjiEnrichment } from "./data";
import { Furigana, KanjiNotes, japaneseReadingAid } from "./Japanese";

export { Furigana, KanjiNotes, japaneseReadingAid };
export * from "./data";

/** Japanese language pack (docs/arquitectura-remake.md §4). */
export const japanese = {
  id: "ja",
  htmlLang: "ja",
  punctuation: japanesePunctuation,
  wordExtra: japaneseWordExtra,
  grammarNoteKinds: japaneseNoteKinds,
  readingAid: japaneseReadingAid,
  WordNotes: KanjiNotes,
  enrichment: kanjiEnrichment,
} satisfies LanguagePack<ReactNode, ComponentType<{ word: Pick<WordSource, "extra"> }>>;
