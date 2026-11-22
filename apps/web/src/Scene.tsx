import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { es as m } from "@yalda/i18n";
import type { Lesson, Line, Sentence } from "@yalda/shared/content";
import cast from "../../../content/ja/characters/cast.json";
import { AudioButton } from "./AudioButton";
import { portraitChain } from "./course";

type ImageState = "loading" | "ready" | "missing";

/** Probes an illustration without rendering it, so a missing file never shows a broken image. */
export function useImage(src: string | undefined): ImageState {
  const [state, setState] = useState<{ src?: string; value: ImageState }>({ value: "loading" });
  useEffect(() => {
    if (!src) return;
    let alive = true;
    const image = new Image();
    image.onload = () => alive && setState({ src, value: image.naturalWidth ? "ready" : "missing" });
    image.onerror = () => alive && setState({ src, value: "missing" });
    image.src = src;
    return () => {
      alive = false;
    };
  }, [src]);
  if (!src) return "missing";
  return state.src === src ? state.value : "loading";
}

/** A CSS custom property holding an image URL; the layer is simply empty if the file is missing. */
export const imageVar = (name: string, src: string | undefined) =>
  (src ? { [name]: `url("${src}")` } : {}) as CSSProperties;

/** The speaker's face: expression, then cast portrait, then the bare id; hidden if none loads. */
function Portrait({ src }: { src: string }) {
  const chain = portraitChain(src, cast);
  const [n, setN] = useState(0);
  if (n >= chain.length) return <span className="portrait-fallback" aria-hidden="true" />;
  return <img src={chain[n]} alt="" width="56" height="56" onError={() => setN(n + 1)} />;
}

/** A nanashi shown with its line; a CSS silhouette stands in until the drawing exists. */
function Nanashi({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <figure className="nanashi">
      {failed ? (
        <span className="nanashi-fallback" role="img" aria-label={m.monster} />
      ) : (
        <img src={src} alt={m.monster} onError={() => setFailed(true)} />
      )}
    </figure>
  );
}

/** Full-screen key panel at the dramatic beat of a scene, with speed lines and lantern glow. */
function KeyPanel({ src, close }: { src: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className="key-panel" aria-label={m.keyPanel} onCancel={close}>
      <div className="speed-lines" aria-hidden="true" />
      <div className="lantern-glow" aria-hidden="true" />
      {!failed && <img src={src} alt={m.keyPanel} onError={() => setFailed(true)} />}
      <button className="primary" onClick={close}>
        {m.closePanel}
      </button>
    </dialog>
  );
}

function StoryLine({
  line,
  renderSentence,
  openPanel,
}: {
  line: Line;
  renderSentence: (sentence: Sentence) => ReactNode;
  openPanel: (src: string, auto: boolean) => void;
}) {
  // A panel beat only exists once its drawing loads; otherwise the scene just goes on.
  const panel = useImage(line.panel) === "ready" ? line.panel : undefined;
  return (
    <li className={"dialogue panel" + (line.monster ? " haunted" : "")}>
      <div className="speaker">
        <Portrait src={line.portrait} />
        <strong>{line.speaker}</strong>
        <AudioButton src={line.audio} onPlay={panel ? () => openPanel(panel, true) : undefined} />
      </div>
      {line.monster && <Nanashi src={line.monster} />}
      {renderSentence(line)}
      {panel && (
        <button
          className="panel-beat"
          style={imageVar("--panel", panel)}
          onClick={() => openPanel(panel, false)}
        >
          {m.openPanel}
        </button>
      )}
      <details>
        <summary>{m.translate}</summary>
        <p>{line.translation.es}</p>
      </details>
    </li>
  );
}

/** The story screen: navigation-style manga stage behind a clean, legible dialogue. */
export function StoryScene({
  lesson,
  renderSentence,
}: {
  lesson: Lesson;
  renderSentence: (sentence: Sentence) => ReactNode;
}) {
  const [panel, setPanel] = useState<string | null>(null);
  // Playing a line opens its panel once; replaying the line later does not interrupt again.
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  function openPanel(src: string, auto: boolean) {
    if (auto && seen.has(src)) return;
    setSeen(new Set(seen).add(src));
    setPanel(src);
  }
  return (
    <section className="story-stage" style={imageVar("--scene", lesson.scene)}>
      <p className="scene-intro">{lesson.intro.es}</p>
      <ol className="scene">
        {lesson.story.map((line) => (
          <StoryLine key={line.id} line={line} renderSentence={renderSentence} openPanel={openPanel} />
        ))}
      </ol>
      {panel && <KeyPanel key={panel} src={panel} close={() => setPanel(null)} />}
    </section>
  );
}
