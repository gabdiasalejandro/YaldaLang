import type { ComponentType } from "react";
import { es as m } from "@yalda/i18n";
import type { CompiledLesson, Grammar, Word, WordSource } from "@yalda/shared/content";
import { AudioButton } from "./AudioButton";
import { ExerciseView } from "./Exercise";
import { Glyph, glyphs } from "./Icon";
import { ReadingText, ReadingWord, useStudiedLang, wordToken } from "./ReadingText";

export const noteLabel = (kind: string) => m.noteKinds[kind] ?? m.note;

/** One grammar point as the preparation teaches it: explanation, pattern, notes, examples, checks. */
export function GrammarSection({ point, words }: { point: Grammar; words: ReadonlyMap<string, Word> }) {
  const htmlLang = useStudiedLang();
  return (
    <article className="grammar-point">
      <label>{m.pattern}</label>
      <h2>{point.title.es}</h2>
      <p className="pattern" lang={htmlLang}>{point.pattern}</p>
      <p className="explanation">{point.explanation.es}</p>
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
      {!!point.conceptChecks?.length && (
        <>
          <h3>{m.conceptChecks}</h3>
          {point.conceptChecks.map(check => (
            <ExerciseView key={check.id} exercise={check}  words={words} />
          ))}
        </>
      )}
    </article>
  );
}

/** The vocabulary preview: each new word with its aid, meaning, audio and the pack's notes. */
function VocabPreview({
  lesson,
  words,
  WordNotes,
}: {
  lesson: CompiledLesson;
  words: ReadonlyMap<string, Word>;
  WordNotes?: ComponentType<{ word: Pick<WordSource, "extra"> }>;
}) {
  const cards = new Set(lesson.prep.cards);
  const entries = lesson.prep.vocab.flatMap(id => words.get(id) ?? []);
  return (
    <section className="vocab">
      <h2>{m.vocabTitle}</h2>
      <ul>
        {entries.map(word => (
          <li key={word.id}>
            <div className="vocab-word">
              <ReadingWord token={wordToken(word)} showAid interactive={false} />
              {word.audio && <AudioButton src={word.audio} label={m.listenWord} />}
            </div>
            <p>{word.meaning.es}</p>
            {cards.has(word.id) && <small className="badge">{m.newCard}</small>}
            {WordNotes && cards.has(word.id) && (
              <details>
                <summary>{m.seeNotes}</summary>
                <WordNotes word={word} />
              </details>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The preparation section of a lesson (direction §4.2.1), before the scene. In reading mode the
 * chapter's grammar is already known, so it starts folded and can be skipped.
 */
export function Prep({
  lesson,
  grammar,
  words,
  reading,
  WordNotes,
  onDone,
}: {
  lesson: CompiledLesson;
  grammar: ReadonlyMap<string, Grammar>;
  words: ReadonlyMap<string, Word>;
  reading: boolean;
  WordNotes?: ComponentType<{ word: Pick<WordSource, "extra"> }>;
  onDone: () => void;
}) {
  const body = (
    <>
      {lesson.prep.grammar.flatMap(id => grammar.get(id) ?? []).map(point => (
        <GrammarSection key={point.id} point={point} words={words} />
      ))}
      <VocabPreview lesson={lesson} words={words} WordNotes={WordNotes} />
    </>
  );
  return (
    <div className="prep">
      <h1>{lesson.title.es}</h1>
      {reading ? (
        <>
          <p className="reading-badge">{m.readingModeInfo}</p>
          <details className="prep-folded">
            <summary>{m.prepFolded}</summary>
            {body}
          </details>
        </>
      ) : (
        body
      )}
      <div className="step-controls">
        <button className="primary" onClick={onDone}>
          {m.toScene}
          <Glyph icon={glyphs.arrow} />
        </button>
      </div>
    </div>
  );
}
