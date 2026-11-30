import { es as m } from "@yalda/i18n";
import type { Lore } from "@yalda/shared/content";
import { Art } from "./Art";
import { Glyph, glyphs } from "./Icon";
import { libraryEntries } from "./lore";

/**
 * The story's library (roadmap §7.1): every lore story of the selected story × language, read or
 * recommended after a chapter. Nothing is locked; any of them can be (re)read.
 */
export function Library({
  lore,
  completed,
  ready,
  onOpen,
}: {
  lore: readonly Lore[];
  completed: ReadonlySet<string>;
  ready: boolean;
  onOpen: (lore: Lore) => void;
}) {
  return (
    <section className="library" aria-label={m.library}>
      <p className="library-info">{m.libraryInfo}</p>
      <ul className="library-list">
        {libraryEntries(lore, completed).map(({ lore: item, read, after }) => (
          <li key={item.id}>
            <button className="library-entry" disabled={!ready} onClick={() => onOpen(item)}>
              <Art src={item.cover} alt={m.coverAlt(item.title.es)} className="library-cover" />
              <span className="library-text">
                <small>{m.lore}</small>
                <strong>{item.title.es}</strong>
                <span className={read ? "mode-chip" : "review-chip"}>{read ? m.loreRead : m.recommendedAfter(after)}</span>
              </span>
              <Glyph icon={glyphs.arrow} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
