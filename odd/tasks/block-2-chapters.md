# Block 2: chapters 11–18 (El puente de los nombres)

Objective: plan and produce chapters 11–18 with subagents, covering roadmap priorities 65–128 plus 様, while a frozen build stays on port 5174.
Branch: feat/block-2-chapters. Delivery: ask-on-risk (one commit per chapter). Runner: `pnpm audio` + `pnpm check`, then `tools/corpus/benchmark.py` at block close.

## Specs

- S1 Frozen preview: "déjame en el puerto en el que corre ahorita la sesión que está corriendo creo que es el 5174 una instancia compilado o que no se mueva".
- S2 Chapters: "mientras ve haciendo los capítulos del 11 al 18. Con subagentes." Scope from `docs/roadmap-anime.md` (block 2, priorities 65–128) and `docs/bloques/bloque-1.md` §15 (skips and 様).
- S3 Quick estimate of chapters for 80 % content coverage excluding names and episode-specific terms ("a groso modo solo una estimación").

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T0 | S3 | inline | done: ~460–550 lemmas, ~40–50 more chapters | — |
| T1 | S1 | inline | done: snapshot `~/.cache/yaldalang-preview/74f994b-202611230343` served by `vite preview` on 127.0.0.1:5174 | — |
| T2 | S2 plan `docs/bloques/bloque-2.md` | delegated (writer: context backstop; plan needs world, curriculum, CSV, block 1) | done | bf4d4ed | |
| T3–T10 | S2 chapters 11–18, one per task | delegated sequentially (i+1 makes each chapter depend on the previous one) | done | 9ffc03c, 3071ee4, d3cdf74, e283ed0, 6801190, f3f4d7d, c338027, bb22549 |
| T11 | S2 block close: benchmark, roadmap table | inline | done | closure commit |

## Log

- L1 (2026-11-23, user): "Mi idea es hacer otro curso más adelante con historias clásicas de Japón, lo mismo con Rusia para ruso y Alemania para alemán, y seguramente haríamos que se cargaran desde un backend. En fin, un encargo, déjame en el puerto en el que corre ahorita la sesión que está corriendo creo que es el 5174 una instancia compilado o que no se mueva y mientras ve haciendo los capítulos del 11 al 18. Con subagentes. Antes contéstame lo de cuántos capítulos tomaría más o menos cubrir el 80% del contenido (excluyendo nombres, técnicas y cosas muy específicas que se entenderían pir cobtexto), a groso modo solo una estimación, no necesito una comprobación exhaustiva."
- L2: Chapters cannot run in parallel: `pnpm content` validates i+1 against all earlier chapters and `pnpm audio` rewrites one shared manifest. Writers run one after another in the main tree; the parent commits only chapter files, leaving the user's uncommitted images and `docs/imagenes-pendientes.md` out.
- L4: Plan open points: one-mora cards (手, 名, 死) fall back to F if audio fails; new world rule R8 and Nazukeoya's past go into `docs/world.md`; six new speakers need voices; 8 corpus-specific lemmas replaced by substitutes, so MHA may land under 53,1 %. T3 (chapter 11) writer launched.
- L5: Plan committed (bf4d4ed); earlier work committed apart (b2174cc TTS, c0191c2 SRS). T3 chapter 11 done (9ffc03c): 6 sessions, 7 cards; 手 became F (Piper cannot render て alone); `pnpm content` and `pnpm check` pass; arc-11 MHA E2 44,9 %, JJK E2 39,5 % content. T4 chapter 12 writer launched.
- L6: T4 chapter 12 done (3071ee4): 6 sessions, 6 cards, grammar nagara/shi-reasons/te-shimau; checks pass; arc-12 MHA E2 46,0 %, JJK E2 40,6 %. Chapter 13 writer launched.
- L7: Chapter 13 done (d3cdf74): 6 sessions, 5 cards, grammar volitional/tsumori/imperative/te-oku; checks pass; arc-13 MHA E2 46,8 %, JJK E2 41,5 %. Writers may now add `forms` to any existing vocab entry (chapter 13 could not use あった). Chapter 14 writer launched.
- L8: Chapter 14 done (e283ed0): 6 sessions, 5 cards, grammar ba-conditional/toori-ni/you-ni (様 covered), new speaker `mother`; checks pass; arc-14 MHA E2 48,0 %, JJK E2 42,2 %. Chapter 15 writer launched (Nazukeoya, possible R8).
- L9: Chapter 15 done (6801190): 5 sessions, 5 cards, grammar passive/no-nominalizer/tame-ni; 名 and 自分 became F (Piper card audio fails); 取る advanced (block 3 skips it); Nazukeoya's past in world.md §3.2, R8 left for chapter 18; arc-15 MHA E2 49,0 %, JJK E2 43,3 %. Chapter 16 writer hit the account's 5-hour usage limit and was resumed. User: "No, go ahead" (no objection to the R8 rule).
- L10: Chapter 16 done (f3f4d7d): 6 sessions, 6 cards, grammar kadouka/giving-receiving/te-miru/sou-appearance; 死 became F; Hayato leaves without his name; arc-16 MHA E2 51,2 %, JJK E2 44,8 %. Chapter 17 writer launched.
- L11: Chapter 17 done (c338027): 6 sessions, 6 cards (俺 and 一人 taught), grammar tokoro/bakari/sugiru/yasui-nikui, speaker `mio`; arc-17 MHA E2 51,5 %, JJK E2 46,2 %. Chapter 18 writer launched (R8, finale).
- L12: Chapter 18 done (bb22549): 6 sessions, 5 cards, R8 in world.md. Block closed: 234 lemmas, MHA E2 52,4 % (target 53,1 %), JJK E2 47,2 % (target 45,5 %); 56/64 priorities, 8 series terms out. Open follow-up: TTS card audio for one-mora and ん-final readings (手, 名, 自分, 死 lost their cards).
- L3: Uncommitted work from earlier requests (flashcards, TTS readings, mastery score) is carried on this branch and not part of chapter commits.
