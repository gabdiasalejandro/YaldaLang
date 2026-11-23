# Bloque 1 · Capítulos 3–10 · De la plaza a las torres

Plan de producción para introducir los lemas con prioridad 1–64 de
[`tools/corpus/roadmap-60.csv`](../../tools/corpus/roadmap-60.csv). Cierra N5 con los tres capítulos troncales de
la [propuesta](../propuesta-n5-n4.md) (plaza, hilo y voz de Sen'na), divididos en cinco capítulos troncales y
tres misiones breves. El orden gramatical sigue el [mapa de formas](../curriculum.md#4-progresión), primero en
casual y después en formal. El mundo y las reglas del farol están en [`world.md`](../world.md).

La cobertura solo cuenta si el lema aparece en el `vocab` de una sesión compilada. `benchmark.py` tokeniza la
`surface` de cada entrada, así que la superficie debe producir el lema del CSV. Por ejemplo, いい da 良い,
やる da 遣る, まだ da 未だ, ため da 為, わけ da 訳 y 一つ da 一.

## 1. Convenciones observadas en los capítulos 01–02

| Elemento | Convención | Para este bloque |
|---|---|---|
| Archivo de sesión | `content/ja/chapters/<NN>/<NN>.json`, en orden de lectura | `chapters/03/01.json` … `chapters/10/06.json` |
| Id de sesión | Piloto: `ja-01`, `ja-08` (ids heredados), `ja-e1`, `ja-c1-cierre` | `ja-c3-01`, `ja-c3-02`…, clímax `ja-e3`, práctica `ja-c3-cierre`. **No reutilizar** `ja-03`, `ja-04`, `ja-06`, `ja-09` ni `ja-13`. Son ids de lecciones antiguas y un evento de compleción antiguo marcaría la sesión como hecha y otorgaría tarjetas heredadas. |
| Id de línea | `c2-<hablante>-<slug>` (`c2-sui-snack`) | `c3-fumi-dislikes-light` |
| Id de ejercicio | `c<N>-<slug>` (`c2-light-means`) | `c3-count-lanterns` |
| Id de palabra | romaji en minúsculas (`nakama`, `kaeru`, `hachiji`). Las palabras de función también tienen entrada (`wa`, `ga`). La puntuación usa `punct`. | Reutilizar el id heredado si existe en `content/ja/vocab/NN.json` (`suru`, `iu`, `hito`, `ningen`, `mina`, `ima`, `mou`, `mada`, `dekiru`, `yaru`, `tsukau`, `tasukeru`, `matsu`, `yameru`, `chikara`, `hontou`, `mono`, `jikan`, `wakaru`, `daijoubu`, `naka`). Las palabras nuevas van en `vocab/chapter-0N.json`. |
| Id de gramática | inglés en kebab-case (`verb-dictionary`, `object-wo`, `place-de`) en `grammar/chapter-0N.json` | Ids propuestos en cada capítulo |
| Kanji | `kanji/chapter-0N.json`, una ficha por símbolo nuevo de cada `surface` | Los nombres propios nuevos van en katakana (フミ, ユウ, ヒルコ, センナ, ナオ) para no necesitar fichas |
| Arco | `arcs.json`: `arc-N`, portada `/arcs/arc-N.webp` | `arc-3` … `arc-10` |
| Personajes | `characters/cast.json`; la expresión no neutral usa `/characters/<id>-<expresión>.webp` | Nuevos: `fumi`, `yuu`, `hiruko`, `senna`. Solo se admiten las expresiones `neutral`, `determined`, `shaken`, `smirk`, `angry`, `calm` y `serious`. |

Reglas del compilador que condicionan el guion:

- Una sesión de cómic tiene como máximo 3 tarjetas y abre con un bloque `panel`. Cada id de `vocab`, con o sin
  tarjeta, entra por un bloque `intro` antes del primer diálogo que lo usa.
- Los ejemplos de una palabra se validan con i+1 en el momento de su `intro`. Los ejemplos de las entradas
  heredadas usan palabras que todavía no se han presentado, así que hay que **reescribirlos** al introducirlas.
- El clímax (`episode`) tiene ≥4 líneas y ningún elemento nuevo. La práctica (`practice`) tiene exactamente 3
  ejercicios, ningún elemento nuevo y se ejecuta en `scene` o `practice`.
- Toda tarjeta aparece en una línea de su sesión. Este plan exige además que reaparezca en una sesión posterior.
- Las imágenes deben cumplir `/{characters|scenes|panels|monsters|arcs}/[a-z0-9-]+.webp` y estar registradas en
  `docs/design/assets.md`.

Leyenda: **T** = tarjeta (entra al mazo al completar la sesión) · **F** = palabra de función o
interjección (en `vocab`, sin tarjeta) · **P** = prioridad en el CSV · **extra** = palabra que pide la
gramática o el guion y está fuera del rango 1–64 · **adelanto** = lema del CSV 65+ que se adelanta.
**[N]** = imagen nueva · **[R]** = imagen reutilizada.

## 2. Decisión por tipo de lema

| Tipo | Lemas | Cómo se enseña | Motivo |
|---|---|---|---|
| Verbos y nombres frecuentes | する, 言う, いる, なる, やる, できる, 人, 今, 物… | T | Tienen significado propio y aparecen en el diálogo. |
| Lemas que funcionan como gramática | 事 (ことができる), 方 (〜の方が), 為 (〜のため), みたい (N みたい) | F con su punto gramatical | Es más útil aprenderlos dentro de su patrón. Una tarjeta suelta de «こと» no ayuda a repasar. |
| Interjecciones | あっ, うう, ああ, えっ, はっ, んー, うわ, くっ, はあ, おい, まあ, いや (否), はい | F con glosa y nota de uso | Son parte de la escucha coloquial. Se introducen en `vocab` (por eso cuentan) y aparecen en globos y clímax. |
| Adverbios y demostrativos de reacción | そう, どう, そんな | F junto a su pregunta o respuesta | Se comportan como los interrogativos del piloto (何, 誰), que tampoco tienen tarjeta. |
| Palabras de un solo episodio | 個性, 呪い, 呪術, ヒーロー | T con acepción explícita en una escena original | 個性 = «rasgo propio» (la plaza sin caras). 呪い = «maldición», como Fumi llama al robo de nombres. 呪術 = «brujería de amuletos» que vende Hiruko, opuesta al farol. ヒーロー = «héroe», como Yū llama a Ren. |
| Nombres propios del corpus | オール, マイト | Fuera del curso | Forman el nombre de un personaje de la serie. Se sustituyen (§13). |

## 3. Capítulo 3 · La plaza de las caras iguales (`arc-3`, troncal)

**Historia.** El hueco del plano lleva a una salida tapada detrás de los torniquetes. Del otro lado está 裏町, una
plaza donde decenas de personas comparten la misma cara. Fumi, una vecina que conserva la suya, los guía. Ren y
Kai descubren que un farol solo ata a un nanashi a la vez (R3).

**Gramática.** `existence` ある／いる + に (MnN 9–10) · `adjectives` い／な y su negación (MnN 8) ·
`like-dislike` 好き／嫌い y 分かる (MnN 9) · `dou-question` どう (MnN 8) · `reason-kara` から (MnN 9; reutiliza la
palabra `kara`) · `counters` 〜つ (MnN 11).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c3-01` La salida tapada | [R] `scenes/station-gates.webp` → [N] `panels/ch03-sealed-exit.webp` · Sui apoya la oreja en un muro de azulejos donde el plano está en blanco. Se oyen pasos del otro lado. | T いる (P3), T 人 (P12), T ある (extra), F あっ (P7) | `existence` | Decidir si al otro lado hay algo o alguien (ある/いる). Completar に en «壁の向こう». | いる: c3-02, e3 · 人: c3-02, c3-04 · ある: c3-05 · あっ: e3 |
| `ja-c3-02` Dos caras iguales | [N] `scenes/urami-plaza.webp` → [N] `monsters/crowd-disguise.webp` · Al cruzar, la plaza está llena de gente con la misma cara. Sui busca una diferencia. | T 良い (P5, いい／よくない), T 個性 (P13), T 大丈夫 (P65, sustituto), F そう (P11) | `adjectives` | Pista: elegir cuál de dos descripciones corresponde a la única mujer con 個性. Escuchar a Ren preguntar «大丈夫？». | 良い: c3-03, c5-02 · 個性: e3, c4-01 · 大丈夫: c3-cierre, c7-03 · そう: c3-03 |
| `ja-c3-03` La vecina de 裏町 | [N] `characters/fumi.webp` · Fumi se asoma tras una persiana con una lámpara de aceite. Desconfía de la luz eléctrica. | T 好き (extra), T 嫌い (extra), T 分かる (P26), F どう (P14) | `like-dislike`, `dou-question` | Decidir si confiar en Fumi según lo que le gusta y lo que no (le disgusta 電気, que conecta con R1). | 好き/嫌い: c3-04, c4-01 · 分かる: c3-04, c5-01 · どう: c4-01 |
| `ja-c3-04` Lo que repite la multitud | [R] `monsters/crowd-disguise.webp` · La multitud repite a coro lo que dice Ren. Fumi explica por qué. | T する (P1), T 言う (P2) | `reason-kara` | Reconstruir por qué la multitud dice lo mismo (〜から). Armar «名前を言わないから». | する: c3-05, c5-02 · 言う: e3, c4-03 |
| `ja-c3-05` Dos faroles | [N] `panels/ch03-two-lanterns.webp` · Ren y Kai alzan sus faroles hacia dos figuras sin rostro. Los hilos rojos solo atrapan a una. | T 一つ (P31 一), T 二つ (extra) | `counters` | Contar faroles y nanashi para decidir quién cubre cada salida. | 一つ/二つ: e3, c3-cierre |

**Clímax `ja-e3` · Calle cerrada.** [R] `scenes/urami-plaza.webp` → [N] `monsters/crowd-revealed.webp` → [R]
`characters/kai-angry.webp`. Cada farol cubre una salida mientras Fumi guía a la gente por un pasaje que recuerda.
Hacen falta 6–8 líneas con いる, 人, 一つ, 言う y あっ. La pregunta final es por qué hicieron falta dos
faroles y depende de dos pistas: R3 y el recuento.

**Práctica `ja-c3-cierre` · El mapa de la vecina.** [N] `panels/ch03-fumi-map.webp`. El lector cruza una
descripción (adjetivo), una ubicación (に いる) y un recuento (二つ). Fumi entrega a Sui el croquis del paso bajo
el río. En un portal, alguien con abrigo marrón escucha quién lo tiene.

**Producido (2026-11-22).** 7 sesiones y 13 tarjetas, en `content/ja/chapters/03/`. Diferencias con la tabla:

- c3-01 completa に con «ここに» en lugar de «壁の向こう», para no añadir 壁 ni 向こう.
- 裏町 no entra como palabra. Las leyendas en español nombran la plaza.
- Reapariciones reales: ある en c3-02 (ない), 良い en c3-cierre, そう y する en c3-05, 好き y 嫌い en c3-04, 個性 en e3.
  どう reaparece en c4-01, como estaba previsto.
- c3-04 reutiliza `characters/kai-angry.webp` como segunda viñeta. El clímax tiene 8 líneas.
- `characters/fumi.webp` es la viñeta de c3-03 y también el retrato de Fumi en el reparto. `tools/content/build.ts`
  trata un retrato del reparto que aún no existe como ilustración pendiente. Un archivo vacío sigue siendo un error.
- Fumi usa el perfil de voz `fumi` (Tsukuyomi-chan, ver `tools/tts/VOICES.md`).
- Se reescribió el segundo ejemplo de `iu` (usaba 先生). Se ampliaron las acepciones de `kara` (motivo) y `ni`
  (lugar donde algo está).
- Benchmark acumulado tras `arc-3`: MHA E2 contenido 20.4 %, JJK E2 contenido 19.5 %.

## 4. Capítulo 4 · Testigos de la plaza (`arc-4`, misión breve)

**Historia.** A la noche siguiente vuelven a 裏町 para hablar con los vecinos que recuperaron su cara. Cada uno
describe de otra manera a «un hombre amable» que pasó antes del ataque. Yū, un niño, lo vio delante de la casa de
Fumi. La casa está vacía y alguien copió el croquis.

**Gramática.** `donna` どんな + adjetivo + N (MnN 8) · `position` N の 前／中 に (MnN 10). Nota de anime para
*reconocer* 奴, おい y そんな.

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c4-01` Los que volvieron | [R] `scenes/urami-plaza.webp` → [R] `characters/sui-determined.webp` · Sui pregunta a los vecinos qué vieron. | T 皆 (P50), T 人間 (P38), F ああ (P15) | `donna` | Pista: ¿qué testigo describe a un 人間 y cuál a un nanashi? | 皆: e4, c6-04 · 人間: c4-03, c9-01 · ああ: e4 |
| `ja-c4-02` Delante de la casa | [N] `characters/yuu.webp` · Yū, con gorra y una linterna de juguete, señala una puerta. | T 前 (P47), T 中 (adelanto P115), T 本当 (P44), F えっ (P29) | `position` | Escuchar a Yū y decidir dónde estaba el hombre (前 o 中). | 前: e4, c9-03 · 中: c8-01 · 本当: c4-cierre, c9-02 · えっ: c5-01 |
| `ja-c4-03` Un tipo amable | [N] `panels/ch04-empty-house.webp` · La puerta de Fumi está abierta. En la mesa vacía queda la marca del croquis arrancado y una nota. | T 悪い (P60), T 奴 (P48), T 呪い (P8), F おい (P63), F そんな (P30) | Nota de anime: 奴 y おい | Interpretar la nota de Fumi (¿呪い o persona?). | 悪い/奴: c6-03 · 呪い: c6-03, c8-03 · おい: e4 · そんな: c6-02 |
| `ja-c4-04` Ahora no | [R] `panels/arc1-kai-watching.webp` · Kai, desde un depósito de agua, ve a un hombre con abrigo marrón salir del barrio. | T 今 (P20) | — | Reconstruir qué testigo lo vio primero. | 今: e4, c5-03, c7-02 |

**Clímax `ja-e4` · La copia.** [R] `panels/ch03-fumi-map.webp` → [R] `characters/kai-angry.webp`. Yū recuerda que
el hombre amable llevaba el croquis bajo el brazo. Kai lo reconoce por la descripción, pero no dice el nombre.

**Práctica `ja-c4-cierre` · Tres testimonios.** [R] `scenes/base-sento.webp`. El lector compara tres testimonios
(どんな人), los sitúa (前／中) y decide a quién creer. Fumi aparece a salvo en la base. Hayato decide entrenar al
equipo antes de seguir al hombre.

**Producido (2026-11-22).** 6 sesiones y 9 tarjetas, en `content/ja/chapters/04/`. Diferencias con la tabla:

- Para no pasar de cuatro entradas por sesión (tres tarjetas como máximo), las palabras se reparten así: c4-01 皆, 人間,
  ああ y どんな; c4-02 ユウ, 家, 前 y 中; c4-03 悪い, 奴, 呪い y えっ; c4-04 今, 本当, おい y そんな. 本当 pasa de c4-02 a
  c4-04, えっ de c4-02 a c4-03 y おい y そんな de c4-03 a c4-04.
- Entra 家 (`ie`, id heredado; adelanto P235) para situar al hombre «delante de la casa de Fumi» (家の前). どんな entra
  como palabra de función con el punto `donna`.
- La nota de anime es el punto `rough-speech` (おい, 奴, そんな), en c4-04. c4-03 no tiene punto gramatical nuevo.
- Fumi está en la plaza en c4-01, vuelve a su casa y desaparece; su nota dice «呪いじゃない。人間だ。悪い奴だ».
  Reaparece a salvo en la base en c4-cierre.
- Reapariciones dentro del capítulo: 皆 (e4, cierre), 人間 (c4-03, cierre), ああ (e4, cierre), どんな (cierre), 家, 前 y
  中 (cierre), 悪い y 奴 (e4, cierre), 呪い (cierre), えっ, 本当, おい, 今 y そんな (e4). どう (cap. 3) reaparece en c4-01.
- Ningún ejemplo heredado (`mina`, `ningen`, `ie`, `naka`, `hontou`, `ima`) rompía i+1; no se reescribió ninguno.
- Imágenes nuevas: `arcs/arc-4.webp`, `characters/yuu.webp` (viñeta de c4-02 y retrato) y `panels/ch04-empty-house.webp`.
- Yū usa el perfil de voz `yuu` (Tsukuyomi-chan, ver `tools/tts/VOICES.md`). En `benchmark.py`, ユウ se tokeniza
  como el préstamo ユー («you»).

## 5. Capítulo 5 · Lo que pasó ayer (`arc-5`, entrenamiento)

**Historia.** Antes de entrenar, Ren tiene que contarle a Hayato con exactitud lo que pasó ayer. Después, en la
sala de calderas del sentō, Hayato suelta nanashi pequeños. Sui consigue atar a uno y Ren se precipita.

**Gramática.** `past-verb` 〜た／〜なかった y 〜ました／〜ませんでした (MnN 19–20; se adelanta como en la propuesta) ·
`past-adjective` 〜かった／〜だった (MnN 12) · `become` 〜くなる／〜になる (MnN 19).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c5-01` El informe | [R] `scenes/base-sento.webp` → [R] `characters/hayato-serious.webp` · Hayato escucha el relato de Ren con una taza entre las manos. | T もう (P23), T まだ (P27), T 昨日 (extra), F はい (P39) | `past-verb` | Ordenar lo que Ren hizo ayer. Completar もう／まだ. | もう: c5-03, c7-01 · まだ: e5, c10-01 · 昨日: c5-cierre, c6-01 · はい: c6-04 |
| `ja-c5-02` Los pequeños | [N] `monsters/small-a.webp` · Hayato abre una caja de madera y saltan tres borrones del tamaño de un gato. | T やる (P18), T できる (P19), T 凄い (P64), F いや (P37) | `past-adjective` | Decidir quién atrapó uno (できた／できなかった) y qué tal le fue (凄かった). | やる: c5-03, c7-03 · できる: e5, c10-03 · 凄い: c6-01 · いや: c6-02 |
| `ja-c5-03` Más fuerte | [R] `characters/ren-determined.webp` · Ren quiere repetir. Hayato le pide que respire. | T なる (P6), T 頑張る (P62), T 強い (extra), F はあ (P58) | `become` | Interpretar el consejo de Hayato (強くなる contra 強い). | なる: c6-01, c9-02 · 頑張る: e5, c7-02 · 強い: c6-01 · はあ: e5 |

**Clímax `ja-e5` · La caja abierta.** [N] `panels/ch05-boiler-chase.webp`. Los tres nanashi pequeños corren por las
tuberías. Sui alza el farol y Ren espera su turno. Pregunta: ¿quién atrapó al último y cómo?

**Práctica `ja-c5-cierre` · La sala de calderas.** [R] `panels/arc2-sento-map.webp`. El lector reconstruye tres
hechos en pasado (verbo y adjetivo) y decide cuál falta en el informe. Hayato marca en el plano dónde vieron al
sabueso de Sen'na.

**Producido (2026-11-22).** 5 sesiones y 9 tarjetas, en `content/ja/chapters/05/`. Diferencias con la tabla:

- Sin cambios de lema. Las doce superficies (もう, まだ, 昨日, はい, やる, できる, すごい, いや, なる, 頑張る, 強い y
  はあ) dan el lema del CSV con fugashi + unidic-lite. No entra ningún nombre propio nuevo.
- c5-01 usa el pasado formal (行きました, いませんでした, 分かりません) en el informe de Ren a Hayato, y el casual en el
  resto del capítulo. El pasado se registra como `forms` de las entradas existentes (`suru`, `iku`, `kaeru`,
  `wakaru`, `iru`, `da`, `ii`, `dekiru`).
- Las reapariciones previstas para este capítulo están en c5-01 (えっ, 分かる), c5-02 (いい con よかった／よくなかった,
  する con どうした) y c5-03 (今). Dentro del capítulo: もう (c5-03, cierre), まだ (c5-03, e5), 昨日 (cierre),
  はい (e5), やる (c5-03, e5), できる (e5, cierre), すごい (e5), いや (e5, cierre), なる (cierre), 頑張る (e5),
  強い (cierre) y はあ (e5).
- Se reescribió el primer ejemplo de `yaru` (usaba 俺 y 一人): ahora es 僕がやる。
- Imágenes nuevas: `arcs/arc-5.webp`, `monsters/small-a.webp` (viñeta de c5-02 y globo de Kai) y
  `panels/ch05-boiler-chase.webp`. Se reutilizan `scenes/base-sento.webp`, `characters/hayato-serious.webp`,
  `characters/ren-determined.webp` y `panels/arc2-sento-map.webp`.
- Solo hablan Ren, Sui, Kai y Hayato, con sus voces existentes.
- Benchmark acumulado tras `arc-5`: MHA E2 contenido 29.5 %, JJK E2 contenido 29.1 %.

## 6. Capítulo 6 · El precio del hilo (`arc-6`, troncal)

**Historia.** En su primera caza tras el entrenamiento, Ren dice un nombre equivocado y el nanashi crece (R4).
Hiruko aparece con datos sobre Sen'na y amuletos de 呪術. Hayato enseña el lazo y, al nombrar, pierde la voz
(R5).

**Gramática.** `comparison` A は B より／B の方が (MnN 12) · `superlative` 一番 (MnN 12) · `want-tai` 〜たい (MnN 13)
· `want-hoshii` ほしい (MnN 13) · `for-tame` N のため (reconocimiento; MnN 42 adelantado por frecuencia).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c6-01` El error exacto | [R] `scenes/street-lamps.webp` → [N] `panels/ch06-wrong-name.webp` · Tras el nombre equivocado, el nanashi se hincha y tapa el callejón. | T 力 (P34), T 一番 (extra), F 方 (P43), F うわ (P51) | `comparison`, `superlative` | Decidir por qué ahora es más fuerte (R4) comparando antes y después. | 力: c6-03, c10-02 · 一番: c6-cierre · 方: c6-cierre · うわ: e6 |
| `ja-c6-02` Perdón | [R] `characters/ren-shaken.webp` · Kai se levanta con el brazo herido. Ren se disculpa. | T ごめん (P66, sustituto), F うう (P10) | — | Interpretar la respuesta de Kai (¿acepta la disculpa?). | ごめん: c8-02, c9-01 · うう: e6 |
| `ja-c6-03` La oferta de Hiruko | [N] `characters/hiruko.webp` → [N] `panels/ch06-hiruko-offer.webp` · Hiruko abre el abrigo, lleno de amuletos de papel, y enseña una ficha con la silueta de Sen'na. | T 呪術 (P17), T 使う (P54), T ほしい (adelanto P134), F ため (P57 為) | `want-tai`, `want-hoshii`, `for-tame` | Decidir si aceptan la oferta comparando lo que quiere Hiruko y lo que quiere el equipo. | 呪術: e6, c8-03 · 使う: c7-01, c10-03 · ほしい: c6-cierre, c8-03 · ため: c8-02 |
| `ja-c6-04` El lazo | [R] `scenes/base-sento.webp` → [N] `panels/ch06-hayato-thread.webp` · Hayato ata un hilo rojo a la muñeca de un desconocido. | T 結ぶ (extra), T 声 (extra) | — | Interpretar por qué Hayato no responde (R5). | 結ぶ: e6, e8 · 声: c9-02, c10-02 |

**Clímax `ja-e6` · Sin voz.** [R] `panels/arc1-hayato-binds.webp` → [R] `characters/hayato-serious.webp`. Hayato
nombra al nanashi crecido y se queda sin voz. Ren repite el nombre exacto por él. La comprensión depende de R4 y de
R5.

**Práctica `ja-c6-cierre` · Lo que quiere cada uno.** [R] `characters/hiruko.webp`. El lector identifica quién
quiere qué (〜たい／ほしい), compara dos ofertas (より／一番) y decide. Hiruko se ofrece a llevarlos a la guarida del
sabueso. Kai no se fía.

**Producido (2026-11-22).** 7 sesiones y 9 tarjetas, en `content/ja/chapters/06/`. Diferencias con la tabla:

- **Nombre del personaje: Hiruta → Hiruko (ヒルコ, 蛭子).** ヒルタ se tokeniza como ヒル («hill») + た (auxiliar de
  pasado), que suma aciertos falsos al benchmark. ヒルコ da un solo nombre propio de persona y conserva la idea de
  la sanguijuela (蛭). Se renombró en este plan, en `docs/world.md` y en `docs/propuesta-n5-n4.md`. Las rutas
  posteriores pasan a `characters/hiruko-smirk.webp` y `characters/hiruko-shaken.webp`.
- **Adelanto P79 違う** (`chigau`, T) en c6-01, para que Sui diga 違う！ y Hayato formule R4 (違う名前は、化け物の
  力になる). El bloque 2 debe saltarlo.
- Cinco sesiones de presentación en lugar de cuatro, con cuatro entradas como máximo: c6-01 違う, 力, ハルカ y うわ;
  c6-02 より, 方 y 一番 (`comparison`, `superlative`); c6-03 ごめん, うう y ヒルコ; c6-04 呪術, 使う y ほしい
  (`want-hoshii`, `want-tai`); c6-05 結ぶ, 声, ため y ハルミ (`for-tame`). より entra como palabra de función.
- El nombre robado es ハルミ y Ren dice por error ハルカ (los dos se tokenizan como nombres propios de persona). Así
  R4 depende de una sola letra de una placa medio borrada.
- Hiruko no muestra a Sen'na en japonés: センナ se tokeniza como la planta «sen», así que la ficha solo aparece en
  las leyendas.
- Reapariciones previstas para este capítulo: 昨日 (c6-02), すごい, いや, はい, 悪い y 奴 (c6-03), 皆, 呪い y そんな
  (c6-04), なる y 強い (c6-01). Dentro del capítulo: 違う (cierre), 力, うわ, うう, 声, ため y ハルミ (e6), ハルカ
  (c6-05, e6), 一番, 方, より, 呪術, ほしい y 結ぶ (cierre), 使う (c6-05), ヒルコ (c6-04, cierre), ごめん (e6).
- Se reescribió el primer ejemplo de `chikara` (usaba お前): ahora es 化け物の力だ。 Formas nuevas en entradas
  heredadas: 使いたい, 守りたい, 行きたい y じゃなかった.
- Imágenes nuevas: `arcs/arc-6.webp`, `panels/ch06-wrong-name.webp`, `characters/hiruko.webp` (viñeta de c6-03 y de
  la práctica, y retrato), `panels/ch06-hiruko-offer.webp` y `panels/ch06-hayato-thread.webp`. Se reutilizan
  `scenes/street-lamps.webp`, `characters/sui-shaken.webp`, `characters/ren-shaken.webp`,
  `panels/arc1-hayato-binds.webp` y `characters/hayato-serious.webp`.
- Hiruko usa el perfil de voz `hiruko` (Tsukuyomi-chan, ver `tools/tts/VOICES.md`). No se instaló ningún modelo.
- Benchmark acumulado tras `arc-6`: MHA E2 contenido 33.9 %, JJK E2 contenido 31.7 %.

## 7. Capítulo 7 · Tras el sabueso (`arc-7`, misión breve)

**Historia.** Con la pista de Hiruko, el equipo rastrea al sabueso por las callejuelas junto al río. El sabueso
persigue a Yū. Ren se interpone y Yū lo llama héroe.

**Gramática.** `te-request` 〜て／〜てください (MnN 14) · `te-iru` 〜ている／〜てる (MnN 14–15) · `kureru-request` 〜てくれ
(reconocimiento; MnN 24 adelantado).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c7-01` Las huellas | [N] `scenes/river-alley.webp` · Sui señala unas huellas demasiado largas para ser de perro. | T 気 (P45, 気をつける), T つける (extra), T 待つ (adelanto P68) | `te-request` | Decidir qué instrucción seguir (待って o 行って). | 気/つける: e7, c8-01 · 待つ: c8-03 |
| `ja-c7-02` Nos está mirando | [N] `monsters/hound-disguise.webp` · Un perro callejero demasiado largo los observa sin pupilas. | T やめる (P67, sustituto), T 走る (extra), F はっ (P36) | `te-iru` | Interpretar qué está haciendo el sabueso (見ている／走っている). | やめる: e7, c8-02 · 走る: e7 · はっ: c8-03 |
| `ja-c7-03` Ayúdame | [N] `panels/ch07-rescue.webp` · Ren interpone el farol entre el sabueso y Yū, acorralado contra la barandilla. | T 助ける (P32), T くれる (P33), T ヒーロー (P9) | `kureru-request` | Reconstruir quién ayudó a quién. | 助ける: e7, c8-cierre · くれる: c9-02 · ヒーロー: c7-cierre, c10-cierre |

**Clímax `ja-e7` · El sabueso huye.** [N] `monsters/hound-revealed.webp` → [R] `panels/arc2-first-light.webp`. El
farol de Ren muestra la forma real del sabueso, que huye por el río.

**Práctica `ja-c7-cierre` · Lo que hacía Yū.** [R] `characters/yuu.webp`. El lector reconstruye qué estaba haciendo
cada uno (〜ていた en globos ya vistos), ordena dos instrucciones y elige una respuesta. A Yū se le cae una tarjeta de
Hiruko con la dirección de un túnel.

**Producido (2026-11-22).** 6 sesiones y 7 tarjetas, en `content/ja/chapters/07/`. Diferencias con la tabla:

- Cuatro sesiones de presentación en lugar de tres, con cuatro entradas como máximo: c7-01 Las huellas (待つ y
  ください, `te-request`); c7-02 Nos está mirando (気, つける y はっ, `te-iru`); c7-03 Corre (走る y やめる, sin punto
  nuevo); c7-04 Ayúdame (助ける, くれる y ヒーロー, `kureru-request`).
- **気 pasa de T a F** (`ki`, sin tarjeta). Piper Plus no deja una pausa limpia tras una sola mora (き) y el audio de
  la tarjeta no se puede generar. Se enseña dentro de 気をつける, junto a la tarjeta de つける.
- **Adelantos nuevos:** P141 下さる (ください, F, c7-01), P143 付ける (つける, `tsukeru`, c7-02) y P275 走る (`hashiru`,
  c7-03). つける y 走る figuraban como «extra», pero están en el CSV. Los bloques siguientes deben saltarlos.
- つける se enseña como «encender (una luz)» (灯をつける, frente a 電気がつく) y en 気をつける. 〜てください y 〜てくれ se
  tokenizan como forma en て + ください／くれ; 〜ている y 〜ていた son formas de una sola pieza (見ている, 待っていた).
- Hiruko deja al equipo junto al río con ここで待ってください y desaparece. Yū también lo estaba esperando
  (ヒルコを待っていた): la práctica lo usa como pista de la trampa del capítulo 8.
- Reapariciones previstas para este capítulo: もう y 使う (c7-01), 今 y 頑張る (c7-02), 大丈夫 y やる (c7-04). Dentro del
  capítulo: 待つ (c7-03, e7, cierre), ください (c7-04), 気, つける y はっ (e7, cierre), 走る y やめる (e7), 助ける, くれる
  y ヒーロー (cierre).
- Se reescribieron los ejemplos de `tasukeru` (usaban お前 y 先生) y el segundo de `matsu` (usaba 先生). `yameru`
  amplía su acepción («dejar, parar»). Formas nuevas en entradas heredadas: 待って, 待っている, 待っていた, 見て,
  見ている, 使って, していた, やめて, 助けて, 帰って y 頑張って.
- Imágenes nuevas: `arcs/arc-7.webp`, `scenes/river-alley.webp` (c7-01 y c7-03), `monsters/hound-disguise.webp`
  (c7-02 y globo de c7-03), `panels/ch07-rescue.webp` y `monsters/hound-revealed.webp`. Se reutilizan
  `characters/yuu.webp`, `characters/hiruko.webp` y `panels/arc2-first-light.webp`.
- Hablan Ren, Sui, Kai, Yū y Hiruko, con sus voces existentes. Hayato se queda en la base sin voz. No se instaló
  ningún modelo.
- Benchmark acumulado tras `arc-7`: MHA E2 contenido 38.6 %, JJK E2 contenido 33.0 %.

## 8. Capítulo 8 · La puerta del túnel (`arc-8`, troncal)

**Historia.** Hiruko los lleva a la puerta del túnel bajo el río y les dice qué pueden tocar. Es una trampa: el
sabueso ataca, Sui pierde parte de su nombre y Ren ata su primer lazo para protegerla. El sabueso escapa hacia las
torres.

**Gramática.** `permission` 〜てもいい (MnN 15) · `prohibition` 〜ちゃだめ／〜てはいけない (MnN 15) · `naide` 〜ないで
(MnN 17).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c8-01` Se puede pasar | [N] `scenes/tunnel-gate.webp` · Una reja oxidada bajo el puente da a un pasaje que baja a oscuras. | T 入る (extra), T 駄目 (adelanto P72), T 出る (P24) | `permission`, `prohibition` | Decidir por qué puerta se puede entrar y por cuál salir. | 入る: c8-cierre · 駄目: e8 · 出る: c8-cierre, c10-03 |
| `ja-c8-02` No mates | [N] `characters/hiruko-smirk.webp` · Hiruko propone matar al sabueso. Sui se niega, porque los tōmori devuelven nombres. | T 殺す (P61), T 死ぬ (P16), T 体 (P46) | `naide` | Elegir la respuesta de Sui (殺さないで) e interpretar la ética del farol. | 殺す: e8 · 死ぬ: e8, c10-02 · 体: c8-cierre, c9-01 |
| `ja-c8-03` El motivo | [N] `panels/ch08-tunnel-trap.webp` · La reja se cierra detrás. Hiruko sonríe al otro lado. | T 訳 (P55, «motivo»), T 返す (extra), F くっ (P52) | — | Reconstruir el motivo de Hiruko (訳). | 訳: c9-02 · 返す: e8, c10-03 · くっ: e8 |

**Clímax `ja-e8` · El nombre de Sui.** [N] `panels/ch08-sui-fading.webp` → [N] `panels/ch08-first-knot.webp`. El
rostro de Sui se emborrona. Ren le ata un hilo rojo a la muñeca (結ぶ) y le pide 死なないで. El sabueso escapa.

**Práctica `ja-c8-cierre` · Evacuación.** [R] `scenes/tunnel-gate.webp` → [N] `characters/hiruko-shaken.webp`. El
lector ordena instrucciones, decide qué puerta usar y reconstruye una acción en pasado. Hiruko huye y Sui deja un
recuerdo en el sentō.

**Producido (2026-11-22).** 6 sesiones y 8 tarjetas, en `content/ja/chapters/08/`. Diferencias con la tabla:

- Cuatro sesiones de presentación en lugar de tres, con tres entradas como máximo: c8-01 Se puede entrar (入る y 出る,
  `permission`); c8-02 Sin luz (だめ y 体, `prohibition`); c8-03 No lo mates (殺す y 死ぬ, `naide`); c8-04 El motivo
  (訳, 返す y くっ, sin punto nuevo).
- **駄目 se escribe だめ** (`dame`). fugashi + unidic-lite da el lema 駄目 igual que con kanji, y así no hacen falta
  fichas de 駄 y 目. Las nueve superficies (入る, 出る, だめ, 体, 殺す, 死ぬ, 訳, 返す y くっ) dan el lema del CSV.
- **Adelanto nuevo: P162 入る** (`hairu`). Figuraba como «extra», pero está en el CSV. El bloque 2 debe saltarlo.
  返す sigue siendo extra (no está en el CSV). No entra ningún nombre propio nuevo.
- La prohibición se enseña como 〜ちゃだめ (casual, Kai) y 〜てはだめです (formal, Hiruko); 〜てはいけません solo se menciona en
  la explicación. 〜ないで y 〜ちゃ son formas de una sola pieza (殺さないで, 死なないで, つけちゃ, 入っちゃ); 〜てもいい es
  forma en て + も + いい.
- La trampa: Hiruko les da permiso para entrar y salir (la cerradura es nueva), les prohíbe encender el farol «por el bien
  de todos», ofrece un amuleto para matar al sabueso, cierra la reja y confiesa su motivo (呪術の力がほしい; el
  sabueso quiere nombres). En e8, Ren enciende el farol tarde, el sabueso se lleva parte del nombre de Sui y Ren le ata el
  primer hilo (僕が結ぶ, 死なないで). La práctica abre la reja con el farol, deja a Hiruko huyendo y a Sui con una cinta
  de pelo que no reconoce (gancho del capítulo 9).
- Reapariciones previstas para este capítulo: 中, 気 y つける (c8-01), ため (c8-02), 呪術 (c8-03), ほしい, 待つ y はっ
  (c8-04), 結ぶ (e8), ごめん y 助ける (cierre). 呪い y やめる no reaparecen aquí; ya volvieron en capítulos anteriores
  (c6-04, e7). Dentro del capítulo: 入る y 出る (cierre), だめ (c8-04, e8), 体 (cierre), 殺す, 死ぬ y 返す (e8), 訳
  (cierre) y くっ (e8).
- Ningún ejemplo heredado rompía i+1; no se reescribió ninguno. Formas nuevas en entradas heredadas: 持って, 言って y
  つけちゃ.
- Imágenes nuevas: `arcs/arc-8.webp`, `scenes/tunnel-gate.webp` (c8-01 y cierre), `characters/hiruko-smirk.webp`
  (viñeta de c8-02 y retrato), `panels/ch08-tunnel-trap.webp`, `panels/ch08-sui-fading.webp` (globo de e8),
  `panels/ch08-first-knot.webp` y `characters/hiruko-shaken.webp` (viñeta del cierre y retrato). Se reutilizan
  `monsters/hound-revealed.webp` (apertura de c8-03), `panels/arc2-first-light.webp` (apertura de e8) y
  `scenes/base-sento.webp`.
- Hablan Ren, Sui, Kai y Hiruko, con sus voces existentes. Hayato sigue sin voz. No se instaló ningún modelo.
- Benchmark acumulado tras `arc-8`: MHA E2 contenido 40.2 %, JJK E2 contenido 35.1 %.

## 9. Capítulo 9 · El recuerdo de Sui (`arc-9`, troncal)

**Historia.** En el sentō, Sui no recuerda parte de su nombre. El equipo busca el objeto que todavía lo recuerda
(R6). Por la radio de Ren llegan voces que imitan a gente conocida. Una se parece a la del hermano de Ren.

**Gramática.** `casual-style` resumen de formas simples (MnN 20) · `to-omou` と思う (MnN 21) · `quote-tte` と言う／って
(MnN 21) · `relative-clause` (MnN 22) · `mitai` N みたい (reconocimiento casual; MnN 47 adelantado).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c9-01` Lo que recuerda | [N] `panels/ch09-sui-memento.webp` · Sui sostiene una cinta de pelo vieja junto a la bufanda roja. | T 物 (P28), T 覚える (extra) | `casual-style`, `relative-clause` | Identificar el objeto con una relativa (スイが覚えている物). | 物: c9-cierre, c10-03 · 覚える: c10-01 |
| `ja-c9-02` Voces en la radio | [R] `characters/ren-shaken.webp` · La radio del hombro de Ren crepita con la voz de Fumi diciendo algo que ella nunca dijo. | T 思う (P22), F まあ (P53) | `to-omou`, `quote-tte` | Decidir quién dijo qué (って) y qué cree cada uno (と思う). | 思う: e9, c10-02 · まあ: e9 |
| `ja-c9-03` Como mi hermano | [N] `panels/ch09-radio-voices.webp` · De la radio sale una estática con muchas bocas. Ren se queda inmóvil. | T 年 (P40, 十年前), T 兄 (extra), F みたい (P49) | `mitai` | Interpretar si es la voz del hermano o solo se le parece (みたい). | 年: c10-01 · 兄: e10 · みたい: e9 |

**Clímax `ja-e9` · Diez años.** [R] `panels/ch09-radio-voices.webp` → [R] `characters/sui-shaken.webp`. La voz dice
algo que solo sabía el hermano de Ren. Sui le recuerda lo que dijo Hayato sobre las voces de Sen'na.

**Práctica `ja-c9-cierre` · ¿Quién lo dijo?** [R] `characters/fumi.webp`. El lector verifica qué dijo de verdad
Fumi (って), identifica dos recuerdos mediante relativas y decide adónde ir. Fumi confirma que la voz sale de las
torres.

**Producido (2026-11-22).** 5 sesiones y 5 tarjetas, en `content/ja/chapters/09/`. Diferencias con la tabla:

- Sin cambios de lema ni adelantos. Las superficies 物, 覚える, 思う, まあ, 年, 兄, みたい, と, って y 十 dan el lema
  esperado con fugashi + unidic-lite; 十年前 se tokeniza como 十 + 年 + 前. 覚える, 兄 y 十 no están en el CSV (extra).
- Entradas por sesión: c9-01 物 y 覚える (`casual-style`, `relative-clause`); c9-02 思う, と, って y まあ (`to-omou`,
  `quote-tte`); c9-03 兄, 十, 年 y みたい (`mitai`). と, って, まあ, 十 y みたい entran como palabras de función. 年 se
  enseña con la lectura ねん («año» al contar), y 前 conserva su acepción; 〜前 «hace» se explica en el ejercicio.
- Las voces de la radio son un hablante nuevo, `radio` («Radio»), con el perfil de voz `radio` (Tsukuyomi-chan, ver
  `tools/tts/VOICES.md`) y el retrato pendiente `characters/radio.webp`. Así no se nombra a Sen'na antes del capítulo
  10 y el retrato de Fumi no aparece en frases que ella no dijo. No se instaló ningún modelo. Hayato sigue sin voz: su
  aviso llega como nota que lee Kai (c9-01) y como recuerdo de Sui (e9).
- La pista de c9-02 es el registro: la radio dice 助けてくれ, que Fumi nunca usaría. En e9 la voz sabe que a Ren no le
  gustaba la luz eléctrica; Sui lo frena con 化け物は人の声を使うって言っていた y 行かないで. En el cierre, Fumi
  confirma que no habló (言わなかった), identifica la cinta (スイの名前を覚えている物だと思う) y señala las torres.
- Reapariciones previstas para este capítulo: 人間, 体 y ごめん (c9-01), 本当, なる, 訳, くれる y 声 (c9-02), 前
  (c9-03). Dentro del capítulo: 物 (cierre), 覚える (c9-03, e9, cierre), 思う (e9, cierre), 兄, 十, 年 y みたい (e9),
  と, って y まあ (e9, cierre).
- Se reescribió el segundo ejemplo de `mono` (usaba 君): ahora es それは、誰の物？ Formas nuevas en entradas
  heredadas: 言った, 言っていた, 言わなかった, 言いました, いなく, 悪かった, 来て y 行かないで.
- Imágenes nuevas: `arcs/arc-9.webp`, `panels/ch09-sui-memento.webp`, `panels/ch09-radio-voices.webp` (c9-03 y e9) y
  `characters/radio.webp`. Se reutilizan `characters/ren-shaken.webp`, `characters/sui-shaken.webp` y
  `characters/fumi.webp`.
- Benchmark acumulado tras `arc-9`: MHA E2 contenido 41.4 %, JJK E2 contenido 37.2 %. Quedan para el capítulo 10 los
  lemas P4 事, P41 時間, P42 んー, P56 ポイント y P59 後 (P21, P25 y P35 están sustituidos).

## 10. Capítulo 10 · La voz del techo (`arc-10`, troncal)

**Historia.** En la azotea de una torre, Sen'na habla con mil voces. El equipo coordina el ataque para el instante
del apagón. Ren descubre que solo se ata con el primer nombre robado (R7). Ata a Sen'na, devuelve el nombre de Sui
(R6) y oye el de su hermano, ナオ. En el puente, una figura espera.

**Gramática.** `toki` とき (MnN 23) · `tara` 〜たら (MnN 25) · `temo` 〜ても (MnN 25) · `koto-dekiru` 〜ことができる
(MnN 18; aquí se cierra porque necesita 事).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c10-01` En el instante del apagón | [N] `scenes/tower-rooftop.webp` · Las luces de la ciudad parpadean bajo la azotea. Hayato mira el reloj. | T 時間 (P41), F とき (extra, gramática), F んー (P42) | `toki` | Decidir qué hace cada uno cuando se apaga la luz. | 時間: e10 · んー: e10 |
| `ja-c10-02` La primera voz | [N] `monsters/senna-disguise.webp` · Una mujer de traje sin rasgos habla con la voz de Sui. | T ポイント (P56, «punto clave»), T 後 (P59, 後で) | `tara`, `temo` | Evaluar hipótesis mientras cambian las pistas (たら／ても). | ポイント: e10 · 後: c10-cierre |
| `ja-c10-03` El plan de regreso | [R] `characters/hayato-calm.webp` · Hayato, aún ronco, asigna una tarea a cada uno con gestos. | F 事 (P4, ことができる) | `koto-dekiru` | Decidir qué puede hacer cada personaje (できる／できない). | 事: c10-cierre |

**Clímax `ja-e10` · La azotea de Sen'na.** [N] `panels/ch10-first-voice.webp` → [N] `monsters/senna-revealed.webp`
→ [N] `panels/ch10-sui-name-returns.webp`. El lector reconoce la primera voz gracias a dos pistas (c9-03 y c10-02).
Ren ata a Sen'na, devuelve el nombre de Sui y oye «ナオ».

**Práctica `ja-c10-cierre` · A quién le toca cada cosa.** [R] `scenes/base-sento.webp` → [N]
`panels/ch10-figure-bridge.webp`. En el sentō, el lector identifica dos recuerdos con relativas, verifica lo que dijo
un testigo (って) y decide a quién devolver un objeto. Queda uno sin devolver y lleva a Ren al puente, donde alguien
lo espera (enlace con N4).

**Producido (2026-11-22).** 5 sesiones y 5 tarjetas, en `content/ja/chapters/10/`. Diferencias con la tabla:

- Superficies comprobadas con fugashi + unidic-lite: 時間 (P41), んー (P42), ポイント (P56, `ポイント-point`), 後 (P59),
  こと (P4, da 事) y 聞く (P71) dan el lema esperado. とき da 時, que no está en el CSV. 最初 y ナオ son extra.
- Entradas por sesión: c10-01 時間 (T, `jikan` heredado; sus ejemplos ya cumplían i+1), とき y んー (`toki`); c10-02
  ポイント y 最初 (T, extra) (`tara`, `temo`); c10-03 こと, 聞く (T, **adelanto P71**), 後 (T) y ナオ (`koto-dekiru`). 後
  pasa de c10-02 a c10-03 para dejar sitio a 最初, que hace falta para formular R7 (最初の名前).
- Sen'na habla como hablante nuevo `senna` («Sen'na») con el perfil de voz `radio`, porque las voces de la radio eran
  suyas. Su nombre solo aparece en los textos en español: センナ se tokeniza como la planta (`センナ-Senna`) y 千名 se
  partiría en 千 + 名. No se instaló ningún modelo.
- Cambio de orden en el clímax: Ren lee «ナオ» rayado dentro de su radio en c10-03 (el objeto que recuerda, R6). En
  e10 reconoce la primera voz como la de su hermano (pistas de c9-03 y c10-02), dice 兄の名前は、ナオだ y así ata a
  Sen'na. Después devuelve el nombre de Sui con la cinta. La voz de Nao le dice レン、強くなった.
- A Hayato le vuelve la voz ronca en c10-03 (声が、出た), pero todavía no puede nombrar (名前を言うことができない).
- Cierre: dos relativas (私の名前を覚えていた物, 駅の人の名前を覚えている物), un testigo citado con って (Yū repite
  que Fumi dijo レンはヒーローだ) y una decisión: nadie recuerda un reloj de bolsillo con un puente dibujado, y Ren lo
  llevará él (返すことができる。後で、行く). La última viñeta enlaza con N4.
- Reapariciones previstas para este capítulo: まだ, 覚える y 年 (c10-01), 力, 声, 死ぬ y 思う (c10-02), できる, 出る,
  返す y 物 (c10-03), 兄 (e10) y ヒーロー (cierre). Dentro del capítulo: 時間, んー, ポイント, 最初 y 聞く (e10), こと
  y 後 (cierre), ナオ (e10 y cierre).
- Formas nuevas en entradas heredadas: つかなく, つけたら, 言っても, 言ったら, 覚えていた, 見た, 見たら, なったら y
  待っても. No se reescribió ningún ejemplo heredado.
- Imágenes nuevas: `arcs/arc-10.webp`, `scenes/tower-rooftop.webp`, `monsters/senna-disguise.webp`,
  `characters/senna.webp`, `panels/ch10-first-voice.webp`, `monsters/senna-revealed.webp`,
  `panels/ch10-sui-name-returns.webp` y `panels/ch10-figure-bridge.webp`. Se reutilizan `characters/hayato-calm.webp`
  y `scenes/base-sento.webp`.
- Benchmark acumulado tras `arc-10`: MHA E2 contenido 42.6 %, JJK E2 contenido 38.6 % (154 lemas). Quedan fuera del
  rango 1–64 solo P21, P25 y P35, que están sustituidos.

## 11. Imágenes

Las proporciones son las de `docs/design/assets.md`: `panels/` y `scenes/` 1080×1350 (4:5 vertical),
`characters/` y `monsters/` 640×640 (1:1), `arcs/` 1080×600. Ninguna imagen lleva texto.

### 11.1 Nuevas (rutas finales)

| Ruta | Uso | Acción |
|---|---|---|
| `arcs/arc-3.webp` … `arcs/arc-10.webp` (8) | Portadas | Una por capítulo: plaza, testigos, calderas, hilo rojo, río, túnel, cinta de Sui y torres. |
| `characters/fumi.webp` | c3-03 | Mujer mayor con delantal y una lámpara de aceite, que mira con desconfianza tras una persiana. |
| `characters/yuu.webp` | c4-02 | Niño de unos 9 años con gorra y una linterna de juguete, que señala algo fuera de cuadro. |
| `characters/hiruko.webp` | c6-03, c6-cierre | Hombre delgado de abrigo marrón con sonrisa servil y las manos juntas. |
| `characters/hiruko-smirk.webp` | c8-02 | Hiruko con sonrisa torcida, mirando por encima del hombro. |
| `characters/hiruko-shaken.webp` | c8-cierre | Hiruko sudando y retrocediendo, con el abrigo abierto. |
| `characters/senna.webp` | Retrato de hablante en e10 | Silueta femenina sin rostro con muchas bocas sombreadas en el contorno. |
| `monsters/crowd-disguise.webp` | c3-02, c3-04 | Grupo de vecinos con la misma cara, inmóviles en la plaza. |
| `monsters/crowd-revealed.webp` | e3 | Dos figuras alargadas sin rostro que se separan de la multitud bajo luz roja. |
| `monsters/small-a.webp` | c5-02 | Borrón de tinta del tamaño de un gato, con un hueco en la cara, que salta de una caja. |
| `monsters/hound-disguise.webp` | c7-02 | Perro callejero de cuerpo demasiado largo y ojos sin pupila. |
| `monsters/hound-revealed.webp` | e7 | El sabueso deshecho en trazos con muchas fauces bajo luz roja. |
| `monsters/senna-disguise.webp` | c10-02 | Mujer de traje sin rasgos en el borde de una azotea. |
| `monsters/senna-revealed.webp` | e10 | Masa de siluetas superpuestas, cada una con una boca abierta. |
| `scenes/urami-plaza.webp` | c3-02, e3, c4-01 | Plaza olvidada con persianas, cables y un pasaje bajo un puente al fondo. |
| `scenes/river-alley.webp` | c7-01 | Callejón junto al río, con barandilla, charcos y farolas. |
| `scenes/tunnel-gate.webp` | c8-01, c8-cierre | Reja oxidada bajo un puente que da a un pasaje oscuro. |
| `scenes/tower-rooftop.webp` | c10-01 | Azotea de rascacielos con antenas y la ciudad iluminada debajo. |
| `panels/ch03-sealed-exit.webp` | c3-01 | Sui apoya la oreja en un muro de azulejos detrás de los torniquetes. Ren sostiene el plano. |
| `panels/ch03-two-lanterns.webp` | c3-05 | Ren y Kai alzan dos faroles. Los hilos solo envuelven a una de dos figuras. |
| `panels/ch03-fumi-map.webp` | c3-cierre, e4 | Fumi da un croquis a Sui. En un portal se ve el borde de un abrigo marrón. |
| `panels/ch04-empty-house.webp` | c4-03 | Mesa vacía con la marca de un papel arrancado y una nota doblada. |
| `panels/ch05-boiler-chase.webp` | e5 | Tres borrones corren por las tuberías. Sui alza el farol. |
| `panels/ch06-wrong-name.webp` | c6-01 | Un nanashi se hincha hasta tapar el callejón y Ren retrocede. |
| `panels/ch06-hiruko-offer.webp` | c6-04 | Hiruko abre el abrigo lleno de amuletos de papel y muestra una ficha con una silueta. |
| `panels/ch06-hayato-thread.webp` | c6-05 | Hayato ata un hilo rojo a la muñeca de un desconocido. |
| `panels/ch07-rescue.webp` | c7-03 | Ren se interpone con el farol entre el sabueso y Yū, acorralado contra la barandilla. |
| `panels/ch08-tunnel-trap.webp` | c8-03 | La reja se cierra detrás del equipo. Hiruko sonríe al otro lado. |
| `panels/ch08-sui-fading.webp` | e8 | Primer plano de Sui con el rostro emborronado por trazos de tinta. |
| `panels/ch08-first-knot.webp` | e8 | Manos de Ren atando un hilo rojo a la muñeca de Sui. |
| `panels/ch09-sui-memento.webp` | c9-01 | Sui sostiene una cinta de pelo vieja junto a su bufanda roja. |
| `panels/ch09-radio-voices.webp` | c9-03, e9 | La radio de Ren emite una estática con muchas bocas dibujadas. Ren se queda inmóvil. |
| `panels/ch10-first-voice.webp` | e10 | Ren alza el farol ante Sen'na. Una sola boca brilla en rojo. |
| `panels/ch10-sui-name-returns.webp` | e10 | Luz roja vuelve al rostro de Sui. Kai y Hayato la sostienen. |
| `panels/ch10-figure-bridge.webp` | c10-cierre | Una figura espera al otro lado de un puente con niebla, de espaldas a la ciudad. |

### 11.2 Reutilizadas

`scenes/station-gates`, `scenes/street-lamps`, `scenes/base-sento`, `panels/arc1-kai-watching`,
`panels/arc1-hayato-binds`, `panels/arc2-first-light`, `panels/arc2-sento-map`, `characters/ren-shaken`,
`characters/ren-determined`, `characters/sui-determined`, `characters/sui-shaken`, `characters/kai-angry`,
`characters/hayato-serious` y `characters/hayato-calm`.

**Recuento.** Hay 42 imágenes nuevas: 8 portadas, 6 retratos, 7 nanashi, 4 fondos y 17 viñetas. Se reutilizan 14
imágenes existentes. Además, varias imágenes nuevas se usan en más de una sesión (`urami-plaza`,
`crowd-disguise`, `ch03-fumi-map`, `tunnel-gate`, `ch09-radio-voices`, `fumi`, `yuu` y `hiruko`). Para recortar
encargos, las tres misiones breves (4, 5 y 7) pueden reutilizar la portada de su capítulo troncal. Así quedarían 39.

## 12. Tabla de lemas 1–64

Rol: T = tarjeta, F = función o interjección. Cada lema cuenta para la cobertura en la sesión donde entra en
`vocab`.

| P | Lema | Superficie | Sesión | Rol |
|---:|---|---|---|---|
| 1 | 為る | する | c3-04 | T (`suru`) |
| 2 | 言う | 言う | c3-04 | T (`iu`) |
| 3 | 居る | いる | c3-01 | T |
| 4 | 事 | こと | c10-03 | F + `koto-dekiru` |
| 5 | 良い | いい | c3-02 | T |
| 6 | 成る | なる | c5-03 | T |
| 7 | あっ | あっ | c3-01 | F |
| 8 | 呪い | 呪い | c4-03 | T (acepción «maldición») |
| 9 | ヒーロー | ヒーロー | c7-04 | T |
| 10 | うう | うう | c6-03 | F |
| 11 | そう | そう | c3-02 | F |
| 12 | 人 | 人 | c3-01 | T (`hito`) |
| 13 | 個性 | 個性 | c3-02 | T (acepción «rasgo propio») |
| 14 | どう | どう | c3-03 | F |
| 15 | ああ | ああ | c4-01 | F |
| 16 | 死ぬ | 死ぬ | c8-02 | T |
| 17 | 呪術 | 呪術 | c6-04 | T (acepción «brujería de amuletos») |
| 18 | 遣る | やる | c5-02 | T (`yaru`) |
| 19 | 出来る | できる | c5-02 | T (`dekiru`) |
| 20 | 今 | 今 | c4-04 | T (`ima`) |
| 21 | オール | — | — | **Sustituido por P65 大丈夫** |
| 22 | 思う | 思う | c9-02 | T |
| 23 | もう | もう | c5-01 | T (`mou`) |
| 24 | 出る | 出る | c8-01 | T |
| 25 | マイト | — | — | **Sustituido por P66 御免** |
| 26 | 分かる | 分かる | c3-03 | T (`wakaru`) |
| 27 | 未だ | まだ | c5-01 | T (`mada`) |
| 28 | 物 | 物 | c9-01 | T (`mono`) |
| 29 | えっ | えっ | c4-03 | F |
| 30 | そんな | そんな | c4-04 | F + `rough-speech` |
| 31 | 一 | 一つ | c3-05 | T |
| 32 | 助ける | 助ける | c7-04 | T (`tasukeru`) |
| 33 | 呉れる | くれる | c7-04 | T |
| 34 | 力 | 力 | c6-01 | T (`chikara`) |
| 35 | 様 | — | — | **Sustituido por P67 止める; se aplaza al bloque 2** (ように／ようだ, MnN 36 y 47) |
| 36 | はっ | はっ | c7-02 | F |
| 37 | 否 | いや | c5-02 | F |
| 38 | 人間 | 人間 | c4-01 | T (`ningen`) |
| 39 | はい | はい | c5-01 | F |
| 40 | 年 | 年 | c9-03 | T |
| 41 | 時間 | 時間 | c10-01 | T (`jikan`) |
| 42 | んー | んー | c10-01 | F |
| 43 | 方 | 方 | c6-02 | F + `comparison` |
| 44 | 本当 | 本当 | c4-04 | T (`hontou`) |
| 45 | 気 | 気 | c7-02 | F (気をつける; sin tarjeta por el audio de una mora) |
| 46 | 体 | 体 | c8-02 | T |
| 47 | 前 | 前 | c4-02 | T |
| 48 | 奴 | 奴 | c4-03 | T |
| 49 | みたい | みたい | c9-03 | F + `mitai` |
| 50 | 皆 | 皆 | c4-01 | T (`mina`) |
| 51 | うわ | うわ | c6-01 | F |
| 52 | くっ | くっ | c8-03 | F |
| 53 | まあ | まあ | c9-02 | F |
| 54 | 使う | 使う | c6-04 | T (`tsukau`) |
| 55 | 訳 | 訳 | c8-03 | T (acepción «motivo») |
| 56 | ポイント | ポイント | c10-02 | T |
| 57 | 為 | ため | c6-05 | F + `for-tame` |
| 58 | はあ | はあ | c5-03 | F |
| 59 | 後 | 後 | c10-02 | T (後で) |
| 60 | 悪い | 悪い | c4-03 | T |
| 61 | 殺す | 殺す | c8-02 | T |
| 62 | 頑張る | 頑張る | c5-03 | T |
| 63 | おい | おい | c4-04 | F + `rough-speech` |
| 64 | 凄い | すごい | c5-02 | T |

## 13. Sustituciones y adelantos (para recalcular, S4)

| Fuera | Motivo | Entra | Sesión |
|---|---|---|---|
| P21 オール | Forma parte del nombre de un personaje de la serie. No tiene un uso original natural. | P65 大丈夫 (`daijoubu`) | c3-02 |
| P25 マイト | Mismo motivo. | P66 御免 (ごめん) | c6-03 |
| P35 様 | Su uso es よう(だ)／ように, de N4. Pasa al bloque 2. | P67 止める (やめる, `yameru`) | c7-03 |

Adelantos del CSV 65+ que también suman cobertura en este bloque: P68 待つ (c7-01), P72 駄目 (c8-01), P79 違う (c6-01, añadido al producir el capítulo 6), P115 中
(c4-02), P134 欲しい (c6-04), P141 下さる (c7-01), P143 付ける (c7-02), P162 入る (c8-01, añadido al producir el capítulo 8), P71 聞く (c10-03, añadido al producir el capítulo 10), P235 家 (c4-02, añadido al producir el capítulo 4) y P275 走る (c7-03); los tres de c7 se añadieron al producir el capítulo 7. El bloque 2 debe saltarlos y empezar con P68–128 sin ellos, más 様.

Palabras extra fuera del CSV que pide la gramática o el guion: ある, 好き, 嫌い, 二つ, 昨日, 強い, 一番, 結ぶ, 声,
入る, 返す, 覚える, 兄, 十, と, って, とき (時) y 最初. Los nombres propios nuevos (フミ, ユウ, ヒルコ, ハルカ, ハルミ, センナ, ナオ) y 裏町 van
como F, sin tarjeta.

**Recuento.** 61 lemas del rango 1–64, 3 sustitutos y 4 adelantos: 68 lemas del CSV en este bloque. Hay 44
sesiones: 28 de presentación, 8 clímax y 8 prácticas, con 63 tarjetas nuevas. Los capítulos 3–5 concentran
más altas del rango 1–64 (11, 12 y 10) porque las formas de N5 permiten usar enseguida verbos, reacciones y referencias. Los
capítulos 7–10 tienen menos porque los clímax ocupan más espacio.

## 14. Riesgos abiertos

- **Acepciones sin verificar.** 訳, ポイント, 事, 方 y 為 pueden usarse en el corpus como gramática
  (〜わけじゃない, 〜ことだ…) y no con la acepción que se enseña aquí. El benchmark cuenta igual, pero la comprensión
  real puede ser menor. Hay que revisar estas acepciones contra el uso objetivo sin copiar líneas.
- **Tokenización.** Cada superficie se debe comprobar con el tokenizador de `benchmark.py` (fugashi + unidic-lite)
  antes de escribir el capítulo, sobre todo いや→否, ため→為, 後 y un `surface` como 一つ.
- **Ejemplos heredados.** Las 21 entradas reutilizadas de `vocab/NN.json` tienen ejemplos que no cumplen i+1 en
  su nuevo punto de entrada. Reescribirlos también cambia lo que muestran sus tarjetas en el mazo heredado.
- **Voces.** Fumi, Yū, Hiruko y Sen'na necesitan una voz de Piper Plus con licencia registrada en
  `tools/tts/VOICES.md`. Sen'na habla con varias voces, así que puede reutilizar las del reparto con un efecto.
- **Tono.** 殺す, 死ぬ y 呪術 acercan el registro a la serie de referencia. Este plan los encuadra en la ética del farol,
  que devuelve nombres y no mata, y los presenta como amuletos de Hiruko, sin sistema de energía.
- **Carga de los capítulos 3–5.** Tienen varias sesiones con 3 tarjetas y 1–2 interjecciones. Si el piloto con alumnos
  muestra saturación, se puede mover una interjección a la sesión siguiente sin afectar a la cobertura del bloque.
- **Orden de MnN.** El pasado (MnN 19–20) va antes de la comparación (MnN 12–13), como en la propuesta. 〜てくれ,
  みたい y のため se adelantan solo para reconocerlos.

## 15. Cierre del bloque 1 (2026-11-22)

Medido con `benchmark.py` sobre `arc-10`: 154 lemas compilados, MHA E2 contenido 42.6 % y JJK E2 contenido 38.6 %
(registrado en [`roadmap-anime.md`](../roadmap-anime.md#resultados-por-bloque)). Se cubren 61 de las prioridades
1–64; P21 y P25 quedan fuera del curso y P35 se aplaza.

**Para el bloque 2 (prioridades 65–128):**

- Ya están cubiertas y hay que saltarlas: P65 大丈夫, P66 御免, P67 止める, P68 待つ, P71 聞く, P72 駄目, P79 違う y
  P115 中.
- Entra **P35 様** (ように／ようだ, MnN 36 y 47), aplazado desde este bloque.
- Quedan 56 prioridades del rango (65–128 sin las 8 anteriores) más 様.
- De bloques posteriores ya están cubiertas P134 欲しい, P141 下さる, P143 付ける, P149 強い, P162 入る, P226 どんな,
  P235 家, P262 好き y P275 走る. Sus bloques también deben saltarlas.
