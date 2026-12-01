import { createContext, Fragment, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  readingAidRevealMs,
  readingAidState,
  type ReadingAid,
  type ReadingToken,
} from "@yalda/engine";
import { es as m } from "@yalda/i18n";
import type { Sentence, Word } from "@yalda/shared/content";

/** The studied language's reading aid, `lang` tag and word spacing, taken from its language pack. */
interface StudiedLanguage {
  htmlLang: string;
  readingAid: ReadingAid<ReactNode>;
  spaceBetween(previous: { surface: string }, next: { surface: string }): boolean;
}
/** Word entries by id, so the pack's aid can read a token's word (e.g. a German noun's gender). */
type WordLookup = ReadonlyMap<string, Word>;
const Words = createContext<WordLookup>(new Map());
/** Opens a word's sheet (the app's word dialog). */
const OpenWord = createContext<((word: Word) => void) | undefined>(undefined);
const Studied = createContext<StudiedLanguage | null>(null);
function useStudied(): StudiedLanguage {
  const studied = useContext(Studied);
  if (!studied) throw new Error("ReadingAidProvider is missing");
  return studied;
}

/** The `lang` tag of the studied language, for text outside `ReadingText` (options, tiles). */
export const useStudiedLang = () => useStudied().htmlLang;

/** The pack's rule for a space between two shown tokens (de/ru: between words; ja: never). */
export const useSpaceBetween = () => useStudied().spaceBetween;

/** Opens the app's word sheet (meaning, mini-sheet and examples); `undefined` outside the app. */
export const useOpenWord = () => useContext(OpenWord);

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
  words,
  openWord,
  children,
}: {
  language: StudiedLanguage;
  mastered: readonly string[];
  words: WordLookup;
  openWord?: (word: Word) => void;
  children: ReactNode;
}) {
  // Keep the set stable while the mastered list keeps the same content.
  const key = mastered.join("\n");
  const set = useMemo(() => new Set(key ? key.split("\n") : []), [key]);
  return (
    <Studied.Provider value={language}>
      <Words.Provider value={words}>
        <OpenWord.Provider value={openWord}>
          <MasteredWords.Provider value={set}>{children}</MasteredWords.Provider>
        </OpenWord.Provider>
      </Words.Provider>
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
  /** Opens the word's detail, anchored to the tapped word; a hidden aid is revealed on the first tap instead. */
  onOpen?: (anchor: HTMLElement) => void;
  /** False when the token sits inside another control (a tile, a list button). */
  interactive?: boolean;
};

export function ReadingWord({ token, showAid, onOpen, interactive = true }: WordProps) {
  const mastered = useContext(MasteredWords);
  const word = useContext(Words).get(token.lemmaId);
  const { readingAid: languageAid } = useStudied();
  const [revealed, setRevealed] = useReveal();
  const state =
    showAid === undefined
      ? readingAidState(token, { mastered, needsAid: languageAid.needsAid }, word)
      : "none";
  const hidden = state === "hidden" && !revealed;
  const node = languageAid.render(token, showAid ?? !hidden, word);
  if (!interactive) return node;
  if (onOpen)
    return (
      <button
        className={revealed ? "aid-revealed" : undefined}
        aria-label={hidden ? m.revealReading(token.surface) : undefined}
        onClick={(event) => (hidden ? setRevealed(true) : onOpen(event.currentTarget))}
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
  details = false,
  onWord,
  inline = false,
}: {
  sentence: Pick<Sentence, "tokens">;
  /** Tapping a known word opens its sheet (reading text); off in exercises so answers stay hidden. */
  details?: boolean;
  /** Replaces the sheet on a known word's tap, e.g. the story mode's word bubble. */
  onWord?: (word: Word, anchor: HTMLElement) => void;
  /** A run of text inside a paragraph (story mode) instead of a line of its own. */
  inline?: boolean;
}) {
  const { htmlLang, spaceBetween } = useStudied();
  const words = useContext(Words);
  const openWord = useContext(OpenWord);
  const open = onWord ?? (details && openWord ? (word: Word) => openWord(word) : undefined);
  const { tokens } = sentence;
  const Line = inline ? "span" : "div";
  return (
    <Line className="studied-line" lang={htmlLang}>
      {tokens.map((token, index) => {
        const word = open ? words.get(token.lemmaId) : undefined;
        return (
          <Fragment key={index}>
            {index > 0 && spaceBetween(tokens[index - 1]!, token) && " "}
            <ReadingWord token={token} onOpen={word && ((anchor) => open!(word, anchor))} />
          </Fragment>
        );
      })}
    </Line>
  );
}
