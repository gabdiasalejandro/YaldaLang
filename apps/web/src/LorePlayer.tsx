import { useEffect, useMemo, useRef, useState } from "react";
import { es as m } from "@yalda/i18n";
import type { Lore } from "@yalda/shared/content";
import { Questions, type RecordEvent } from "./ChapterPlayer";
import type { StudyContent } from "./course";
import { Glyph, glyphs } from "./Icon";
import { loreKind, loreLesson, loreSteps } from "./lore";
import { Prep } from "./Prep";
import { StoryReader } from "./StoryReader";

/**
 * A lore story (roadmap §7.1): the preparation of its new words (skippable), the reading in story
 * mode (StoryReader) and comprehension questions with retry. Completing the questions records `lesson-completed` with the lore id and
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
  /** Where the back button returns: the path or Historias. */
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
          <small>{m.loreKinds[loreKind(lore)]}</small>
          <strong>{lore.title.es}</strong>
        </div>
        <small>{m.loreSteps[step]}</small>
      </header>
      <progress className="stage-progress" aria-label={m.loreProgress} max={steps.length} value={at} />
      {step === "prep" && (
        <button className="ghost-button lore-skip" onClick={next}>
          {m.skipToReading}
          <Glyph icon={glyphs.arrow} />
        </button>
      )}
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
      {step === "reading" && <StoryReader lore={lore} onDone={next} />}
      {step === "questions" && (
        <Questions lesson={lesson} words={study.words} record={record} doneTitle={m.loreDone[loreKind(lore)]} onDone={onExit} />
      )}
    </main>
  );
}
