import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { es as m } from "@yalda/i18n";
import type { ComicBlock, ComicPage, Lesson, Line, Sentence, Word } from "@yalda/shared/content";
import cast from "../../../content/ja/characters/cast.json";
import { AudioButton } from "./AudioButton";
import { ReadingWord, wordToken } from "./ReadingText";
import { Glyph, glyphs } from "./Icon";
import { portraitChain } from "./course";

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

function ComicImage({
  src,
  keyArt = false,
  fallback = null,
  alt,
}: {
  src: string;
  keyArt?: boolean;
  fallback?: ReactNode;
  alt?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed && (fallback || !alt)) return fallback;
  if (failed)
    return (
      <figure className={"comic-art comic-placeholder " + (keyArt ? "beat" : "setting")} role="img" aria-label={alt}>
        <span className="comic-placeholder-tag">{m.imagePending}</span>
        <figcaption>{alt}</figcaption>
      </figure>
    );
  return (
    <img
      className={"comic-art " + (keyArt ? "beat" : "setting")}
      src={src}
      alt={alt ?? (keyArt ? m.keyPanel : "")}
      width="1080"
      height="1350"
      onError={() => setFailed(true)}
    />
  );
}

type Playback = { status: "idle" } | { status: "scene" | "paused" | "line"; index: number };

export function StoryScene({
  lesson,
  pages,
  renderSentence,
  openWord,
}: {
  lesson: Lesson;
  pages?: ComicPage[];
  renderSentence: (sentence: Sentence) => ReactNode;
  openWord: (word: Word) => void;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const lines = useRef<(HTMLLIElement | null)[]>([]);
  const attempt = useRef(0);
  const [playback, setPlayback] = useState<Playback>({ status: "idle" });
  const [failed, setFailed] = useState(false);
  const listening = playback.status === "scene";
  const paused = playback.status === "paused";
  const active = playback.status === "scene" || playback.status === "line" ? playback.index : null;
  const byId = new Map(lesson.story.map(line => [line.id, line]));
  const story = pages
    ? pages.flatMap(page => page.blocks.flatMap(block =>
      block.kind === "dialogue" ? block.lineIds.map(id => byId.get(id)!) : []))
    : lesson.story;
  const indices = new Map(story.map((line, index) => [line.id, index]));
  const firstSpeaker = story[0]?.speaker;

  useEffect(() => {
    const player = audio.current;
    return () => {
      attempt.current++;
      player?.pause();
    };
  }, []);

  async function play(index: number, continuous: boolean, resume = false) {
    const player = audio.current;
    if (!player) return;
    const request = ++attempt.current;
    setPlayback({ status: continuous ? "scene" : "line", index });
    setFailed(false);
    document.querySelectorAll("audio").forEach((other) => {
      if (other !== player) other.pause();
    });
    const src = story[index].audio;
    if (player.getAttribute("src") !== src) player.src = src;
    else if (player.error) player.load();
    else if (!resume) player.currentTime = 0;
    try {
      await player.play();
    } catch {
      if (request !== attempt.current) return;
      setPlayback(continuous ? { status: "paused", index } : { status: "idle" });
      setFailed(true);
    }
  }

  function pause() {
    attempt.current++;
    audio.current?.pause();
    setPlayback(current => {
      if (current.status === "scene") return { status: "paused", index: current.index };
      return current.status === "line" ? { status: "idle" } : current;
    });
  }

  function advance() {
    if (!audio.current?.ended || playback.status === "idle" || playback.status === "paused") return;
    const next = playback.index + 1;
    if (playback.status === "scene" && next < story.length) {
      lines.current[next]?.scrollIntoView({ block: "nearest" });
      void play(next, true);
      return;
    }
    setPlayback({ status: "idle" });
  }

  function dialogue(line: Line) {
    const index = indices.get(line.id)!;
    return (
      <li
        className={line.speaker === firstSpeaker ? "dialogue" : "dialogue other-speaker"}
        key={line.id}
        ref={(element) => {
          lines.current[index] = element;
        }}
        data-speaking={active === index}
      >
        {line.panel ? (
          <ComicImage
            src={line.panel}
            keyArt
            fallback={line.monster && <Nanashi src={line.monster} />}
          />
        ) : line.monster && <Nanashi src={line.monster} />}
        <div className="comic-bubble">
          <div className="speaker">
            <Portrait src={line.portrait} />
            <strong>{line.speaker}</strong>
            <button
              className="audio"
              aria-label={active === index ? (listening ? m.pauseScene : m.audioStop) : m.listen}
              onClick={() => {
                if (active === index) pause();
                else void play(index, false);
              }}
            >
              <Glyph icon={active === index ? glyphs.pause : glyphs.sound} />
            </button>
          </div>
          {renderSentence(line)}
          <details>
            <summary>{m.translate}</summary>
            <p>{line.translation.es}</p>
          </details>
        </div>
      </li>
    );
  }

  function renderBlock(block: ComicBlock) {
    switch (block.kind) {
      case "panel":
        return (
          <ComicImage
            src={block.image}
            keyArt={block.fit !== "wide"}
            alt={block.alt.es}
          />
        );
      case "caption":
        return <p className="comic-caption">{block.text.es}</p>;
      case "intro": {
        const words = block.wordIds
          .filter(id => lesson.cards.includes(id))
          .map(id => lesson.vocab.find(word => word.id === id)!);
        if (!words.length && !block.grammarIds.length) return null;
        return (
          <div className="comic-intro">
            {!!words.length && (
              <section className="comic-words" aria-label={m.newWords}>
                <strong className="comic-intro-label">{m.newWords}</strong>
                {words.map(word => (
                  <div className="comic-term" key={word.id}>
                    <button className="comic-term-word" onClick={() => {
                      pause();
                      openWord(word);
                    }}>
                      <ReadingWord token={wordToken(word)} showAid interactive={false} />
                      <span>{word.meaning.es}</span>
                    </button>
                    {word.audio && <AudioButton src={word.audio} label={m.listenWord} onPlay={pause} />}
                  </div>
                ))}
              </section>
            )}
            {block.grammarIds.map(id => {
              const grammar = lesson.grammar.find(item => item.id === id)!;
              return (
                <section key={id} className="comic-grammar">
                  <strong className="comic-intro-label">{grammar.title.es}</strong>
                  <p className="comic-grammar-pattern" lang="ja">{grammar.pattern}</p>
                  <p>{grammar.brief?.es ?? grammar.casual.es}</p>
                  <details>
                    <summary>{m.structureExamples}</summary>
                    <p><strong>{m.casual}</strong> {grammar.casual.es}</p>
                    {renderSentence(grammar.examples[0]!)}
                    <p><strong>{m.formal}</strong> {grammar.formal.es}</p>
                    {renderSentence(grammar.examples[1]!)}
                    {grammar.anime && <p>{grammar.anime.es}</p>}
                  </details>
                </section>
              );
            })}
          </div>
        );
      }
      case "dialogue":
        return <ol className="scene">{block.lineIds.map(id => dialogue(byId.get(id)!))}</ol>;
    }
  }

  return (
    <section className="story-stage">
      <audio ref={audio} onEnded={advance} />
      {story.length > 0 && (
        <div className="comic-controls">
          <button
            className="comic-listen"
            onClick={() => {
              if (listening) pause();
              else {
                const toolbar = document.querySelector(".comic-player .player-header");
                const offset = toolbar ? toolbar.getBoundingClientRect().bottom + 56 : 68;
                const visible = lines.current.findIndex(line => line && line.getBoundingClientRect().bottom > offset);
                const index = paused ? playback.index : Math.max(0, visible);
                lines.current[index]?.scrollIntoView({ block: "nearest" });
                void play(index, true, paused);
              }
            }}
          >
            <Glyph icon={listening ? glyphs.pause : glyphs.sound} />
            {listening ? m.pauseScene : paused ? m.resumeScene : m.listenScene}
          </button>
          {failed && <small role="alert">{m.retryAudio}</small>}
        </div>
      )}
      {pages ? pages.map((page, i) => (
        <div className="comic-page" key={i}>
          {page.blocks.map((block, j) => (
            <div className="comic-block" key={j} id={"comic-" + i + "-" + j} data-comic-anchor={i + "-" + j}>
              {renderBlock(block)}
            </div>
          ))}
        </div>
      )) : (
        <>
          <p className="scene-intro">{lesson.intro.es}</p>
          {lesson.scene && <ComicImage src={lesson.scene} />}
          <ol className="scene">{story.map(dialogue)}</ol>
        </>
      )}
    </section>
  );
}
