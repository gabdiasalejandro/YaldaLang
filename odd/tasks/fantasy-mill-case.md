# Fantasy chapters 2–5 ("El caso del molino") up to Iliá's legend

Objective: produce fantasy chapters 2–5 in ja and de (ru paused) so the first lore story can be told in
the past tense. Branch: `feat/remake-v2`. Delivery: ask-on-risk. Checks: `pnpm content`, `pnpm test`,
`pnpm check`, `pnpm audio`, `pnpm test:offline`.

## Specs

- **S1 — Scope.** User: "agregar más capítulos a fantasía hasta que sea posible hacer la primera
  mini-historia de lore". Chapters 2–5 in ja and de; ru keeps chapter 1 only.
- **S2 — Grammar.** User: "por gramática mínima" and "pasado, pero no lo apresures, que la historia se
  entienda bien con la gramática que se estudió." Plan in docs/stories/fantasy/biblia.md §8b.
- **S3 — Plot.** User: "el caso largo, y signo, en lugar de ver muchos casos, vemos que tanya se escapa un
  par de veces en el mismo caso, y luego llegamos al signo." and "EL 1, tanya se asusta, toma unas notas
  del signo y se va." Scene proposals in biblia §8b.2–§8b.5 (vetoable by the user).
- **S4 — Shared ja grammar.** Japanese grammar points are language-level; their examples, tables,
  concept checks and drills must pass i+1 in both Tokyo and fantasy. Replace lemmas that do not fit a
  medieval world (駅, 電気, 写真 and similar) with neutral ones, keeping Tokyo valid.
- **S5 — New de grammar.** Units after a1-07 per biblia §8b, each with explanation blocks (one key idea,
  short notes, one contrast table), examples, concept checks and ≥3 drills; complete `haben` and
  `possessiv` to the same standard.
- **S6 — Voices.** Tanya needs a German voice distinct from Vasilisa (both use `de-female-2` today).
- **S7 — Images.** Requirements for Codex in docs/stories/fantasy/arte.md §9 (user: "las imágenes
  igual, se las dejaremos a codex cuando ya estén los requerimientos").

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S4 | delegated, parallel with T2 (content/languages/ja/grammar) | done | see L4 |
| T2 | S5, S6 | delegated, parallel with T1 (content/languages/de, tts voice) | done | e1f1b7a |
| T3 | S1–S3 | ja chapters 2–5, delegated (parallel with T2; disjoint) | done | 08fefd3 |
| T4 | S1–S3 | de chapters 2–5, delegated (parallel with T3; disjoint) | done | 56f8fac, 27283ec |
| T5 | all | `pnpm audio`, `pnpm check`, `pnpm test:offline` | done | 9456e34, ca37974 |

## Log

- **L1 (2026-11-29, user):** "agregar más capítulos a fantasía hasta que sea posible hacer la primera
  mini-historia de lore para probar esa función tmb … las imágenes igual, se las dejaremos a codex
  cuando ya estén los requerimientos".
- **L2:** interview answers quoted in S2–S3; ru paused; outline and images committed in 14da58f.
- **L3:** user: "me gustaría una ui de flashcards un poco más organizada … pero que se quede en
  pendientes." → roadmap row 4b (fe7f062).
- **L4 (T1):** shared ja points neutralized (駅/電気/写真 replaced); Tokyo i+1 holds; `pnpm content`
  and 47 content tests pass. Carried to T3: (a) `past-adjective` sentences declare `dou-question`
  (n5-20), so fantasy must teach it before c05 — plan: add it to c04 or c05; (b) Tokyo names スイ and
  フミ appear in object-wo, place-de, adjectives and past-verb — replace with neutral subjects;
  (c) extend `story.json` ja range beyond n5-06. Per-point lemma needs are in the T1 report:
  asoko, bakemono, soko, boku, iku, kaeru, akari, mamoru, motsu, wo, he, ie, ni, de, koko, miru, ga,
  tsuku, aru, iru, daijoubu, ii, kara, yoru, kinou, dou, sugoi.
- **L5 (2026-11-29, user):** outline approved: "me gusta, mando a hacer las imgs". Major-arc change
  recorded in biblia §5 (acts IV La armada, V Entrenamiento, VI El señor oscuro; commits 1b875cc,
  0468122). Parent added `mikula` (ja voice `worker`; de voice pending for T4) and set the ja range to
  n5-27 in story.json (uncommitted, parent-owned).
- **L6 (T2):** units a1-06…a1-16 complete (46 new words), validated with a throwaway chapter per unit;
  Tanja `de-female-3` (kerstin, pitch 1.1, length 1.3; 182 Hz vs Wassilissa 150 Hz). Parent set the
  de range to a1-16. Open: the German diagnostic lists units a1-06…a1-16 before chapters teach them
  (resolved when T4 lands); `sieht`/V2 inversion appear early, explained only in notes.
- **L7 (T4):** de chapters 2–5 written (lessons 3/3/3/2, one unit each, narration shifts to German by
  c05); Mikula `de-male-3` = karlsson-low (free app yes, commercial no: CC BY-NC-SA base). Outline lines
  simplified where grammar was missing (dative, legen). Codex delivered all 32 images (7bc087b);
  parent registered tanya smirk/scared and vasilisa amused and applied them in de (27283ec); story
  range committed (9e5e717). T3 (ja) resumed after the rate limit and was told about the portraits.
- **L8 (T3):** ja chapters 2–5 (lessons 3/3/3/2; dou-question taught in c04-l2), 27 words + names
  mikula/iliya, 25 kanji sheets; shared grammar/word examples cleaned of Tokyo names and modern words;
  Tokyo and fantasy pass i+1 (141 tests). Found a pre-existing gap: cold-open and closing panels are
  never shown (the chapter schema has no field for them), including chapter 1 → pending decision.
- **L9 (T5):** `pnpm audio` generated all new ja/de clips; `pnpm check` (142 tests, lint, typecheck,
  build) and `pnpm test:offline` pass. User approved showing panels ("sí"): chapters now accept an
  optional `opening` panel (before the recap) and `closing.panel` (above the prose), RED→GREEN in
  compile.test.ts; fantasy c01 (ja/de/ru) and c02–c05 (ja/de) use them. Next: lore node + library and
  Iliá's legend (roadmap §7). Pending: Flashcards layout cleanup (roadmap 4b); Mikula/Tanja voice WER.
