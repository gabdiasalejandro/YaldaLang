import { useMemo, useState } from "react";
import { completeDiagnostic, diagnosticItems, scoreDiagnostic, type Event } from "@yalda/engine";
import { es as m } from "@yalda/i18n";
import type { Exercise } from "@yalda/shared/content";
import { ExerciseView } from "./Exercise";
import { Glyph, glyphs } from "./Icon";
import type { RecordEvent } from "./ChapterPlayer";
import type { StudyContent } from "./course";

/**
 * The optional grammar diagnostic (direction §6): items of each syllabus unit in order; the
 * viewer may stop early and unanswered items count as not known. Known grammar sends the
 * chapters that introduce it into reading mode.
 */
export function Diagnostic({
  study,
  record,
  readingChapters,
  onExit,
}: {
  study: StudyContent;
  record: RecordEvent;
  /** Chapters in reading mode for a given event history, to report the result. */
  readingChapters: (events: Event[]) => number;
  onExit: () => void;
}) {
  const { language, words } = study;
  const groups = useMemo(
    () => diagnosticItems<Exercise>(language.syllabus, language.grammar).filter(group => group.items.length),
    [language],
  );
  const items = useMemo(() => groups.flatMap(group => group.items.map(item => ({ ...item, unit: group.unit }))), [groups]);
  const units = new Map(language.syllabus.units.map(unit => [unit.id, unit]));
  const [stage, setStage] = useState<"intro" | "items" | "done">("intro");
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<{ known: number; reading: number }>();
  const [busy, setBusy] = useState(false);

  async function finish(final: Record<string, boolean>) {
    if (busy) return;
    setBusy(true);
    const known = scoreDiagnostic(items, final);
    let history: Event[] | undefined;
    const ok = await record(completeDiagnostic(language.language.id, known).then((events) => (history = events)));
    setBusy(false);
    if (!ok || !history) return;
    setResult({ known: known.length, reading: readingChapters(history) });
    setStage("done");
  }

  if (stage === "done" && result)
    return (
      <section className="done">
        <div className="victory">
          <Glyph icon={glyphs.check} />
        </div>
        <h1>{m.diagnosticDone}</h1>
        <p>{m.diagnosticKnown(result.known)}</p>
        <p>{m.diagnosticReading(result.reading)}</p>
        <button className="primary" onClick={onExit}>
          {m.back}
          <Glyph icon={glyphs.arrow} />
        </button>
      </section>
    );
  if (stage === "intro" || !items.length)
    return (
      <section className="diagnostic-intro">
        <label className="step-label">{language.language.name.es}</label>
        <h1>{m.diagnosticTitle}</h1>
        <p>{items.length ? m.diagnosticInfo : m.diagnosticEmpty}</p>
        {!!items.length && (
          <button className="primary" onClick={() => setStage("items")}>
            {m.diagnosticStart}
            <Glyph icon={glyphs.arrow} />
          </button>
        )}
      </section>
    );
  const current = items[at]!;
  const unit = units.get(current.unit);
  const advance = (final: Record<string, boolean>) => {
    if (at + 1 < items.length) setAt(at + 1);
    else void finish(final);
  };
  return (
    <section className="diagnostic">
      <label className="step-label">{unit ? m.unitLabel(unit.level, unit.title.es) : current.unit}</label>
      <small>{m.questionCount(at + 1, items.length)}</small>
      <ExerciseView
        key={current.key}
        exercise={current.item}
        once
        words={words}
        onAnswer={(correct) => setAnswers({ ...answers, [current.key]: correct })}
        onDone={(correct) => advance({ ...answers, [current.key]: correct })}
      />
      <button className="ghost-button" disabled={busy} onClick={() => void finish(answers)}>
        {m.diagnosticStop}
      </button>
    </section>
  );
}
