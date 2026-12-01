# Fantasy chapters 06–15 (Akitsu arc), German fixes and prep audio

Objective: fix the audited German issues, give every prep word audio (with article for German nouns),
and write fantasy chapters 06–15 in ja and de with their image requirements.
Branch: feat/remake-v2. Delivery: work-unit commits (ask-on-risk). Runner: `pnpm check` (Vitest, typecheck, lint, build) + `pnpm content`.

## Specs

- S1. "verificar el audio de las cards, palabras y si falta en alguna, además de checar la calidad del alemán." Done as a read-only audit (2026-11-30); findings in L2.
- S2. Fix the 21 German findings of the audit (errors, unnatural phrasing, translation mismatches, nits).
- S3. Every word shown in a lesson prep (`prep.vocab`) has audio, not only `prep.cards`; German noun word audio is synthesized with its article ("der Freund"), and the audio regenerates.
- S4. "hacer 10 capítulos más de fantasía con los requerimientos de imágenes en el documento": chapters 06–15 in ja and de, same plot and same image paths, image requirements recorded (docs/stories/fantasy/arte.md and docs/imagenes-pendientes.md) with status «Pendiente de encargar».
- S5. Plot decisions (user, 2026-11-30): gradual sect; "viajan a akitsu a parar a algún yokai"; the yokai is a kitsune of a thousand faces; Tanya stays a minor villain; the first sect member is Aljoscha's rival (the strong member who later escapes Vasilisa); the amulet does NOT arrive in this arc (L6): it will come from King Berendéi or his court later, in an emergency, maybe right before Adramor's resurrection, not as a reward. This arc includes a lore story of the two brother kings, told like Iliá's legend; BEFORE writing it, notify the user, who wants changes to the story format. Tsuru owes the fox: as a child it saved her (L5). Aljoscha loses twice to the rival and the third time chooses to protect Tsuru and the village instead of winning. Aljoscha and Tsuru get a more important role and real development in this arc; Tanya and Vasilisa stay relevant (L4). Defaults stated by the parent: Iliá's sword only as rumor; German syllabus extended in the usual A1→A2 order.
- S6. ja chapters cover the remaining N5 units (n5-13, 14, 16, 19, 22–25, 28–46); de gets new units after a1-16 mirroring the communicative function of each ja lesson. i+1, translations, audio and all `pnpm content` validations pass.
- S7. Lore "story mode" (user, L12–L13): "lo que no me gusta es el formato, que sean como un montón de oraciones que vas reproduciendo, y la ui de la historia, no sé qué otra propuesta tienes para que se sienta como estar leyendo un pequeño cuento con audio más continuo y que se de clic para ver palabras de forma individual y no la traducción completa". Approved proposal "Sí, con escape": book-like page with continuous paragraphs (no per-line audio buttons) and the illustration between sections; one fixed player (play/pause, previous sentence, speed 0.8×/1×) that plays the story continuously, highlights the sentence being spoken and scrolls gently; tapping a sentence seeks there; per-section audio concatenated by the pipeline with sentence timestamps; tapping a word opens a bubble (reading, meaning, word audio, link to the kanji mini-sheet); long-pressing a sentence shows only that sentence's translation; no full translation anywhere; prep optional (skippable); questions stay. Applies to lore stories (not chapter closings).
- S8. Lore 02 «Los reyes hermanos» (ja, de), `after: 12`, narrated by Vasilisa in past tense with skepticism like Iliá's legend; uses only decided lore (biblia §4.1: two kings conquered the world with two amulets giving extreme strength for years of life, both died young); does not resolve Q4.
- S9. Word recycling (user, L22): useful words introduced in fantasy chapters 1–13 that never reappear later must reappear ≥2 times in later chapters, by small edits to existing lines or by adding sentences ("o agregando más oraciones tmb, así no tocamos demasiado"); scene words (tickets, numbers, onigiri…) stay flashcard-only; plot, images and Tanya's lines unchanged.

## Tasks

- T1 [S2] delegated (writer reason: parallel with T2) — German fixes. done (18 findings; #12 adapted for i+1; pnpm content --allow-missing-audio OK, vitest content 59/59)
- T2 [S3] delegated — prep word audio + German article. done (pnpm content + pnpm check OK; unittest 25 OK; Risk: item 6, listen by ear)
- T3 [S4,S5] inline — beat sheet 06–15 in biblia.md §8c. done, approved by user (L7); image table delegated with T5
- T4 [S6] delegated — de units a1-17…a1-34, a2-01…a2-09 (27, one per lesson; table in commit msg history/T4 report). done; story.json de.to = a2-09
- T5 [S4,S6] delegated — ja chapters 06–10. done 3380ec1 (47 words, 44 kanji; ja audio generated; pnpm content OK) Parent set story.json ja.to = n5-46; fixed image paths in odd/tasks/fantasy-akitsu-arc-images.md
- T3b [S4] delegated — image table arte.md §10 (65 rows pending) + pointer in imagenes-pendientes.md. done
- T6 [S4,S6] delegated — de chapters 06–10. done (247 de clips; parity with ja checked)
- T7 [S4,S6] delegated — ja chapters 11–15. done (ja audio complete)
- T8 [S4,S6] delegated — de chapters 11–15. done (pnpm content strict OK)
- T10 [S4] delegated — neutral words in shared ja grammar/vocab examples; 駅/電気/写真 removed from fantasy preps. done (tokyo lines unchanged; Risk item 3, validator covers both stories)
- T9 [S5] unblocked (L13) — split into T9a and T9b.
- T9a [S7] delegated — story-mode lore reader + section audio. done 1d83538 (pnpm check 221 tests OK; pnpm content strict OK; test:offline fails only on undrawn fantasy covers ERR_FAILED). Risk: item 3 (shared ReadingText) → verifier running
- T9b [S8] delegated — lore 02 ja+de. done 990afc1 (arte.md rows uncommitted, see L18)
- T11 [S9] delegated (worktree ~/Projects/YaldaLang-worktrees/word-recycling, branch feat/word-recycling; writer reason: context backstop + isolation from Codex) — word recycling ja+de. done 79b8cc9 (ja: 26 words, 45 lines + 9 closing sentences), f40680a (de: 29 words, 41 lines + 14 closing sentences); every selected word ≥2 later uses; never-reused words ja 62→32, de 74→43; pnpm content --allow-missing-audio OK, vitest tools/content 61/61; 86 new line ids need audio (see L23)

## Log

- L1 (2026-11-30, user): "Hola, crees que puedas hacer 2 cosas? 1-verificar el audio de las cards, palabras y si falta en alguna, además de checar la calidad del alemán. Y hacer 10 capítulos más. de fantasía? con los requerimientos de imágenes en el documento. tendrías que lanzar agentes y consultarme decisiones importantes de la trama."
- L2: Audit: no missing pipeline audio (884 paths ok). Gaps: prep words without card (de 28, ja ~33, ru 22), examples/closing/questions never voiced, de noun audio lacks article. German: 3 errors + ~18 unnatural/nits; full list in scratch german_findings.md.
- L3 (user): languages "ja y de"; fixes "Alemán + audio de prep".
- L4 (2026-11-30, user): "en este arco hay que darle un papel un poquito más importante al prota y tsuru (ya que vamos a akitsu), y desarrollarlo un poco más, igual a tsuru, ahorita los únicos dos con desarrollo son Tanya y la capitana. (q siguen siendo relevantes)" → added to S5.
- L5 (user, Tsuru): "Le debe algo al zorro" (as a child the kitsune saved her when she was lost in the mountain).
- L6 (user, Aljoscha): "la 1, pero el amuleto debe esperar, en este arco apenas vamos a contar la historia de los reyes hermanos como contamos la del héroe (que por cierto cuando lleguemos ahí hay que hacer algunos cambios al formato de historias, me avisas), el amuleto se lo darán en una emergencia porque no quedaba de otra, no como premio, tal vez justo antes de la resurrección del demonio."
- L7 (user): beat sheet §8c "Aprobado tal cual" (names Raikō, Kuzu).
- L8: T2 blocked on ja one-mora particles in piper_ja.py; parent authorized a short-text fallback (technical, within S3).
- L9: parent changed raiko de voice de-male-2 → de-male-3 (Volker uses de-male-2 and shares the bridge scene).
- L10 (user): modern words in shared ja grammar examples → "Ejemplos neutros (Recommended)".
- L11: ja audio failed on ja/word/jibun (3-kana reading じぶん runs into the filler). Parent raised MAX_UNFILLED_CHARACTERS 2→3 with retries; RED test test_three_kana_word_falls_back_to_no_filler, then GREEN (26 OK); long-text test moved to 4 kana.
- L12 (user): "lo que no me gusta es el formato, que sean como un montón de oraciones que vas reproduciendo, y la ui de la historia, no sé qué otra propuesta tienes para que se sienta como estar leyendo un pequeño cuento con audio más continuo y que se de clic para ver palabras de forma individual y no la traducción completa"
- L13 (user): story-mode proposal → "Sí, con escape (Recommended)".
- L14: pnpm check OK after T8 (211 tests, build OK). Independent feature verifier launched over 6951f10..3476544.
- L15: Independent verifier (6951f10..3476544): S3, S4 pass; S5 pass except B1; S2 partial (B2); S6 pass with language advisories. Blockers: B1 ja ch14 closing 「切ったら、勝った」 reads as fact (contradicts arc) + unnatural たら+past in l2; B2 stale de question feedback/options (ch03, ch04). One correction batch launched (fix1) incl. translation-only advisories. Remaining advisories for the user: de naturalness («um drei Uhr nachts», «Es ist weg», «gehört der Fuchs dir», «annehmen»), ja ambiguity (長老…冷たい, 顔が白く→青く), ja/de parity details (sign hour, ch06 l2 title), ch15 rumor told by Vasilisa not a villager, Kuzu shares Tsuru's voice also in ch13/15, de-male-3 shared by 4 characters (non-commercial base).
- L16: Untracked files appeared from another tool ("image_gen integrado"): apps/web/public/stories/fantasy/characters/{berendei,court-mage,elder,raiko}-neutral.webp, docs/stories/fantasy/imagegen-akitsu.json, and an arte.md modification. Not ours; left untouched.
- L17: fix1 done (B1, B2, translation advisories); commit pending audio for ja c14-l2-ran (generated in T9a's final pnpm audio run).
- L18: T9b done (lore 02 ja/de, 5 sections, 19 lines each, images kings-cover/01-05). Committed without arte.md: arte.md mixes our lore rows with the user's image integrations (rows → Integrada) from another tool; awaiting the user before committing it.
- L19: open UX choice from T9a: a word tap opens the bubble only (no seek); seeking from a word via «Escuchar desde aquí». Alternative: tap word = bubble + seek.
- L20: story-mode verifier: no blockers (S7, S8 PASS). Fixed advisory 1 (sentence focusable + hint) ; pnpm check OK 221. Remaining advisories: ja lore02 お守りは命を取った nuance, minor ja/de parity additions.
- L21 (user): "sí, ya están las imágenes. haz commit" → 16a765e (71 webp, arte.md, imagenes-pendientes.md, imagegen-akitsu.json). pnpm content: 0 pending illustrations; pnpm build + test:offline passed.
- L22 (user): "o agregando más oraciones tmb, así no tocamos demasiado, sí, manda al agente" — recycling in a separate worktree while Codex builds the ElevenLabs adapter in the main tree.
- L23: T11 recycling. Selected ja: 信じる 入る 戻る 殺す 死ぬ 声 手 新しい 自由 秘密 書く 水 食べる 仕事 医者 化け物 大切 冷たい 一番 古い 治す 迷う 置く 隠す 朝 体; de: sprechen fragen verlieren sterben töten Name Hand Geschichte neu Jahr gefährlich niemand dürfen lassen Heilerin Magier Ritterin heißen Feuer verstecken Stadt trinken Geheimnis vertrauen heilen zurück Freiheit essen Morgen. Left flashcard-only: scene words (tickets, hours, coins, numbers, onigiri, torii, port, sea, cedar, colors, Fluss…). Only new lines/sentences were added (no existing line edited, no Tanya line, no question changed); new forms added to vocab (ja したら 殺す 迷っちゃ 戻りたくない 書いている 寝なかった; de Dann Deine Deinen guter niemanden Trink). Next: parent runs `pnpm audio` for the new line ids after merging.
