import { es as m } from "@yalda/i18n";
import { Glyph, glyphs } from "./Icon";

/** Speeds the story player toggles between. */
export const storySpeeds = [1, 0.8] as const;
export type StorySpeed = (typeof storySpeeds)[number];

const play = <path d="M8 5.5v13l10.5-6.5z" />;
const previous = <path d="M6 5v14m12-13-8.5 6 8.5 6z" />;

/** The story mode's fixed bottom player: previous sentence, play/pause and the speed toggle. */
export function StoryPlayerBar({
  playing,
  speed,
  failed,
  onToggle,
  onPrevious,
  onSpeed,
}: {
  playing: boolean;
  speed: StorySpeed;
  /** The last play attempt was refused (e.g. a blocked or missing clip). */
  failed: boolean;
  onToggle: () => void;
  onPrevious: () => void;
  onSpeed: () => void;
}) {
  return (
    <div className="story-player" role="region" aria-label={m.storyPlayer}>
      {failed && <small role="alert">{m.retryAudio}</small>}
      <div className="story-player-controls">
        <button className="story-control" aria-label={m.storyPrevious} onClick={onPrevious}>
          <Glyph icon={previous} />
        </button>
        <button
          className="story-control story-play"
          aria-label={playing ? m.storyPause : m.storyPlay}
          onClick={onToggle}
        >
          <Glyph icon={playing ? glyphs.pause : play} />
        </button>
        <button className="story-control story-speed" aria-label={m.storySpeed(speed)} onClick={onSpeed}>
          {m.storySpeedValue(speed)}
        </button>
      </div>
    </div>
  );
}
