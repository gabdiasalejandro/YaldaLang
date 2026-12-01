import { useState } from "react";
import { es as m } from "@yalda/i18n";
import type { Chapter, FeaturedCharacter, Lore } from "@yalda/shared/content";
import { Art, Portrait } from "./Art";
import { Glyph, glyphs } from "./Icon";
import { featuredCharacters, lastCompletedChapter, libraryEntries, shelf, type ShelfFilter } from "./lore";

const filters = ["all", "recommended", "character", "read"] as const satisfies readonly ShelfFilter["by"][];

function CharacterChip({ character }: { character: FeaturedCharacter }) {
  return (
    <span className="character-chip">
      <Portrait src={character.portrait} className="character-chip-portrait" />
      {character.name}
    </span>
  );
}

/**
 * The Historias section (AGENTS.md §3.3): every legend and review story of the selected story ×
 * language, read or recommended after a chapter. The filters only narrow the list: nothing is locked.
 */
export function Stories({
  lore,
  chapters,
  completed,
  ready,
  onOpen,
}: {
  lore: readonly Lore[];
  chapters: readonly Chapter[];
  completed: ReadonlySet<string>;
  ready: boolean;
  onOpen: (lore: Lore) => void;
}) {
  const [by, setBy] = useState<ShelfFilter["by"]>("all");
  const characters = featuredCharacters(lore);
  const [picked, setPicked] = useState<string>();
  const character = characters.find(item => item.id === picked)?.id ?? characters[0]?.id;

  if (!lore.length)
    return (
      <section className="library" aria-label={m.stories}>
        <p className="library-empty">{m.storiesEmptyFilter.all}</p>
      </section>
    );

  const filter: ShelfFilter = by === "character" ? { by, character: character ?? "" } : { by };
  const shown = shelf(libraryEntries(lore, completed), filter, lastCompletedChapter(chapters, completed));
  return (
    <section className="library" aria-label={m.stories}>
      <p className="library-info">{m.storiesInfo}</p>
      <div className="options story-filters" role="group" aria-label={m.storyFilterLabel}>
        {filters.map(option => (
          <button key={option} aria-pressed={option === by} onClick={() => setBy(option)}>
            {m.storyFilters[option]}
          </button>
        ))}
      </div>
      {by === "character" && !!characters.length && (
        <div className="character-filter" role="group" aria-label={m.characterFilterLabel}>
          {characters.map(item => (
            <button key={item.id} aria-pressed={item.id === character} onClick={() => setPicked(item.id)}>
              <CharacterChip character={item} />
            </button>
          ))}
        </div>
      )}
      {by === "character" && !characters.length ? (
        <p className="library-empty">{m.noFeaturedCharacters}</p>
      ) : !shown.length ? (
        <p className="library-empty">{m.storiesEmptyFilter[by]}</p>
      ) : (
        <ul className="library-list">
          {shown.map(({ lore: item, read, after, kind, featuring }) => (
            <li key={item.id}>
              <button className={"library-entry library-" + kind} disabled={!ready} onClick={() => onOpen(item)}>
                <Art src={item.cover} alt={m.coverAlt(item.title.es)} className="library-cover" />
                <span className="library-text">
                  <small>{m.loreKinds[kind]}</small>
                  <strong>{item.title.es}</strong>
                  {!!featuring.length && (
                    <span className="character-chips" role="group" aria-label={m.featuredCharacters}>
                      {featuring.map(character => (
                        <CharacterChip key={character.id} character={character} />
                      ))}
                    </span>
                  )}
                  <span className={read ? "mode-chip" : "review-chip"}>{read ? m.loreRead : m.recommendedAfter(after)}</span>
                </span>
                <Glyph icon={glyphs.arrow} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
