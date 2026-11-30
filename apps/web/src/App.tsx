import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chapterMode, deriveProgress, isWordCard, loadBookmark, loadEvents, practiceModes, type Event, type PracticeMode } from "@yalda/engine";
import { es as m } from "@yalda/i18n";
import type { Chapter, Lore, Word } from "@yalda/shared/content";
import { AccountButton, AccountDialog, accountClient } from "./Account";
import { AudioButton } from "./AudioButton";
import { ChapterPlayer, type RecordEvent } from "./ChapterPlayer";
import { availableSelections, resolveSelection, stories, studyContent, type Selection, type StudyContent } from "./course";
import { Diagnostic } from "./Diagnostic";
import { deckWordIds, modeSummaries, reviewQueue } from "./deck";
import { chapterSteps, lessonStart, resumeStep } from "./flow";
import { Glyph, glyphs } from "./Icon";
import { Library } from "./Library";
import { LorePlayer } from "./LorePlayer";
import { Path } from "./Path";
import { ReadingAidProvider, ReadingText, ReadingWord, wordToken } from "./ReadingText";
import { Review } from "./Review";
import { loadPracticeMode, loadSelection, savePracticeMode, saveSelection } from "./settings";
import * as sfx from "./sfx";
import "./styles.css";

type Screen = "home" | "deck" | "settings" | "library" | "chapter" | "lore" | "review" | "done" | "diagnostic";
const mainPages = [
  { page: "home", icon: glyphs.path, label: m.path },
  { page: "deck", icon: glyphs.cards, label: m.cards },
  { page: "settings", icon: glyphs.gear, label: m.settings },
] as const;
const choices = availableSelections();

function WordDetail({ word, notes: Notes, close }: { word: Word; notes: StudyContent["pack"]["WordNotes"]; close: () => void }) {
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
      {Notes && <Notes word={word} />}
      {word.examples.map((example, i) => (
        <div key={i} className="detail-example">
          <ReadingText sentence={example} />
          <small>{example.translation.es}</small>
        </div>
      ))}
    </dialog>
  );
}

function progressOf(events: readonly Event[], study: StudyContent) {
  return deriveProgress(events, study.course, { legacy: study.legacy, knownCards: study.grammarCards });
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [selection, setSelection] = useState<Selection>(() => resolveSelection(undefined, choices));
  const [events, setEvents] = useState<Event[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [wordDetail, setWordDetail] = useState<Word | null>(null);
  const [chapter, setChapter] = useState<{ chapter: Chapter; step: number }>();
  const [round, setRound] = useState<string[]>([]);
  const [reviewed, setReviewed] = useState(0);
  // The Flashcards mode is remembered on the device; a round keeps the mode it started in.
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("mixed");
  const [roundMode, setRoundMode] = useState<PracticeMode>("mixed");
  // An open lore story returns to where it was opened: the path or the library.
  const [lore, setLore] = useState<{ lore: Lore; from: "home" | "library" }>();
  const [accountOpen, setAccountOpen] = useState(false);
  const home = screen === "home" || screen === "deck" || screen === "settings" || screen === "library";

  // The saved study selection loads once; a failure keeps the default.
  useEffect(() => {
    loadSelection()
      .then(saved => setSelection(resolveSelection(saved, choices)))
      .catch(() => undefined);
    loadPracticeMode()
      .then(saved => saved && setPracticeMode(saved))
      .catch(() => undefined);
  }, []);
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
  // Events another device synced, or a sign out that cleared this one, refresh progress like a recorded event.
  const reloadEvents = useCallback(() => {
    loadEvents()
      .then((result) => {
        setEvents(result);
        setError(false);
      })
      .catch(() => setError(true));
  }, []);
  useEffect(() => accountClient?.start({ onImported: reloadEvents }), [reloadEvents]);

  const study = useMemo(() => studyContent(selection), [selection]);
  const progress = progressOf(events, study);
  const completed = new Set(progress.completed);
  const modes = new Map(study.chapters.map(item => [item.id, chapterMode(item, progress)] as const));
  const hasCard = (id: string) => study.words.has(id) || study.grammar.has(id) || study.forms.has(id);
  const deckWords = deckWordIds(progress.unlocked).flatMap(id => study.words.get(id) ?? []);
  const deckGrammar = progress.grammar.flatMap(id => study.grammar.get(id) ?? []);
  const deckForms = progress.forms.flatMap(id => study.forms.get(id) ?? []);
  const deckSize = deckWords.length + deckGrammar.length + deckForms.length;
  const due = progress.due.filter(hasCard);
  const practice = progress.practice.filter(hasCard);
  const summaries = modeSummaries(progress.unlocked.filter(hasCard), due);
  // A remembered mode without cards (e.g. after switching language) falls back to the whole deck.
  const mode = summaries[practiceMode].cards ? practiceMode : "mixed";
  const story = stories.find(entry => entry.id === selection.story);

  const record: RecordEvent = useCallback(async (write) => {
    try {
      setEvents(await write);
      setError(false);
      accountClient?.scheduleSync();
      return true;
    } catch {
      setError(true);
      return false;
    }
  }, []);
  const go = (page: Screen) => {
    setScreen(page);
    if (ready) setError(false);
    window.scrollTo(0, 0);
  };
  const leave = () => go("home");
  async function openChapter(next: Chapter, lesson?: number) {
    const steps = chapterSteps(next);
    let step = lesson === undefined ? 0 : lessonStart(steps, lesson);
    if (lesson === undefined) {
      const saved = await loadBookmark(next.id).catch(() => undefined);
      step = resumeStep(steps, saved?.step);
    }
    setChapter({ chapter: next, step });
    go("chapter");
  }
  const openLoreFrom = (from: "home" | "library") => (next: Lore) => {
    setLore({ lore: next, from });
    go("lore");
  };
  const openLoreFromPath = openLoreFrom("home");
  const openLoreFromLibrary = openLoreFrom("library");
  /** "Mi mazo" and chapters review the whole deck; Flashcards reviews the chosen mode. */
  const startReview = (inMode: PracticeMode = "mixed") => {
    const queue = reviewQueue(due, practice, inMode);
    if (!queue.length) return;
    setRound(queue);
    setRoundMode(inMode);
    go("review");
  };
  function chooseMode(next: PracticeMode) {
    setPracticeMode(next);
    savePracticeMode(next).catch(() => setError(true));
  }
  function finishReview(count: number) {
    setReviewed(count);
    sfx.complete();
    go("done");
  }
  function choose(next: Selection) {
    const resolved = resolveSelection(next, choices);
    setSelection(resolved);
    saveSelection(resolved).catch(() => setError(true));
  }
  const reviewContext = {
    earned: new Set(deckWords.map(word => word.id)),
    due: new Set(due.filter(isWordCard)),
    reps: (id: string) => progress.cards[id]?.reps ?? 0,
  };
  const reviewButton = (
    <button className="amber-button" disabled={!ready || !deckSize} onClick={() => startReview()}>
      {due.length || !deckSize ? m.review : m.practiceMore}
      <Glyph icon={glyphs.arrow} />
    </button>
  );
  const languages = [...new Map(choices.map(choice => [choice.language, choice])).values()];

  return (
    <ReadingAidProvider language={study.pack} mastered={progress.mastered} words={study.words} openWord={setWordDetail}>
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
                  <span>{m.courseLevel(study.language.language.name.es, story?.title.es ?? selection.story)}</span>
                  <strong className="streak">
                    <Glyph icon={glyphs.flame} />
                    {m.streak(progress.streak)}
                  </strong>
                  {accountClient && <AccountButton client={accountClient} onOpen={() => setAccountOpen(true)} />}
                </div>
              </div>
            </header>
            <main className="dashboard">
              {screen === "home" && (
                <>
                  <div className="page-heading">
                    <h1 className="page-title">{story?.title.es ?? m.course}</h1>
                    {!!study.lore.length && (
                      <button className="ghost-button library-open" onClick={() => go("library")}>
                        <Glyph icon={glyphs.book} />
                        {m.library}
                      </button>
                    )}
                  </div>
                  <div className="board">
                    <Path
                      study={study}
                      completed={completed}
                      modes={modes}
                      misses={progress.evaluationMisses}
                      ready={ready}
                      onOpen={(next, lesson) => void openChapter(next, lesson)}
                      onOpenLore={openLoreFromPath}
                    />
                    <aside className="side">
                      <div className="deck-panel">
                        <span className="stamp">
                          <Glyph icon={glyphs.cards} />
                        </span>
                        <h2>{m.deck}</h2>
                        <strong>{m.pending(due.length)}</strong>
                        <p>{deckSize ? m.learned(deckWords.length, deckGrammar.length, deckForms.length) : m.cardsAfterSession}</p>
                        {reviewButton}
                      </div>
                      <div className="diagnostic-panel">
                        <label>{m.diagnostic}</label>
                        <p>{m.diagnosticPrompt}</p>
                        <button className="ghost-button" disabled={!ready} onClick={() => go("diagnostic")}>
                          {m.diagnosticTitle}
                          <Glyph icon={glyphs.arrow} />
                        </button>
                      </div>
                    </aside>
                  </div>
                </>
              )}
              {screen === "library" && (
                <>
                  <h1 className="page-title">{m.library}</h1>
                  <Library lore={study.lore} completed={completed} ready={ready} onOpen={openLoreFromLibrary} />
                </>
              )}
              {screen === "deck" && (
                <>
                  <h1 className="page-title">{m.deck}</h1>
                  <section className="panel">
                    <label>{m.cards}</label>
                    <h2>{m.pending(summaries[mode].due)}</h2>
                    <p>{!deckSize ? m.cardsAfterSession : summaries[mode].due ? m.reviewInfo : m.caughtUp}</p>
                    <h3>{m.practiceModeLabel}</h3>
                    <div className="options practice-modes">
                      {practiceModes.map(option => {
                        const summary = summaries[option];
                        return (
                          <button
                            key={option}
                            data-mode={option}
                            aria-pressed={option === mode}
                            disabled={!ready || !summary.cards}
                            onClick={() => chooseMode(option)}
                          >
                            <strong>{m.practiceModes[option]}</strong>
                            <small>{summary.cards ? m.modeDue(summary.due) : m.modeEmpty[option]}</small>
                          </button>
                        );
                      })}
                    </div>
                    <button
                      className="amber-button"
                      disabled={!ready || !summaries[mode].cards}
                      onClick={() => startReview(mode)}
                    >
                      {summaries[mode].due || !summaries[mode].cards ? m.review : m.practiceMore}
                      <Glyph icon={glyphs.arrow} />
                    </button>
                  </section>
                  {!!deckWords.length && (
                    <>
                      <h2 className="section-title">{m.deckWords}</h2>
                      <div className="word-list">
                        {deckWords.map((w) => (
                          <button key={w.id} onClick={() => setWordDetail(w)}>
                            <ReadingWord token={wordToken(w)} interactive={false} />
                            <small>{w.meaning.es}</small>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                  {!!deckGrammar.length && (
                    <>
                      <h2 className="section-title">{m.deckGrammar}</h2>
                      <ul className="grammar-list">
                        {deckGrammar.map(point => (
                          <li key={point.id}>
                            <strong>{point.title.es}</strong>
                            <small lang={study.pack.htmlLang}>{point.pattern}</small>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {!!deckForms.length && (
                    <>
                      <h2 className="section-title">{m.deckForms}</h2>
                      <ul className="grammar-list">
                        {deckForms.map(rule => (
                          <li key={rule.id}>
                            <strong>{rule.title.es}</strong>
                            <small lang={study.pack.htmlLang}>{rule.pattern}</small>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </>
              )}
              {screen === "settings" && (
                <>
                  <h1 className="page-title">{m.settings}</h1>
                  <section className="panel">
                    <h2>{m.studyLanguage}</h2>
                    <div className="options">
                      {languages.map(choice => (
                        <button
                          key={choice.language}
                          aria-pressed={choice.language === selection.language}
                          onClick={() => choose({ language: choice.language, story: selection.story })}
                        >
                          {choice.languageName.es}
                        </button>
                      ))}
                    </div>
                    <h2>{m.storyLabel}</h2>
                    <div className="options">
                      {choices.filter(choice => choice.language === selection.language).map(choice => (
                        <button
                          key={choice.story}
                          aria-pressed={choice.story === selection.story}
                          onClick={() => choose(choice)}
                        >
                          {choice.storyTitle.es}
                        </button>
                      ))}
                    </div>
                  </section>
                  <section className="panel">
                    <h2>{m.diagnosticTitle}</h2>
                    <p>{m.diagnosticPrompt}</p>
                    <button className="ghost-button" disabled={!ready} onClick={() => go("diagnostic")}>
                      {m.diagnosticStart}
                      <Glyph icon={glyphs.arrow} />
                    </button>
                  </section>
                </>
              )}
            </main>
            <nav className="dock">
              {mainPages.map(({ page, icon, label }) => (
                <button key={page} aria-current={screen === page ? "page" : undefined} onClick={() => go(page)}>
                  <Glyph icon={icon} />
                  {label}
                </button>
              ))}
            </nav>
          </>
        ) : screen === "chapter" && chapter ? (
          <ChapterPlayer
            key={chapter.chapter.id + chapter.step}
            chapter={chapter.chapter}
            number={study.chapters.indexOf(chapter.chapter) + 1}
            study={study}
            storyTitle={story?.title.es ?? ""}
            reading={modes.get(chapter.chapter.id) === "reading"}
            missed={progress.evaluationMisses[chapter.chapter.id]}
            startStep={chapter.step}
            record={record}
            onExit={leave}
            onReview={() => startReview()}
          />
        ) : screen === "lore" && lore ? (
          <LorePlayer
            key={lore.lore.id}
            lore={lore.lore}
            study={study}
            record={record}
            backLabel={lore.from === "library" ? m.backToLibrary : m.back}
            onExit={() => go(lore.from)}
          />
        ) : (
          <main className="player">
            <header className="player-header">
              <button className="icon" aria-label={m.back} onClick={leave}>
                <Glyph icon={glyphs.back} />
              </button>
              <strong>{screen === "diagnostic" ? m.diagnosticTitle : m.cards}</strong>
            </header>
            {screen === "review" && (
              <Review
                key={round.join()}
                initial={round}
                study={study}
                context={reviewContext}
                record={record}
                onFinish={finishReview}
              />
            )}
            {screen === "diagnostic" && (
              <Diagnostic
                study={study}
                record={record}
                readingChapters={(history) => {
                  const next = progressOf(history, study);
                  return study.chapters.filter(item => chapterMode(item, next) === "reading").length;
                }}
                onExit={leave}
              />
            )}
            {screen === "done" && (
              <section className="done">
                <div className="victory">
                  <Glyph icon={glyphs.check} />
                </div>
                <label>{m.cards}</label>
                <h1>{m.reviewDone}</h1>
                <p>{m.reviewed(reviewed)}</p>
                <strong className="streak">{m.streak(progress.streak)}</strong>
                <button className="primary" onClick={leave}>
                  {m.back}
                  <Glyph icon={glyphs.arrow} />
                </button>
                <button className="ghost-button" onClick={() => startReview(roundMode)}>
                  {m.practiceMore}
                </button>
              </section>
            )}
          </main>
        )}
        {error && (
          <div className="error" role="alert">
            {m.storage}
            {!ready && <button onClick={() => setRetry(retry + 1)}>{m.retry}</button>}
          </div>
        )}
        {accountClient && accountOpen && (
          <AccountDialog client={accountClient} close={() => setAccountOpen(false)} onSignedOut={reloadEvents} />
        )}
        {wordDetail && <WordDetail word={wordDetail} notes={study.pack.WordNotes} close={() => setWordDetail(null)} />}
      </div>
    </ReadingAidProvider>
  );
}
