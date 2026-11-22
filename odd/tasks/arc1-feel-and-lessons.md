# Arc 1: game feel, voices and lessons 2–3

Objective: make lessons feel alive (sounds, effects), fix voices and word audio, and add lessons 2 and 3.
Branch: main (working tree, nothing committed yet). Delivery: ask-on-risk. Runner: `pnpm check` + `pnpm test:offline`.

## Specs

- S1 Completion sound and general effects: "falta sonido de completado y efectos en general".
- S2 Slower voices: "las voces son a lo mejor muy rápidas"; Sui keeps her voice: "la voz de la chica está medio rápida pero me gusta".
- S3 New Ren voice: "la de Ren es horrible, escoge otra".
- S4 Word audio on cards: "los sonidos funcionan mal cuando se presentan las palabras".
- S5 Two more lessons: "haz otras dos lecciones para ver cómo sigue". Assumption: lessons 2 and 3 follow `docs/curriculum.md` §5 (negation, questions), and the path must unlock them in order.

## Tasks

| ID | Specs | Route | Status |
|---|---|---|---|
| T1 | S2, S3, S4 | inline | done (uncommitted) |
| T2 | S1 | inline | done (uncommitted) |
| T3 | S5 (multi-lesson path and progress) | inline | done (uncommitted) |
| T4 | S5 (content of lessons 2 and 3) | inline | done (uncommitted) |

## Log

- L1 (2026-11-21, user): "muchísimo mejor, falta sonido de completado y efectos en general, las voces son a lo mejor muy rápidas y la de Ren es horrible, esgoje otra, y los sonidos funcionan mal cuando se presentan las palabras, lo demás bien, haz otras dos lecciones para ver cómo sigue y la voz de la chica está medio rápida pero me gusta"
- L2: Only two ready-made Japanese Piper Plus voices exist (CSS10, Tsukuyomi-chan); the multilingual base is zero-shot and needs reference audio. Ren moves to Tsukuyomi with pitch lowered (ratio 0.78, ≈240 Hz, boyish).
- L3: Engram mirror pending: `mem_save` rejected the project as unknown.
- L4: T1 Ren and Sui both use Tsukuyomi-chan (Ren pitch 0.78); pace 1.25; word clips from kana with 0.15 s lead silence; word cards autoplay.
- L5: T2 Web Audio sounds (correct with combo pitch, wrong, tile tap, completion fanfare) and CSS motion (slide-in, pop, shake, stamp, speed lines), off under reduced motion.
- L6: T3 `generated/lessons.json`; engine `deriveProgress(events, course)`; path unlocks lessons in order; deck holds cards of completed lessons.
- L7: T4 lessons 2 (negation) and 3 (questions), punctuation tokens, anime notes. Evidence: `pnpm check` 20 tests pass; `pnpm test:offline` 3 lessons, 27 clips, 28 exercises, 13 cards pass.
