import type { ReactNode } from "react";
import type { Word } from "@yalda/shared/content";

type Token = { surface: string; reading: string; lemmaId: string };

const kanji = /\p{Script=Han}/u;

export function Furigana({
  surface,
  reading,
  show = true,
}: {
  surface: string;
  reading: string;
  show?: boolean;
}) {
  return show && kanji.test(surface) ? (
    <ruby lang="ja">
      {surface}
      <rt>{reading}</rt>
    </ruby>
  ) : (
    <span lang="ja">{surface}</span>
  );
}

/**
 * Japanese implementation of the engine's `ReadingAid` contract: the aid is furigana,
 * and only tokens written with kanji carry it.
 */
export const japaneseReadingAid = {
  needsAid: (token: Token): boolean => kanji.test(token.surface),
  render: (token: Token, aidVisible: boolean): ReactNode => (
    <Furigana surface={token.surface} reading={token.reading} show={aidVisible} />
  ),
};

export function KanjiNotes({ word }: { word: Word }) {
  return (
    <dl className="kanji-notes">
      {word.kanji.map((kanji) => (
        <div key={kanji.symbol}>
          <dt lang="ja">{kanji.symbol}</dt>
          <dd>
            <strong>{kanji.meaning.es}</strong>
            <small lang="ja">{kanji.reading}</small>
            <p>{kanji.hint.es}</p>
          </dd>
        </div>
      ))}
    </dl>
  );
}
