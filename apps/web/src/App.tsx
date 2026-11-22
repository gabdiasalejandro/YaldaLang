import { useEffect, useRef, useState } from "react";
import {
  completeLesson,
  deriveProgress,
  loadEvents,
  reviewCard,
} from "@yalda/engine";
import { es as m } from "@yalda/i18n";
import { KanjiNotes } from "@yalda/lang-ja";
import type { Arc, Lesson, Sentence, Word } from "@yalda/shared/content";
import source from "../../../generated/lessons.json";
import arcSource from "../../../generated/arcs.json";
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
const lookup = new Map(lessons.flatMap((l) => l.vocab).map((word) => [word.id, word]));
// Only words with a card enter the deck; function words and names do not.
const course = lessons.map((l) => ({ id: l.id, cards: l.cards }));
const cardsOf = (l: Lesson) => l.cards.map((id) => lookup.get(id)!);
type Screen = "home" | "deck" | "lesson" | "review" | "done";
type Rating = 1 | 2 | 3 | 4;
const mainPages = ["home", "deck"] as const;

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
  const [learned, setLearned] = useState(0);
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
  const progress = deriveProgress(events, course);
  const done = new Set(progress.completed);
  // The next lesson to study is the first one not completed yet; later ones stay locked.
  const path = arcPath(arcs, lessons, done);
  const deck = lessons.filter((l) => done.has(l.id)).flatMap(cardsOf);
  const [active, setActive] = useState(0);
  const lesson = lessons[active]!;
  const go = (page: Screen) => {
    if (page === "done") sfx.complete();
    setScreen(page);
    setIndex(0);
    setRevealed(false);
    if (ready) setError(false);
    window.scrollTo(0, 0);
  };
  const leave = () => go("home");
  const startReview = () => {
    setQueue([...progress.due]);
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
        if (index + 1 < queue.length) {
          setIndex(index + 1);
          setRevealed(false);
        } else go("done");
      } else {
        setEvents(await completeLesson(lesson.id));
        setLearned(lesson.cards.length);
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
      disabled={!ready || !progress.due.length}
      onClick={startReview}
    >
      {m.review}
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
                    {path.map(({ arc, number, nodes, done: finishedInArc }) => (
                      <section key={arc.id} className="arc">
                        <header className="hero arc-banner" style={imageVar("--cover", arc.cover)}>
                          <City />
                          <div className="hero-content">
                            <label>{m.arc(number)}</label>
                            <h2>{arc.title.es}</h2>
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
                                      {(episode ? m.episodeStatus : String)(
                                        finished ? m.completed : locked ? m.locked : m.next,
                                      )}
                                    </label>
                                    <small>
                                      <Glyph icon={glyphs.timer} /> {m.duration}
                                    </small>
                                  </div>
                                  <h2>{l.title.es}</h2>
                                  <p>{l.goal.es}</p>
                                  {episode ? (
                                    <p className="episode-info">{m.episodeInfo}</p>
                                  ) : (
                                    <div className="chips">
                                      {cardsOf(l).map((w) => (
                                        <button key={w.id} lang="ja" onClick={() => setWordDetail(w)}>
                                          {w.surface}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                  {!locked && (
                                    <button
                                      className={finished ? "ghost-button" : "primary"}
                                      disabled={!ready}
                                      onClick={() => {
                                        setActive(i);
                                        go("lesson");
                                      }}
                                    >
                                      {finished ? m.replay : m.start}
                                      <Glyph icon={glyphs.arrow} />
                                    </button>
                                  )}
                                </article>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    ))}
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
                      {deck.length ? m.learned(deck.length) : m.empty}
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
                      ? m.empty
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
          number={active + 1}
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
                ? isEpisode(lesson)
                  ? m.episode
                  : m.lesson(active + 1)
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
                {card.audio && (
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
                    showAid={revealed || undefined}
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
                {queue.length ? m.cards : isEpisode(lesson) ? m.episode : m.lesson(active + 1)}
              </label>
              <h1>{queue.length ? m.reviewDone : m.done}</h1>
              <p>
                {queue.length
                  ? m.reviewed(queue.length)
                  : isEpisode(lesson)
                    ? m.episodeDone
                    : m.newCards(learned)}
              </p>
              <strong className="streak">{m.streak(progress.streak)}</strong>
              <button className="primary" onClick={leave}>
                {m.back}
                <Glyph icon={glyphs.arrow} />
              </button>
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
