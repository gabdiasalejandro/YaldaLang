import { useRef, useState } from "react";
import { drillRating, isFormsCard, isGrammarCard, pickDrill, pickFormExample, reviewCard, type Rating } from "@yalda/engine";
import { es as m } from "@yalda/i18n";
import type { Exercise, FormRule, Grammar, Word } from "@yalda/shared/content";
import { AudioButton } from "./AudioButton";
import type { RecordEvent } from "./ChapterPlayer";
import type { StudyContent } from "./course";
import { ExerciseView } from "./Exercise";
import { GrammarSection } from "./Prep";
import { GrammarExplanation } from "./GrammarExplanation";
import { ReadingText, ReadingWord, useStudiedLang, wordToken } from "./ReadingText";

export interface ReviewContext {
  /** Unlocked word cards and due word cards, so drills use words already earned (§5.4). */
  earned: ReadonlySet<string>;
  due: ReadonlySet<string>;
  /** Reviews so far of each card: drills rotate as a card comes back. */
  reps: (cardId: string) => number;
}

function WordCard({ word, onRate, busy }: { word: Word; onRate: (rating: Rating) => void; busy: boolean }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <>
      <label>{m.cards}</label>
      <h1>{m.reviewPrompt}</h1>
      <section className="paper">
        {/* The aid and the audio stay hidden until the reveal, so recall comes first. */}
        {revealed && word.audio && <AudioButton key={word.id} src={word.audio} autoPlay label={m.listenWord} />}
        <button className="card-word" onClick={() => setRevealed(true)}>
          <ReadingWord token={wordToken(word)} showAid={revealed} interactive={false} />
        </button>
        {revealed && (
          <>
            <h2>{word.meaning.es}</h2>
            {word.examples.map((example, i) => (
              <div key={i}>
                <ReadingText sentence={example} details />
                <small>{example.translation.es}</small>
              </div>
            ))}
          </>
        )}
      </section>
      {revealed ? (
        <>
          <h3>{m.rate}</h3>
          <div className="ratings">
            {m.ratings.map((rating, i) => (
              <button key={rating} disabled={busy} onClick={() => onRate((i + 1) as Rating)}>
                {rating}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button className="primary" onClick={() => setRevealed(true)}>
          {m.reveal}
        </button>
      )}
    </>
  );
}

/**
 * A grammar card shows a drill that prefers earned and due words; the answer rates the card
 * automatically (Good or Again). A point without drills falls back to a self-rated card.
 */
function GrammarCard({
  point,
  study,
  context,
  onRecord,
  onNext,
  onRate,
  busy,
}: {
  point: Grammar;
  study: StudyContent;
  context: ReviewContext;
  onRecord: (rating: Rating) => Promise<boolean>;
  onNext: (rating: Rating) => void;
  onRate: (rating: Rating) => void;
  busy: boolean;
}) {
  const [drill] = useState(() =>
    pickDrill(point, { earned: context.earned, due: context.due, cardWords: study.cardWords, seed: context.reps(point.id) }));
  const answered = useRef<{ rating: Rating; saved: Promise<boolean> }>(undefined);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [revealed, setRevealed] = useState(false);
  return (
    <>
      <label>{m.grammarCard}</label>
      <h1>{point.title.es}</h1>
      {drill ? (
        <>
          <ExerciseView
            exercise={drill}
            once
            words={study.words}
            onAnswer={(correct) => {
              const value = drillRating(correct);
              answered.current = { rating: value, saved: onRecord(value) };
              setHasAnswered(true);
            }}
            onDone={() => {
              const done = answered.current;
              void done?.saved.then(ok => ok && onNext(done.rating));
            }}
          />
          {hasAnswered && (
            <details className="grammar-consult">
              <summary>{m.consultGrammar}</summary>
              <GrammarSection point={point} />
            </details>
          )}
        </>
      ) : revealed ? (
        <>
          <GrammarSection point={point} />
          <div className="ratings">
            {m.ratings.map((label, i) => (
              <button key={label} disabled={busy} onClick={() => onRate((i + 1) as Rating)}>
                {label}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="pattern">{point.pattern}</p>
          <button className="primary" onClick={() => setRevealed(true)}>
            {m.reveal}
          </button>
        </>
      )}
    </>
  );
}

/** A forms example as a cloze exercise: the gap is the target form, the options its siblings. */
function formExercise(rule: FormRule, reps: number): { exercise: Exercise; base: string } | undefined {
  const example = pickFormExample(rule, reps);
  if (!example) return undefined;
  const exercise: Exercise = {
    id: `${rule.id}#${rule.examples.indexOf(example)}`,
    kind: "cloze",
    prompt: { es: m.formsPrompt },
    feedback: { es: m.formsFeedback(rule.pattern) },
    sentence: example.sentence,
    blank: example.blank,
    options: example.options,
    answer: example.answer,
  };
  return { exercise, base: example.base };
}

/**
 * A forms card: choose the form in context, rated automatically like a grammar drill (Good or
 * Again). After answering, the rule's explanation can be consulted without another review.
 */
function FormsCard({
  rule,
  study,
  context,
  onRecord,
  onNext,
}: {
  rule: FormRule;
  study: StudyContent;
  context: ReviewContext;
  onRecord: (rating: Rating) => Promise<boolean>;
  onNext: (rating: Rating) => void;
}) {
  const htmlLang = useStudiedLang();
  const [picked] = useState(() => formExercise(rule, context.reps(rule.id)));
  const answered = useRef<{ rating: Rating; saved: Promise<boolean> }>(undefined);
  const [hasAnswered, setHasAnswered] = useState(false);
  return (
    <>
      <label>{m.formsCard}</label>
      <h1>{rule.title.es}</h1>
      {picked && (
        <>
          <p className="forms-base">
            <small>{m.formsBase}</small>
            <strong lang={htmlLang}>{picked.base}</strong>
          </p>
          <ExerciseView
            exercise={picked.exercise}
            once
            words={study.words}
            onAnswer={(correct) => {
              const value = drillRating(correct);
              answered.current = { rating: value, saved: onRecord(value) };
              setHasAnswered(true);
            }}
            onDone={() => {
              const done = answered.current;
              void done?.saved.then(ok => ok && onNext(done.rating));
            }}
          />
        </>
      )}
      {hasAnswered && (
        <details className="grammar-consult">
          <summary>{m.consultForms}</summary>
          <article className="grammar-point">
            <label>{m.pattern}</label>
            <h2>{rule.title.es}</h2>
            <p className="pattern" lang={htmlLang}>{rule.pattern}</p>
            {rule.explanationBlocks.map((block, i) => <GrammarExplanation key={i} block={block} />)}
          </article>
        </details>
      )}
    </>
  );
}

/** One review round over word, grammar and forms cards; a forgotten card comes back at the end. */
export function Review({
  initial,
  study,
  context,
  record,
  onFinish,
}: {
  initial: readonly string[];
  study: StudyContent;
  context: ReviewContext;
  record: RecordEvent;
  onFinish: (reviewed: number) => void;
}) {
  const [queue, setQueue] = useState(initial);
  const [index, setIndex] = useState(0);
  const [combo, setCombo] = useState(0);
  const [busy, setBusy] = useState(false);
  const id = queue[index]!;
  async function store(rating: Rating) {
    if (busy) return false;
    setBusy(true);
    const ok = await record(reviewCard(id, rating));
    setBusy(false);
    return ok;
  }
  function advance(rating: Rating) {
    setCombo(rating > 1 ? combo + 1 : 0);
    const next = rating === 1 ? [...queue, id] : queue;
    setQueue(next);
    if (index + 1 < next.length) setIndex(index + 1);
    else onFinish(next.length);
  }
  const word = study.words.get(id);
  const point = isGrammarCard(id) ? study.grammar.get(id) : undefined;
  const rule = isFormsCard(id) ? study.forms.get(id) : undefined;
  return (
    <>
      <small className="review-step">{m.step(index + 1, queue.length)}</small>
      {rule ? (
        <FormsCard key={`${id}-${index}`} rule={rule} study={study} context={context} onRecord={store} onNext={advance} />
      ) : point ? (
        <GrammarCard
          key={`${id}-${index}`}
          point={point}
          study={study}
          context={context}
          busy={busy}
          onRecord={store}
          onNext={advance}
          onRate={(rating) => void store(rating).then(ok => ok && advance(rating))}
        />
      ) : word ? (
        <WordCard
          key={`${id}-${index}`}
          word={word}
          busy={busy}
          onRate={(rating) => void store(rating).then(ok => ok && advance(rating))}
        />
      ) : null}
      {combo > 1 && <p className="combo">{m.combo(combo)}</p>}
    </>
  );
}
