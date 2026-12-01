# Stories section, review stories and vocabulary tooling

Objective: measure vocabulary against target frequency lists, add a top-level "Historias" section, and write the first review story (Tsuru's childhood) in ja and de.
Branch: feat/stories (worktree ~/Projects/YaldaLang-worktrees/stories; Codex works on ElevenLabs voices in the main tree). Delivery: work-unit commits. Runner: `pnpm check`, `pnpm content`, `python3 -m unittest`.

## Specs

- S1. Pedagogical proposal (AGENTS.md §2.0, user 2026-12-01): "Enseñar idiomas siguiendo el orden de la gramática estándar de libros o cursos reconocidos a través de input comprensible aspirando a que el usuario logre entender las 1000 palabras más comunes del idioma (shonen para japonés) con pequeños añadidos de vocabulario para enriquecer la historia". Target list per language: ja = shōnen corpus (primary) + general frequency (wordfreq), de = general frequency; without grammar, proper names and interjections. List size 1500, goals: ≥800 by the end of fantasy, 1500 ceiling. Per chapter ~15–20 target words + "de 0 a 5 palabras libres por cap si son imperativas para la historia".
- S2. Tooling: `tools/corpus/coverage.py` (coverage report vs corpus and general list, recycling: words not reused) and `tools/corpus/plan.py` (suggest next target words usable with the available grammar; check quotas). Dependencies wordfreq and simplemma in tools/corpus/requirements.txt.
- S3. User (2026-12-01): "las historias tmb solucionan el problema de vocabulario y las podemos poner en su propia sección a lado de flashcards, camino y ajustes, así historias sirven de repaso y voc, camino principalmente gramática y flashcards repasos rápidos en transporte o así." The library becomes a top-level "Historias" tab with legends and review stories, filters «Recomendadas», «Por personaje», «Leídas»; nothing locked; legends still appear in the path.
- S4. Review stories: read in story mode, 300–600 words, almost only known words (0–5 new), written to recycle the least-reused words; recommended after chapter N. Pace: one per ~3 chapters now, one per ~2 later.
- S5. First review story: Tsuru's childhood and the fox (after ch09), ja and de. Beat sheet to be approved by the user before writing.

## Tasks

- T1 [S1,S2] delegated (writer reason: parallel with T2, disjoint surfaces tools/corpus vs apps/packages) — target lists + coverage.py + plan.py. done (10 unittest OK; commit `feat(corpus): add vocabulary target lists and coverage tooling`)
- T2 [S3,S4] delegated (parallel) — Historias tab + story kind/featuring in the lore contract. done (RED 3 compile + 6 web tests → GREEN; smoke offline passed)
- T3 [S5] approved (L2) — Tsuru childhood story ja+de, narrated by Tsuru in first person; starts after T1 and T2.

## Log

- L1 (2026-12-01, user): "codex ya trabaja en las voces de eleven labs para toda fanstasía, podemos ir haciendo lo de historias? por cierto, la nueva forma de historias está mucho mejor"
- L2 (user): beat sheet «La niña de la niebla» (after ch09): 1) Tsuru ~7, healers' family, grandmother ill, goes up the mountain alone for an herb despite warnings; 2) fog, lost among cedars, night, cold, cries; 3) white fox whose face changes (her mother's, an old man's); she is not afraid, gives it her onigiri, it eats; 4) it walks ahead all night, at dawn the village lights, it vanishes, she brings the herb; 5) nobody believes her except the grandmother ("la montaña tiene un guardián"); since then Tsuru writes everything down. Narrator: "Tsuru, en primera persona (Recommended)".
- T1 evidence (2026-12-01): targets/ja.csv and targets/de.csv, 1500 lemmas each. Coverage of the target list — ja fantasy: top 300/500/800/1000/1500 = 103/122/133/142/158, corpus tokens 46.5 % (43.5 % of target-list tokens); ja fantasy+tokyo: 125/147/159/172/191, 49.1 %; de fantasy: 131/153/174/190/204. Recycling (target words): ja fantasy 27 never reappear, 41 reused < 2 in 5 chapters; de fantasy 49 and 43.
