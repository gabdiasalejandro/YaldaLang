import { es as m } from "@yalda/i18n";
import type { Chapter, Lore } from "@yalda/shared/content";
import { City } from "./City";
import { imageVar, type StudyContent } from "./course";
import { lessonPreview, reviewPoints } from "./flow";
import { Glyph, glyphs } from "./Icon";
import { legendsAfter, loreLesson } from "./lore";
import { ReadingWord, wordToken } from "./ReadingText";

/** How many new words a lesson node previews. */
const previewWords = 4;

/** A lore story right after the chapter it is recommended after: optional, never locked. */
function LoreNode({
  lore,
  study,
  done,
  ready,
  onOpen,
}: {
  lore: Lore;
  study: StudyContent;
  done: boolean;
  ready: boolean;
  onOpen: (lore: Lore) => void;
}) {
  const preview = lessonPreview(loreLesson(lore), study.words, study.grammar);
  return (
    <li className="route-row lore-node">
      <span className={"node" + (done ? " node-done" : "")}>
        <Glyph icon={glyphs.book} />
      </span>
      <article className="mission">
        {done && (
          <span className="done-stamp" role="img" aria-label={m.loreCompleted(lore.title.es)}>
            <span aria-hidden="true">{m.completedStamp}</span>
          </span>
        )}
        <label>{m.lore}</label>
        <h3>{lore.title.es}</h3>
        <p className="lore-info">{m.loreInfo}</p>
        {!!preview.words.length && (
          <div className="word-chips">
            <small>{m.newWordsPreview}</small>
            <ul>
              {preview.words.slice(0, previewWords).map(word => (
                <li key={word.id}>
                  <ReadingWord token={wordToken(word)} showAid interactive={false} />
                </li>
              ))}
            </ul>
          </div>
        )}
        <button className="ghost-button lore-open" disabled={!ready} aria-label={m.loreNamed(lore.title.es)} onClick={() => onOpen(lore)}>
          {done ? m.rereadLore : m.openLore}
          <Glyph icon={glyphs.arrow} />
        </button>
      </article>
    </li>
  );
}

/**
 * The path of one story × language (AGENTS.md §3.2): chapters and lessons in suggested order.
 * Nothing is locked; each node says what it teaches, reading-mode chapters are marked and a
 * chapter with missed evaluation points recommends reviewing them.
 */
export function Path({
  study,
  completed,
  modes,
  misses,
  ready,
  onOpen,
  onOpenLore,
}: {
  study: StudyContent;
  completed: ReadonlySet<string>;
  modes: ReadonlyMap<string, "study" | "reading">;
  misses: Readonly<Record<string, string[]>>;
  ready: boolean;
  /** Opens a chapter; `lesson` starts at that lesson instead of the bookmark. */
  onOpen: (chapter: Chapter, lesson?: number) => void;
  onOpenLore: (lore: Lore) => void;
}) {
  return (
    <div className="arcs">
      {study.chapters.map((chapter, number) => {
        const finished = chapter.lessons.filter(lesson => completed.has(lesson.id)).length;
        const toReview = reviewPoints(chapter, misses[chapter.id], study.grammar);
        const reading = modes.get(chapter.id) === "reading";
        return (
          <section key={chapter.id} className="arc" aria-label={chapter.title.es}>
            <header className="hero arc-banner" style={imageVar("--cover", chapter.cover)}>
              <City />
              <div className="hero-content">
                <label>{m.chapter(number + 1)}</label>
                <h2>{chapter.title.es}</h2>
                {reading && <span className="mode-chip">{m.readingMode}</span>}
                <button className="primary chapter-open" disabled={!ready} onClick={() => onOpen(chapter)}>
                  {finished ? m.resumeChapter : m.openChapter}
                  <Glyph icon={glyphs.arrow} />
                </button>
              </div>
            </header>
            {!!toReview.length && (
              <p className="review-chip" role="note">
                {m.reviewThese(toReview.map(point => point.title.es).join(m.listSeparator))}
              </p>
            )}
            <div className="arc-progress">
              <label>{m.chapterProgress}</label>
              <progress max={chapter.lessons.length} value={finished} />
              <b>{m.percentage(Math.round((finished / chapter.lessons.length) * 100))}</b>
            </div>
            <ol className="route">
              {chapter.lessons.map((lesson, i) => {
                const preview = lessonPreview(lesson, study.words, study.grammar);
                const done = completed.has(lesson.id);
                return (
                  <li key={lesson.id} className="route-row">
                    <span className={"node" + (done ? " node-done" : "")}>{m.lessonNumber(i + 1)}</span>
                    <article className="mission">
                      {done && (
                        <span className="done-stamp" role="img" aria-label={m.lessonCompleted(i + 1)}>
                          <span aria-hidden="true">{m.completedStamp}</span>
                        </span>
                      )}
                      <label>{m.lesson(i + 1)}</label>
                      <h3>{lesson.title.es}</h3>
                      <ul className="chips grammar-chips">
                        {preview.grammar.map(point => (
                          <li key={point.id}>{point.title.es}</li>
                        ))}
                      </ul>
                      {!!preview.words.length && (
                        <div className="word-chips">
                          <small>{m.newWordsPreview}</small>
                          <ul>
                            {preview.words.slice(0, previewWords).map(word => (
                              <li key={word.id}>
                                <ReadingWord token={wordToken(word)} showAid interactive={false} />
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <button
                        className="ghost-button lesson-open"
                        disabled={!ready}
                        aria-label={m.lessonStep(i + 1, lesson.title.es)}
                        onClick={() => onOpen(chapter, i)}
                      >
                        {done ? m.replayChapter : m.startLesson}
                        <Glyph icon={glyphs.arrow} />
                      </button>
                    </article>
                  </li>
                );
              })}
              <li className="route-row closing-node">
                <span className="node">
                  <Glyph icon={glyphs.flame} />
                </span>
                <article className="mission">
                  <h3>{m.closingNode}</h3>
                </article>
              </li>
              {legendsAfter(study.lore, number + 1).map(item => (
                <LoreNode key={item.id} lore={item} study={study} done={completed.has(item.id)} ready={ready} onOpen={onOpenLore} />
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
