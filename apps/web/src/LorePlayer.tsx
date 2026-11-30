import { useEffect, useMemo, useRef, useState } from "react";
import { es as m } from "@yalda/i18n";
import type { Lore } from "@yalda/shared/content";
import { Art } from "./Art";
import { AudioButton } from "./AudioButton";
import { Questions, type RecordEvent } from "./ChapterPlayer";
import type { StudyContent } from "./course";
import { Glyph, glyphs } from "./Icon";
import { loreLesson, loreSteps } from "./lore";
import { Prep } from "./Prep";
import { ReadingText } from "./ReadingText";

/** The reading: each section's illustration, then its narrated lines as prose with their audio. */
function Reading({ lore, onDone }: { lore: Lore; onDone: () => void }) {
  return (
    <article className="closing lore-reading">
      <label className="step-label">{m.loreSteps.reading}</label>
      <h1>{lore.title.es}</h1>
      {lore.sections.map((section, i) => (
        <section key={i} className="prose-paragraph lore-section">
          {section.panel && <Art src={section.panel} alt={m.panelAlt(lore.title.es)} className="panel-art" />}
          {section.lines.map(line =>
            "tokens" in line ? (
              <div key={line.id} className="lore-line">
                {line.audio && <AudioButton src={line.audio} label={m.listenLine} />}
                <ReadingText sentence={line} details />
              </div>
            ) : null,
          )}
          <details className="translation">
            <summary>{m.translate}</summary>
            <p>{section.lines.map(line => ("tokens" in line ? line.translation.es : line.text.es)).join(" ")}</p>
          </details>
        </section>
      ))}
      <div className="step-controls">
        <button className="primary" onClick={onDone}>
          {m.toQuestions}
          <Glyph icon={glyphs.arrow} />
        </button>
      </div>
    </article>
  );
}

/**
 * A lore story (roadmap §7.1): the preparation of its new words, the reading and comprehension
 * questions with retry. Completing the questions records `lesson-completed` with the lore id and
 * its cards, the lessons' own earning path. Nothing is locked.
 */
export function LorePlayer({
  lore,
  study,
  record,
  backLabel,
  onExit,
}: {
  lore: Lore;
  study: StudyContent;
  record: RecordEvent;
  /** Where the back button returns: the path or the library. */
  backLabel: string;
  onExit: () => void;
}) {
  const lesson = useMemo(() => loreLesson(lore), [lore]);
  const steps = useMemo(() => loreSteps(lore), [lore]);
  const [at, setAt] = useState(0);
  const step = steps[at]!;
  const top = useRef<HTMLElement>(null);
  useEffect(() => {
    // A block body: newer browsers return a promise from scrollIntoView, which React would
    // otherwise call as the effect's cleanup.
    top.current?.scrollIntoView({ block: "start" });
  }, [at]);
  const next = () => setAt(Math.min(at + 1, steps.length - 1));
  return (
    <main className={"player lore-player step-" + step} ref={top}>
      <header className="player-header">
        <button className="icon" aria-label={backLabel} onClick={onExit}>
          <Glyph icon={glyphs.back} />
        </button>
        <div className="player-title">
          <small>{m.lore}</small>
          <strong>{lore.title.es}</strong>
        </div>
        <small>{m.loreSteps[step]}</small>
      </header>
      <progress className="stage-progress" aria-label={m.loreProgress} max={steps.length} value={at} />
      {step === "prep" && (
        <Prep
          lesson={lesson}
          grammar={study.grammar}
          words={study.words}
          reading={false}
          WordNotes={study.pack.WordNotes}
          doneLabel={m.toReading}
          onDone={next}
        />
      )}
      {step === "reading" && <Reading lore={lore} onDone={next} />}
      {step === "questions" && (
        <Questions lesson={lesson} words={study.words} record={record} doneTitle={m.loreDone} onDone={onExit} />
      )}
    </main>
  );
}
