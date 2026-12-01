import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { es as m } from "@yalda/i18n";
import type { Lore, Word } from "@yalda/shared/content";
import { Art } from "./Art";
import { AudioButton } from "./AudioButton";
import { Glyph, glyphs } from "./Icon";
import {
  activeSentence,
  bubblePosition,
  cancelsLongPress,
  canPlayContinuously,
  canSeek,
  longPressMs,
  previousSentence,
  scrollTarget,
  type SentenceRef,
} from "./lore";
import { ReadingText, ReadingWord, useOpenWord, useSpaceBetween, useStudiedLang, wordToken } from "./ReadingText";
import { StoryPlayerBar, storySpeeds, type StorySpeed } from "./StoryPlayerBar";

type StudiedLine = Extract<Lore["sections"][number]["lines"][number], { tokens: unknown }>;
type Bubble =
  | { kind: "word"; word: Word; at: SentenceRef; anchor: HTMLElement }
  | { kind: "translation"; text: string; anchor: HTMLElement };

const wordBubble = (word: Word, anchor: HTMLElement, at: SentenceRef): Bubble => ({ kind: "word", word, at, anchor });
const translationBubble = (text: string, anchor: HTMLElement): Bubble => ({ kind: "translation", text, anchor });
const sentenceKey = (at: SentenceRef) => `${at.section}-${at.line}`;
const same = (a: SentenceRef | null, b: SentenceRef) => a?.section === b.section && a.line === b.line;
const ranges = (el: HTMLAudioElement) =>
  Array.from({ length: el.seekable.length }, (_, i) => [el.seekable.start(i), el.seekable.end(i)] as const);
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
/** Height of the fixed player, which bubbles and the gentle scroll keep clear of. */
const playerHeight = () => document.querySelector(".story-player")?.getBoundingClientRect().height ?? 0;

/**
 * A small popover next to its anchor (a word or a sentence), placed in the page so it scrolls
 * with the text. Escape or a tap elsewhere closes it.
 */
function StoryBubble({
  anchor,
  label,
  onClose,
  children,
}: {
  anchor: HTMLElement;
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const spot = bubblePosition(
      anchor.getBoundingClientRect(),
      { width: node.offsetWidth, height: node.offsetHeight },
      { width: document.documentElement.clientWidth, height: window.innerHeight },
      playerHeight(),
    );
    setPlace({ left: spot.left + window.scrollX, top: spot.top + window.scrollY });
    node.focus({ preventScroll: true });
  }, [anchor]);
  useEffect(() => {
    const away = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !anchor.contains(target)) onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [anchor, onClose]);
  return createPortal(
    <div
      ref={ref}
      className="story-bubble"
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      style={place ?? { left: 0, top: 0, visibility: "hidden" }}
    >
      {children}
      <button className="icon story-bubble-close" aria-label={m.closeBubble} onClick={onClose}>
        <Glyph icon={glyphs.close} />
      </button>
    </div>,
    document.body,
  );
}

/**
 * One sentence of the flowing text. A tap outside its words plays from it; a long press (or the
 * context menu: right click, the menu key or Shift+F10) shows its translation.
 */
function StorySentence({
  line,
  at,
  active,
  onSeek,
  onWord,
  onTranslate,
}: {
  line: StudiedLine;
  at: SentenceRef;
  active: boolean;
  onSeek: (at: SentenceRef) => void;
  onWord: (word: Word, anchor: HTMLElement, at: SentenceRef) => void;
  onTranslate: (text: string, anchor: HTMLElement) => void;
}) {
  const press = useRef<{ x: number; y: number; timer: number } | null>(null);
  const longPressed = useRef(false);
  const cancel = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };
  useEffect(() => cancel, []);
  return (
    <span
      className={"story-sentence" + (active ? " active" : "")}
      data-sentence={sentenceKey(at)}
      // Focusable so keyboard users can open its translation with the context-menu key or Shift+F10.
      tabIndex={0}
      onPointerDown={(event) => {
        cancel();
        longPressed.current = false;
        if (event.button !== 0) return;
        const anchor = event.currentTarget;
        press.current = {
          x: event.clientX,
          y: event.clientY,
          timer: window.setTimeout(() => {
            press.current = null;
            longPressed.current = true;
            onTranslate(line.translation.es, anchor);
          }, longPressMs),
        };
      }}
      onPointerMove={(event) => {
        const start = press.current;
        if (start && cancelsLongPress(event.clientX - start.x, event.clientY - start.y)) cancel();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      onContextMenu={(event) => {
        event.preventDefault();
        cancel();
        onTranslate(line.translation.es, event.currentTarget);
      }}
      onClickCapture={(event) => {
        // The tap that ends a long press neither opens a word nor seeks.
        if (!longPressed.current) return;
        longPressed.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
      onClick={(event) => {
        if (!(event.target as Element).closest("button")) onSeek(at);
      }}
    >
      <ReadingText inline sentence={line} onWord={(word, anchor) => onWord(word, anchor, at)} />
    </span>
  );
}

/**
 * The lore reading in story mode (AGENTS.md §3.3): a short illustrated book whose sections flow
 * as paragraphs, played continuously from the joined section clips with the spoken sentence
 * highlighted. Words open a bubble; a long press shows one sentence's translation, never the
 * whole text's.
 */
export function StoryReader({ lore, onDone }: { lore: Lore; onDone: () => void }) {
  const playable = canPlayContinuously(lore);
  const timings = useMemo(() => lore.sections.map((section) => section.timings ?? []), [lore]);
  const audio = useRef<HTMLAudioElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const [section, setSection] = useState(0);
  const [at, setAt] = useState<SentenceRef | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<StorySpeed>(1);
  const [failed, setFailed] = useState(false);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  /** Where to start once the clip (this section's or the next one's) can seek there. */
  const pending = useRef<{ time: number; play: boolean } | null>(null);
  const finished = useRef(false);
  const spaceBetween = useSpaceBetween();
  const studiedLang = useStudiedLang();
  const openWord = useOpenWord();

  async function start(el: HTMLAudioElement) {
    document.querySelectorAll("audio").forEach((other) => {
      if (other !== el) other.pause();
    });
    setFailed(false);
    try {
      await el.play();
    } catch {
      setFailed(true);
    }
  }

  /** Applies a pending seek once the loaded clip can reach it; called again as it loads. */
  function applyPending(el: HTMLAudioElement) {
    const next = pending.current;
    if (!next || el.readyState < HTMLMediaElement.HAVE_METADATA || !canSeek(ranges(el), next.time)) return;
    pending.current = null;
    el.currentTime = next.time;
    if (next.play) void start(el);
  }

  function seek(to: SentenceRef, play: boolean) {
    const el = audio.current;
    if (!el) return;
    finished.current = false;
    setAt(to);
    pending.current = { time: timings[to.section]?.[to.line]?.start ?? 0, play };
    if (to.section !== section) setSection(to.section);
    else {
      if (!play) el.pause();
      applyPending(el);
    }
  }

  function toggle() {
    const el = audio.current;
    if (!el) return;
    if (playing) el.pause();
    else if (finished.current || !at) seek({ section: 0, line: 0 }, true);
    else void start(el);
  }

  // The speed survives section changes: a new source resets the playback rate to the default one.
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    el.defaultPlaybackRate = speed;
    el.playbackRate = speed;
  }, [speed]);

  // Follow the spoken sentence while playing.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const el = audio.current;
      if (el && !pending.current) {
        const line = activeSentence(timings[section] ?? [], el.currentTime);
        const here = { section, line };
        if (line >= 0) setAt((previous) => (same(previous, here) ? previous : here));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, section, timings]);

  // Keep the spoken sentence visible, scrolling gently (instantly with reduced motion).
  useEffect(() => {
    if (!playing || !at) return;
    const node = text.current?.querySelector(`[data-sentence="${sentenceKey(at)}"]`);
    if (!node) return;
    const band = { top: 16, bottom: window.innerHeight - playerHeight() - 16 };
    if (scrollTarget(node.getBoundingClientRect(), band)) {
      node.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
    }
  }, [at, playing]);

  // Leaving the reading stops the story.
  useEffect(() => {
    const el = audio.current;
    return () => el?.pause();
  }, []);

  const closeBubble = useCallback(() => setBubble(null), []);

  return (
    <article className="closing lore-reading story-mode">
      <label className="step-label">{m.loreSteps.reading}</label>
      <h1>{lore.title.es}</h1>
      <p className="story-hint">{m.storyHint}</p>
      <div className="story-text" ref={text}>
        {lore.sections.map((part, s) => (
          <section key={s} className="lore-section">
            {part.panel && <Art src={part.panel} alt={m.panelAlt(lore.title.es)} className="panel-art" />}
            <p className="story-paragraph" lang={studiedLang}>
              {part.lines.map((line, l) => {
                if (!("tokens" in line)) return null;
                const before = part.lines[l - 1];
                const here = { section: s, line: l };
                return (
                  <Fragment key={line.id}>
                    {before && "tokens" in before && before.tokens.length > 0 && line.tokens.length > 0 &&
                      spaceBetween(before.tokens.at(-1)!, line.tokens[0]!) && " "}
                    <StorySentence
                      line={line}
                      at={here}
                      active={same(at, here)}
                      onSeek={(to) => seek(to, true)}
                      onWord={(word, anchor, from) => setBubble(wordBubble(word, anchor, from))}
                      onTranslate={(translation, anchor) => setBubble(translationBubble(translation, anchor))}
                    />
                  </Fragment>
                );
              })}
            </p>
          </section>
        ))}
      </div>
      <div className="step-controls">
        <button className="primary" onClick={onDone}>
          {m.toQuestions}
          <Glyph icon={glyphs.arrow} />
        </button>
      </div>
      {bubble?.kind === "word" && (
        <StoryBubble anchor={bubble.anchor} label={m.wordBubble(bubble.word.surface)} onClose={closeBubble}>
          <h2 lang={studiedLang}>
            <ReadingWord token={wordToken(bubble.word)} showAid interactive={false} />
          </h2>
          <p>{bubble.word.meaning.es}</p>
          <div className="story-bubble-actions">
            {bubble.word.audio && <AudioButton src={bubble.word.audio} label={m.listenWord} />}
            {openWord && (
              <button
                className="ghost-button"
                onClick={() => {
                  const word = bubble.word;
                  closeBubble();
                  openWord(word);
                }}
              >
                {m.openWordSheet}
              </button>
            )}
            {playable && (
              <button
                className="ghost-button"
                onClick={() => {
                  const from = bubble.at;
                  closeBubble();
                  seek(from, true);
                }}
              >
                {m.playFromSentence}
              </button>
            )}
          </div>
        </StoryBubble>
      )}
      {bubble?.kind === "translation" && (
        <StoryBubble anchor={bubble.anchor} label={m.sentenceTranslation} onClose={closeBubble}>
          <p>{bubble.text}</p>
        </StoryBubble>
      )}
      {playable && (
        <>
          <audio
            ref={audio}
            src={lore.sections[section]!.audio}
            preload="auto"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onLoadedMetadata={(event) => {
              event.currentTarget.playbackRate = speed;
              applyPending(event.currentTarget);
            }}
            onProgress={(event) => applyPending(event.currentTarget)}
            onCanPlayThrough={(event) => applyPending(event.currentTarget)}
            onEnded={() => {
              if (section < lore.sections.length - 1) {
                pending.current = { time: 0, play: true };
                setAt({ section: section + 1, line: 0 });
                setSection(section + 1);
              } else {
                finished.current = true;
                setPlaying(false);
              }
            }}
          />
          <StoryPlayerBar
            playing={playing}
            speed={speed}
            failed={failed}
            onToggle={toggle}
            onPrevious={() => seek(previousSentence(at ?? { section: 0, line: 0 }, audio.current?.currentTime ?? 0, timings), playing)}
            onSpeed={() => setSpeed(storySpeeds.find((option) => option !== speed)!)}
          />
        </>
      )}
    </article>
  );
}
