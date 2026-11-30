import { useEffect, useMemo, useRef, useState } from "react";
import { answerEvaluation, completeLesson, lessonCardIds, saveBookmark, type Event } from "@yalda/engine";
import { es as m } from "@yalda/i18n";
import type { Chapter, CompiledLesson, Grammar, Word } from "@yalda/shared/content";
import { ExerciseView } from "./Exercise";
import { chapterSteps, reviewPoints, type Step } from "./flow";
import { Glyph, glyphs } from "./Icon";
import { Prep } from "./Prep";
import { ReadingText } from "./ReadingText";
import { Art } from "./Art";
import { LineBox, PanelOpen, Scene } from "./Scene";
import type { StudyContent } from "./course";
import * as sfx from "./sfx";

/** Records an event and hands the new history to the app; failures surface as the storage error. */
export type RecordEvent = (write: Promise<Event[]>) => Promise<boolean>;

/** A lesson's questions with retry; finishing them records `lesson-completed` with its cards. */
export function Questions({
  lesson,
  words,
  record,
  doneTitle = m.lessonDone,
  onDone,
}: {
  lesson: CompiledLesson;
  words: ReadonlyMap<string, Word>;
  record: RecordEvent;
  doneTitle?: string;
  onDone: () => void;
}) {
  const [at, setAt] = useState(0);
  const [saved, setSaved] = useState(false);
  const cards = useMemo(() => lessonCardIds(lesson.prep), [lesson]);
  const done = at >= lesson.questions.length;
  const completing = useRef(false);
  useEffect(() => {
    if (!done || completing.current) return;
    // One earning path: the lesson's words and grammar, as the course declares them.
    completing.current = true;
    void record(completeLesson(lesson.id, cards)).then((ok) => {
      if (ok) sfx.complete();
      setSaved(ok);
      completing.current = ok;
    });
  }, [done, lesson.id, cards, record]);
  if (done)
    return (
      <section className="done">
        <div className="victory">
          <Glyph icon={glyphs.check} />
        </div>
        <h1>{doneTitle}</h1>
        <p>{m.lessonCards(cards.length)}</p>
        <button className="primary" disabled={!saved} onClick={onDone}>
          {m.nextStep}
          <Glyph icon={glyphs.arrow} />
        </button>
      </section>
    );
  const exercise = lesson.questions[at]!;
  return (
    <>
      <label className="step-label">{m.questionCount(at + 1, lesson.questions.length)}</label>
      <ExerciseView
        key={exercise.id}
        exercise={exercise}
        
        words={words}
        lines={lesson.scene.lines}
        onDone={() => setAt(at + 1)}
      />
    </>
  );
}

/** The recap narration, after the chapter's cold-open panel when it has one. */
function Opening({ chapter, storyTitle, onDone }: { chapter: Chapter; storyTitle: string; onDone: () => void }) {
  const [started, setStarted] = useState(!chapter.opening);
  if (!started && chapter.opening)
    return <PanelOpen panel={chapter.opening} title={chapter.title.es} onStart={() => setStarted(true)} />;
  return (
    <>
      <label className="step-label">{m.recapTitle(storyTitle)}</label>
      <LineBox lines={chapter.recap ?? []} background={chapter.cover} onDone={onDone} doneLabel={m.nextStep} />
    </>
  );
}

function Closing({ chapter, onDone }: { chapter: Chapter; onDone: () => void }) {
  return (
    <article className="closing">
      <label className="step-label">{m.stepNames.closing}</label>
      <h1>{m.closingTitle}</h1>
      {chapter.closing.panel && <Art src={chapter.closing.panel} alt={m.panelAlt(chapter.title.es)} className="panel-art" />}
      {chapter.closing.prose.map((paragraph, i) => (
        <section key={i} className="prose-paragraph">
          {paragraph.map((sentence, j) => (
            <ReadingText key={j} sentence={sentence} details />
          ))}
          <details className="translation">
            <summary>{m.translate}</summary>
            <p>{paragraph.map(sentence => sentence.translation.es).join(" ")}</p>
          </details>
        </section>
      ))}
      <div className="step-controls">
        <button className="primary" onClick={onDone}>
          {m.toEvaluation}
          <Glyph icon={glyphs.arrow} />
        </button>
      </div>
    </article>
  );
}

function Evaluation({
  chapter,
  words,
  record,
  onDone,
}: {
  chapter: Chapter;
  words: ReadonlyMap<string, Word>;
  record: RecordEvent;
  onDone: () => void;
}) {
  const [at, setAt] = useState(0);
  const exercise = chapter.closing.evaluation[at]!;
  return (
    <>
      <label className="step-label">{m.questionCount(at + 1, chapter.closing.evaluation.length)}</label>
      {at === 0 && <p className="hint">{m.evaluationInfo}</p>}
      <ExerciseView
        key={exercise.id}
        exercise={exercise}
        once
        words={words}
        onAnswer={(correct) => void record(answerEvaluation(chapter.id, exercise.grammarIds ?? [], correct))}
        onDone={() => (at + 1 < chapter.closing.evaluation.length ? setAt(at + 1) : onDone())}
      />
    </>
  );
}

function Summary({
  chapter,
  missed,
  grammar,
  onExit,
  onReview,
}: {
  chapter: Chapter;
  missed: readonly string[] | undefined;
  grammar: ReadonlyMap<string, Grammar>;
  onExit: () => void;
  onReview: () => void;
}) {
  const points = reviewPoints(chapter, missed, grammar);
  useEffect(() => {
    sfx.complete();
  }, []);
  return (
    <section className="done">
      <div className="victory">
        <Glyph icon={glyphs.check} />
      </div>
      <label>{chapter.title.es}</label>
      <h1>{m.summaryTitle}</h1>
      {points.length ? (
        <>
          <p>{m.reviewSoon}</p>
          <ul className="review-points">
            {points.map(point => (
              <li key={point.id}>{point.title.es}</li>
            ))}
          </ul>
        </>
      ) : (
        <p>{m.allCorrect}</p>
      )}
      <button className="primary" onClick={onExit}>
        {m.back}
        <Glyph icon={glyphs.arrow} />
      </button>
      <button className="ghost-button" onClick={onReview}>
        {m.review}
      </button>
    </section>
  );
}

const stepName = (step: Step) => m.stepNames[step.kind];

/**
 * The chapter player (direction §4, §7): recap, then per lesson preparation → scene →
 * questions, then the closing prose and its evaluation. Nothing is locked; the position is
 * bookmarked so the chapter resumes where it was left.
 */
export function ChapterPlayer({
  chapter,
  number,
  study,
  storyTitle,
  reading,
  missed,
  startStep,
  record,
  onExit,
  onReview,
}: {
  chapter: Chapter;
  number: number;
  study: StudyContent;
  storyTitle: string;
  reading: boolean;
  missed: readonly string[] | undefined;
  startStep: number;
  record: RecordEvent;
  onExit: () => void;
  onReview: () => void;
}) {
  const steps = useMemo(() => chapterSteps(chapter), [chapter]);
  const [at, setAt] = useState(startStep);
  const step = steps[at]!;
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Best effort: a lost bookmark only means starting the chapter again.
    saveBookmark(chapter.id, { step: step.kind === "summary" ? 0 : at }).catch(() => undefined);
    top.current?.scrollIntoView({ block: "start" });
  }, [at, chapter.id, step.kind]);
  const next = () => setAt(Math.min(at + 1, steps.length - 1));
  const lesson = "lesson" in step ? chapter.lessons[step.lesson]! : undefined;
  return (
    <main className={"player step-" + step.kind} ref={top}>
      <header className="player-header">
        <button className="icon" aria-label={m.back} onClick={onExit}>
          <Glyph icon={glyphs.back} />
        </button>
        <div className="player-title">
          <small>{m.chapter(number)}</small>
          <strong>{chapter.title.es}</strong>
        </div>
        <small>{lesson ? m.lessonStep(chapter.lessons.indexOf(lesson) + 1, stepName(step)) : stepName(step)}</small>
      </header>
      <progress className="stage-progress" aria-label={m.chapterProgress} max={steps.length - 1} value={at} />
      {step.kind === "recap" && chapter.recap && <Opening chapter={chapter} storyTitle={storyTitle} onDone={next} />}
      {step.kind === "prep" && lesson && (
        <Prep
          key={lesson.id}
          lesson={lesson}
          grammar={study.grammar}
          words={study.words}
          reading={reading}
          WordNotes={study.pack.WordNotes}
          onDone={next}
        />
      )}
      {step.kind === "scene" && lesson && <Scene key={lesson.id} lesson={lesson} onDone={next} />}
      {step.kind === "questions" && lesson && (
        <Questions key={lesson.id} lesson={lesson} words={study.words} record={record} onDone={next} />
      )}
      {step.kind === "closing" && <Closing chapter={chapter} onDone={next} />}
      {step.kind === "evaluation" && (
        <Evaluation chapter={chapter} words={study.words} record={record} onDone={next} />
      )}
      {step.kind === "summary" && (
        <Summary chapter={chapter} missed={missed} grammar={study.grammar} onExit={onExit} onReview={onReview} />
      )}
    </main>
  );
}
