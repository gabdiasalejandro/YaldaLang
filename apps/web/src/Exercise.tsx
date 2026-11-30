import { Fragment, useMemo, useState } from "react";
import { es as m } from "@yalda/i18n";
import type { CompiledLine, Exercise, Word } from "@yalda/shared/content";
import { buildTiles, exerciseTarget, isCorrect, quotedLine, type Answer } from "./flow";
import { Glyph, glyphs } from "./Icon";
import { ReadingText, ReadingWord, useSpaceBetween, useStudiedLang } from "./ReadingText";
import * as sfx from "./sfx";

type Status = "open" | "right" | "wrong";

/**
 * One exercise (choice, cloze or build) with immediate feedback. By default a wrong answer
 * is tried again (scene questions, concept checks); with `once` the first answer counts and
 * the correct one is shown (evaluation, drills, diagnostic). Nothing ever blocks: wrong answers
 * still lead on.
 */
export function ExerciseView({
  exercise,
  once = false,
  words,
  lines = [],
  onAnswer,
  onDone,
}: {
  exercise: Exercise;
  /** The first answer counts and the right one is shown; otherwise a wrong answer is retried. */
  once?: boolean;
  words: ReadonlyMap<string, Word>;
  /** Scene lines a choice question may quote. */
  lines?: readonly CompiledLine[];
  /** Called once, with the first answer's result. */
  onAnswer?: (correct: boolean) => void;
  /** Shows a continue button once answered (or answered right, in retry mode). */
  onDone?: (firstCorrect: boolean) => void;
}) {
  const htmlLang = useStudiedLang();
  const spaceBetween = useSpaceBetween();
  const tiles = useMemo(() => (exercise.kind === "build" ? buildTiles(exercise, words) : []), [exercise, words]);
  const [answer, setAnswer] = useState<Answer>();
  const [built, setBuilt] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("open");
  const [first, setFirst] = useState<boolean>();
  const quoted = quotedLine(exercise, lines);
  const target = exerciseTarget(exercise);
  const settled = status === "right" || (status === "wrong" && once);

  function submit(value: Answer) {
    if (status !== "open") return;
    const correct = isCorrect(exercise, value, tiles);
    setAnswer(value);
    setStatus(correct ? "right" : "wrong");
    if (correct) sfx.correct();
    else sfx.wrong();
    if (first === undefined) {
      setFirst(correct);
      onAnswer?.(correct);
    }
  }
  function retry() {
    setStatus("open");
    setAnswer(undefined);
    setBuilt([]);
  }
  const optionClass = (index: number) => {
    if (status === "open") return undefined;
    if (index === answer && status === "right") return "right";
    if (index === answer) return "wrong";
    if (once && "answer" in exercise && index === exercise.answer) return "right";
    return undefined;
  };
  const answerNode =
    exercise.kind === "choice" ? (
      <p>{m.correctAnswer(exercise.options[exercise.answer]?.es ?? "")}</p>
    ) : exercise.kind === "cloze" ? (
      <p>
        {m.correctAnswer("")}
        <span lang={htmlLang}>{exercise.options[exercise.answer]}</span>
      </p>
    ) : (
      <ReadingText sentence={exercise.sentence} />
    );

  return (
    <section className="exercise" data-exercise={exercise.id} data-status={status}>
      <h2 className="exercise-prompt">{exercise.prompt.es}</h2>
      {target && <p className="exercise-target">{target}</p>}
      {quoted && (
        <blockquote className="quote">
          <small>{quoted.speakerName}</small>
          {"tokens" in quoted ? <ReadingText sentence={quoted} /> : <p>{quoted.text.es}</p>}
        </blockquote>
      )}
      {exercise.kind === "choice" && exercise.sentence && (
        <div className="quote">
          <ReadingText sentence={exercise.sentence} />
        </div>
      )}
      {exercise.kind === "cloze" && (
        <div className="quote cloze" lang={htmlLang}>
          {exercise.sentence.tokens.map((token, index, tokens) => (
            <Fragment key={index}>
              {/* The blank stands for its token, so it is spaced like the word it hides. */}
              {index > 0 && spaceBetween(tokens[index - 1]!, token) && " "}
              {index === exercise.blank ? (
                <span className="blank" aria-label={m.blank}>
                  {typeof answer === "number" ? exercise.options[answer] : m.blankSymbol}
                </span>
              ) : (
                <ReadingWord token={token} />
              )}
            </Fragment>
          ))}
        </div>
      )}
      {exercise.kind === "build" ? (
        <>
          <p className="hint">{m.buildHint}</p>
          <div className={"build-answer " + (status === "open" ? "" : status)} lang={htmlLang}>
            {built.map((id) => (
              <button
                key={id}
                className="tile"
                disabled={status !== "open"}
                aria-label={m.removeTile(tiles.find(tile => tile.id === id)!.surface)}
                onClick={() => setBuilt(built.filter(other => other !== id))}
              >
                {tiles.find(tile => tile.id === id)!.surface}
              </button>
            ))}
          </div>
          <div className="tiles" lang={htmlLang}>
            {tiles.map((tile) => (
              <button
                key={tile.id}
                className="tile"
                disabled={status !== "open" || built.includes(tile.id)}
                onClick={() => {
                  sfx.tap();
                  setBuilt([...built, tile.id]);
                }}
              >
                {tile.surface}
              </button>
            ))}
          </div>
          {status === "open" && (
            <button className="primary" disabled={!built.length} onClick={() => submit(built)}>
              {m.check}
            </button>
          )}
        </>
      ) : (
        <div className="choices">
          {exercise.options.map((option, index) => (
            <button
              key={index}
              className={optionClass(index)}
              lang={typeof option === "string" ? htmlLang : undefined}
              disabled={status !== "open"}
              onClick={() => submit(index)}
            >
              {typeof option === "string" ? option : option.es}
            </button>
          ))}
        </div>
      )}
      {status !== "open" && (
        <div className={"feedback " + status} role="status">
          <strong>{status === "right" ? m.correct : once ? m.notQuite : m.tryAgain}</strong>
          <p>{exercise.feedback.es}</p>
          {status === "wrong" && once && answerNode}
          {status === "wrong" && !once && (
            <button className="ghost-button" onClick={retry}>
              {m.retryChoice}
            </button>
          )}
          {settled && onDone && (
            <button className="primary" onClick={() => onDone(first ?? false)}>
              {m.nextStep}
              <Glyph icon={glyphs.arrow} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
