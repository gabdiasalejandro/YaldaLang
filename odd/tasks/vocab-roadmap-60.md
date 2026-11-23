# Feature: vocab-roadmap-60

Objective: extend the course from chapters 01-02 to ~60 % content-word coverage of MHA E2 + JJK E2 using the 314-lemma inventory in `tools/corpus/roadmap-60.csv`.
Branch: `feat/n5-arcs-1-2` (baseline commit `0d23711`). Delivery: milestone commits per block/chapter on this branch; push/PR are the user's decision.
Test runner: Vitest via `pnpm check`; content validation via `pnpm audio` + `pnpm content`; coverage via `tools/corpus/benchmark.py`.

## Specs

- S1 "Trabaja por bloques siguiendo tools/corpus/roadmap-60.csv." Blocks = chapter bands in `docs/roadmap-anime.md` (ch3-10 = CSV priority 1-64, ch11-18 = 65-128, ch19-26 = 129-192, ch27-34 = 193-256, ch35-42 = 257-314; inferred from cumulative counts).
- S2 "La meta es llegar al 60 % de las apariciones de palabras de contenido en My Hero Academia E2 y Jujutsu Kaisen E2 con un mismo inventario. Usa los 314 lemas como presupuesto inicial."
- S3 "Al cerrar cada bloque, mide el contenido realmente compilado con benchmark.py y registra el resultado en el roadmap."
- S4 "Si cambias un lema por razones del guion, recalcula la cobertura y ajusta los bloques siguientes."
- S5 "Mantén la meta de comprensión de la trama como una evaluación separada."
- S6 "Abre las sesiones con una viñeta y una acción que dé sentido al japonés de la escena. Conserva el clímax y una práctica de cierre que avance la historia con material conocido."
- S7 "Presenta normalmente una o dos palabras nuevas, hasta tres cuando la escena lo necesite, con lectura, significado y audio. Haz que reaparezcan en una sesión posterior y entren al mazo al terminar la sesión donde se practican."
- S8 "Muestra cada estructura con su patrón y una explicación de una línea. Deja los ejemplos ampliados desplegables. Añade ejercicios breves que ayuden a interpretar una pista, tomar una decisión o reconstruir lo ocurrido."
- S9 "Reutiliza el lector, el audio secuencial, el marcador y el mazo FSRS. Valida i+1, traducciones y audio. Escribe guiones originales y mantén los PDF y sus diálogos dentro de references/."
- S10 "Para las imágenes, reutiliza el arte disponible cuando el encuadre funcione. Cuando haga falta una viñeta nueva, reserva su ruta final y deja un placeholder en el lector con las mismas proporciones. Incluye una descripción que permita entender la acción y seguir leyendo mientras llega la imagen. Registra también la ruta en docs/design/assets.md si el compilador lo requiere. La generación de imágenes queda para una etapa posterior con nuestra herramienta."
- S11 "Deja un solo archivo, docs/imagenes-pendientes.md, que mantengas actualizado a medida que avances. Por cada imagen pendiente incluye: - Ruta final, capítulo, sesión y viñeta."

## Tasks

- [x] T0 (S3,S10,S11) infra: same-ratio panel placeholder in reader, `docs/imagenes-pendientes.md`, per-block results table in `docs/roadmap-anime.md`, baseline benchmark, verify audio/benchmark toolchain — route: delegated (sonnet), reason: user-requested delegation / context backstop. Evidence: pnpm check exit 0 (55 tests); baseline content MHA 9.2 % / JJK 9.2 %; no component test infra (placeholder checked by typecheck/build only).
- [x] T1 (S1,S2,S4) block 1 plan: assign CSV 1-64 to ch03-10 with story beats and image reuse — delegated (opus). Output `docs/bloques/bloque-1.md` (commit ad47a8d). Swaps: P21→P65, P25→P66, P35(様)→P67 (様 moves to block 2); pulled in P68,P72,P115,P134 (block 2 must skip them). 61/64 of range planned; 42 new images, 14 reused.
- [x] T2 (S6-S11) block 1 chapters ch03-10, one writer per chapter, sequential (i+1 dependency) — delegated (opus)
  - [x] ch03: 7 sessions, 13 cards, 8 pending images; cumulative content MHA 20.4 % / JJK 19.5 %; build.ts now treats missing cast portrait as pending (Risk item 6: untested path → pinned in ch04 by tools/content/images.test.ts)
  - [x] ch04: 6 sessions, ~10 cards, 3 pending images; cumulative content MHA 24.6 % / JJK 25.3 %; pulled P235 家 (block 2 skips it); note: name ユウ tokenizes as ユー (possible false hits); piper_ja.py retry 。→！ fallback untested (Risk item 6)
  - [x] ch05: 5 sessions, 9 cards, 3 pending images; cumulative content MHA 29.5 % / JJK 29.1 %; old `yaru` example rewritten; Risk: none
  - [x] ch06: 7 sessions, 9 cards, 5 pending images; cumulative content MHA 33.9 % / JJK 31.7 %; villain renamed Hiruta→Hiruko (tokenization); pulled P79 違う (block 2 skips); old `chikara` example rewritten; Risk: none
  - [x] ch07: 6 sessions, 7 cards, 5 pending images; cumulative content MHA 38.6 % / JJK 33.0 %; pulled P141, P143, P275 (later blocks skip); 気 not a card (single-mora TTS limit); old tasukeru/matsu examples rewritten; Risk: none
  - [x] ch08: 6 sessions, 8 cards, 7 pending images; cumulative content MHA 40.2 % / JJK 35.1 %; pulled P162 入る; Risk: none
  - [x] ch09: 5 sessions, 5 cards, 4 pending images; cumulative content MHA 41.4 % / JJK 37.2 %; new speaker `radio`; still missing 1-64: P4, P41, P42, P56, P59; Risk: none
  - [x] ch10: 5 sessions, 5 cards, 8 pending images; covers P4,P41,P42,P56,P59 (+P71); Risk: none
- [x] T3 (S3,S4) block 1 benchmark + record — done by ch10 writer: 154 lemmas, content MHA 42.6 % (target 43.2, -0.6) / JJK 38.6 % (target 36.2); row in docs/roadmap-anime.md; block-2 skip list in docs/bloques/bloque-1.md §15
- [ ] T4..T11 blocks 2-5 (plan / chapters / benchmark), same pattern

## Log

- L1 (2026-11-22, user request verbatim): see conversation; requirements quoted as S1-S11. Additional instruction: "vas a ser el agente encargado de esto, no te llenes el contexto y delega a otros agentes (opus, haiku o sonnet), segun lvl de dificultad para que no te llenes tú el contexto"
- L2 (2026-11-22): user: "sí, commitea base y ve haciendo tus commits periódicos por hitos conforme vayas avanzando" → baseline commit `0d23711`.
- L2b (2026-11-22): user: "Ah, si quieres instalar modelos nuevos, está bien, nada más avisas" → writers may install new Piper models (recorded in VOICES.md, reported to user).
- L2c (2026-11-22): user: "Tmb puede ser con licencia que permita distribución no comercial, a lo mejor acaba siendo una app libre para aprender sin ánimo de lucro. solo que quede documentado" → non-commercial licenses allowed; VOICES.md must flag commercial yes/no per voice.
- L2d (2026-11-22): user-pasted addendum (from Codex) for docs/imagenes-pendientes.md: keep existing orders; status per panel «Pendiente de encargar» / «Encargada» / «Integrada» with final path; reuse ordered paths and keep placeholder; if file exists in repo verify scene loads it and mark «Integrada»; each new order gets description + prompt; keep file updated mid-chapter. Applies to every chapter writer.
- L2e (2026-11-22): ownership split: Codex (external) owns image files in apps/web/public/ and the status column of docs/imagenes-pendientes.md; chapter writers only add rows («Pendiente de encargar», with description + prompt). Codex does not commit; images enter the parent's milestone commits.
- L3: mapping evidence: missing image file only warns (build.ts:49-58); image path must be in backticks in docs/design/assets.md (compile.ts:14-24); ComicImage falls back to plain caption, not same ratio (Scene.tsx:36-58,185-193); max 3 cards per comic session; chapter ends episode + practice (3 exercises); `pnpm audio` before `pnpm content`; benchmark reads generated/lessons.json.
- L4 (2026-11-22): tooling before block 2: Piper Plus default path ~/.local/share/piper-plus (plain `pnpm audio`); shared generator `pnpm content:gen` (tools/content/generate.ts, round-trip tests vs ch07/ch10; older chapters use other key orders). GitHub Pages deploy: user "mejor aplazamos el deploy a otro día" (open decision: how audio reaches CI). Block 2 waits for the user's own learner test.
