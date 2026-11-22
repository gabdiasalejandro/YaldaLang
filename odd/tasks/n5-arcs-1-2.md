# N5 arcs 1 and 2, adaptive furigana, voice endings

Objective: finish arc 1 and build arc 2 following `docs/world.md`, with the missing characters, illustrations, cooler scenes, flashcard audio and adaptive furigana; fix clipped voice endings.
Branch: main (working tree; the app baseline is still uncommitted, so no work-unit commits until the user commits it). Delivery: ask-on-risk. Runner: `pnpm check` + `pnpm test:offline`.

## Specs

- S1 Voice endings: "se siente como que se corta muy rápido ahora, como que no terminan de decir la última sílaba."
- S2 Missing characters and arc 1 completion: "poner a los personajes que faltan y mandar a un agente a terminarlo". Kai and Hayato join the cast with voices and portraits from `docs/design/assets.md`.
- S3 Adaptive furigana by its own agent: "Y a otro a implementar el furigana adaptativo". Scope per `AGENTS.md` §5.3: generic reading aid in the engine, furigana in `lang-ja`, hidden once the word's FSRS stability passes a configurable threshold, tap to reveal temporarily, consistent on every surface.
- S4 Story: "piensa en la historia completa del N5 antes de hacer las lecciones, tiene que seguir un viaje del héroe, tener un personaje fuerte (sensei) que nos enseñe qué es un personaje fuerte en ese mundo (de forma indirecta, claro)", "UN villano en las sombras, el villano principal del capítulo y un personaje que eventualmente aparece, es detestable y se escapa." Written in `docs/world.md`.
- S5 Power system: "Invéntate un mini sistema de poder (muy simlple)", "en "entrenamiento hay que añadir un poder especial", que sirva para proteger el nombre de alguien cerca. Y ponle reglas al farol que vamos descubriendo, que no esté tan roto." Written in `docs/world.md` §2; lessons reveal rules in their arc.
- S6 Vocabulary: "ve intrduciendo la lista de vocabulario de las palabras más frecuentes en nuestra muestra de episodios." Cards are picked by rank in `tools/corpus/frequency.csv`, skipping words already taught.
- S7 "Las flashcards con audio."
- S8 Images and scenes: "faltan también imágenes de los monstruos, no?. Y escenas más, no sé cool." Scenes show backgrounds, expressions, nanashi and key panels from `docs/design/assets.md`, with a fallback while an image does not exist yet.
- S9 Scope of this round: "haces los primeros dos arcos, los pruebo, te doy retro y seguimos."

## Tasks

| ID | Specs | Route | Status |
|---|---|---|---|
| T1 | S1 | inline | done: filler sentence + cut at pause, 27/27 clips end without clipping |
| T2 | S4, S5 | inline | done: `docs/world.md`, `docs/design/assets.md` |
| T3 | S3 | delegated (parallel with T4: disjoint surfaces, several files each) | done: `ReadingAid` in engine, `japaneseReadingAid` in lang-ja, `ReadingText` in web; 27/27 tests, lint and typecheck pass; tap-to-reveal untested in a browser |
| T4 | S2, S5, S6 (arc 1 lessons 4–6 + episode, arc 2, Kai/Hayato cast and voices, schema for episode and scene images) | delegated (parallel with T3); arc 1 first, arc 2 as follow-up to the same writer | arc 1 done (ja-04..06, ja-e1, Kai/Hayato voices, additive schema, 42/42 tests); arc 2 done (ja-08..13, ja-e2; 48/48 tests, content/typecheck/lint OK) |
| T5 | S7, S8 (arc grouping in path, scene visuals, episode node, flashcard audio) | delegated after T3 and T4 arc 1; parallel with T4 arc 2 (disjoint surfaces) | done: arc path with covers, episode node/player, scene backgrounds, monsters, key panels, image fallbacks, deck audio |
| T6 | all | inline seam check: `pnpm check`, `pnpm test:offline` | done: check passes (48/48); smoke 5/5 after race fix |

## Log

- L1 (2026-11-21, user): "Ya, hay que definir la historia y temas del arco uno para terminarlo, poner a los personajes que faltan y mandar a un agente a terminarlo. Y a otro a implementar el furigana adaptativo, va?"
- L2 (user): "me refería a la historia en general del proyecto, el worldbuilding. Y faltan también imágenes de los monstruos, no?. Y escenas más, no sé cool. Y otra cosa, como cuántos arcos hasta que se pueda entender más del 60% de alguno de los episodios de referencia (cualquiera) y cuál?"
- L3 (user): "Me gusta, dame los recursos visuales que vamos a necesitar y no se pueden hacer con svg o se complica hacer con svg y su estilo, luego de eso te voy a encargar la orquestación de agentes para que hagas todo en N5, detalles de la voz, se siente como que se corta muy rápido ahora, como que no terminan de decir la última sílaba. Invéntate un mini sistema de poder (muy simlple), piensa en la historia completa del N5 antes de hacer las lecciones, tiene que seguir un viaje del héroe, tener un personaje fuerte (sensei) que nos enseñe qué es un personaje fuerte en ese mundo (de forma indirecta, claro), y ve intrduciendo la lista de vocabulario de las palabras más frecuentes en nuestra muestra de episodios. Las flashcards con audio. UN villano en las sombras, el villano principal del capítulo y un personaje que eventualmente aparece, es detestable y se escapa."
- L4 (user): "Va, y en "entrenamiento hay que añadir un poder especial", que sirva para proteger el nombre de alguien cerca. Y ponle reglas al farol que vamos descubriendo, que no esté tan roto. ahora dame un prompt para que codex con su generador de imágenes vaya haciendo las que necesitamos para los primeros dos arcos, codex podrá ver el repo así que solo dile dónde mirar, que necesitamos. Y bueno, haces los primeros dos arcos, los pruebo, te doy retro y seguimos. Después de que ya te diga que codex está trabajando en las imágenes, claro. LO del poder nuevo lo dejo a tu consideración si te parece mejor otro"
- L5 (user): "ya está trabajando" — Codex is generating the arc 1–2 images into `apps/web/public/`.
- L6 T1 evidence: the WAV files already ended in silence; the model itself clips the final vowel (last 20 ms before silence at 14k–23k peak). Punctuation variants did not help. Synthesizing `<text>ね。` and cutting at the pause before the filler gave clean endings on 14/14 story lines; after regeneration all 27 clips fade instead of rising at the end. Tsukuyomi model re-downloaded, SHA-256 matches `VOICES.md`.
- L7 Corpus coverage (scratch analysis, numbers only): top 100 lemmas ≈ 60 % of an episode's tokens, 200 ≈ 70 %, 500 ≈ 80 %. Easiest episode: MHA E2. Card limit stays at 6 per lesson (schema); raising it is an open proposal to the user.
- L8 Engram mirror pending: `mem_save` rejects project `yaldalang` as unknown.
- L9 T3 delivered: reading aids follow event-derived mastery (7-day stability, provisional); tap reveals for 2.5 s. Open: lang-ja checks the engine contract structurally until `pnpm install` links the packages; no DOM tests in Vitest, so tap-to-reveal is covered only by the seam check. Parent spot check: `pnpm test` 27/27 pass.
- L10 T4 arc 1 delivered. Kai and Hayato use Tsukuyomi with lower pitch (CSS10 rejected: no reliable pause before the filler). Ren says 私/お前 in lessons 1–3 and 僕 from lesson 4 on (continuity note in curriculum). Synthesis is random, so the pause check failed once; adapter now retries up to 4 times (inline fix, regenerated `word-sore` OK).
- L11 T4 arc 2 delivered: ます taught as the formal side of each lesson (no separate ます lesson), time-に got its own lesson. R1 discovered in ja-12, R2 in ja-e2. Story-need cards outside the top ranks: 帰る, 守る, 駅, 電気, 灯, つく. Parent spot check: `pnpm content` OK, arcs.json has 2 arcs × 7 nodes.
- L12 T5 delivered; it also fixed a player crash on build distractors taught in earlier lessons. T6 seam check: `pnpm check` passes (48/48 tests, build, 191 precached files, 27 illustrations). The smoke test failed 1 in 5 runs: the locked-node count was read before progress loaded from IndexedDB; it now waits up to 5 s for the expected state. After the fix, 5/5 runs pass. Leftover preview servers from the worker were stopped. Open for user feedback: node numbering counts episodes (arc 2 starts at 08), episodes show "5–8 min", Ren 私→僕 continuity, tap-to-reveal and visuals not yet tried by the user.
