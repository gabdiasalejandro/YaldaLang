import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  readingAidRevealMs,
  readingAidState,
  type ReadingAid,
  type ReadingToken,
} from "@yalda/engine";
import { es as m } from "@yalda/i18n";
import type { Sentence, Word } from "@yalda/shared/content";

/** The studied language's reading aid and `lang` tag, taken from its language pack. */
interface StudiedLanguage {
  htmlLang: string;
  readingAid: ReadingAid<ReactNode>;
}
const Studied = createContext<StudiedLanguage | null>(null);
function useStudied(): StudiedLanguage {
  const studied = useContext(Studied);
  if (!studied) throw new Error("ReadingAidProvider is missing");
  return studied;
}

/** A vocabulary entry seen as a token of its own lemma. */
export const wordToken = (word: Pick<Word, "id" | "surface" | "reading">): ReadingToken => ({
  surface: word.surface,
  reading: word.reading,
  lemmaId: word.id,
});

const MasteredWords = createContext<ReadonlySet<string>>(new Set());

export function ReadingAidProvider({
  language,
  mastered,
  children,
}: {
  language: StudiedLanguage;
  mastered: readonly string[];
  children: ReactNode;
}) {
  // Keep the set stable while the mastered list keeps the same content.
  const key = mastered.join("\n");
  const set = useMemo(() => new Set(key ? key.split("\n") : []), [key]);
  return (
    <Studied.Provider value={language}>
      <MasteredWords.Provider value={set}>{children}</MasteredWords.Provider>
    </Studied.Provider>
  );
}

/** Temporarily reveals a hidden aid; tapping again or the timeout hides it. */
function useReveal(): [boolean, (on: boolean) => void] {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    if (!revealed) return;
    const timer = window.setTimeout(() => setRevealed(false), readingAidRevealMs);
    return () => window.clearTimeout(timer);
  }, [revealed]);
  return [revealed, setRevealed];
}

type WordProps = {
  token: ReadingToken;
  /** Omitted: follows mastery. `true` forces the aid (new word card); `false` hides it (reading quiz). */
  showAid?: boolean;
  /** Opens the word's detail; a hidden aid is revealed on the first tap instead. */
  onOpen?: () => void;
  /** False when the token sits inside another control (a tile, a list button). */
  interactive?: boolean;
};

export function ReadingWord({ token, showAid, onOpen, interactive = true }: WordProps) {
  const mastered = useContext(MasteredWords);
  const { readingAid: languageAid } = useStudied();
  const [revealed, setRevealed] = useReveal();
  const state =
    showAid === undefined
      ? readingAidState(token, { mastered, needsAid: languageAid.needsAid })
      : "none";
  const hidden = state === "hidden" && !revealed;
  const node = languageAid.render(token, showAid ?? !hidden);
  if (!interactive) return node;
  if (onOpen)
    return (
      <button
        className={revealed ? "aid-revealed" : undefined}
        aria-label={hidden ? m.revealReading(token.surface) : undefined}
        onClick={() => (hidden ? setRevealed(true) : onOpen())}
      >
        {node}
      </button>
    );
  if (state !== "hidden") return node;
  return (
    <button
      className={"aid-toggle" + (revealed ? " aid-revealed" : "")}
      aria-label={hidden ? m.revealReading(token.surface) : undefined}
      aria-pressed={revealed}
      onClick={() => setRevealed(!revealed)}
    >
      {node}
    </button>
  );
}

export function ReadingText({
  sentence,
  open,
}: {
  sentence: Pick<Sentence, "tokens">;
  /** Returns the opener of a token's detail, or nothing when the token has none. */
  open?: (token: ReadingToken) => (() => void) | undefined;
}) {
  const { htmlLang } = useStudied();
  return (
    <div className="studied-line" lang={htmlLang}>
      {sentence.tokens.map((token, index) => (
        <ReadingWord key={index} token={token} onOpen={open?.(token)} />
      ))}
    </div>
  );
}
