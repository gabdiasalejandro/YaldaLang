# Akitsu arc: fixed image paths (shared by ja and de chapters)

All paths under `apps/web/public/stories/fantasy/`; chapter JSON references them as
`/stories/fantasy/<path>`. Same images for ja and de. Formats: covers 2:1 1080×600; panels and
backgrounds 4:5 1080×1350; portraits 1:1 640×640.

## Per chapter
| Ch | Cover | Lesson panels | Closing |
|---|---|---|---|
| 06 | covers/ch06.webp | panels/ch06-l1-throne, ch06-l2-departure, ch06-l3-packing | panels/ch06-closing (Tanya on a capital roof with the ship ticket) |
| 07 | covers/ch07.webp | panels/ch07-l1-deck, ch07-l2-thief, ch07-l3-bow | panels/ch07-closing (fog, Akitsu port) |
| 08 | covers/ch08.webp | panels/ch08-l1-shrine-seal, ch08-l2-bridge-duel, ch08-l3-elder-face | panels/ch08-closing |
| 09 | covers/ch09.webp | panels/ch09-l1-two-elders, ch09-l2-confession, ch09-l3-essence | panels/ch09-closing (fox with Tsuru's face in the forest) |
| 10 | covers/ch10.webp | panels/ch10-l1-argument, ch10-l2-permission, ch10-l3-two-tsurus | panels/ch10-closing |
| 11 | covers/ch11.webp | panels/ch11-l1-help-me, ch11-l2-question, ch11-l3-raiko-arrives | panels/ch11-closing |
| 12 | covers/ch12.webp | panels/ch12-l1-alone, ch12-l2-second-duel, ch12-l3-tsuru-finds | panels/ch12-closing (campfire) |
| 13 | covers/ch13.webp | panels/ch13-l1-plan, ch13-l2-fox-talk | panels/ch13-closing |
| 14 | covers/ch14.webp | panels/ch14-l1-fog-battle, ch14-l2-third-duel | panels/ch14-closing |
| 15 | covers/ch15.webp | panels/ch15-l1-seal, ch15-l2-port | panels/ch15-closing |
(all panel files end in `.webp`)

## Backgrounds (visual-novel scenes, no characters)
backgrounds/throne-hall.webp (ch06 L1) · backgrounds/barracks-courtyard.webp (existing; ch06 L2) ·
backgrounds/map-hall.webp (existing; ch06 L3) · backgrounds/port-ship-deck.webp (ch07) ·
backgrounds/akitsu-port-fog.webp · backgrounds/akitsu-village-terraces.webp (village square, elder's house exterior) ·
backgrounds/akitsu-shrine.webp · backgrounds/akitsu-wooden-bridge.webp · backgrounds/cedar-forest-night.webp ·
backgrounds/campfire-night.webp (existing).

## Portraits (characters/)
Existing reused: aljoscha-neutral/grin, brunhild-neutral/annoyed, tsuru-neutral/curious, volker-neutral/proud,
vasilisa-neutral/stern/amused, tanya-neutral/smirk/scared (check exact existing names in arte.md §7/§9).
New: raiko-neutral, raiko-smirk, kuzu-fox, kuzu-tsuru, tsuru-sad, tsuru-determined, aljoscha-hurt,
aljoscha-determined, berendei-neutral, court-mage-neutral, elder-neutral.
Speaker ids for new characters: raiko, kuzu, berendei, court-mage, elder (add to content/stories/fantasy/characters.json with voices per language, following existing entries).
