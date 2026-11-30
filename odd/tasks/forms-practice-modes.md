# Forms cards and Flashcards practice modes

Objective: add forms cards (phase 3) and practice modes in the Flashcards section (phase 2), per
docs/roadmap-anime.md §5. Branch: `feat/remake-v2`. Delivery: ask-on-risk. Runner: Vitest
(`pnpm test`), plus `pnpm typecheck`, `pnpm lint`, `pnpm content`, `pnpm check`.

## Specs

- **S1 — Practice modes.** User: "al dar clic en "mi mazo" aparece todo mezclado como siempre, y en
  flashcards (la sección), permite elegir practicar mezclado, solo formas (conjugaciones,
  declinaciones, etc), solo vocabulario o hacer ejercicios de gramática."
  - "Mi mazo" on home keeps the current mixed review, unchanged.
  - The Flashcards screen offers four modes: Mezclado, Formas, Vocabulario, Gramática. Each shows its
    due count. "Practicar más" works inside the chosen mode. "Gramática" = the existing grammar
    cards with their drills (assumption, flagged to the user).
  - No mode duplicates cards, resets stability or alters events: a review in a mode counts the same
    in "Mi mazo".
  - Assumption (proposal in roadmap §5): the last chosen mode is remembered on the device.
- **S2 — Granularity.** User: "regla e irregulares, la idea es que en formas el usuario practique
  conjugaciones generales de los veros, declinaciones y formas, con 1-3 ejemplos por regla de
  momento es más que suficiente". One card per transformation family (`kind: "rule"`) and one per
  key irregular (`kind: "irregular"`), 1–3 hand-written examples that rotate between reviews.
- **S3 — Identity.** IDs `<lang>:f:<slug>`; never change; no existing card is converted.
- **S4 — Unlock.** User: "Al completar la lección que la enseña". `prep.forms` declares the slugs a
  lesson introduces; they join the deck when it is completed.
- **S5 — Retroactive.** User: "Sí, se derivan del curso". Forms of every completed lesson are derived
  from what the course declares today, regardless of the `cards` snapshot stored in the
  `lesson-completed` event. No new events; existing events and FSRS states unchanged; words and
  grammar keep their current snapshot behaviour (no retroactive word/grammar crediting).
- **S6 — Exercise.** User: "Elegir la forma en contexto". A sentence with a gap at `blank`, the
  `base` word as hint, 3–4 options that are other forms of the same word. Correct = Bien (3),
  wrong = Otra vez (1), like grammar drills. After answering, the rule's explanation blocks/table
  can be consulted without recording another review.
- **S7 — Errors.** User: "Solo el objetivo declarado". Each review rates only its own card; a forms
  answer never rates the word or grammar cards. Chapter evaluations keep rating their declared
  grammar only.
- **S8 — Validation.** The compiler fails the build when: a forms example breaks i+1 (same rules as
  grammar examples at the lesson that introduces the rule); the blanked token's surface is not
  `options[answer]`; options repeat; a lesson declares a forms slug that does not exist; a rule's
  `grammar` is not introduced at or before that lesson; a rule is declared by no lesson (warning or
  error, writer's choice, documented).
- **S9 — First batch.** Only forms already taught: Japanese conjugations of Tokyo 1–18 (dictionary/ます,
  ない/ません, い/な-adjectives, past verbs and adjectives, たい, て, ないで, たら, potential,
  volitional, imperative, ば, passive, causative) and German `sein` and the articles from fantasy
  chapter 1. Russian is paused: no ru forms. Key irregulars: する, くる, 行く (て/た), いい→よかった;
  sein.
- **S10 — Docs.** Update AGENTS.md / docs/arquitectura-remake.md contracts (forms schema, `prep.forms`,
  IDs, derivation) and the help/i18n texts.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T0 | S3, S4 | inline (shared contract types) | done (typecheck red until T1) | — |
| T1 | S2, S4, S8 | delegated, parallel with T2 (disjoint: tools/content) | done: 12 RED→GREEN, 47 tests pass, `pnpm content` ok | uncommitted (with T2) |
| T2 | S3, S5, S1 (engine queue by mode), S7 | delegated, parallel with T1 (disjoint: packages/engine) | pending | — |
| T3 | S9 | delegated after T1, parallel with T4 (content/) | in progress | — |
| T4 | S1, S6, S10 | delegated after T2, parallel with T3 (apps/web, i18n, tools/web) | pending | — |
| T5 | all | independent verifier (Risk item 1: derivation over persisted events) + `pnpm test:offline` | pending | — |

Route evidence: T1/T2 and T3/T4 are pairs of independent units with disjoint edit surfaces, each
several files and 100+ lines, launched together (Writer trigger a).

## Log

- **L1 (2026-11-29, user):** "NO quiero que sea un filtro filtro, más una pequeña remodelación a
  flashcards, al dar clic en "mi mazo" aparece todo mezclado como siempre, y en flashcards (la
  sección), permite elegir practicar mezclado, solo formas (conjugaciones, declinaciones, etc), solo
  vocabulario o hacer ejercicios de gramática."
- **L2 (2026-11-29, interview):** granularity "regla e irregulares … con 1-3 ejemplos por regla";
  unlock "Al completar la lección que la enseña"; exercise "Elegir la forma en contexto"; errors
  "Solo el objetivo declarado"; retroactive "Sí, se derivan del curso". Recorded in commit ea89643.
- **L3:** user "arranca, y me avisas cuando haya requerimientos de imágenes". This delivery needs no
  images.
- **L4 (map):** the engine earns lesson cards from the event's `cards` snapshot first
  (packages/engine/src/index.ts:266-274); only ids in `knownIds` can be reviewed (App.tsx:67);
  `Review.tsx` renders null for unknown kinds; `course.ts:83-87` `cardWords` filters only grammar.
- **L5 (T0):** added `formsId`, `parseCardId` kind `forms`, `formExampleSchema`, `formRuleSchema`,
  `prep.forms` (default `[]`) and `CompiledLanguage.forms` in packages/shared.
- **L6 (T1):** compiler reads `forms/`, namespaces rules and `prep.forms` (always emitted, `[]` when
  empty), validates S8 with Spanish messages; an undeclared rule is a build warning
  (`undeclaredForms`). Forms examples get no audio, like grammar examples. Not checked: example
  `grammarIds` include the rule grammar.
