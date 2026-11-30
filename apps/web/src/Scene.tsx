import { useState, type MouseEvent } from "react";
import { es as m } from "@yalda/i18n";
import type { CompiledLesson, CompiledLine } from "@yalda/shared/content";
import { Art, Portrait } from "./Art";
import { AudioButton } from "./AudioButton";
import { imageVar } from "./course";
import { Glyph, glyphs } from "./Icon";
import { ReadingText } from "./ReadingText";
import * as sfx from "./sfx";

/**
 * A line's text: studied-language lines go through `ReadingText` (aids, word sheets) with a
 * translation on demand; interface-language narration is plain localized text.
 */
export function LineText({ line }: { line: CompiledLine }) {
  if (!("tokens" in line)) return <p className="narration-text">{line.text.es}</p>;
  return (
    <>
      <ReadingText sentence={line} details />
      <details className="translation">
        <summary>{m.translate}</summary>
        <p>{line.translation.es}</p>
      </details>
    </>
  );
}

/** Taps on the box advance, except on its own controls (words, audio, translation). */
const onControl = (event: MouseEvent) => !!(event.target as Element).closest("button, summary, details, a");

/**
 * Visual-novel reading (direction §7): background, the speaker's portrait and one text box,
 * advancing line by line with a tap. Narration uses the same box. No exercises inside.
 */
export function LineBox({
  lines,
  background,
  onDone,
  doneLabel,
}: {
  lines: readonly CompiledLine[];
  background?: string;
  onDone: () => void;
  doneLabel: string;
}) {
  const [at, setAt] = useState(0);
  const line = lines[at]!;
  const last = at === lines.length - 1;
  const next = () => {
    sfx.tap();
    if (last) onDone();
    else setAt(at + 1);
  };
  return (
    <div className="vn" style={imageVar("--bg", background)}>
      <div className="vn-stage">
        <Portrait key={line.portrait} src={line.portrait} className="vn-portrait" />
      </div>
      <div
        className={"vn-box " + line.kind}
        onClick={(event) => {
          if (!onControl(event) && !last) next();
        }}
      >
        <div className="vn-speaker">
          <strong>{line.speakerName}</strong>
          <small>{m.lineCount(at + 1, lines.length)}</small>
          {line.audio && <AudioButton key={line.id} src={line.audio} autoPlay label={m.listenLine} />}
        </div>
        <div className="vn-text" key={line.id}>
          <LineText line={line} />
        </div>
        <div className="vn-controls">
          <button className="icon" aria-label={m.previousLine} disabled={at === 0} onClick={() => setAt(at - 1)}>
            <Glyph icon={glyphs.back} />
          </button>
          <button className={last ? "primary" : "primary vn-next"} onClick={next}>
            {last ? doneLabel : m.nextLine}
            <Glyph icon={glyphs.arrow} />
          </button>
        </div>
      </div>
    </div>
  );
}

/** A large panel with its title and a button to go on, before a visual-novel sequence. */
export function PanelOpen({ panel, title, onStart }: { panel: string; title: string; onStart: () => void }) {
  return (
    <div className="scene-open">
      <Art src={panel} alt={m.panelAlt(title)} className="panel-art" />
      <h1>{title}</h1>
      <button className="primary" onClick={onStart}>
        {m.startScene}
        <Glyph icon={glyphs.arrow} />
      </button>
    </div>
  );
}

/** A lesson's scene: the opening panel large, then the dialogue as a visual novel. */
export function Scene({ lesson, onDone }: { lesson: CompiledLesson; onDone: () => void }) {
  const [started, setStarted] = useState(!lesson.scene.panel);
  if (!started && lesson.scene.panel)
    return <PanelOpen panel={lesson.scene.panel} title={lesson.title.es} onStart={() => setStarted(true)} />;
  return <LineBox lines={lesson.scene.lines} background={lesson.scene.background ?? lesson.scene.panel} onDone={onDone} doneLabel={m.toQuestions} />;
}
