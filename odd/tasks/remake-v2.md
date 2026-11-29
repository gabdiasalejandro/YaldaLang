Remake v2: syllabus-per-language, multi-story, new chapter format, grammar cards, diagnostic, de/ru mini modules.
Branch: feat/remake-v2 · Delivery: ask-on-risk · Runner: pnpm check (vitest, tsc, eslint, content validation).
Direction source: docs/direccion-remake.md (agreed with the user 2026-11-29).

## Specs

- S1: Direction doc `docs/direccion-remake.md` is the agreed product direction; implementation follows it.
- S2: User request (verbatim): "también me gustaría que anotaras la trama de la historia de fantasía para el futuro."
- S3: User request (verbatim): "Checamos la parte técnica, establecemos roadmap, cosas que se necesiten de arte, un poquito de dirección artística para cuando tengamos que dejárselo a Codex para las imágenes. Y pues ya te pones a trabajar."
- S4: Story-writing guide based on narrative structure and worldbuilding (direction §11).
- S5: Architecture: easy to find, as modular as possible, migratable (direction §12).
- S6: Current chapters 1–18 archived in repo `legacy/`, not shown in app; earned cards preserved (direction §10).
- S7: Syllabus per language independent of stories; stories declare languages and syllabus range (direction §3).
- S8: New chapter format: recap → lessons (prep → scene → questions) → closing prose with evaluation (direction §4, §7).
- S9: Grammar SRS cards linked to vocabulary; no blocking; failed points reviewed sooner (direction §5).
- S10: Diagnostic tests grammar only; known chapters enter reading mode (direction §6).
- S11: Tokyo story ja-only remade in new format reusing beats and art (direction §8.1).
- S12: Fantasy chapter 1 in de, ru, ja; de/ru mini modules (direction §8.2, §9).
- S13 (user, verbatim): "el audio alemán solo funciona en Brunilde y el protagonista en los demás no se entiende nada."
- S14 (user, verbatim): "los nombres no deberían estar en vocabulario"
- S15 (user, verbatim): "Tanto en ruso como ademán las palabras no tienen espacios"
- S16 (user, verbatim): "me gustaría que se diera primero vocabulario y después gramática, porque la gramática empieza usando palabras que se explican después, pero no en un bloque largo, en cards que vas pasando como en Busuu"
- S17 (user, verbatim): "Excepto los circuitos con palomita cuando completas un nivel, sería mejor un pequeño sello de completado arriba a la derecha."

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S2, S4 | delegated (parallel docs unit) | done | 63e394c |
| T2 | S5 | delegated explorer (mapping trigger) | done | — |
| T3 | S3, S5 | inline: technical design + roadmap (docs/arquitectura-remake.md) | done | see log |
| T4 | S5, S6, S7, S8 | delegated (parallel: foundation phases 1–2; context backstop) | done; verifier: deck preserved (7 scenarios identical); open: test through real app wiring (assigned to T9) | 30a31d0 |
| T5 | S12 | delegated (parallel: tools/tts de/ru adapters) | done | see git log (feat(tts)) |
| T6 | S9, S10 | delegated (parallel): engine grammar cards, diagnostic, reading mode | done | 998dbe1 |
| T7a | S11, S12 | delegated (parallel): ja content (N5 syllabus, Tokyo c01, fantasy ja c01) | done (parent fixed nested image paths + 2 tests) | e14b851 |
| T7b | S12 | delegated (parallel with T9): de/ru content | done | f51df93 |
| T8 | S12 | delegated (parallel): lang-de, lang-ru packs | done | 152acc6 |
| T9 | S8, S10 | delegated (context backstop): web player, selection, diagnostic, grammar review, reading-aid fix, L4 wiring test | done | 9de6765 |
| T10 | S3 | inline: audio for ja/de/ru, strict content build, pnpm check, preview + Cloudflare quick tunnel | done (tunnel is temporary) | 663674d, 9de6765 |
| T11 | S13 | delegated (parallel): German voices intelligibility (ASR-checked) | in progress | — |
| T12 | S14 | delegated (parallel): proper names out of vocabulary (schema, compiler, content) | in progress | — |
| T13 | S15, S16, S17 | delegated (parallel): word spacing per pack, Busuu-style prep cards vocab→grammar, completed stamp | in progress | — |

## Log

- L1 (2026-11-29, user, verbatim): "Lo veo bien. De hecho, también me gustaría que anotaras la trama de la historia de fantasía para el futuro. Checamos la parte técnica, establecemos roadmap, cosas que se necesiten de arte, un poquito de dirección artística para cuando tengamos que dejárselo a Codex para las imágenes. Y pues ya te pones a trabajar."
- L2: Earlier the user authorized installing tools and asked that parts be delegated to subagents to keep the parent context small.
- L3: T1 and T2 launched in parallel (disjoint surfaces: docs/stories/** + docs/guia-historias.md vs read-only).
- L4 (2026-11-29): Independent verifier on 30a31d0: v1 vs v2 decks identical across 7 event-log scenarios with real app wiring. Gap: preservation tests call deriveProgress without course/knownCards; T9 must add a test through `studyContent` wiring. Advisory: remove `--allow-missing-audio` once audio is generated.
- L5 (2026-11-29, user, verbatim): "Cuando ya esté lista una primera versión, lanzar la versión de prueba y luego poner un Cloudflare Tunnel. Para que se pueda entrar a checar y ver cositas."
- L6: Shared catalog examples must satisfy i+1 in every story that introduces the word, forcing a common core vocabulary and grammar order across stories of one language (finding from T7a).
- L7 (2026-11-29): First version verified: `pnpm check` green (94 tests), `pnpm test:offline` green, strict content build with audio for ja/de/ru. Quick tunnel served the preview. Follow-ups: Brunhild portrait reads as male (regenerate art); closing prose has no audio (no sentence ids); cover domes may carry crosses; ja diagnostic only covers 6 points with items; settings written directly to IndexedDB from the web (engine has no settings API).
- L8 (2026-11-29, user, verbatim): "Varias cosas, el audio alemán solo funciona en Brunilde y el protagonista en los demás no se entiende nada. Tanto en ruso como ademán las palabras no tienen espacios, y la otra, me gustaría que se diera primero vocabulario y después gramática, porque la gramática empieza usando palabras que se explican después, pero no en un bloque largo, en cards que vas pasando como en Busuu, los nombres no deberían estar en vocabulario, lo demás se ve muy bien. Excepto los circuitos con palomita cuando completas un nivel, sería mejor un pequeño sello de completado arriba a la derecha."
