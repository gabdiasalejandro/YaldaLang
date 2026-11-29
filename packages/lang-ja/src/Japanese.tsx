import type { ReactNode } from "react";
import type { Token, WordSource } from "@yalda/shared/content";
import type { PackReadingAid } from "@yalda/shared/language-pack";
import { hasKanji, wordKanji } from "./data";

export function Furigana({
  surface,
  reading,
  show = true,
}: {
  surface: string;
  reading: string;
  show?: boolean;
}) {
  return show && hasKanji(surface) ? (
    <ruby lang="ja">
      {surface}
      <rt>{reading}</rt>
    </ruby>
  ) : (
    <span lang="ja">{surface}</span>
  );
}

/**
 * Japanese implementation of the `ReadingAid` contract: the aid is furigana,
 * and only tokens written with kanji carry it.
 */
export const japaneseReadingAid: PackReadingAid<ReactNode> = {
  needsAid: (token: Token): boolean => hasKanji(token.surface),
  render: (token: Token, aidVisible: boolean): ReactNode => (
    <Furigana surface={token.surface} reading={token.reading} show={aidVisible} />
  ),
};

/** The word's kanji mini-sheets (`word.extra.kanji`). */
export function KanjiNotes({ word }: { word: Pick<WordSource, "extra"> }) {
  const kanji = wordKanji(word);
  if (!kanji.length) return null;
  return (
    <dl className="kanji-notes">
      {kanji.map((entry) => (
        <div key={entry.symbol}>
          <dt lang="ja">{entry.symbol}</dt>
          <dd>
            <strong>{entry.meaning.es}</strong>
            <small lang="ja">{entry.reading}</small>
            <p>{entry.hint.es}</p>
          </dd>
        </div>
      ))}
    </dl>
  );
}
