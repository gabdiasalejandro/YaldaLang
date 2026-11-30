# Lore stories: path node, library and Iliá's legend

Objective: implement lore stories (roadmap §7.1) and the first one, Iliá's legend in ja and de
(biblia §8b.6). Branch: `feat/remake-v2`. Delivery: ask-on-risk. Checks: `pnpm content`, `pnpm test`,
`pnpm check`, `pnpm audio`, `pnpm test:offline`.

## Specs

- **S1 — Placement.** User: "nodo especial, pero también tiene su propia mini biblioteca." A lore story
  appears in the path as a special node labelled «Leyenda» right after the chapter it is recommended
  after, and in a library of the story.
- **S2 — Library.** User chose "Todos, nada bloqueado": it lists every lore story of the selected story
  × language with its title and «Leído» or «Recomendado después del cap. N»; any can be (re)read.
- **S3 — Reading.** Preparation of new words (no new grammar), sections of narrated lines with an
  illustration and line audio, then comprehension questions with retry (roadmap §7.1).
- **S4 — Earning.** User: "obvio el vocabulario se agrega a las cards cuando se hace la lectura".
  Completing the questions records `lesson-completed` with the lore id and its cards (same earning
  path as lessons); no new event type.
- **S5 — Validation.** Lore lines and questions pass i+1 against what is known at the end of chapter
  `after` plus the lore's own `prep.vocab`; no new grammar; lore words do not count as known for later
  chapters; ids `<story>-<lang>-loreNN`; images checked like other images; line audio like scene lines.
- **S6 — First story.** Iliá's legend (biblia §8b.6): Vasilisa tells it by the fire, in the past tense,
  ja and de only, after chapter 5; images `/stories/fantasy/lore/iliya-cover.webp`, `iliya-01.webp`,
  `iliya-02.webp`. Content decided: strongest hero, sword undid any spell at first touch, the sword
  disappeared, believed to be in a tomb sealed with magic seals nobody could undo.
- **S7 — Docs.** Architecture contract, AGENTS.md, roadmap status.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T0 | S5 | inline: `loreSchema`, `Lore`, `loreId` in packages/shared | done | e97f3fd |
| T1 | S5, S7 (compiler part) | delegated, parallel with T2 (tools/content) | done: 10 RED→GREEN, 58 tests | e97f3fd |
| T2 | S1–S4 | delegated, parallel with T1 (apps/web, i18n, tools/web) | done: 8 RED→GREEN; not yet run in a browser | 0bdab0c |
| T3 | S6 | delegated after T1 (content/stories/fantasy/*/lore, vocab) | done | 456b5ec |
| T4 | all | audio, `pnpm check`, `pnpm test:offline`, docs | done | see L4 |

## Log

- **L1 (2026-11-29, user):** "agregar más capítulos a fantasía hasta que sea posible hacer la primera
  mini-historia de lore para probar esa función tmb"; format answers quoted in S1, S2, S4; "vas".
- **L2 (T1):** lore compiled after all chapters against per-chapter snapshots of known sets; lore.json
  always written (`[]` when none); line ids unique across the story (use `loreNN-…`).
- **L3 (T2):** `lore.ts` helpers, `LorePlayer`, `Library`, Leyenda node after the chapter's closing
  node, Biblioteca button only when the story has lore; course places lore after its chapter. Reading
  shows section panels (not the cover); lore prep is not skippable. Smoke step skips without lore.
- **L4 (T3/T4):** legend in ja/de (4 sections, 17 lines; superlatives and 誰も+neg simplified).
  `pnpm audio` skipped lore → generate.py now collects lore lines and cards (RED→GREEN test).
  Browser walkthrough found a crash on entering the reading: an expression-bodied `useEffect`
  returned scrollIntoView's promise (newer Chromium), which React called as cleanup → block bodies
  in LorePlayer and ChapterPlayer. `pnpm check` (160 tests) and `pnpm test:offline` (now reads a legend)
  pass; screenshots reviewed. Iliá is Ilja in German (biblia).
