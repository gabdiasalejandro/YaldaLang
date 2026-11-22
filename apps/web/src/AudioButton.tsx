import { useEffect, useRef, useState } from "react";
import { es as m } from "@yalda/i18n";
import { Glyph, glyphs } from "./Icon";

/** Plays one clip at a time. With autoPlay it starts once when shown (e.g. a new word card). */
export function AudioButton({
  src,
  autoPlay = false,
  label = m.listen,
  onPlay,
}: {
  src: string;
  autoPlay?: boolean;
  /** Accessible name of the play button; dialogue lines keep the default. */
  label?: string;
  /** Called each time the clip starts, e.g. to open a key panel at its beat. */
  onPlay?: () => void;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  async function play() {
    const el = audio.current;
    if (!el) return;
    document.querySelectorAll("audio").forEach((other) => {
      if (other !== el) other.pause();
    });
    el.currentTime = 0;
    setFailed(false);
    try {
      await el.play();
    } catch {
      setFailed(true);
    }
  }
  useEffect(() => {
    if (!autoPlay) return;
    const el = audio.current;
    document.querySelectorAll("audio").forEach((other) => {
      if (other !== el) other.pause();
    });
    // A blocked autoplay is not an error: the button still works.
    el?.play().catch(() => undefined);
    return () => el?.pause();
  }, [autoPlay, src]);
  return (
    <>
      <audio
        ref={audio}
        src={src}
        preload={autoPlay ? "auto" : "none"}
        onPlay={() => {
          setPlaying(true);
          onPlay?.();
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <button
        className="audio"
        aria-label={playing ? m.audioStop : label}
        onClick={() => {
          const el = audio.current;
          if (el && playing) {
            el.pause();
            el.currentTime = 0;
          } else void play();
        }}
      >
        <Glyph icon={playing ? glyphs.stop : glyphs.sound} />
      </button>
      {failed && <small role="alert">{m.retryAudio}</small>}
    </>
  );
}
