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

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S2, S4 | delegated (parallel docs unit) | in progress | — |
| T2 | S5 | delegated explorer (mapping trigger) | done | — |
| T3 | S3, S5 | inline: technical design + roadmap (docs/arquitectura-remake.md) | done | see log |
| T4 | S5, S6, S7, S8 | delegated (parallel: foundation phases 1–2; context backstop) | in progress | — |
| T5 | S12 | delegated (parallel: tools/tts de/ru adapters) | in progress | — |
| T6 | S9, S10 | delegated after T4: engine grammar cards, diagnostic, reading mode | pending | — |
| T7 | S11, S12 | delegated after T4: content (ja syllabus, Tokyo c01, fantasy c01 ja/de/ru, A1 syllabi) | pending | — |
| T8 | S12 | delegated after T4: lang-de, lang-ru packs | pending | — |
| T9 | S8, S10 | delegated after T6–T8: web player, selection, diagnostic, grammar review | pending | — |

## Log

- L1 (2026-11-29, user, verbatim): "Lo veo bien. De hecho, también me gustaría que anotaras la trama de la historia de fantasía para el futuro. Checamos la parte técnica, establecemos roadmap, cosas que se necesiten de arte, un poquito de dirección artística para cuando tengamos que dejárselo a Codex para las imágenes. Y pues ya te pones a trabajar."
- L2: Earlier the user authorized installing tools and asked that parts be delegated to subagents to keep the parent context small.
- L3: T1 and T2 launched in parallel (disjoint surfaces: docs/stories/** + docs/guia-historias.md vs read-only).
