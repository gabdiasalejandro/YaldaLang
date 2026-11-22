import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ReadingBookmark } from "@yalda/engine";
import { es as m } from "@yalda/i18n";
import { isPunctuation } from "@yalda/shared/tokens";
import type {
  BuildExercise,
  ChoiceExercise,
  Lesson,
  Sentence,
  Word,
} from "@yalda/shared/content";
import { AudioButton } from "./AudioButton";
import { lessonSteps, type Step } from "./course";
import { StoryScene } from "./Scene";
import { Glyph, glyphs } from "./Icon";
import { ReadingWord, wordToken } from "./ReadingText";
import * as sfx from "./sfx";

type Section = keyof typeof m.stages;
const registers = ["casual", "formal"] as const;

function section(step: Step): Section {
  if (step.kind !== "exercise") return step.kind === "word" ? "words" : step.kind;
  const after = step.exercise.after;
  return after.startsWith("word:") ? "words" : after === "scene" ? "scene" : (after as Section);
}

/** Stable shuffle so the same exercise always shows the same tile order. */
function tilesFor(exercise: BuildExercise, lesson: Lesson, findWord: (id: string) => Word | undefined) {
  const line = lesson.story.find((l) => l.id === exercise.lineId)!;
  // A distractor may be a word taught in an earlier lesson, outside this lesson's vocab.
  const extra = exercise.distractors.flatMap((id) => {
    const word = lesson.vocab.find((w) => w.id === id) ?? findWord(id);
    return word ? [{ surface: word.surface, reading: word.reading, lemmaId: id }] : [];
  });
  const words = line.tokens.filter((t) => !isPunctuation(t));
  const tiles = [...words, ...extra].map((token, i) => ({ token, i }));
  const score = (i: number) =>
    [...(exercise.id + i)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
  tiles.sort((a, b) => score(a.i) - score(b.i));
  if (tiles.every((t, n) => t.i === n)) tiles.push(tiles.shift()!);
  return { line, words, tiles };
}

type Props = {
  lesson: Lesson;
  number: number;
  renderSentence: (sentence: Sentence) => ReactNode;
  openWord: (word: Word) => void;
  /** Any word of the course, for distractors taught in earlier lessons. */
  findWord: (id: string) => Word | undefined;
  leave: () => void;
  finish: () => void;
  busy: boolean;
  bookmark?: ReadingBookmark;
  savePosition: (bookmark: ReadingBookmark) => void;
};

function ChoicePrompt({ exercise, lesson, findWord }: {
  exercise: ChoiceExercise; lesson: Lesson; findWord: Props["findWord"];
}) {
  const line = lesson.story.find((item) => item.id === exercise.lineId);
  if ((exercise.kind === "listening" || exercise.kind === "comprehension") && line) {
    return (
      <div className="listen-task">
        <AudioButton src={line.audio} />
        <span>{m.playLine}</span>
      </div>
    );
  }
  if (exercise.kind === "cloze" && line) {
    return (
      <div className="cloze-task">
        <div lang="ja">
          {line.tokens.map((token, i) =>
            token.lemmaId === exercise.wordId ? (
              <span key={i} className="blank" aria-label={m.blank}>
                {m.blankSymbol}
              </span>
            ) : (
              <ReadingWord key={i} token={token} />
            ),
          )}
        </div>
        <p>{line.translation.es}</p>
      </div>
    );
  }
  if (exercise.kind === "comprehension") return null;
  const word = findWord(exercise.wordId)!;
  return (
    <div className="target-word">
      {/* The reading quiz asks for the reading, so its aid never shows. */}
      <ReadingWord token={wordToken(word)} showAid={exercise.kind === "reading" ? false : undefined} />
    </div>
  );
}

export function LessonPlayer({
  lesson,
  number,
  renderSentence,
  openWord,
  findWord,
  leave,
  finish,
  busy,
  bookmark,
  savePosition,
}: Props) {
  const [steps] = useState(() => lessonSteps(lesson));
  const [index, setIndex] = useState(() =>
    bookmark && Number.isInteger(bookmark.step) && bookmark.step >= 0 && bookmark.step < steps.length
      ? bookmark.step : 0);
  const initial = useRef(bookmark);
  const [choice, setChoice] = useState<number | null>(null);
  const [built, setBuilt] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [combo, setCombo] = useState(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const step = steps[index]!;
  const last = index === steps.length - 1;
  const exercise = step.kind === "exercise" ? step.exercise : undefined;
  const choiceTask = exercise && exercise.kind !== "build" ? exercise : undefined;
  const buildTask = exercise?.kind === "build" ? exercise : undefined;
  const build = buildTask && tilesFor(buildTask, lesson, findWord);
  const buildComplete = !!build && built.length === build.words.length;
  const answered = choiceTask ? choice !== null : buildTask ? checked : true;
  const correct = choiceTask
    ? choice === choiceTask.answer
    : !!build &&
      build.words.every((t, n) => build.tiles[built[n]!]?.token.surface === t.surface);
  const incorrect = !!exercise && answered && !correct;
  const title =
    step.kind === "goal"
      ? lesson.title.es
      : step.kind === "word"
        ? m.newWord
        : step.kind === "scene"
          ? step.pages ? lesson.title.es : m.sceneTitle
          : step.kind === "grammar"
            ? step.grammar.title.es
            : step.kind === "reading"
              ? m.readFinal
              : step.exercise.prompt.es;
  useEffect(() => {
    const restore = initial.current;
    initial.current = undefined;
    const panel = restore?.step === index ? restore.panel : undefined;
    const anchor = panel && document.getElementById("comic-" + panel);
    if (anchor) anchor.scrollIntoView();
    else window.scrollTo(0, 0);
    titleRef.current?.focus({ preventScroll: true });
    if (!lesson.pages) return;
    const panels = [...document.querySelectorAll<HTMLElement>("[data-comic-anchor]")];
    const visiblePanel = () => {
      const toolbar = document.querySelector(".comic-controls");
      const offset = toolbar ? Math.min(toolbar.getBoundingClientRect().bottom, 135) : 74;
      return panels.find(element => element.getBoundingClientRect().bottom > offset)?.dataset.comicAnchor;
    };
    let lastPanel: string | undefined;
    function remember() {
      const panel = visiblePanel();
      if (panel !== lastPanel) {
        lastPanel = panel;
        savePosition({ step: index, panel });
      }
    }
    lastPanel = visiblePanel();
    savePosition({ step: index, panel: lastPanel });
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [index, lesson.pages, savePosition]);
  function reset() {
    setChoice(null);
    setBuilt([]);
    setChecked(false);
  }
  function move(next: number) {
    reset();
    setIndex(next);
  }
  function judge(right: boolean) {
    if (right) sfx.correct(combo);
    else sfx.wrong();
    setCombo(right ? combo + 1 : 0);
  }
  function primary() {
    if (buildTask && !checked) {
      judge(correct);
      return setChecked(true);
    }
    if (incorrect) return reset();
    if (last) finish();
    else move(index + 1);
  }
  return (
    <main className={"player guided" + (lesson.pages ? " comic-player" : "")}>
      <header className="player-header">
        <button className="icon" aria-label={m.back} disabled={busy} onClick={leave}>
          <Glyph icon={glyphs.close} />
        </button>
        <strong>{lesson.pages ? m.session(number) : m.lesson(number)}</strong>
        <small>{m.step(index + 1, steps.length)}</small>
      </header>
      <progress
        aria-label={m.lessonProgress}
        className="stage-progress"
        max={steps.length}
        value={index + 1}
      />
      <article className="guided-step" key={index}>
        <label className="step-label">{m.stages[section(step)]}</label>
        <h1 ref={titleRef} tabIndex={-1}>
          {title}
        </h1>
        {step.kind === "goal" && (
          <>
            <p className="goal panel">{lesson.goal.es}</p>
            <p className="scene-intro">{lesson.intro.es}</p>
            {lesson.kind === "episode" || !lesson.cards.length ? (
              <p className="coach">{m.episodeInfo}</p>
            ) : (
              <>
                <h2 className="preview-title">{m.words(lesson.cards.length)}</h2>
                <ul className="word-preview" lang="ja">
                  {lesson.cards.map((id) => (
                    <li key={id}>{lesson.vocab.find((w) => w.id === id)!.surface}</li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        {step.kind === "word" && (
          <section className="word-card panel">
            <div className="word-face">
              {/* A brand-new word always shows its reading on its own card. */}
              <ReadingWord token={wordToken(step.word)} showAid interactive={false} />
              {step.word.audio && <AudioButton src={step.word.audio} autoPlay label={m.listenWord} />}
            </div>
            <p className="word-reading" lang="ja">
              {step.word.reading}
            </p>
            <p className="word-meaning">{step.word.meaning.es}</p>
            {!!step.word.kanji.length && (
              <button className="kanji-link" onClick={() => openWord(step.word)}>
                {m.kanjiNotes}
              </button>
            )}
          </section>
        )}
        {step.kind === "scene" && <StoryScene lesson={lesson} pages={step.pages} renderSentence={renderSentence} openWord={openWord} />}
        {step.kind === "grammar" && (
          <>
            <p className="pattern" lang="ja">
              {step.grammar.pattern}
            </p>
            {registers.map((register, n) => (
              <section key={register} className="panel model-line">
                <h2>{m[register]}</h2>
                <p className="coach">{step.grammar[register].es}</p>
                {renderSentence(step.grammar.examples[n]!)}
                <p>{step.grammar.examples[n]!.translation.es}</p>
              </section>
            ))}
            {step.grammar.anime && (
              <aside className="panel anime-note">
                <h2>{m.animeNote}</h2>
                <p>{step.grammar.anime.es}</p>
              </aside>
            )}
          </>
        )}
        {choiceTask && (
          <>
            {(choiceTask.kind !== "comprehension" || choiceTask.lineId) && (
              <div className="task-prompt">
                <ChoicePrompt exercise={choiceTask} lesson={lesson} findWord={findWord} />
              </div>
            )}
            <div className="choices">
              {choiceTask.options.map((option, i) => (
                <button
                  key={i}
                  disabled={choice !== null}
                  className={choice === i ? (correct ? "right" : "wrong") : ""}
                  onClick={() => {
                    judge(i === choiceTask.answer);
                    setChoice(i);
                  }}
                >
                  {option.es}
                  {choice === i && <Glyph icon={correct ? glyphs.check : glyphs.close} />}
                </button>
              ))}
            </div>
          </>
        )}
        {build && (
          <>
            <div className="task-prompt build-task">
              <p>{build.line.translation.es}</p>
              <div className={"build-answer" + (checked ? (correct ? " right" : " wrong") : "")} lang="ja">
                {built.map((tile, n) => (
                  <button
                    key={n}
                    className="tile"
                    disabled={checked}
                    aria-label={m.removeTile(build.tiles[tile]!.token.surface)}
                    onClick={() => {
                      sfx.tap();
                      setBuilt(built.filter((_, k) => k !== n));
                    }}
                  >
                    {build.tiles[tile]!.token.surface}
                  </button>
                ))}
              </div>
            </div>
            <p className="coach">{m.buildHint}</p>
            <div className="tiles" lang="ja">
              {build.tiles.map(({ token }, tile) => (
                <button
                  key={tile}
                  className="tile"
                  disabled={checked || built.includes(tile)}
                  onClick={() => {
                    sfx.tap();
                    setBuilt([...built, tile]);
                  }}
                >
                  <ReadingWord token={token} interactive={false} />
                </button>
              ))}
            </div>
          </>
        )}
        {exercise && answered && (
          <div role="status" className={correct ? "response positive" : "response recover"}>
            <strong>{correct ? m.correct : m.tryAgain}</strong>
            {correct && combo > 1 && (
              <span className="combo-badge">
                <Glyph icon={glyphs.flame} />
                {m.combo(combo)}
              </span>
            )}
            <p>{exercise.feedback.es}</p>
          </div>
        )}
        {step.kind === "reading" && (
          <>
            <p className="coach">{m.readTip}</p>
            <section className="panel final-reading">
              {lesson.reading.map((sentence, i) => (
                <div key={i}>
                  {renderSentence(sentence)}
                  <details>
                    <summary>{m.translate}</summary>
                    <p>{sentence.translation.es}</p>
                  </details>
                </div>
              ))}
            </section>
          </>
        )}
      </article>
      <footer className="step-controls">
        {index > 0 && (
          <button
            className="icon"
            aria-label={m.previous}
            disabled={busy}
            onClick={() => move(index - 1)}
          >
            <Glyph icon={glyphs.back} />
          </button>
        )}
        <button
          className="primary"
          disabled={
            busy || (!!choiceTask && choice === null) || (!!buildTask && !checked && !buildComplete)
          }
          onClick={primary}
        >
          {buildTask && !checked
            ? m.check
            : incorrect
              ? m.retryChoice
              : last
                ? lesson.pages ? m.finishSession : m.finish
                : m.nextStep}
          <Glyph icon={last && !incorrect ? glyphs.check : glyphs.arrow} />
        </button>
      </footer>
    </main>
  );
}
