import { useMemo, useRef, useState, type ComponentType } from "react";
import { es as m } from "@yalda/i18n";
import type { CompiledLesson, Grammar, Word, WordSource } from "@yalda/shared/content";
import { prepCards, type PrepCard } from "./flow";
import { AudioButton } from "./AudioButton";
import { ExerciseView } from "./Exercise";
import { Glyph, glyphs } from "./Icon";
import { GrammarExplanation } from "./GrammarExplanation";
import { ReadingText, ReadingWord, useStudiedLang, wordToken } from "./ReadingText";

export const noteLabel = (kind: string) => m.noteKinds[kind] ?? m.note;

/** Read-only reference: consulting a point never introduces another exercise or review event. */
export function GrammarSection({ point }: { point: Grammar }) {
  const htmlLang = useStudiedLang();
  return (
    <article className="grammar-point">
      <label>{m.pattern}</label>
      <h2>{point.title.es}</h2>
      <p className="pattern" lang={htmlLang}>{point.pattern}</p>
      {point.explanationBlocks
        ? point.explanationBlocks.map((block, i) => <GrammarExplanation key={i} block={block} />)
        : <p className="explanation">{point.explanation.es}</p>}
      {point.notes?.map((note, i) => (
        <aside key={i} className={"note note-" + note.kind}>
          <strong>{noteLabel(note.kind)}</strong>
          <p>{note.text.es}</p>
        </aside>
      ))}
      <h3>{m.examples}</h3>
      {point.examples.map((example, i) => (
        <div key={i} className="example">
          <ReadingText sentence={example} details />
          <small>{example.translation.es}</small>
        </div>
      ))}
    </article>
  );
}

/** One preparation card: a new word, or one small piece of a grammar point. */
function PrepCardView({
  card,
  words,
  WordNotes,
}: {
  card: PrepCard;
  words: ReadonlyMap<string, Word>;
  WordNotes?: ComponentType<{ word: Pick<WordSource, "extra"> }>;
}) {
  const htmlLang = useStudiedLang();
  if (card.kind === "word") {
    const { word } = card;
    const example = word.examples[0];
    return (
      <article className="prep-card word-card">
        <label>{m.newWord}</label>
        <div className="vocab-word">
          <ReadingWord token={wordToken(word)} showAid interactive={false} />
          {word.audio && <AudioButton src={word.audio} autoPlay label={m.listenWord} />}
        </div>
        <p className="meaning">{word.meaning.es}</p>
        {card.card && <small className="badge">{m.newCard}</small>}
        {WordNotes && card.card && <WordNotes word={word} />}
        {example && (
          <div className="example">
            <h3>{m.example}</h3>
            <ReadingText sentence={example} />
            <small>{example.translation.es}</small>
          </div>
        )}
      </article>
    );
  }
  const { point } = card;
  if (card.kind === "pattern")
    return (
      <article className="prep-card grammar-point">
        <label>{m.pattern}</label>
        <h2>{point.title.es}</h2>
        <p className="pattern" lang={htmlLang}>{point.pattern}</p>
        {!point.explanationBlocks && <p className="explanation">{point.explanation.es}</p>}
      </article>
    );
  if (card.kind === "explanation")
    return (
      <article className="prep-card grammar-point">
        <label>{m.explanation}</label>
        <h2>{point.title.es}</h2>
        <GrammarExplanation block={card.block} />
      </article>
    );
  if (card.kind === "notes")
    return (
      <article className="prep-card grammar-point">
        <label>{m.notes}</label>
        <h2>{point.title.es}</h2>
        {point.notes?.map((note, i) => (
          <aside key={i} className={"note note-" + note.kind}>
            <strong>{noteLabel(note.kind)}</strong>
            <p>{note.text.es}</p>
          </aside>
        ))}
      </article>
    );
  if (card.kind === "examples")
    return (
      <article className="prep-card grammar-point">
        <label>{m.examples}</label>
        <h2>{point.title.es}</h2>
        {point.examples.map((example, i) => (
          <div key={i} className="example">
            <ReadingText sentence={example} details />
            <small>{example.translation.es}</small>
          </div>
        ))}
      </article>
    );
  return (
    <article className="prep-card grammar-point">
      <label>{m.conceptChecks}</label>
      <ExerciseView exercise={card.check} words={words} />
    </article>
  );
}

/** Horizontal swipe distance (px) that turns the card. */
const swipeDistance = 50;

/**
 * The preparation as cards to pass one by one (Busuu style): progress dots, back and next, one
 * tap or a swipe to advance. The last card leads to the scene. Nothing blocks: a concept check
 * can be left unanswered.
 */
function PrepDeck({
  cards,
  words,
  WordNotes,
  doneLabel,
  onDone,
}: {
  cards: readonly PrepCard[];
  words: ReadonlyMap<string, Word>;
  WordNotes?: ComponentType<{ word: Pick<WordSource, "extra"> }>;
  doneLabel: string;
  onDone: () => void;
}) {
  const [at, setAt] = useState(0);
  const start = useRef<{ x: number; y: number }>(undefined);
  const card = cards[at];
  const last = at >= cards.length - 1;
  const next = () => (last ? onDone() : setAt(at + 1));
  const back = () => setAt(Math.max(0, at - 1));
  return (
    <section
      className="prep-deck"
      aria-label={m.prepCards}
      onPointerDown={event => (start.current = { x: event.clientX, y: event.clientY })}
      onPointerUp={event => {
        const from = start.current;
        start.current = undefined;
        if (!from) return;
        const dx = event.clientX - from.x;
        if (Math.abs(dx) < swipeDistance || Math.abs(dx) < Math.abs(event.clientY - from.y)) return;
        if (dx < 0 && !last) setAt(at + 1);
        if (dx > 0) back();
      }}
    >
      {!!cards.length && (
        <ol className="prep-dots" aria-label={m.prepCardCount(at + 1, cards.length)}>
          {cards.map((_, i) => (
            <li key={i} className={i === at ? "current" : i < at ? "seen" : undefined} aria-current={i === at ? "step" : undefined} />
          ))}
        </ol>
      )}
      {card && <PrepCardView key={at} card={card} words={words} WordNotes={WordNotes} />}
      <div className="prep-nav">
        <button className="ghost-button" disabled={at === 0} aria-label={m.previousCard} onClick={back}>
          <Glyph icon={glyphs.back} />
        </button>
        <button className="primary" onClick={next}>
          {last ? doneLabel : m.nextCard}
          <Glyph icon={glyphs.arrow} />
        </button>
      </div>
    </section>
  );
}

/**
 * The preparation section of a lesson (§4), before the scene: first the new words, then the
 * grammar, as cards. In reading mode the chapter's grammar is already known, so the cards start
 * folded and the scene is one tap away.
 */
export function Prep({
  lesson,
  grammar,
  words,
  reading,
  WordNotes,
  doneLabel = m.toScene,
  onDone,
}: {
  lesson: CompiledLesson;
  grammar: ReadonlyMap<string, Grammar>;
  words: ReadonlyMap<string, Word>;
  reading: boolean;
  WordNotes?: ComponentType<{ word: Pick<WordSource, "extra"> }>;
  /** The last card's button; a lore story goes on to its reading instead of a scene. */
  doneLabel?: string;
  onDone: () => void;
}) {
  const cards = useMemo(() => prepCards(lesson, words, grammar), [lesson, words, grammar]);
  const deck = <PrepDeck cards={cards} words={words} WordNotes={WordNotes} doneLabel={doneLabel} onDone={onDone} />;
  return (
    <div className="prep">
      <h1>{lesson.title.es}</h1>
      {reading ? (
        <>
          <p className="reading-badge">{m.readingModeInfo}</p>
          <div className="step-controls">
            <button className="primary" onClick={onDone}>
              {doneLabel}
              <Glyph icon={glyphs.arrow} />
            </button>
          </div>
          <details className="prep-folded">
            <summary>{m.prepFolded}</summary>
            {deck}
          </details>
        </>
      ) : (
        deck
      )}
    </div>
  );
}
