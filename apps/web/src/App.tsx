import { useCallback, useEffect, useRef, useState } from "react";
import {
  completeLesson,
  deriveProgress,
  loadEvents,
  loadBookmark,
  saveBookmark,
  type ReadingBookmark,
  reviewCard,
} from "@yalda/engine";
import { es as m } from "@yalda/i18n";
import { KanjiNotes } from "@yalda/lang-ja";
import type { Arc, Lesson, Sentence, Word } from "@yalda/shared/content";
import source from "../../../generated/lessons.json";
import arcSource from "../../../generated/arcs.json";
import legacy from "../../../generated/legacy-deck.json";
import deferredCardSource from "../../../content/ja/pilot-deferred-cards.json";
import { AudioButton } from "./AudioButton";
import { arcPath, isEpisode } from "./course";
import { imageVar } from "./Scene";
import { Glyph, glyphs } from "./Icon";
import { LessonPlayer } from "./LessonPlayer";
import { City } from "./City";
import { ReadingAidProvider, ReadingText, ReadingWord, wordToken } from "./ReadingText";
import * as sfx from "./sfx";
import "./styles.css";

const lessons = source as Lesson[];
const arcs = arcSource as Arc[];
const lookup = new Map<string, Word>(legacy.words.map(word => [word.id, word]));
for (const word of lessons.flatMap(lesson => lesson.vocab)) {
  lookup.set(word.id, { ...word, audio: word.audio ?? lookup.get(word.id)?.audio });
}
const deferredCards = new Map<string, readonly string[]>(Object.entries(deferredCardSource));
const legacyCards = new Map<string, readonly string[]>(legacy.lessons.map(lesson => [lesson.id, lesson.cards]));
// Only words with a card enter the deck; function words and names do not.
// Story appearances add to a word's mastery once its session is completed.
const course = lessons.map((l) => {
  const exposures: Record<string, number> = {};
  for (const token of l.story.flatMap(line => line.tokens)) {
    exposures[token.lemmaId] = (exposures[token.lemmaId] ?? 0) + 1;
  }
  return { id: l.id, cards: l.cards, exposures };
});
type Screen = "home" | "deck" | "lesson" | "review" | "done";
type Rating = 1 | 2 | 3 | 4;
const mainPages = ["home", "deck"] as const;
/** Cards per extra-practice round once nothing is due. */
const practiceRound = 10;

function WordDetail({ word, close }: { word: Word; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={m.word}
      onCancel={close}
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
    >
      <div className="row">
        <label>{m.word}</label>
        <button className="icon" aria-label={m.close} onClick={close}>
          <Glyph icon={glyphs.close} />
        </button>
      </div>
      <h2>
        <ReadingWord token={wordToken(word)} showAid interactive={false} />
      </h2>
      <p>{word.meaning.es}</p>
      {word.audio && <AudioButton src={word.audio} label={m.listenWord} />}
      <KanjiNotes word={word} />
      {word.examples.map((example, i) => (
        <div key={i} className="detail-example">
          <ReadingText sentence={example} />
          <small>{example.translation.es}</small>
        </div>
      ))}
    </dialog>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [events, setEvents] = useState<Awaited<ReturnType<typeof loadEvents>>>(
    [],
  );
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [index, setIndex] = useState(0);
  const [wordDetail, setWordDetail] = useState<Word | null>(null);
  const [queue, setQueue] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [combo, setCombo] = useState(0);
  const [busy, setBusy] = useState(false);
  const [learned, setLearned] = useState<string[]>([]);
  const [reviewFromSession, setReviewFromSession] = useState(false);
  const saving = useRef(false);
  const home = screen === "home" || screen === "deck";
  useEffect(() => {
    if (!home) return;
    let alive = true;
    const refresh = () =>
      loadEvents()
        .then((result) => {
          if (alive) {
            setEvents(result);
            setReady(true);
            setError(false);
          }
        })
        .catch(() => {
          if (alive) setError(true);
        });
    void refresh();
    // Recheck due times on the open roadmap and catch up after another tab reviews.
    const refreshVisible = () => {
      if (!document.hidden) void refresh();
    };
    const timer = window.setInterval(refreshVisible, 60_000);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [home, retry]);
  const progress = deriveProgress(events, course, { legacyCards, deferredCards });
  const done = new Set(progress.completed);
  const revised = new Set(events.flatMap(event =>
    event.type === "lesson-completed" && event.payload.cards !== undefined ? [event.payload.lessonId] : []));
  // The next lesson to study is the first one not completed yet; later ones stay locked.
  const path = arcPath(arcs, lessons, done);
  const deck = progress.unlocked.map(id => lookup.get(id)!);
  const [active, setActive] = useState(0);
  const [bookmark, setBookmark] = useState<ReadingBookmark>();
  const opening = useRef(false);
  const lesson = lessons[active]!;
  const chapter = arcs.find(arc => arc.lessons.includes(lesson.id))!;
  const positionInChapter = chapter.lessons.indexOf(lesson.id);
  const nextLesson = chapter.lessons[positionInChapter + 1];
  const savePosition = useCallback((next: ReadingBookmark) => {
    void saveBookmark(lesson.id, next).catch(() => undefined);
  }, [lesson.id]);
  const go = (page: Screen) => {
    if (page === "done") sfx.complete();
    setScreen(page);
    setIndex(0);
    setRevealed(false);
    if (ready) setError(false);
    window.scrollTo(0, 0);
  };
  async function openSession(index: number, resume: boolean) {
    if (opening.current) return;
    opening.current = true;
    try {
      const saved = resume ? await loadBookmark(lessons[index]!.id).catch(() => undefined) : undefined;
      setBookmark(saved);
      setActive(index);
      go("lesson");
    } finally {
      opening.current = false;
    }
  }
  const leave = () => go("home");
  const startReview = (newCards?: string[]) => {
    const due = newCards
      ? newCards.filter(id => progress.due.includes(id))
      : progress.due.length ? progress.due : progress.practice.slice(0, practiceRound);
    if (!due.length) return;
    setQueue(due);
    setReviewFromSession(newCards !== undefined);
    setCombo(0);
    go("review");
  };
  async function save(rating?: Rating) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError(false);
    try {
      if (rating) {
        setEvents(await reviewCard(queue[index]!, rating));
        setCombo(rating > 1 ? combo + 1 : 0);
        // A forgotten card comes back at the end of the round.
        const next = rating === 1 ? [...queue, queue[index]!] : queue;
        setQueue(next);
        if (index + 1 < next.length) {
          setIndex(index + 1);
          setRevealed(false);
        } else go("done");
      } else {
        setEvents(await completeLesson(lesson.id, lesson.cards));
        setLearned(lesson.cards.filter(id => !progress.unlocked.includes(id)));
        void saveBookmark(lesson.id, { step: 0 }).catch(() => undefined);
        setQueue([]);
        go("done");
      }
    } catch {
      setError(true);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  const text = (sentence: Sentence) => (
    <ReadingText
      sentence={sentence}
      open={(token) => {
        const word = lookup.get(token.lemmaId);
        return word && (() => setWordDetail(word));
      }}
    />
  );
  const card = lookup.get(queue[index] ?? "");
  const reviewButton = (
    <button
      className="amber-button"
      disabled={!ready || !deck.length}
      onClick={() => startReview()}
    >
      {progress.due.length || !deck.length ? m.review : m.practiceMore}
      <Glyph icon={glyphs.arrow} />
    </button>
  );
  return (
    <ReadingAidProvider mastered={progress.mastered}>
    <div className={home ? "shell" : "session"}>
      {home ? (
        <>
          <header className="masthead">
            <div className="header-wrap">
              <div className="logo">
                {m.brand[0]}
                <em>{m.brand[1]}</em>
              </div>
              <div className="header-right">
                <span>{m.courseLevel}</span>
                <strong className="streak">
                  <Glyph icon={glyphs.flame} />
                  {m.streak(progress.streak)}
                </strong>
              </div>
            </div>
          </header>
          <main className="dashboard">
            {screen === "home" ? (
              <>
                <h1 className="page-title">{m.course}</h1>
                <div className="board">
                  <div className="arcs">
                    {path.map(({ arc, number, nodes, done: finishedInArc }) => {
                      const available = nodes.filter(node => node.state !== "locked");
                      const unread = available.find(node => !revised.has(node.lesson.id));
                      const start = unread ?? available[0];
                      return (
                      <section key={arc.id} className="arc">
                        <header className="hero arc-banner" style={imageVar("--cover", arc.cover)}>
                          <City />
                          <div className="hero-content">
                            <label>{m.chapter(number)}</label>
                            <h2>{arc.title.es}</h2>
                            {start && (
                              <button
                                className="primary chapter-open"
                                disabled={!ready}
                                onClick={() => void openSession(start.index, !!unread)}
                              >
                                {unread ? (revised.has(nodes[0]!.lesson.id) ? m.resumeChapter : m.openChapter) : m.replayChapter}
                                <Glyph icon={glyphs.arrow} />
                              </button>
                            )}
                          </div>
                        </header>
                        <div className="arc-progress">
                          <label>{m.progress}</label>
                          <progress max={nodes.length} value={finishedInArc} />
                          <b>{m.percentage(Math.round((finishedInArc / nodes.length) * 100))}</b>
                        </div>
                        <div className="route">
                          {nodes.map(({ lesson: l, index: i, state }) => {
                            const finished = state === "done";
                            const locked = state === "locked";
                            const episode = isEpisode(l);
                            const practice = l.kind === "practice";
                            return (
                              <div
                                key={l.id}
                                className={"route-row" + (locked ? " locked" : "") + (episode ? " episode" : "")}
                              >
                                <span
                                  className={
                                    "node" +
                                    (episode ? " episode" : "") +
                                    (state === "current" ? " current" : locked ? " future" : "")
                                  }
                                >
                                  {finished ? (
                                    <Glyph icon={glyphs.check} />
                                  ) : episode ? (
                                    m.episodeNode
                                  ) : (
                                    m.lessonNumber(i + 1)
                                  )}
                                </span>
                                <article className={state === "current" ? "mission" : "mission compact"}>
                                  <div className="row">
                                    <label className="cyan">
                                      {practice ? m.closingPractice : episode ? m.climax
                                        : finished ? m.completed : locked ? m.locked : m.next}
                                    </label>
                                    <small>
                                      <Glyph icon={glyphs.timer} /> {episode ? m.climaxTime : m.sessionTime}
                                    </small>
                                  </div>
                                  <h2>{l.title.es}</h2>
                                  <p>{l.goal.es}</p>
                                  {finished && (
                                    <button
                                      className="ghost-button"
                                      disabled={!ready}
                                      onClick={() => void openSession(i, false)}
                                    >
                                      {m.replay}
                                      <Glyph icon={glyphs.arrow} />
                                    </button>
                                  )}
                                </article>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                      );
                    })}
                    <div className="route-row">
                      <span className="node future">
                        <Glyph icon={glyphs.cards} />
                      </span>
                      <div>
                        <strong>{m.reviewArc}</strong>
                        <p>{m.reviewInfo}</p>
                      </div>
                    </div>
                  </div>
                  <aside className="deck-panel">
                    <span className="stamp">
                      <Glyph icon={glyphs.cards} />
                    </span>
                    <h2>{m.deck}</h2>
                    <strong>{m.pending(progress.due.length)}</strong>
                    <p>
                      {deck.length ? m.learned(deck.length) : m.cardsAfterSession}
                    </p>
                    {reviewButton}
                  </aside>
                </div>
              </>
            ) : (
              <>
                <h1 className="page-title">{m.deck}</h1>
                <section className="panel">
                  <label>{m.cards}</label>
                  <h2>{m.pending(progress.due.length)}</h2>
                  <p>
                    {!deck.length
                      ? m.cardsAfterSession
                      : progress.due.length
                        ? m.reviewInfo
                        : m.caughtUp}
                  </p>
                  {reviewButton}
                </section>
                {!!deck.length && (
                  <div className="word-list">
                    {deck.map((w) => (
                      <button key={w.id} onClick={() => setWordDetail(w)}>
                        <ReadingWord token={wordToken(w)} interactive={false} />
                        <small>{w.meaning.es}</small>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </main>
          <nav className="dock">
            {mainPages.map((page, i) => (
              <button
                key={page}
                aria-current={screen === page ? "page" : undefined}
                onClick={() => go(page)}
              >
                <Glyph icon={i ? glyphs.cards : glyphs.path} />
                {i ? m.cards : m.path}
              </button>
            ))}
          </nav>
        </>
      ) : screen === "lesson" ? (
        <LessonPlayer
          key={lesson.id}
          lesson={lesson}
          number={positionInChapter + 1}
          bookmark={bookmark}
          savePosition={savePosition}
          renderSentence={text}
          openWord={setWordDetail}
          findWord={(id) => lookup.get(id)}
          leave={leave}
          finish={() => void save()}
          busy={busy}
        />
      ) : (
        <main className="player">
          <header className="player-header">
            <button
              className="icon"
              aria-label={m.back}
              disabled={busy}
              onClick={leave}
            >
              <Glyph icon={glyphs.back} />
            </button>
            <strong>
              {screen === "done" && queue.length === 0
                ? m.session(positionInChapter + 1)
                : m.cards}
            </strong>
            <small>
              {screen === "review" ? m.step(index + 1, queue.length) : ""}
            </small>
          </header>
          {screen === "review" && card && (
            <>
              <label>{m.cards}</label>
              <h1>{m.reviewPrompt}</h1>
              <section className="paper">
                {/* The reading stays hidden until the reveal, so recall comes before the audio. */}
                {revealed && card.audio && (
                  <AudioButton key={card.id} src={card.audio} autoPlay label={m.listenWord} />
                )}
                <button
                  className="card-word"
                  onClick={() =>
                    revealed ? setWordDetail(card) : setRevealed(true)
                  }
                >
                  <ReadingWord
                    token={wordToken(card)}
                    showAid={revealed}
                    interactive={false}
                  />
                </button>
                {revealed && (
                  <>
                    <h2>{card.meaning.es}</h2>
                    {card.examples.map((s, i) => (
                      <div key={i}>
                        {text(s)}
                        <small>{s.translation.es}</small>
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
                      <button
                        key={rating}
                        disabled={busy}
                        onClick={() => void save((i + 1) as Rating)}
                      >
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
              {combo > 1 && <p>{m.combo(combo)}</p>}
            </>
          )}
          {screen === "done" && (
            <section className="done">
              <div className="victory">
                <Glyph icon={glyphs.check} />
              </div>
              <label>
                {queue.length ? m.cards : chapter.title.es}
              </label>
              <h1>{queue.length ? m.reviewDone : m.done}</h1>
              <p>
                {queue.length
                  ? m.reviewed(queue.length)
                  : learned.length
                    ? m.newCards(learned.length)
                    : lesson.kind === "practice" ? m.chapterDone : m.sessionDone}
              </p>
              <strong className="streak">{m.streak(progress.streak)}</strong>
              <button className="primary" onClick={() => {
                if (!nextLesson || (queue.length && !reviewFromSession)) leave();
                else void openSession(lessons.findIndex(item => item.id === nextLesson), !revised.has(nextLesson));
              }}>
                {nextLesson && (!queue.length || reviewFromSession) ? m.nextSession : m.back}
                <Glyph icon={glyphs.arrow} />
              </button>
              {!!queue.length && !reviewFromSession && (
                <button className="ghost-button" onClick={() => startReview()}>{m.practiceMore}</button>
              )}
              {!queue.length && learned.some(id => progress.due.includes(id)) && (
                <button className="ghost-button" onClick={() => startReview(learned)}>{m.reviewNew}</button>
              )}
            </section>
          )}
        </main>
      )}
      {error && (
        <div className="error" role="alert">
          {m.storage}
          {!ready && (
            <button onClick={() => setRetry(retry + 1)}>{m.retry}</button>
          )}
        </div>
      )}
      {wordDetail && (
        <WordDetail word={wordDetail} close={() => setWordDetail(null)} />
      )}
    </div>
    </ReadingAidProvider>
  );
}
