import { useEffect, useRef, useState } from "react";
import {
  deriveProgress,
  loadEvents,
  reviewCard,
} from "@yalda/engine";
import { es as m } from "@yalda/i18n";
import type { Chapter, Sentence, Word } from "@yalda/shared/content";
import { AudioButton } from "./AudioButton";
import { defaultSelection, imageVar, studyContent } from "./course";
import { Glyph, glyphs } from "./Icon";
import { City } from "./City";
import { ReadingAidProvider, ReadingText, ReadingWord, wordToken } from "./ReadingText";
import * as sfx from "./sfx";
import "./styles.css";

const study = studyContent(defaultSelection);
const { pack, chapters, words: lookup, course, legacy, grammarCards } = study;
const WordNotes = pack.WordNotes;
const storyLevel = study.language.syllabus.units.find(
  unit => unit.id === study.chapters[0]?.lessons[0]?.unit,
)?.level ?? study.language.syllabus.units[0]!.level;
type Screen = "home" | "deck" | "chapter" | "review" | "done";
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
      {WordNotes && <WordNotes word={word} />}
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
  const [events, setEvents] = useState<Awaited<ReturnType<typeof loadEvents>>>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [index, setIndex] = useState(0);
  const [wordDetail, setWordDetail] = useState<Word | null>(null);
  const [queue, setQueue] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [combo, setCombo] = useState(0);
  const [busy, setBusy] = useState(false);
  const [chapter, setChapter] = useState<Chapter>();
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
  const progress = deriveProgress(events, course, { legacy, knownCards: grammarCards });
  const done = new Set(progress.completed);
  // Grammar cards join the deck in a later phase; the deck shows the word cards.
  const deck = progress.unlocked.flatMap(id => lookup.get(id) ?? []);
  const due = progress.due.filter(id => lookup.has(id));
  const go = (page: Screen) => {
    if (page === "done") sfx.complete();
    setScreen(page);
    setIndex(0);
    setRevealed(false);
    if (ready) setError(false);
    window.scrollTo(0, 0);
  };
  const leave = () => go("home");
  const openChapter = (next: Chapter) => {
    setChapter(next);
    go("chapter");
  };
  const startReview = () => {
    const round = due.length ? due : progress.practice.filter(id => lookup.has(id)).slice(0, practiceRound);
    if (!round.length) return;
    setQueue(round);
    setCombo(0);
    go("review");
  };
  async function save(rating: Rating) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError(false);
    try {
      setEvents(await reviewCard(queue[index]!, rating));
      setCombo(rating > 1 ? combo + 1 : 0);
      // A forgotten card comes back at the end of the round.
      const next = rating === 1 ? [...queue, queue[index]!] : queue;
      setQueue(next);
      if (index + 1 < next.length) {
        setIndex(index + 1);
        setRevealed(false);
      } else go("done");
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
      {due.length || !deck.length ? m.review : m.practiceMore}
      <Glyph icon={glyphs.arrow} />
    </button>
  );
  return (
    <ReadingAidProvider language={pack} mastered={progress.mastered}>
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
                <span>{m.courseLevel(study.language.language.name.es, storyLevel)}</span>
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
                    {chapters.map((item, number) => {
                      const finished = item.lessons.filter(lesson => done.has(lesson.id)).length;
                      return (
                        <section key={item.id} className="arc">
                          <header className="hero arc-banner" style={imageVar("--cover", item.cover)}>
                            <City />
                            <div className="hero-content">
                              <label>{m.chapter(number + 1)}</label>
                              <h2>{item.title.es}</h2>
                              <button
                                className="primary chapter-open"
                                disabled={!ready}
                                onClick={() => openChapter(item)}
                              >
                                {m.openChapter}
                                <Glyph icon={glyphs.arrow} />
                              </button>
                            </div>
                          </header>
                          <div className="arc-progress">
                            <label>{m.progress}</label>
                            <progress max={item.lessons.length} value={finished} />
                            <b>{m.percentage(Math.round((finished / item.lessons.length) * 100))}</b>
                          </div>
                          <div className="route">
                            {item.lessons.map((lesson, i) => (
                              <div key={lesson.id} className="route-row">
                                <span className="node">
                                  {done.has(lesson.id) ? <Glyph icon={glyphs.check} /> : m.lessonNumber(i + 1)}
                                </span>
                                <article className="mission compact">
                                  <h2>{lesson.title.es}</h2>
                                </article>
                              </div>
                            ))}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                  <aside className="deck-panel">
                    <span className="stamp">
                      <Glyph icon={glyphs.cards} />
                    </span>
                    <h2>{m.deck}</h2>
                    <strong>{m.pending(due.length)}</strong>
                    <p>{deck.length ? m.learned(deck.length) : m.cardsAfterSession}</p>
                    {reviewButton}
                  </aside>
                </div>
              </>
            ) : (
              <>
                <h1 className="page-title">{m.deck}</h1>
                <section className="panel">
                  <label>{m.cards}</label>
                  <h2>{m.pending(due.length)}</h2>
                  <p>
                    {!deck.length
                      ? m.cardsAfterSession
                      : due.length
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
            <strong>{screen === "chapter" ? chapter?.title.es : m.cards}</strong>
            <small>
              {screen === "review" ? m.step(index + 1, queue.length) : ""}
            </small>
          </header>
          {screen === "chapter" && chapter && (
            <section className="done">
              <label>{m.chapter(chapters.indexOf(chapter) + 1)}</label>
              <h1>{chapter.title.es}</h1>
              <p>{m.chapterPlaceholder}</p>
              <button className="primary" onClick={leave}>
                {m.back}
                <Glyph icon={glyphs.arrow} />
              </button>
            </section>
          )}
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
              <label>{m.cards}</label>
              <h1>{m.reviewDone}</h1>
              <p>{m.reviewed(queue.length)}</p>
              <strong className="streak">{m.streak(progress.streak)}</strong>
              <button className="primary" onClick={leave}>
                {m.back}
                <Glyph icon={glyphs.arrow} />
              </button>
              <button className="ghost-button" onClick={() => startReview()}>{m.practiceMore}</button>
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
