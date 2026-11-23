# Bloque 2 · Capítulos 11–18 · El puente de los nombres

Plan de producción para introducir los lemas con prioridad 65–128 de
[`tools/corpus/roadmap-60.csv`](../../tools/corpus/roadmap-60.csv), más P35 様, aplazado desde el
[bloque 1](bloque-1.md#15-cierre-del-bloque-1-2026-11-22). Cuenta la historia de N4 de la
[propuesta](../propuesta-n5-n4.md#n4--el-puente-de-los-nombres) (el hermano del otro lado, la oficina de objetos
perdidos, lo que cuesta devolver y el primer tren) en cinco capítulos troncales y tres misiones breves de
investigación, preparación y recuperación. El orden gramatical sigue el [mapa de formas N4](../curriculum.md#4-progresión)
(MnN 26–50), primero en casual y después en formal. El mundo y las reglas del farol están en [`world.md`](../world.md).

La cobertura solo cuenta si el lema aparece en el `vocab` de una sesión compilada. `benchmark.py` tokeniza la
`surface` de cada entrada **sin contexto**, así que la superficie aislada debe producir el lema del CSV. Todas las
superficies de este plan se comprobaron con fugashi + unidic-lite (§13). Casos que obligan a una superficie
concreta: かける da カケル (hay que escribir 掛ける), せい da un símbolo (hay que escribir 所為), あの da la
interjección あの (P90 彼の solo sale con あの時), よう da 良く (様 solo sale con ように) y そう da el adverbio
(そう-様態 solo sale con 強そう). En cambio ほか da 他, うち da 内, よく da 良く, すみません da 済む, ちょっと da 一寸,
久しぶり da 久しい, バカ da 馬鹿, もらう da 貰う, しまう da 仕舞う, つもり da 積り, ところ da 所, とおり da 通り,
すぎる da 過ぎる, マジ da まじ y ヴィラン da ビラン-villain.

**Presupuesto.** Meta de [`roadmap-anime.md`](../roadmap-anime.md): 128 lemas acumulados desde el piloto y MHA E2
53,1 % / JJK E2 45,5 % de contenido. Este plan asigna 61 lemas del CSV (unos 8 por capítulo), que con los 68 del
bloque 1 suman 129. Punto de partida medido tras `arc-10`: MHA E2 42,6 %, JJK E2 38,6 % (154 lemas compilados).

## 1. Convenciones (heredadas del bloque 1)

| Elemento | Convención | Para este bloque |
|---|---|---|
| Archivo de sesión | `content/ja/chapters/<NN>/<NN>.json`, en orden de lectura | `chapters/11/01.json` … `chapters/18/06.json` |
| Id de sesión | `ja-c<N>-<NN>`, clímax `ja-e<N>`, práctica `ja-c<N>-cierre` | `ja-c11-01`…, `ja-e11`, `ja-c11-cierre` … `ja-c18-cierre` |
| Id de línea | `c<N>-<hablante>-<slug>`; en clímax y práctica, `e<N>-…` y `c<N>c-…` como en el capítulo 10 | `c11-boy-song`, `e11-ren-hand`, `c11c-sui-timetable` |
| Id de ejercicio | `c<N>-<slug>` | `c11-can-open` |
| Id de palabra | romaji en minúsculas. Reutilizar el id heredado si existe en `content/ja/vocab/NN.json`. Nuevas en `vocab/chapter-<NN>.json` | Heredados de este bloque: `sensei` (先生), `shiru` (知る), `gakkou` (学校). Sus ejemplos ya cumplen i+1; revisarlos igual al introducirlos. |
| Id de gramática | inglés en kebab-case en `grammar/chapter-<NN>.json`, con `minnaLessons` | Ids propuestos en cada capítulo (§10). No reutilizar los 48 existentes. |
| Kanji | `kanji/chapter-<NN>.json`, una ficha por símbolo nuevo de cada `surface` | Nombres propios nuevos en katakana (ユキ, ミオ, ハク) |
| Arco | `arcs.json`: `arc-N`, portada `/arcs/arc-N.webp` | `arc-11` … `arc-18` |
| Personajes | `characters/cast.json`; expresiones admitidas: `neutral`, `determined`, `shaken`, `smirk`, `angry`, `calm`, `serious` | Nuevos: `boy` («Muchacho»), `worker` («Empleado»), `nazukeoya` («Nazukeoya»), `nao` («Hermano»), `mio` («Mio»), `haku` («Haku») |
| Guion compacto | `pnpm content:gen <guion.json>` (ver `tools/content/README.md`) | Un guion por sesión fuera del repo; solo se versiona el JSON generado |

Reglas del compilador y del plan que condicionan el guion (sin cambios respecto al bloque 1):

- Una sesión de cómic tiene como máximo **3 tarjetas** y, por lo aprendido al producir, **4 entradas** de `vocab`.
  Abre con un bloque `panel`. Cada id entra por un bloque `intro` antes del primer diálogo que lo usa.
- Los ejemplos de una palabra se validan con i+1 en el momento de su `intro`.
- El clímax (`episode`) tiene ≥4 líneas y ningún elemento nuevo. La práctica tiene exactamente 3 ejercicios,
  ningún elemento nuevo, y se ejecuta en `scene` o `practice`.
- Toda tarjeta aparece en una línea de su sesión y reaparece en una sesión posterior (clímax y práctica cuentan).
- Las imágenes deben cumplir `/{characters|scenes|panels|monsters|arcs}/[a-z0-9-]+.webp` y registrarse en
  `docs/design/assets.md`. Una ilustración que todavía no existe solo produce un aviso; un archivo vacío es error.

**Vocabulario disponible que aún no se ha presentado.** 俺, お前, 君, ぞ, よ, ぜ, 一人, 仕事, 終わる, 今日, 夜 y 先
existen en `vocab/NN.json` pero ninguna sesión activa los introduce. Ningún diálogo puede usarlos sin presentarlos
antes (Kai sigue sin 俺／お前, como en los capítulos 3–10). Si un guion los necesita, entran como «extra» con su id
heredado y cuentan en el presupuesto de entradas de la sesión. 名無し tampoco es palabra del curso: los diálogos
dicen 化け物.

Leyenda: **T** = tarjeta · **F** = palabra de función o interjección (en `vocab`, sin tarjeta) · **P** = prioridad
en el CSV · **extra** = palabra fuera del CSV que pide la gramática o el guion · **sust.** = lema del CSV 129+ que
sustituye a uno fuera del curso · **adelanto** = lema del CSV 129+ que pide la gramática · **[N]** = imagen nueva ·
**[R]** = imagen reutilizada.

## 2. Decisión por tipo de lema

| Tipo | Lemas | Cómo se enseña | Motivo |
|---|---|---|---|
| Verbos, nombres y adjetivos frecuentes | 知る, 話, 逃げる, 変わる, 払う, 考える, 自分, 怖い, 動く, 同じ, 先生, 先輩… | T | Significado propio y uso directo en el diálogo. |
| Lemas que funcionan como gramática | 様 (ように; ようだ en el cap. 18), 所 (〜ところ), 過ぎる (〜すぎる), 通り (〜とおりに), そう-様態 (〜そう), 仕舞う (〜てしまう), 積り (つもり) | F con su punto gramatical | Como 事, 方 y 為 en el bloque 1: se repasan dentro del patrón. |
| Interjecciones y reacciones | おお, んっ, うん, えー, ええ, あー, おっ, こんな, マジ, こう | F con glosa y nota de uso | Escucha coloquial; aparecen en globos y clímax. マジ es registro de la célula de Kai, para reconocer. |
| Expresiones fijas con tarjeta | すみません (済む), 久しぶり (久しい), ちょっと (一寸), あの時 (彼の), よく (良く) | T con la expresión completa | La superficie aislada es la única que da el lema; la tarjeta enseña la expresión útil. |
| Palabras de un solo episodio | ヴィラン, 霊, 現実, 死, 呪う | T con acepción explícita en una escena original | ヴィラン = «villano», como Yū llama a Hiruko (par de ヒーロー). 霊 = «espíritu, fantasma», el rumor de la lavandería, que Sui corrige (化け物だ). 現実 = «realidad» (Ren no cree lo que ve). 死 = «la muerte» como sustantivo. 呪う = «maldecir», el oficio de Nazukeoya. |
| Términos y nombres de las series de referencia | 呪 (P77), 虎杖 (P81), 谷 (P82), 緑 (P97), 術師 (P102), 高専 (P104), 帳 (P109), 特級 (P121) | Fuera del curso | Son partes de nombres de personajes (虎杖, 緑谷) o términos acuñados por la serie (呪霊, 呪術師, 高専, 帳, 特級). No admiten una acepción original sin copiar el concepto. Se sustituyen (§12). |

## 3. Capítulo 11 · El hermano del otro lado (`arc-11`, troncal)

**Historia.** Ren lleva el reloj de bolsillo al puente del dibujo. Al otro lado espera un muchacho con la cara de
su hermano. Al ver el reloj, el muchacho deja caer una llave de consigna como si fuera un accidente y le pide con la
mirada que espere. En la consigna de la estación hay tres etiquetas iguales a las de los objetos del andén y un
horario de entregas. De vuelta en el puente, el muchacho conoce la canción que Ren y su hermano cantaban de niños,
pero no sabe cómo se hizo Ren la cicatriz de la mano.

**Gramática.** `n-da` 〜んだ／〜のだ y la pregunta 〜の？ (MnN 26) · `potential` 〜える／〜られる (MnN 27; 見える
frente a 見られる, 開けられる).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c11-01` Al otro lado del puente | [R] `panels/ch10-figure-bridge.webp` → [N] `characters/boy.webp` · El muchacho se vuelve. Tiene la cara del hermano de Ren, diez años más joven de lo que debería. | T 久しぶり (P87 久しい), T 少年 (P89), F うん (P85) | `n-da` | Interpretar 〜んだ: ¿el muchacho explica o pregunta? (待っていたんだ／どうしたの？) | 久しぶり: e11 · 少年: c11-04, c12-04 · うん: e11 |
| `ja-c11-02` La llave que cae | [N] `panels/ch11-dropped-key.webp` · Una llave con número rueda hasta los pies de Ren. El muchacho mira el reloj y luego a Ren. | T 見える (P137, sust.), F んっ (P75) | `potential` | Decidir qué se puede hacer con la llave (開けられる) y qué se ve desde el puente (見える). | 見える: c11-03, e11 · んっ: e11 |
| `ja-c11-03` La consigna | [N] `scenes/coin-lockers.webp` → [N] `panels/ch11-locker-labels.webp` · Dentro hay tres etiquetas de objetos perdidos y un horario de entregas con horas de madrugada. | T 同じ (P118), T 知る (P70, `shiru`) | — | Comparar las etiquetas con las del andén (同じ／違う). Completar 知っている／知らない. | 同じ: e11, c12-03 · 知る: c11-04, c11-cierre |
| `ja-c11-04` La canción y la mano | [R] `characters/boy.webp` · El muchacho tararea. Ren esconde la mano con la cicatriz. | T 歌 (extra), T 手 (P151, sust.) | — | Decidir qué sabe el muchacho y qué no (歌を知っている／手のことは知らない). | 歌: e11, c15-03 · 手: e11, c16-01 |

**Clímax `ja-e11` · El que sabe la canción.** [N] `scenes/name-bridge.webp` → [R] `characters/boy.webp` → [R]
`characters/ren-shaken.webp`. 6–8 líneas con 久しぶり, 同じ歌, 手, 見える, 知らないんだ, うん y んっ. Ren le pregunta
por la mano y el muchacho no contesta. Pregunta final: ¿es el hermano de Ren? Depende de dos pistas: la canción
(c11-04) y las etiquetas iguales a las del andén (c11-03).

**Práctica `ja-c11-cierre` · El horario de entregas.** [R] `panels/ch11-locker-labels.webp`. En el sentō, el lector
explica una decisión con 〜んだ, decide a qué hora se puede llegar (行ける) y verifica qué sabe cada uno (知っている).
Sui lee la dirección del horario: una lavandería que abre toda la noche.

**Producido (2026-11-23).** 6 sesiones y 8 tarjetas, en `content/ja/chapters/11/`. Diferencias con la tabla:

- Entradas por sesión: c11-01 久しぶり y 少年 (T), うん y んだ (F, `nda`) (`n-da`); c11-02 見える (T), 開ける (T, extra) y
  んっ (F, `ntt`) (`potential`); c11-03 同じ y 知る (T, `shiru` heredado) y 夜 (F, `yoru` heredado, extra); c11-04 歌 (T) y
  手 (F). 開ける entra porque la escena necesita 開けられる; 夜, para leer el horario (夜の時間だ).
- **手 pasa de T a F** (`te`, sin tarjeta). Piper Plus no encuentra la pausa antes del relleno tras て, igual que con 気
  en el capítulo 7. Se enseña dentro de 手のこと y この手を見て.
- **La pregunta 〜の？ solo se explica en la nota de gramática.** Registrar の como forma de `nda` haría ambigua la
  partícula の en todos los guiones (también en los de `fixtures/`). Los diálogos preguntan con 〜んだ？ (何をしていたんだ？,
  どこへ行ったんだ？). El ejercicio de c11-01 contrasta 待っていたんだ con 何をしていたんだ？.
- El muchacho no pide esperar con la mirada: lo dice (ここで、待っている), y la explicación con 〜んだ que repite es la
  frase que la radio de Sen'na dijo con la voz de Nao (強くなった), ahora como 強くなったんだ. Sui sigue a Ren al puente en
  c11-02 para tener interlocutora. El horario solo da horas conocidas: 十二時から、八時まで.
- En e11 Ren le enseña la mano y el muchacho no contesta: señala la estación (駅が見える). Ren concluye 知らないんだ y Sui
  recuerda que las etiquetas eran iguales a las del andén (同じだった). La práctica decide la hora con
  今は、行けません。十二時からです (Hayato) y termina con la dirección de la lavandería.
- Hablante nuevo `boy` («Muchacho») con perfil de voz `boy` (Tsukuyomi-chan, tono 0.82, ritmo 1.28; ver
  `tools/tts/VOICES.md`). No se instaló ningún modelo. Ren tiene una cicatriz en el dorso de la mano izquierda
  (continuidad en `docs/design/assets.md`).
- Reapariciones reales dentro del capítulo: 久しぶり (e11), 少年 (c11-03, c11-04, cierre), うん (c11-02, c11-03, e11),
  んだ (e11, cierre), 見える (e11), 開ける (c11-03), んっ (e11), 同じ (e11), 知る (c11-04, e11, cierre), 夜 (cierre),
  歌 (e11, cierre) y 手 (e11, cierre). Reaparecen además 兄, ナオ, 十, 年, 駅, 物, 聞く, 待つ y 強い.
- Formas nuevas en entradas heredadas: 行ける, 行けない, 行けます y 行けません (`iku`); 知っている, 知っていた y
  知らなかった (`shiru`). Se reescribió el segundo ejemplo de `shiru` (レンの名前、知っている？) y el de `yoru` (usaba 今日):
  ahora 夜の時間だ. Fichas de kanji nuevas: 久, 少, 開, 同, 歌 y 手.
- Imágenes nuevas: `arcs/arc-11.webp`, `characters/boy.webp`, `panels/ch11-dropped-key.webp`, `scenes/coin-lockers.webp`,
  `panels/ch11-locker-labels.webp` (c11-03 y cierre) y `scenes/name-bridge.webp`. Se reutilizan
  `panels/ch10-figure-bridge.webp` y `characters/ren-shaken.webp`; el cierre abre con `panels/ch11-locker-labels.webp`
  en lugar de `scenes/base-sento.webp`.
- Benchmark acumulado tras `arc-11`: MHA E2 contenido 44.9 %, JJK E2 contenido 39.5 % (166 lemas).

## 4. Capítulo 12 · La lavandería de los turnos (`arc-12`, misión breve de investigación)

**Historia.** Ren y Sui vigilan una lavandería donde los empleados se turnan cada noche. Un empleado cuenta que
hay un «fantasma» y que la gente de las listas cambia: uno desaparece después de salir y al día siguiente otro
ocupa su puesto con su cara. Ren y Sui encuentran al verdadero encerrado en una secadora. El sustituto huye con el
muchacho del puente.

**Gramática.** `nagara` 〜ながら (MnN 28) · `shi-reasons` 〜し、〜し (MnN 28) · `te-shimau` 〜てしまう／〜ちゃう (MnN 29;
〜ちゃう solo para reconocer).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c12-01` Turno de noche | [N] `scenes/laundromat.webp` · Ren y Sui vigilan desde el banco mientras giran las lavadoras. | F こんな (P74), T 話 (P98), F ながら (extra) | `nagara` | Decidir qué hacía cada uno mientras vigilaba (見ながら待つ). | こんな: c12-02, e12 · 話: c12-cierre, c13-01 · ながら: c12-cierre |
| `ja-c12-02` El fantasma de las listas | [N] `characters/worker.webp` · El empleado del turno señala la lista de la pared, con un nombre tachado. | T 霊 (P93, «fantasma»), T 変わる (P107), F ユキ (nombre), F し (extra) | `shi-reasons` | Pista: ¿por qué cree el empleado que es un 霊? Sui da sus razones con し. | 霊: e12 · 変わる: c12-03, c16-02 · ユキ: c14-02, c16-02 |
| `ja-c12-03` Dos empleados | [N] `monsters/substitute-disguise.webp` → [N] `panels/ch12-two-workers.webp` · Dos empleados con la misma cara. Desde una secadora se oye un golpe. | T すみません (P120 済む), T 出す (P130, sust.), F しまう (P176, adelanto) | `te-shimau` | Decidir quién es el verdadero: el que pide perdón (すみません) o el que repite. Completar 出して. | すみません: e12, c13-01 · 出す: e12, c15-03 · しまう: c12-04, e12 |
| `ja-c12-04` El que se escapa | [N] `panels/ch12-boy-vanishes.webp` · El muchacho del puente sale por la puerta trasera con el sustituto. | T 逃げる (P103) | — | Reconstruir qué pasó (逃げてしまった) y quién ayudó a quién. | 逃げる: e12, c18-cierre |

**Clímax `ja-e12` · La entrega interrumpida.** [R] `scenes/laundromat.webp` → [N] `monsters/substitute-revealed.webp`
→ [R] `panels/ch12-boy-vanishes.webp`. La luz del farol de Sui revela la forma real del sustituto. Ren saca al
empleado de la secadora (出して), pero el sustituto se escapa con el muchacho. 6–8 líneas con こんな, 霊, すみません,
出す, 逃げる y 〜てしまった. Pregunta: ¿por qué el empleado no recuerda su propio nombre? Pistas: la lista tachada
(c12-02) y los dos empleados (c12-03).

**Práctica `ja-c12-cierre` · Lo que vio Ren y lo que recuerda el empleado.** [R] `scenes/base-sento.webp`. El lector
compara dos relatos (〜ながら, 〜し) y decide cuál falta en el informe. El empleado no recuerda su nombre. Alguien
llama a la puerta del sentō: es Hiruko.

**Producido (2026-11-23).** 6 sesiones y 6 tarjetas, en `content/ja/chapters/12/`. Diferencias con la tabla:

- Entradas por sesión: c12-01 話 (T), こんな (F, `konna`) y ながら (F, `nagara`) (`nagara`); c12-02 霊 y 変わる (T), し (F,
  `shi-reason`) y ユキ (F, `yuki`) (`shi-reasons`); c12-03 すみません y 出す (T) y しまう (F, `shimau`) (`te-shimau`);
  c12-04 逃げる (T). Los 8 lemas del CSV previstos entran todos; no hay extras fuera de la tabla.
- El empleado que habla en c12-02 es el verdadero (ユキ). No reconoce el nombre tachado (知らない人です), aunque está en
  su propio turno (この時間は、僕の時間です). En c12-03 vuelve del cuarto del fondo el sustituto, que repite lo último que
  oye (どこへ行った？, 出して。出して。), mientras el verdadero golpea desde una secadora con すみません y
  出してください. Las líneas del sustituto usan el hablante `worker` con `monster` = `monsters/substitute-disguise.webp`.
- Como 顔 no se presenta hasta c18-04, los diálogos dicen «la misma persona» (人は同じです) en lugar de «la misma cara».
- «Completar 出して» pasa a interpretación: el hueco de un `cloze` solo admite la superficie base de una palabra.
- c12-04 no muestra la huida entera: el muchacho abre la puerta trasera y llama al sustituto (来て), Sui avisa
  (逃げてしまう) y recuerda a Ren que el empleado sigue encerrado (中の人が！). En e12 Ren elige sacarlo (今、出す！) y
  la huida se consuma (逃げてしまった。あの少年も。). La pregunta se cierra con 僕の名前は、何ですか。
- Formas nuevas en entradas heredadas: 見 y 見ていた (`miru`), 待ち (`matsu`), 食べ y 食べて (`taberu`), para 〜ながら y
  〜てしまう. Ningún ejemplo heredado se reescribió. Fichas de kanji nuevas: 話, 霊, 変 y 逃.
- Hablante nuevo `worker` («Empleado») con perfil de voz `worker` (Tsukuyomi-chan, tono 0.72, ritmo 1.28; ver
  `tools/tts/VOICES.md`). No se instaló ningún modelo. Ninguna tarjeta es de una mora.
- Reapariciones dentro del capítulo: こんな (c12-02, e12), 話 (c12-cierre), ながら (c12-cierre), 霊 (e12), 変わる (c12-cierre),
  ユキ (solo en la pregunta de e12; vuelve en c14-02), し (c12-cierre), すみません (e12, c12-cierre), 出す (e12), しまう
  (c12-04, e12) y 逃げる (e12).
- Imágenes nuevas: `arcs/arc-12.webp`, `scenes/laundromat.webp`, `characters/worker.webp`,
  `monsters/substitute-disguise.webp`, `panels/ch12-two-workers.webp` (el verdadero aparece tras el cristal de la secadora),
  `panels/ch12-boy-vanishes.webp` (c12-04 y e12) y `monsters/substitute-revealed.webp`. Se reutiliza `scenes/base-sento.webp`.
- Benchmark acumulado tras `arc-12`: MHA E2 contenido 46.0 %, JJK E2 contenido 40.6 % (177 lemas).

## 5. Capítulo 13 · El trato de Hiruko (`arc-13`, troncal, oficina 1/2)

**Historia.** Hiruko ofrece una copia del registro municipal donde se ven los nombres borrados. A cambio pide que
Kai le abra el acceso a los túneles bajo el río. Kai acepta en apariencia para seguirlo. Mientras tanto, Sui
propone pedir a las familias objetos que todavía recuerden a los desaparecidos y dejarlos repartidos en varias
casas.

**Gramática.** `te-oku` 〜ておく (MnN 30) · `volitional` 〜よう／〜おう y 〜ましょう ya vista (MnN 31) · `tsumori`
〜つもり (MnN 31) · `imperative` 〜ろ／〜え y 〜な, solo para reconocer (MnN 33).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c13-01` Visita al sentō | [R] `scenes/base-sento.webp` → [R] `characters/hiruko-smirk.webp` · Hiruko entra con una carpeta bajo el brazo y saluda a Hayato con una reverencia exagerada. | T 先生 (P76, `sensei`), F ええ (P99), F おっ (P128) | — | Interpretar por qué Hiruko llama 先生 a Hayato y Kai no. | 先生: e13, c14-03 · ええ: e13 · おっ: c13-cierre |
| `ja-c13-02` El registro | [N] `panels/ch13-hiruko-deal.webp` · Hiruko abre la carpeta: una lista de nombres tachados con sellos municipales. | T 払う (P91), T 考える (P154, sust.) | `volitional` | Decidir qué paga cada parte. Elegir la respuesta del equipo (考えよう／行こう). | 払う: e13 · 考える: c13-03, c17-01 |
| `ja-c13-03` Kai acepta | [R] `characters/kai-angry.webp` · Kai acepta el trato. Ren protesta y Kai le hace un gesto para que calle. | T バカ (P84), F つもり (P191, adelanto) | `tsumori`, `imperative` | Decidir qué piensa hacer Kai de verdad (開けるつもり／見るつもり). Reconocer 待て y 来るな. | バカ: e13, c17-02 · つもり: e13, c13-cierre |
| `ja-c13-04` Lo que recuerda cada casa | [N] `panels/ch13-objects-table.webp` · Sui despliega sobre la mesa un mapa de 裏町 con tres casas marcadas. | T 置く (P92) | `te-oku` | Ordenar los preparativos (置いておく). | 置く: c13-cierre, c14-04 |

**Clímax `ja-e13` · La reja del túnel.** [R] `scenes/tunnel-gate.webp` → [R] `characters/hiruko.webp` → [R]
`characters/kai-neutral.webp`. Kai abre la reja que cerró Hiruko en el capítulo 8. Hiruko se adentra y Kai lo sigue a
distancia. 6–8 líneas con 先生, 払う, バカ, つもり, ええ y un imperativo (行け). Pregunta: ¿Kai cumple el trato o
sigue a Hiruko? Pistas: つもり (c13-03) y lo que Kai le dijo a Ren al oído (c13-03).

**Práctica `ja-c13-cierre` · Qué guardar y dónde.** [R] `panels/ch13-objects-table.webp`. El lector decide qué
objeto dejar en cada casa (〜ておく), elige una propuesta (〜よう) y verifica la intención de Kai (つもり). Kai
vuelve con un dato: el registro sale de un depósito de objetos perdidos.

**Producido (2026-11-23).** 6 sesiones y 5 tarjetas, en `content/ja/chapters/13/`. Diferencias con la tabla:

- Entradas por sesión: c13-01 先生 (T, `sensei` heredado), ええ (F, `ee`) y おっ (F, `ott`); c13-02 払う y 考える (T)
  (`volitional`); c13-03 バカ (T, `baka`) y つもり (F, `tsumori`) (`imperative` antes de 待て, `tsumori` antes del susurro);
  c13-04 置く (T, `oku`) (`te-oku`). Los 8 lemas del CSV previstos entran todos; no hay extras.
- **El imperativo se registra como formas de cada verbo** (待て, 行け, 払え, 帰れ, 来るな), sin una entrada な: una な
  suelta chocaría con el 〜な de los adjetivos (好きな) en los guiones futuros, como pasó con の. **El auxiliar おく es una
  forma de `oku`** (置いておく = 置いて + おく), igual que 置こう y 置かない.
- El precio del trato es el farol: 灯で、払ってください. La reja es la que Hiruko cerró en el capítulo 8 y que solo se abrió
  con los hilos del farol de Kai; Hiruko, sin farol propio, no puede abrirla. Ren le recuerda a Kai もう入らないって言った.
- Hiruko llama 先生 a Hayato y solo «descubre» a Kai con おっ; Kai lo explica con 強い人の前で、いい人になるんだ. En c13-03 Kai
  le susurra a Ren それを見るつもりだ y le prohíbe ir (来るな). En e13 Ren va de todos modos: lo deduce
  (帰るつもりは、ないんだ) y Kai lo despide con バカ。来るなって言った。帰れ.
- Los objetos del cierre son el cuaderno de la persona de la estación (a casa de Fumi) y **el reloj de bolsillo de Nao**,
  que Ren suelta para dejarlo en casa de Yū (ユウの家に置こう). El capítulo 14 debe respetar ese reparto. El dato de Kai
  sale en la leyenda: una etiqueta con el mismo sello que las hojas de Hiruko y la dirección de un depósito municipal de
  objetos perdidos (あの名前も、ここからだ). No se usa あった: no es forma registrada de `aru` y `chapter-03` no admite formas.
- Formas nuevas en entradas heredadas: 行こう y 行け (`iku`); 来た, 来たら y 来るな (`kuru`); 帰れ (`kaeru`); 待て y
  待っています (`matsu`). `sensei` conserva su significado y su ejemplo (あの人は先生です). Fichas de kanji nuevas: 払, 考 y 置.
- Sin hablantes nuevos. Ninguna tarjeta es de una mora.
- Reapariciones dentro del capítulo: 先生 (e13), ええ (c13-03, e13), おっ (cierre), 払う (e13), 考える (c13-03), バカ (e13),
  つもり (e13, cierre) y 置く (cierre).
- Imágenes nuevas: `arcs/arc-13.webp`, `panels/ch13-hiruko-deal.webp` y `panels/ch13-objects-table.webp` (c13-04 y cierre).
  Se reutilizan `scenes/base-sento.webp`, `characters/hiruko-smirk.webp`, `characters/kai-angry.webp` (viñeta de c13-03),
  `scenes/tunnel-gate.webp`, `characters/hiruko.webp` y `characters/kai-neutral.webp`.
- Benchmark acumulado tras `arc-13`: MHA E2 contenido 46.8 %, JJK E2 contenido 41.5 % (185 lemas).

## 6. Capítulo 14 · Objetos que recuerdan (`arc-14`, misión breve de preparación)

**Historia.** Sui y Ren visitan a las familias de los desaparecidos. La madre del empleado guarda una bufanda que
todavía recuerda el nombre de su hijo. Siguiendo las instrucciones de Hayato, reparten los objetos entre la casa de
Fumi y la de Yū para que ningún nanashi los encuentre juntos.

**Gramática.** `toori-ni` 〜とおりに (MnN 34) · `ba-conditional` 〜ば (MnN 35) · `you-ni` 〜ように (MnN 36).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c14-01` Puerta por puerta | [N] `panels/ch14-sui-door.webp` · Sui llama a una puerta de un bloque de pisos. Una mujer entreabre con la cadena puesta. | T 掛ける (P95, 声を掛ける), T うち (P116 内, «casa, los de casa»), F あー (P114) | — | Decidir a quién busca Sui (うちの子) y cómo se presenta. | 掛ける: c14-cierre, c17-04 · うち: c14-02, e14 · あー: e14 |
| `ja-c14-02` La madre del empleado | [R] `scenes/street-lamps.webp` · La mujer saca una bufanda de lana. No recuerda para quién la tejió. | T ちょっと (P100), T 少し (P108), F ば (extra) | `ba-conditional` | Evaluar condiciones: これがあれば、名前を返すことができる. | ちょっと: e14, c15-01 · 少し: c14-03, c16-02 · ば: c14-cierre |
| `ja-c14-03` Como dijo Hayato | [R] `characters/hayato-calm.webp` · Hayato marca en el mapa de Sui dónde dejar cada objeto. | F とおり (P127 通り), T よく (P126 良く) | `toori-ni` | Seguir la instrucción (先生が言ったとおりに) y elegir el orden. | とおり: e14 · よく: c14-cierre, c17-03 |
| `ja-c14-04` Para que no los encuentren | [R] `characters/fumi.webp` → [R] `characters/yuu.webp` · Fumi guarda la bufanda en un cajón. Yū esconde otro objeto bajo su cama. | F ように (P35 様) | `you-ni` | Interpretar el propósito (化け物が来ないように). | ように: e14, c18-04 |

**Clímax `ja-e14` · El reparto.** [R] `scenes/urami-plaza.webp` → [R] `characters/sui-determined.webp`. Por la noche,
Sui y Ren cruzan 裏町 con los objetos. Una sombra los sigue y resulta ser Yū. 5–7 líneas con うち, ちょっと, とおりに,
ように, あー y 〜ば. Pregunta: ¿en qué casa quedó la bufanda y por qué? Pistas: la instrucción de Hayato (c14-03) y
el propósito (c14-04).

**Práctica `ja-c14-cierre` · Si se apaga la luz.** [R] `panels/arc2-sento-map.webp`. El lector completa una
condición (〜ば), sigue una instrucción (〜とおりに) y elige a quién llamar (声を掛ける). Kai anuncia que mañana habrá
un apagón en el barrio del depósito.

**Producido (2026-11-23).** 6 sesiones y 5 tarjetas, en `content/ja/chapters/14/`. Diferencias con la tabla:

- Entradas por sesión: c14-01 掛ける y うち (T) y あー (F, `aah`); c14-02 ちょっと y 少し (T) y ば (F, `ba`)
  (`ba-conditional`); c14-03 よく (T) y とおり (F, `toori`) (`toori-ni`); c14-04 ように (F, `youni`) (`you-ni`). Los 8 lemas
  del CSV previstos entran todos; no hay extras.
- **El reparto respeta el del capítulo 13** (`一つの家に、二つは置かない`): el cuaderno queda en casa de Fumi y el reloj
  de Nao en la de Yū. **La bufanda no sale de casa de su madre**: ella se niega a darla (これは、うちに置いておきます) y
  Hayato lo convierte en la regla del reparto (一つの家に、一つだ; あの家に置いておいて). El bloque de la madre es la
  tercera casa marcada en el mapa de c13-04. La pregunta de e14 se responde así: en casa de la madre, por la
  instrucción de Hayato (とおりに) y para que un nanashi no los encuentre juntos (ように).
- La madre de Yuki no recuerda a su hijo: dice que en casa no vive nadie más (うちには、誰もいません) aunque en el
  recibidor hay unas zapatillas de hombre (あー。分かりません). Solo recuerda que alguien volvía de noche (少し、覚えている),
  y Ren reconoce el turno de Yuki. Hablante nuevo `mother` («Madre de Yuki»), perfil `mother` (Tsukuyomi-chan, tono 0.92,
  ritmo 1.25; ver `tools/tts/VOICES.md`). No se instaló ningún modelo.
- **Pistas para después.** La madre cuenta que el día anterior fue alguien con la misma historia (昨日も、同じ話をした人が、
  来ました); Kai cree que fue Hiruko, y en e14 Yū lo vio junto al bloque. Hayato no deja que Ren apunte dónde queda
  cada objeto (よく覚えて): no debe existir una lista. Ambas preparan la lista que Hiruko vende en c16-03.
- Ren le confía el reloj a Yū (ユウ、守ってくれ) y le devuelve el título que Yū siempre le daba: ユウは、ヒーローだ. En e14 la
  sombra que los sigue es Yū (僕がいれば、大丈夫だ). El cierre usa R1: 電気がなければ、灯がつく.
- Sui llama 先生 a Hayato medio en broma (先生が言ったとおりに、する) y Kai se burla (スイも、先生って言う).
- **Condicional en dos tokens**, como 〜ながら: la raíz va como forma del verbo y ば es su propia entrada (行け ば, あれ ば,
  なけれ ば, いれ ば). **あれ es ahora también forma de `aru`**: los guiones deben escribir `あれ:are` para el
  demostrativo y `あれ:aru` para el condicional.
- Formas nuevas en entradas heredadas: あれ y なけれ (`aru`), いれ (`iru`), 置いた, おいて y おきます (`oku`), 覚えて
  (`oboeru`), 来ました (`kuru`) y 守って (`mamoru`). Ningún ejemplo heredado se reescribió. Ficha de kanji nueva: 掛.
  Ninguna tarjeta es de una mora.
- Reapariciones dentro del capítulo: 掛ける (cierre), うち (c14-02, e14), あー (e14), ちょっと (e14), 少し (c14-03),
  ば (e14, cierre), よく (cierre), とおり (e14, cierre) y ように (e14).
- Imágenes nuevas: `arcs/arc-14.webp`, `panels/ch14-sui-door.webp` y `characters/mother.webp` (retrato de la hablante
  nueva, que el plan no preveía). Se reutilizan `scenes/street-lamps.webp`, `characters/hayato-calm.webp`,
  `characters/fumi.webp`, `characters/yuu.webp`, `scenes/urami-plaza.webp`, `characters/sui-determined.webp` y
  `panels/arc2-sento-map.webp`.
- Benchmark acumulado tras `arc-14`: MHA E2 contenido 48.0 %, JJK E2 contenido 42.2 % (193 lemas).

## 7. Capítulo 15 · El depósito a oscuras (`arc-15`, troncal, oficina 2/2)

**Historia.** El equipo entra al depósito de objetos perdidos durante el apagón. Ven a Nazukeoya, un antiguo tōmori,
preparar a los sustitutos para ocupar puestos desde los que borrar denuncias y alterar registros. El muchacho del
puente abre una puerta lateral y confiesa que es un nanashi: se quedó con el nombre del hermano de Ren tras la caída
de Sen'na, aprendió su canción y lo custodia desde entonces. A cambio de ayudar a sacarlo, pide quedarse hasta el
amanecer para despedirse con su propia voz.

**Gramática.** `passive` 〜れる／〜られる (MnN 37) · `no-nominalizer` 〜のが／〜のを (MnN 38) · `tame-ni-purpose`
V ために (MnN 42; amplía `for-tame`, que era N のため).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c15-01` Apagón | [N] `scenes/lost-depot.webp` · Estanterías hasta el techo con objetos etiquetados. Solo arde el farol de Ren. | T 怖い (P110), F えー (P86) | `no-nominalizer` | Decidir qué le da miedo a cada uno (電気がないのが怖い). | 怖い: e15, c17-01 · えー: c15-cierre |
| `ja-c15-02` Los sustitutos | [N] `characters/nazukeoya.webp` → [N] `panels/ch15-substitutes-line.webp` · Una fila de sustitutos inmóviles con uniformes de oficina. Una silueta les ata etiquetas. | T 名 (P131, sust.; «nombre» en registro formal), T 呪う (P101), T 動く (P117) | `tame-ni-purpose` | Reconstruir para qué prepara a los sustitutos (名を消すために). | 名: e15, c18-03 · 呪う: e15, c16-03 · 動く: e15, c18-02 |
| `ja-c15-03` La puerta lateral | [N] `panels/ch15-boy-confesses.webp` · El muchacho abre una puerta lateral. Bajo el farol, su cara tiembla. | T 自分 (P112), T 全然 (P145, sust.) | `passive` | Interpretar la confesión: ¿quién quitó el nombre a quién? (取られた／返された). | 自分: e15, c18-04 · 全然: e15, c16-01 |

**Clímax `ja-e15` · Hasta el amanecer.** [R] `panels/ch15-boy-confesses.webp` → [R] `characters/nazukeoya.webp` →
[R] `characters/ren-shaken.webp`. Nazukeoya habla de espaldas, siempre en formal. El muchacho repite la canción
(歌) y dice que la aprendió del hermano verdadero. 8–10 líneas con 名, 呪う, 動く, 自分, 全然, 怖い y una pasiva.
Pregunta: ¿qué pide el muchacho a cambio? Pistas: lo que no sabía de la mano (c11-04) y la confesión (c15-03).

**Práctica `ja-c15-cierre` · El recorrido de la llave.** [R] `panels/ch11-dropped-key.webp`. El lector reconstruye el
recorrido de la llave con pasivas (落とされた, 開けられた), explica un propósito (〜ために) y decide qué acuerdo
mantener: el de Hiruko o el del muchacho. Sale del depósito con el equipo.

**Producido (2026-11-23).** 5 sesiones y 5 tarjetas, en `content/ja/chapters/15/`. Diferencias con la tabla:

- Entradas por sesión: c15-01 怖い (T) y えー (F, `eeh`) (`no-nominalizer`); c15-02 動く y 呪う (T, `ugoku`, `norou`) y
  名 (F, `na`) (`tame-ni-purpose`); c15-03 取る y 全然 (T, `toru`, `zenzen`) y 自分 (F, `jibun`) (`passive`). Los 7 lemas
  del CSV previstos entran todos, más **取る (P207, adelanto)**, que pide la confesión con la pasiva (取られた). El bloque
  3 debe saltarlo.
- **名 y 自分 pasan de T a F.** Piper Plus no encuentra la pausa antes del relleno en な ni en じぶん (cuatro intentos por
  separador en varias pasadas), como con 手 y 気. 名 se enseña en 名は、ユキです y その名を、返してください; 自分, en
  自分の名前は、ない y 自分で返す.
- **El nominalizador usa el token の de `no`** (見えないのが、怖い); no se registra の como forma. El propósito con ために
  lleva el mismo sujeto (帰るためです, 守るために); para lo que no controla el hablante, ように (見られないように).
- Nazukeoya habla de espaldas, siempre en formal, y dice 名 donde el equipo dice 名前. Su oficio es 名をつける (つける,
  «poner»): ata una etiqueta con un nombre robado y el nanashi se convierte en sustituto. En c15-02 pone en marcha al
  sustituto de Yuki (名は、ユキです。動いてください); Kai lo llama 呪っている y él lo niega en e15 (呪っていません。名を、
  つけているんです). Hayato lo identifica como antiguo tōmori por el hilo rojo (あの人も、灯を持っていました). Los
  sustitutos irán a las ventanillas de denuncias y a las casas de los desaparecidos (人の家に、帰るためです; Ren piensa
  en la madre de Yuki). Su pasado está en `docs/world.md` §3.2; R8 queda para el capítulo 18.
- **El depósito guarda todo lo que recuerda un nombre** (皆、名前を覚えている物だ), así que ningún farol puede devolver
  esos nombres (R6). Explica a posteriori el reparto de objetos de los capítulos 13 y 14. Hayato admite su miedo y
  avanza (私も、怖いです。行きましょう).
- **La confesión** (c15-03) se dispara con la luz del farol, que muestra la forma real del muchacho. Nao perdió su
  nombre con Sen'na (化け物に名前を取られた); la noche en que cayó, el nombre se quedó con el muchacho (僕の物になった).
  No tiene nombre propio y no sabe nada de la mano (全然知らない). En e15 dice que la canción se la oyó a Nao, que
  sigue en un cuarto del depósito (ナオは、この中にいる): detrás de la puerta alguien la tararea. Pide quedarse con el
  nombre un poco más y devolverlo él mismo (もう少し、この名前で、いたい。名前は、自分で返す); la leyenda lo sitúa al
  amanecer y añade que promete sacar a Nao. Ren responde 待っている, eco de c11-02. **El capítulo 16 debe arrancar con
  Nao todavía en el depósito** y el muchacho fuera, con el equipo.
- La práctica no usa 落とす: el recorrido de la llave se cuenta con 置かれた物だった, 僕が、置いた y 駅の物も、ここから
  取ったんだ; el propósito, con ナオの名前を、守るために y あの人に、見られないように. Hayato elige la palabra del
  muchacho sobre la de Hiruko (ヒルコの話より、この少年の話を、聞きます) y la última leyenda muestra a alguien con abrigo
  largo y carpeta alejándose del depósito (gancho para la lista vendida de c16-03).
- Formas nuevas en entradas heredadas: 見られた y 見られない (`miru`), 置かれた (`oku`), いたい (`iru`), 行きましょう
  (`iku`), つけている (`tsukeru`), 持っていました (`motsu`) y 聞きます (`kiku`). Ningún ejemplo heredado se reescribió.
  Fichas de kanji nuevas: 怖, 動, 取, 自, 全 y 然.
- Hablante nuevo `nazukeoya` («Nazukeoya»), perfil `nazukeoya` (Tsukuyomi-chan, tono 0.64, ritmo 1.41, `noise_scale`
  0.15; ver `tools/tts/VOICES.md`). No se instaló ningún modelo.
- Reapariciones dentro del capítulo: 怖い (e15), えー (cierre), 名 (e15), 動く (e15), 呪う (e15), 取る (cierre), 自分
  (e15) y 全然 (e15).
- Imágenes nuevas: `arcs/arc-15.webp`, `scenes/lost-depot.webp`, `characters/nazukeoya.webp`,
  `panels/ch15-substitutes-line.webp` y `panels/ch15-boy-confesses.webp` (c15-03 y e15). Se reutilizan
  `panels/ch11-dropped-key.webp` y `characters/ren-shaken.webp`. No se tocó `docs/imagenes-pendientes.md` (trabajo sin
  confirmar del responsable): hay que añadir allí estas cinco.
- Benchmark acumulado tras `arc-15`: MHA E2 contenido 49.0 %, JJK E2 contenido 43.3 % (201 lemas).

## 8. Capítulo 16 · Lo que cuesta devolver (`arc-16`, troncal)

**Historia.** Ren encuentra a su hermano vivo y sin nombre en un cuarto del depósito. Lo reconoce por una costura en
la manga del abrigo que arreglaron juntos. Hayato devuelve el nombre al empleado con la bufanda que guardaba su
madre (R6), y el sustituto pierde su aspecto humano. Mientras el equipo lleva al hermano con Fumi, Hiruko vende a
Nazukeoya la lista de objetos. El depósito queda vacío, pero los originales siguen en las casas. Hayato ata su lazo a
un trabajador para evacuarlo y un nanashi aprovecha la exposición (§2.2 de `world.md`) para robarle el nombre. Sui
toma la radio.

**Gramática.** `kadouka` 〜かどうか (MnN 40) · `te-miru` 〜てみる (MnN 40) · `giving-receiving` あげる／もらう, y
〜てあげる／〜てもらう (MnN 41; くれる ya visto) · `sou-appearance` 〜そう (MnN 43).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c16-01` La manga del abrigo | [N] `characters/nao.webp` → [N] `panels/ch16-sleeve-seam.webp` · Un hombre sentado entre cajas, con la mirada vacía. Ren toca una costura torcida en la manga. | T あの時 (P90 彼の), T 現実 (P125), F こう (P139, sust.) | `kadouka` | Decidir si Ren puede saber si es su hermano (兄かどうか) con la pista de la costura. | あの時: e16, c18-cierre · 現実: e16 · こう: c16-02 |
| `ja-c16-02` El nombre de Yuki | [R] `characters/hayato-serious.webp` → [R] `characters/worker.webp` · Hayato pone la bufanda en las manos del empleado y alza el farol. | T もらう (P83 貰う), T あげる (extra) | `giving-receiving`, `te-miru` | Reconstruir quién dio qué a quién (もらった／あげた). Interpretar やってみる. | もらう: e16, c17-04 · あげる: c16-cierre |
| `ja-c16-03` La lista vendida | [R] `characters/hiruko-smirk.webp` · Hiruko entrega la lista a una silueta. Yū lo ve desde la escalera. | T ヴィラン (P94), F 強そう (P80 そう-様態) | `sou-appearance` | Decidir por la apariencia quién es peligroso (強そう／悪そう). | ヴィラン: e16, c18-cierre · 強そう: c17-02 |
| `ja-c16-04` El precio del lazo | [N] `panels/ch16-hayato-name-stolen.webp` · Hayato ata el hilo rojo a un trabajador. A su espalda, un nanashi se lleva su nombre como un trazo de tinta. | T 死 (P111, «la muerte»), T 所為 (P119, せい) | — | Interpretar 僕の所為だ y la respuesta de Sui (死じゃない). | 死: e16 · 所為: e16, c17-01 |

**Clímax `ja-e16` · Sin el nombre de Hayato.** [N] `monsters/thief-revealed.webp` → [R] `characters/kai-angry.webp`
→ [R] `characters/sui-determined.webp`. El trabajador ya no recuerda quién lo salvó. Kai duda de a quién busca. Sui
coge la radio de Ren y da la orden. 8–10 líneas con あの時, 現実, もらう, ヴィラン, 死, 所為 y 〜そう. Pregunta: ¿por qué
nadie recuerda a Hayato? Pistas: el precio del lazo (c6-05 y c16-04) y el nanashi del trazo (c16-04).

**Práctica `ja-c16-cierre` · Quién conserva qué.** [R] `characters/fumi.webp`. En casa de Fumi, el lector decide qué
testimonio permite recuperar un objeto (〜かどうか), quién se lo dio a quién (あげた／もらった) y qué conserva cada
casa. Fumi cuida al hermano. Sobre la mesa queda el farol apagado de Hayato.

**Producido (2026-11-23).** 6 sesiones y 6 tarjetas, en `content/ja/chapters/16/`. Diferencias con la tabla:

- Entradas por sesión: c16-01 あの時 y 現実 (T, `anotoki`, `genjitsu`) y こう (F, `kou`) (`kadouka`); c16-02 もらう y あげる
  (T, `morau`, `ageru`) (`giving-receiving`, `te-miru`); c16-03 ヴィラン (T, `viran`) y 強そう (F, `souyoutai`, con la forma
  悪そう) (`sou-appearance`); c16-04 所為 (T, `sei`, con la forma せい), 死 (F, `shi`) y **ハヤト (F, `hayato`, extra)**. Los 8
  lemas del CSV previstos entran todos.
- **死 pasa de T a F**: Piper Plus no encuentra la pausa antes del relleno en し (cuatro intentos por separador), como con
  手, 名 y 自分. Se enseña en 死じゃない. ハヤト entra como nombre propio porque Ren lo grita cuando se lo roban: es la
  primera vez que alguien lo llama por su nombre. El capítulo 18 puede reutilizar `hayato`.
- **〜かどうか se tokeniza か + どう + か** con las entradas existentes (`ka`, `dou`); **〜てみる usa las formas みる y
  みます de `miru`**, como おく en `oku`. 所為 se escribe せい en los diálogos (forma de `sei`); la tarjeta conserva 所為.
- c16-01: el muchacho guía a Ren y a Sui de vuelta al último cuarto del depósito; Kai vigila y Hayato se ha llevado a Yuki
  a casa de su madre. Ren duda (兄かどうか、分からない) hasta que toca la costura que cosió de niño (あの時、僕が、こう
  した). Nao no reacciona a su nombre porque el muchacho todavía lo lleva (まだ、僕が持っている). **Nao no habla en este
  capítulo**: su única línea sigue siendo la de e18, así que `nao` no se añade aún a `cast.json` ni a las voces.
- c16-02: **la bufanda no sale de casa; es Yuki quien va a ella**, respetando el reparto del capítulo 14. La madre no
  reconoce a su hijo (この人は、誰ですか); Hayato le pide que se la dé (あげてください), Yuki recuerda haberla recibido de
  ella (この人に、もらった) y Hayato enciende su farol (やってみます). La madre lo llama ユキ y el sustituto, en el pasillo,
  se deshace en etiquetas. No se usa 母 (no enseñado): la madre es この人.
- c16-03: Yū ve desde la escalera de su bloque cómo Hiruko enseña a la silueta el plano con las tres casas, la suya
  incluida, y cómo esta le paga **con un nombre** (名で、払いましょう). Yū juzga por la apariencia (強そうだし、悪そうだ).
- c16-04: Ren llamó a Hayato por la radio para cubrir la salida (僕が、来てって言った). Los nanashi que salen del depósito
  van a por Yuki, cuyo nombre acaba de volver; Hayato le ata el lazo y el ladrón se lleva el suyo. En e16 Hayato pregunta
  quién es (私は、誰ですか) y se aleja hacia la niebla; Yuki solo recuerda que «alguien» lo salvó y Kai ya no sabe quién es
  ハヤト. Sui le da a Ren el farol de Hayato, le quita la radio y ordena ir a casa de Fumi. **Hayato está solo en
  algún lugar de la ciudad, sin nombre**: el capítulo 17 arranca sin él.
- Práctica: en casa de Fumi, Kai ya dice あの人 en lugar del nombre de Hayato y duda (返せるかどうか); Ren responde que el
  farol de Hayato todavía lo recuerda (R6) y que el suyo también se lo dio él. **El depósito queda vacío**; los tres objetos
  siguen en sus casas y Hiruko ha vendido dónde están. El muchacho y Nao pasan la noche en casa de Fumi.
- Formas nuevas en entradas heredadas: 持っている (`motsu`), 返せる (`kaesu`), やって (`yaru`), みる y みます (`miru`),
  できました (`dekiru`) y 払いましょう (`harau`). Ningún ejemplo heredado se reescribió. Fichas de kanji nuevas: 現, 実, 所 y
  為.
- Sin hablantes nuevos (la madre, el empleado y Nazukeoya ya tenían perfil). Ninguna regla nueva en `world.md`.
- Reapariciones dentro del capítulo: あの時 (e16), 現実 (e16), こう (cierre), もらう (e16, cierre), あげる (cierre), ヴィラン
  (cierre), 強そう (e16), 所為 (e16), 死 (e16) y ハヤト (e16).
- Imágenes nuevas: `arcs/arc-16.webp`, `characters/nao.webp`, `panels/ch16-sleeve-seam.webp`,
  `panels/ch16-hayato-name-stolen.webp` y `monsters/thief-revealed.webp`. c16-04 abre con `scenes/lost-depot.webp` y deja
  la viñeta del robo para el momento en que ocurre. Se reutilizan `characters/hayato-serious.webp`,
  `characters/worker.webp`, `characters/hiruko-smirk.webp`, `characters/yuu.webp`, `characters/kai-angry.webp`,
  `characters/sui-determined.webp` y `characters/fumi.webp`. No se tocó `docs/imagenes-pendientes.md`: hay que añadir allí
  estas cinco.
- Benchmark acumulado tras `arc-16`: MHA E2 contenido 51.2 %, JJK E2 contenido 44.8 % (211 lemas).

## 9. Capítulo 17 · La célula de Kai (`arc-17`, misión breve de recuperación)

**Historia.** Sin Hayato, Ren se culpa. Kai reúne a su antigua célula en una escuela vacía: Mio, su antigua senpai,
y dos tōmori más. Juntos leen el horario del primer tren, por el que Nazukeoya quiere llevar a los portadores, y
asignan un tōmori, un testigo y un objeto a cada puesto.

**Gramática.** `sugiru` 〜すぎる (MnN 44) · `yasui-nikui` 〜やすい／〜にくい (MnN 44) · `tokoro` 〜ところ (MnN 46) ·
`bakari` 〜てばかり (MnN 46).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c17-01` Sin Hayato | [R] `scenes/base-sento.webp` → [R] `characters/ren-shaken.webp` · Ren mira el farol apagado de Hayato. Kai entra con la chaqueta mojada. | F ところ (P69 所), F ばかり (extra) | `tokoro`, `bakari` | Interpretar 考えてばかり y 今、行くところだ. | ところ: e17 · ばかり: c17-cierre |
| `ja-c17-02` La antigua célula | [N] `characters/mio.webp` → [N] `panels/ch17-old-cell.webp` · Tres tōmori con faroles distintos esperan en un aula a oscuras. Mio levanta una mano. | T 先輩 (P88), F おお (P73), F マジ (P123), F ミオ (nombre) | — | Reconocer el registro de la célula (マジ, おお) y decidir quién manda (先輩). | 先輩: e17, c18-02 · おお: e17 · マジ: e17 · ミオ: c18-02 |
| `ja-c17-03` Demasiado pronto | [R] `scenes/school-hallway.webp` · Mio dibuja en la pizarra los puestos; la hora del tren está rodeada con un círculo. | T 学校 (P124, `gakkou`), T 早い (P78), F すぎる (P113 過ぎる) | `sugiru` | Decidir qué problema tiene el plan (早すぎる, 強すぎる). | 学校: c17-cierre · 早い: e17, c18-01 · すぎる: e17 |
| `ja-c17-04` El horario del primer tren | [N] `panels/ch17-train-timetable.webp` · Un horario de estación con la primera salida marcada en rojo. | T 特急 (P96), F やすい (extra 易い), F にくい (extra 難い) | `yasui-nikui` | Elegir el puesto más fácil de vigilar (見えやすい／見えにくい). | 特急: e17, c18-02 · やすい/にくい: c17-cierre |

**Clímax `ja-e17` · Puestos asignados.** [R] `panels/ch17-old-cell.webp` → [R] `characters/kai-neutral.webp`. Kai pide ayuda a su antigua célula por primera vez. 6–8 líneas con 先輩,
特急, 早い, すぎる, ところ, マジ y おお. Pregunta: ¿por qué cada puesto necesita un testigo con un objeto? Pistas: R3 y
R6.

**Práctica `ja-c17-cierre` · El mapa de puestos.** [R] `panels/ch17-train-timetable.webp`. El lector asigna un
puesto (〜やすい), detecta un error del plan (〜すぎる) y reconstruye lo que hacía Ren (〜てばかり). Sui toma la radio
como enlace. Amanece.

**Producido (2026-11-23).** 6 sesiones y 6 tarjetas, en `content/ja/chapters/17/`. Diferencias con la tabla:

- Entradas por sesión: c17-01 ばかり y ところ (F, `bakari`, `tokoro`) (`bakari`, `tokoro`) y **俺 y 一人 (T, `ore` e
  `hitori` heredados, extra)**; c17-02 先輩 (T, `senpai`), おお, マジ y ミオ (F, `oo`, `maji`, `mio`); c17-03 学校 y 早い
  (T, `gakkou` heredado, `hayai`) y すぎる (F, `sugiru`) (`sugiru`); c17-04 特急 (T, `tokkyuu`), やすい y にくい (F, `yasui`,
  `nikui`) (`yasui-nikui`). Los 8 lemas del CSV previstos entran todos.
- **Kai dice 俺 por primera vez** (俺は、一人じゃなかった。一人になったんだ), justo cuando habla de su antigua célula; 一人
  necesita a 俺 porque su ejemplo heredado es 俺は一人だ. Ningún ejemplo heredado se reescribió. お前 y 君 siguen sin
  presentarse.
- **El pasado de Kai.** Mio, su senpai, le ató su lazo una noche en que Kai se adelantó solo (カイは、一人で行った。私が、
  カイを結んだ); el nanashi se llevó el nombre de Mio y la célula tardó tres días en devolvérselo gracias a su farol (R6).
  Cuando volvió, Kai ya se había ido (俺のせいだ。だから、一人になった), como Ren ahora con Hayato (僕のせいだ). Mio lo frena
  con 早すぎる (行くのが早い) y en e17 Kai frena a Ren con las mismas palabras; Mio se ríe: カイが、先輩みたいだ. Kai le
  pide ayuda en formal (ミオ先輩。助けてください) y ella responde 今は、一人じゃない.
- **La pista del tren.** Kai siguió todo el día el rastro de tinta del ladrón hasta la estación del río y trae una foto del
  horario con un hilo rojo atado a la primera salida (最初の特急で、化け物が皆、ここから出る). Los portadores llevan los
  nombres encima, el de Hayato incluido. Los puestos van en los rincones olvidados del camino porque en la estación la luz
  eléctrica es demasiado fuerte (駅は、電気が強すぎる, R1), y cada uno lleva un farol y un testigo con su objeto (R3 y R6:
  物を持っている人に、来てもらう). Fumi y Yū irán a la escuela de la célula (学校に来る). Sui hace de enlace por radio.
- Los otros dos tōmori de la célula (un chico alto con farol de bambú y una chica callada) no hablan: solo aparecen en las
  leyendas. **Hablante nuevo `mio`** («Mio») con perfil de voz `mio` (Tsukuyomi-chan, relación de tono 0.95 y escala de duración 1.08; ver
  `tools/tts/VOICES.md`). No se instaló ningún modelo.
- **〜すぎる y 〜やすい／〜にくい en dos tokens**, como 〜ながら: la raíz va como forma de la entrada (早 de `hayai`, 強 de
  `tsuyoi`, 見え de `mieru`, 逃げ de `nigeru`) y すぎる, やすい y にくい son entradas propias. Otras formas nuevas en entradas
  heredadas: 行って (`iku`), 来い (`kuru`) y やっていた (`yaru`). だから se escribe だ + から. Fichas de kanji nuevas: 輩, 早,
  特 y 急. Ninguna tarjeta es de una mora y todo el audio se generó a la primera.
- c17-02 abre con `panels/ch17-old-cell.webp` (el aula, con Kai en la puerta) y usa `characters/mio.webp` como segunda
  viñeta, al revés que la tabla. En el clímax, ミオ reaparece en ミオ先輩.
- Reapariciones dentro del capítulo: ばかり (e17, cierre), ところ (e17), 俺 (c17-03, e17), 一人 (c17-02, c17-03, e17), おお
  (e17), マジ (e17), ミオ (e17), 先輩 (e17), 学校 (cierre), 早い (e17), すぎる (e17, cierre), 特急 (e17) y やすい／にくい
  (cierre). Reaparecen además 所為 (c17-01, c17-03), 強そう (c17-02), あの時 (c17-03) y もらう (c17-04).
- Imágenes nuevas: `arcs/arc-17.webp`, `characters/mio.webp`, `panels/ch17-old-cell.webp` (c17-02 y e17) y
  `panels/ch17-train-timetable.webp` (c17-04 y cierre). Se reutilizan `scenes/base-sento.webp`, `characters/ren-shaken.webp`,
  `scenes/school-hallway.webp` y `characters/kai-neutral.webp`. No se tocó `docs/imagenes-pendientes.md`: hay que añadir
  allí estas cuatro.
- Sin reglas nuevas en `world.md`; se actualizó la ficha de Kai con su pasado.
- Benchmark acumulado tras `arc-17`: MHA E2 contenido 51.5 %, JJK E2 contenido 46.2 % (225 lemas).

## 10. Capítulo 18 · El primer tren (`arc-18`, troncal)

**Historia.** Nazukeoya lleva a los portadores hacia el puente para el primer tren. Las células cubren los rincones
olvidados. Por la radio llega una orden de retirada con la voz de Hayato. El lector la compara con el informe
directo de Sui, que acaba de ver en el túnel de acceso al portador del nombre de Hayato. Ren ata a ese portador y
devuelve el nombre de Hayato con el farol que Hayato le confió (R6). En el puente, el muchacho deja que el nombre
prestado vuelva al hermano real, que reconoce la voz de Ren. Las células detienen a Nazukeoya sin portadores. Hiruko
alcanza el tren y escapa.

Regla nueva que se descubre aquí (propuesta para `world.md` §2.1): **R8.** Un nanashi puede soltar por voluntad
propia un nombre que guarda; entonces vuelve a su dueño sin necesidad de atarlo.

**Gramática.** `hearsay-souda` 〜そうだ y 〜らしい de oídas (MnN 47) · `you-da` 〜ようだ (MnN 47; reutiliza la entrada
`youni` de 様) · `causative` 〜せる／〜させる (MnN 48) · `keigo-recognition` なさる, いらっしゃる y 様, solo para
reconocer (MnN 49–50).

| Sesión | Viñeta de apertura y acción | Palabras nuevas | Formas | Ejercicios | Reaparición |
|---|---|---|---|---|---|
| `ja-c18-01` La orden falsa | [R] `scenes/platform.webp` → [N] `panels/ch18-false-order.webp` · Andén al amanecer. La radio de Sui crepita con la voz de Hayato. | T 以上 (P106, 以上です «eso es todo»), F らしい (extra) | `hearsay-souda` | Comparar la orden de la radio (〜そうだ／〜らしい) con lo que Sui vio. | 以上: e18 · らしい: c18-cierre |
| `ja-c18-02` Los portadores | [R] `characters/nazukeoya.webp` · Una fila de portadores con objetos caminan hacia el tren sin mirar. | T すぐ (P136, sust.), T ほか (P105 他) | `causative` | Decidir quién obliga a quién (行かせる／行かせない). | すぐ: e18 · ほか: c18-cierre |
| `ja-c18-03` Las palabras de Nazukeoya | [R] `characters/nazukeoya.webp` → [R] `characters/hayato-serious.webp` (recuerdo) · Nazukeoya se dirige a Ren con cortesía extrema. | F なさる (P188, adelanto) | `keigo-recognition` | Reconocer quién habla con respeto y a quién (comparar con Hayato). | なさる: e18 |
| `ja-c18-04` El nombre prestado | [N] `panels/ch18-boy-lets-go.webp` · En el puente, el muchacho se quita algo invisible del pecho; la cara de Nao se le borra. | T 顔 (P197, adelanto), T 秒 (P122), F ハク (nombre) | `you-da` | Interpretar 兄の顔のようだ frente a 兄の顔だ. | 顔: e18, c18-cierre · 秒: e18 · ハク: c18-cierre |

**Clímax `ja-e18` · El primer tren.** [R] `scenes/name-bridge.webp` → [N] `panels/ch18-hayato-name-returns.webp` →
[N] `panels/ch18-nao-hears.webp`. Cuenta atrás de 十秒 hasta la salida del tren. Ren ata al portador, devuelve el
nombre de Hayato y oye cómo el muchacho suelta el de Nao. Nao dice レン. Hiruko salta al tren. 10–12 líneas con
以上, すぐ, 秒, 顔, なさる, 名 y 先輩. Pregunta: ¿qué orden era falsa y cómo lo supo Sui? Pistas: el registro de la
radio (c18-01) y la regla R6 con el farol de Hayato (c16-cierre).

**Práctica `ja-c18-cierre` · El registro común.** [N] `characters/haku.webp` → [N] `panels/ch18-haku-register.webp`.
A la mañana siguiente, los testigos anotan lo que pasó en un registro común. El lector distingue rumor, apariencia y
observación (〜そうだ, 〜らしい, 〜ようだ) en tres testimonios. El muchacho, ya sin la cara de Nao, se presenta como
ハク. Ren escribe ese nombre junto al de su hermano, en una línea propia.

**Producido (2026-11-23).** 6 sesiones y 5 tarjetas, en `content/ja/chapters/18/`. Diferencias con la tabla:

- Entradas por sesión: c18-01 以上 (T, `ijou`), そうだ y らしい (F, `souda`, `rashii`) (`hearsay-souda`); c18-02 すぐ y
  ほか (T, `sugu`, `hoka`) (`causative`); c18-03 なさる, 様 y いらっしゃる (F, `nasaru`, `sama`, `irassharu`)
  (`keigo-recognition`); c18-04 顔 y 秒 (T, `kao`, `byou`) y ハク (F, `haku`) (`you-da`). Los 7 lemas del CSV previstos
  entran todos, más **様 como tratamiento** (`sama`, superficie 様, extra; P35 ya contaba con ように) e **いらっしゃる**
  (extra), que pide el punto de reconocimiento.
- **Hearsay en su propio token.** そうだ es una entrada con la forma そうです (逃げた そうです), para no chocar con そう
  (`sou`); らしい va suelta (来ない らしい です). **ようだ usa la forma よう de `youni`** (来た よう だ, 兄 の 顔 の よう だ).
  El causativo y los honoríficos son formas: 行かせる, 行かせない y 行かせます (`iku`); なさい y なさった (`nasaru`);
  いらっしゃいます e いらっしゃいません (`irassharu`). Otras formas nuevas en entradas heredadas: 帰り y 帰りましょう
  (`kaeru`), 返せ, 返した y 返せない (`kaesu`), ありませんでした (`aru`), でした (`desu`) y あと (`ato`, para あと十秒).
  Ningún ejemplo heredado se reescribió. Fichas de kanji nuevas: 以, 上, 様, 顔 y 秒. Ninguna tarjeta es de una mora y
  todo el audio se generó a la primera.
- **La orden falsa.** La radio (hablante `radio`) dice ハヤトです y habla de oídas (来ないらしいです, 逃げたそうです,
  以上です). Sui acaba de ver al portador en el túnel y da la clave: 先生は、今、自分の名前を知らない (e16: 私は、誰ですか);
  quien dice ハヤトです es el nanashi que lleva el nombre. Ren elige 僕は、スイの声を聞く (eco de c17c). Kai ya no
  reconoce la voz (誰の声だ？).
- **Kai crece.** En c18-02 no deja ir solo a Ren (一人で、行かせない) y le ata su lazo; Mio lo ata a él (カイは、私が結ぶ。
  先輩だから), la misma cadena que en c17-03 costó el nombre de Mio, ahora en equipo. En e18, Kai cubre a Ren con
  俺が、見ている (la condición del lazo).
- **Nazukeoya** (c18-03) se vuelve hacia Ren por primera vez y le habla con honoríficos (レン様, なさる, いらっしゃる,
  帰りなさい). Cuenta por qué dejó el farol (あの夜、名を覚えている物は、一つもありませんでした) y que un nombre que no se
  puede devolver está mejor en un nanashi. Ren responde con R6 (この灯が、覚えている) y con el recuerdo de Hayato
  (私も、怖いです。行きましょう, eco literal de c15-01). La viñeta de recuerdo es `characters/hayato-serious.webp`.
- **El muchacho recibe su nombre en c18-04, no en la práctica.** Llega al puente con Nao de la mano (言ったとおりに、来た),
  teme quedarse sin nada (名前がなければ、僕は、何？) y Ren le ofrece ハク, un nombre que no fue de nadie. Pide 十秒 para
  soltar el de Nao. c18-04 abre con `scenes/name-bridge.webp` y deja `panels/ch18-boy-lets-go.webp` para el final.
- **Clímax.** 14 líneas: Ren nombra al portador (その名前は、ハヤトだ) y devuelve el nombre con el farol de Hayato (R6);
  Hayato dice 私は、ハヤトです. El muchacho suelta el nombre de Nao sin farol ni lazo (**R8**); Nao dice レン？ y Ren
  repite las palabras de c16-01 (ナオ。僕だ。レンだ), ahora con respuesta. Nazukeoya pregunta 何を、なさったんですか y
  Haku contesta 自分で、返した (promesa de e15). Hiruko sube al tren con 「いい話でした」 (eco de c16-03) y Mio detiene a
  Nazukeoya (もう、どこへも行かせない). Hayato cierra con la orden verdadera: 皆、帰りましょう。以上です.
- **Hablantes nuevos `nao`** («Nao», perfil `nao`: Tsukuyomi-chan, tono 0.76, escala de duración 1.1, `noise_scale`
  0.35) **y `haku`** («Haku», perfil `boy`). El plan llamaba «Hermano» a `nao`; en e18 ya ha recuperado el nombre. El
  muchacho habla como `boy` hasta que suelta el nombre de Nao y como `haku` desde e18-haku-myself. No se instaló ningún
  modelo.
- Práctica: Yū (らしい), Mio (そうだ) y Fumi (ようだ) dan tres testimonios; Sui y Kai, lo observado (見た, 返した). Haku se
  presenta en formal (僕の名前は、ハクです) y Ren escribe dos líneas en el registro. La última leyenda deja a Hiruko en el
  expreso con su carpeta.
- **R8 en `world.md`** §2.1, con la condición de R6 (el dueño cerca) y la excepción de los sustitutos (la etiqueta los ata);
  §3.2 cuenta por qué Nazukeoya dejó el farol, lo que nunca supo y su detención. No se formaliza como regla que un nombre
  que no fue de nadie dé a un nanashi su propia cara: solo se muestra con Haku.
- Reapariciones dentro del capítulo: 以上 (e18), そうだ y らしい (cierre), すぐ (e18), ほか (cierre), なさる (e18),
  顔 (e18, cierre), 秒 (e18), ハク (e18, cierre) y ようだ (c18-04, cierre). Reaparecen además 名, 先輩, 自分, 一人, あの時,
  とおり, ば y 結ぶ.
- Imágenes nuevas: `arcs/arc-18.webp`, `panels/ch18-false-order.webp`, `panels/ch18-boy-lets-go.webp`,
  `panels/ch18-hayato-name-returns.webp`, `panels/ch18-nao-hears.webp`, `characters/haku.webp` y
  `panels/ch18-haku-register.webp`. Se reutilizan `scenes/platform.webp`, `characters/nazukeoya.webp` (c18-02 y c18-03),
  `characters/hayato-serious.webp` y `scenes/name-bridge.webp` (c18-04 y e18). No se tocó `docs/imagenes-pendientes.md`:
  hay que añadir allí estas siete.
- Benchmark acumulado tras `arc-18`: MHA E2 contenido 52.4 %, JJK E2 contenido 47.2 % (234 lemas).

## 11. Gramática del bloque

| Id | Patrón | MnN | Sesión | Nota |
|---|---|---|---|---|
| `n-da` | 〜んだ／〜のだ · 〜の？ | 26 | c11-01 | Casual 〜んだ; formal 〜んです. |
| `potential` | 〜える／〜られる | 27 | c11-02 | 見える／聞こえる como verbos de percepción; 見られる como potencial. |
| `nagara` | V-ます + ながら | 28 | c12-01 | |
| `shi-reasons` | 〜し、〜し | 28 | c12-02 | |
| `te-shimau` | 〜てしまう · 〜ちゃう | 29 | c12-03 | 〜ちゃう solo para reconocer. |
| `volitional` | 〜よう／〜おう | 31 | c13-02 | Formal 〜ましょう (ya visto en `invitation`). |
| `tsumori` | V + つもり | 31 | c13-03 | |
| `imperative` | 〜ろ／〜え · V + な | 33 | c13-03 | Reconocimiento; Kai y Nazukeoya. |
| `te-oku` | 〜ておく · 〜とく | 30 | c13-04 | 〜とく solo para reconocer. |
| `toori-ni` | V-た + とおりに | 34 | c14-03 | |
| `ba-conditional` | 〜ば | 35 | c14-02 | Va antes que `toori-ni` por la escena; ambos son de la misma tanda. |
| `you-ni` | V + ように | 36 | c14-04 | |
| `no-nominalizer` | V + のが／のを | 38 | c15-01 | |
| `tame-ni-purpose` | V + ために | 42 | c15-02 | Adelantado por la escena; amplía `for-tame`. |
| `passive` | 〜れる／〜られる | 37 | c15-03 | |
| `kadouka` | 〜かどうか | 40 | c16-01 | |
| `giving-receiving` | あげる・もらう · 〜てあげる／〜てもらう | 41 | c16-02 | |
| `te-miru` | 〜てみる | 40 | c16-02 | |
| `sou-appearance` | A-stem + そう | 43 | c16-03 | |
| `tokoro` | V + ところ | 46 | c17-01 | |
| `bakari` | 〜てばかり | 46 | c17-01 | |
| `sugiru` | 〜すぎる | 44 | c17-03 | |
| `yasui-nikui` | V-ます + やすい／にくい | 44 | c17-04 | |
| `hearsay-souda` | 普通形 + そうだ · らしい | 47 | c18-01 | |
| `causative` | 〜せる／〜させる | 48 | c18-02 | |
| `keigo-recognition` | なさる · いらっしゃる · 様 | 49–50 | c18-03 | Reconocimiento. |
| `you-da` | 〜ようだ | 47 | c18-04 | |

Quedan para el bloque 3 las formas de N4 que este plan no presenta: 〜たことがある, 〜たり〜たりする, 〜なければ
ならない, 〜なくてもいい (citadas en la propuesta de N5), 〜てある y 〜ても que ya existe (`temo`).

## 12. Imágenes

Proporciones de `docs/design/assets.md`: `panels/` y `scenes/` 1080×1350, `characters/` y `monsters/` 640×640, `arcs/`
1080×600. Ninguna imagen lleva texto. Cada escritor registra las de su capítulo en `assets.md` (sección «Capítulo N»,
pendientes `[ ]`) y en `docs/imagenes-pendientes.md`.

### 12.1 Nuevas (rutas finales)

| Ruta | Uso | Acción |
|---|---|---|
| `arcs/arc-11.webp` … `arcs/arc-18.webp` (8) | Portadas | Puente con niebla, lavandería, carpeta de Hiruko, casas de 裏町, depósito, manga cosida, aula con faroles, primer tren al amanecer. |
| `characters/boy.webp` | c11-01, c11-04, e11 | Muchacho de unos 20 años con la cara del hermano de Ren, abrigo claro, mirada triste. Retrato del hablante `boy`. |
| `characters/worker.webp` | c12-02, c16-02 | Empleado de lavandería de unos 30 años con delantal y una lista en la mano. |
| `characters/nazukeoya.webp` | c15-02, e15, c18-02 | Silueta a contraluz sin rostro, traje antiguo, un hilo rojo entre los dedos. |
| `characters/nao.webp` | c16-01, e18 | Hombre joven de mirada vacía, abrigo con una costura torcida en la manga. Rasgos del muchacho, pero mayor. |
| `characters/mio.webp` | c17-02 | Tōmori de unos 20 años con gafas y farol rojo plegado en la cadera, gesto mandón. |
| `characters/haku.webp` | c18-cierre | El muchacho sin la cara de Nao: rasgos propios, más suaves, sonrisa tímida. |
| `monsters/substitute-disguise.webp` | c12-03 | Empleado idéntico al del retrato, sonrisa fija y ojos sin brillo. |
| `monsters/substitute-revealed.webp` | e12 | El sustituto deshecho en etiquetas de papel con un hueco en la cara, bajo luz roja. |
| `monsters/thief-revealed.webp` | e16 | Nanashi alargado que arrastra un trazo de tinta con forma de nombre. |
| `scenes/name-bridge.webp` | e11, e18 | Puente sobre el río con niebla, sin personajes. Una versión de madrugada sirve para ambas escenas. |
| `scenes/coin-lockers.webp` | c11-03 | Pasillo de taquillas de consigna en una estación cerrada, con una puerta abierta. |
| `scenes/laundromat.webp` | c12-01, e12 | Lavandería nocturna con lavadoras en marcha, banco y lista de turnos en la pared. |
| `scenes/lost-depot.webp` | c15-01 | Depósito municipal con estanterías altas de objetos etiquetados, a oscuras. |
| `panels/ch11-dropped-key.webp` | c11-02, c15-cierre | Una llave con número junto a los pies de Ren; al fondo, el muchacho mira el reloj. |
| `panels/ch11-locker-labels.webp` | c11-03, c11-cierre | Tres etiquetas iguales y un horario de entregas dentro de una taquilla. |
| `panels/ch12-two-workers.webp` | c12-03 | Dos empleados con la misma cara frente a frente; una secadora tiembla detrás. |
| `panels/ch12-boy-vanishes.webp` | c12-04, e12 | El muchacho sale por la puerta trasera con el sustituto. |
| `panels/ch13-hiruko-deal.webp` | c13-02 | Hiruko abre una carpeta con nombres tachados y sellos. |
| `panels/ch13-objects-table.webp` | c13-04, c13-cierre | Mapa de 裏町 sobre la mesa del sentō con tres casas marcadas y objetos al lado. |
| `panels/ch14-sui-door.webp` | c14-01 | Sui ante una puerta entreabierta con la cadena puesta. |
| `panels/ch15-substitutes-line.webp` | c15-02 | Fila de sustitutos inmóviles; una silueta les ata etiquetas. |
| `panels/ch15-boy-confesses.webp` | c15-03, e15 | El muchacho bajo el farol, con la cara temblando como tinta. |
| `panels/ch16-sleeve-seam.webp` | c16-01 | Manos de Ren sobre una costura torcida en la manga de un abrigo. |
| `panels/ch16-hayato-name-stolen.webp` | c16-04 | Hayato ata un hilo a un trabajador; a su espalda, un trazo de tinta se aleja. |
| `panels/ch17-old-cell.webp` | c17-02, e17 | Aula a oscuras con tres tōmori y faroles distintos; Kai en la puerta. |
| `panels/ch17-train-timetable.webp` | c17-04, c17-cierre | Horario de estación con la primera salida marcada en rojo. |
| `panels/ch18-false-order.webp` | c18-01 | Sui con la radio en la oreja en un andén al amanecer. |
| `panels/ch18-boy-lets-go.webp` | c18-04 | El muchacho en el puente; la cara de Nao se le borra en trazos. |
| `panels/ch18-hayato-name-returns.webp` | e18 | Luz roja en la cara de Hayato; Ren sostiene su farol. |
| `panels/ch18-nao-hears.webp` | e18 | Nao se vuelve al oír a Ren; el primer tren pasa detrás. |
| `panels/ch18-haku-register.webp` | c18-cierre | Un cuaderno abierto con dos líneas escritas a mano, sin texto legible; Ren y Haku al lado. |

### 12.2 Reutilizadas

`panels/ch10-figure-bridge`, `scenes/base-sento`, `scenes/tunnel-gate`, `scenes/urami-plaza`, `scenes/street-lamps`,
`scenes/school-hallway`, `scenes/platform`, `panels/arc2-sento-map`, `characters/ren-shaken`,
`characters/sui-determined`, `characters/kai-angry`, `characters/kai-neutral`, `characters/hayato-calm`,
`characters/hayato-serious`, `characters/hiruko`, `characters/hiruko-smirk`, `characters/fumi` y `characters/yuu`.

**Recuento.** 38 imágenes nuevas: 8 portadas, 6 retratos, 3 nanashi, 4 fondos y 17 viñetas. Se reutilizan 18. Para
recortar encargos, las misiones breves (12, 14 y 17) pueden reutilizar la portada del capítulo troncal anterior.

**Voces.** Hablantes nuevos con perfil en `tools/tts/VOICES.md` (Tsukuyomi-chan, como el resto, salvo que haya otra
voz con licencia registrada): `boy` y `haku` comparten perfil `boy`; `worker`, `nazukeoya`, `nao` y `mio` con perfil
propio. No se instala ningún modelo sin decisión del responsable.

## 13. Tabla de lemas 65–128 (más 様 y sustitutos)

Rol: T = tarjeta, F = función o interjección. Superficies comprobadas con fugashi + unidic-lite.

| P | Lema | Superficie | Sesión | Rol |
|---:|---|---|---|---|
| 35 | 様 | ように | c14-04 | F + `you-ni` (y `you-da` en c18-04) |
| 65 | 大丈夫 | — | c3-02 | Cubierto en el bloque 1 |
| 66 | 御免 | — | c6-03 | Cubierto en el bloque 1 |
| 67 | 止める | — | c7-03 | Cubierto en el bloque 1 |
| 68 | 待つ | — | c7-01 | Cubierto en el bloque 1 |
| 69 | 所 | ところ | c17-01 | F + `tokoro` |
| 70 | 知る | 知る | c11-03 | T (`shiru`) |
| 71 | 聞く | — | c10-03 | Cubierto en el bloque 1 |
| 72 | 駄目 | — | c8-02 | Cubierto en el bloque 1 |
| 73 | おお | おお | c17-02 | F |
| 74 | こんな | こんな | c12-01 | F |
| 75 | んっ | んっ | c11-02 | F |
| 76 | 先生 | 先生 | c13-01 | T (`sensei`) |
| 77 | 呪 | — | — | **Fuera del curso** (solo en 呪霊) |
| 78 | 早い | 早い | c17-03 | T |
| 79 | 違う | — | c6-01 | Cubierto en el bloque 1 |
| 80 | そう-様態 | 強そう | c16-03 | F + `sou-appearance` |
| 81 | 虎杖 | — | — | **Fuera del curso** (nombre propio) |
| 82 | 谷 | — | — | **Fuera del curso** (parte de 緑谷) |
| 83 | 貰う | もらう | c16-02 | T |
| 84 | 馬鹿 | バカ | c13-03 | T |
| 85 | うん | うん | c11-01 | F |
| 86 | えー | えー | c15-01 | F |
| 87 | 久しい | 久しぶり | c11-01 | T |
| 88 | 先輩 | 先輩 | c17-02 | T |
| 89 | 少年 | 少年 | c11-01 | T |
| 90 | 彼の | あの時 | c16-01 | T («aquella vez») |
| 91 | 払う | 払う | c13-02 | T |
| 92 | 置く | 置く | c13-04 | T + `te-oku` |
| 93 | 霊 | 霊 | c12-02 | T (acepción «fantasma») |
| 94 | ビラン-villain | ヴィラン | c16-03 | T (par de ヒーロー) |
| 95 | 掛ける | 掛ける | c14-01 | T (声を掛ける) |
| 96 | 特急 | 特急 | c17-04 | T |
| 97 | 緑 | — | — | **Fuera del curso** (parte de 緑谷) |
| 98 | 話 | 話 | c12-01 | T |
| 99 | ええ | ええ | c13-01 | F |
| 100 | 一寸 | ちょっと | c14-02 | T |
| 101 | 呪う | 呪う | c15-02 | T |
| 102 | 術師 | — | — | **Fuera del curso** (呪術師 se tokeniza 呪術 + 師; 術師 solo no es natural) |
| 103 | 逃げる | 逃げる | c12-04 | T |
| 104 | 高専 | — | — | **Fuera del curso** (escuela de la serie) |
| 105 | 他 | ほか | c18-02 | T |
| 106 | 以上 | 以上 | c18-01 | T |
| 107 | 変わる | 変わる | c12-02 | T |
| 108 | 少し | 少し | c14-02 | T |
| 109 | 帳 | — | — | **Fuera del curso** (barrera de la serie) |
| 110 | 怖い | 怖い | c15-01 | T |
| 111 | 死 | 死 | c16-04 | T |
| 112 | 自分 | 自分 | c15-03 | T |
| 113 | 過ぎる | すぎる | c17-03 | F + `sugiru` |
| 114 | あー | あー | c14-01 | F |
| 115 | 中 | — | c4-02 | Cubierto en el bloque 1 |
| 116 | 内 | うち | c14-01 | T («casa, los de casa») |
| 117 | 動く | 動く | c15-02 | T |
| 118 | 同じ | 同じ | c11-03 | T |
| 119 | 所為 | 所為 (せい) | c16-04 | T |
| 120 | 済む | すみません | c12-03 | T |
| 121 | 特級 | — | — | **Fuera del curso** (rango de la serie) |
| 122 | 秒 | 秒 | c18-04 | T |
| 123 | まじ | マジ | c17-02 | F |
| 124 | 学校 | 学校 | c17-03 | T (`gakkou`) |
| 125 | 現実 | 現実 | c16-01 | T |
| 126 | 良く | よく | c14-03 | T |
| 127 | 通り | とおり | c14-03 | F + `toori-ni` |
| 128 | おっ | おっ | c13-01 | F |

Ids de `vocab` propuestos para las superficies forzadas: `youni` (ように), `souyoutai` (強そう), `anotoki` (あの時),
`sei` (所為), `kakeru` (掛ける), `hisashiburi`, `sumimasen`, `chotto`, `yoku`, `uchi`, `hoka`, `shimau`, `tsumori`,
`tokoro`, `toori`, `sugiru` y `maji`. El resto usa el romaji de su lectura (`shounen`, `onaji`, `te`, `na`); 死 es `shi` y la
conjunción し es `shi-reason`.

## 14. Sustituciones y adelantos

| Fuera | Motivo | Entra | Sesión |
|---|---|---|---|
| P77 呪 | Solo aparece dentro de 呪霊, término de la serie. | P130 出す | c12-03 |
| P81 虎杖 | Nombre de personaje. | P131 名 | c15-02 |
| P82 谷 | Parte de un nombre de personaje (緑谷). | P136 直ぐ (すぐ) | c18-02 |
| P97 緑 | Mismo motivo; su uso como «verde» no ayuda a entender el corpus. | P137 見える | c11-02 |
| P102 術師 | Término de la serie; la superficie natural (呪術師) no da el lema. | P139 こう | c16-01 |
| P104 高専 | Escuela de la serie. | P145 全然 | c15-03 |
| P109 帳 | Barrera de la serie; usarla copiaría el concepto. | P151 手 | c11-04 |
| P121 特級 | Rango de la serie. | P154 考える | c13-02 |

Adelantos que pide la gramática: P176 仕舞う (しまう, c12-03, `te-shimau`), P191 積り (つもり, c13-03, `tsumori`),
P188 為さる (なさる, c18-03, `keigo-recognition`) y P197 顔 (c18-04). Los bloques siguientes deben saltar los cuatro y
los ocho sustitutos.

Palabras extra fuera del CSV: 歌, ながら, し, ば, あげる, ばかり, やすい, にくい y らしい. Nombres propios nuevos, como F
sin tarjeta: ユキ (el nombre del empleado), ミオ y ハク. Nazukeoya solo se nombra en las leyendas en español.

**Recuento.** 48 lemas del rango 65–128 (los 56 pendientes menos 8 fuera del curso), más 様, 8 sustitutos y 4
adelantos: **61 lemas del CSV**, unos 8 por capítulo (11: 8, 12: 8, 13: 8, 14: 8, 15: 7, 16: 8, 17: 7, 18: 7). Hay
47 sesiones: 31 de presentación, 8 clímax y 8 prácticas, con **45 tarjetas nuevas** (contando 歌 y あげる). Los
sustitutos tienen pocas apariciones en los episodios de control (出す 2/1, 名 0/4, すぐ 3/4, 手 4/0…), así que la
cobertura real puede quedar algo por debajo de la meta de MHA; se mide al cerrar el bloque.

## 15. Riesgos abiertos

- **Audio de una mora.** 手 (て), 名 (な) y 死 (し) tienen una sola mora, como 気 en el capítulo 7, donde Piper Plus
  no dejó una pausa limpia. El escritor genera el audio de la tarjeta antes de escribir los diálogos; si falla, la
  palabra pasa a F y se enseña dentro de una expresión (手を見せて, 名を呼ぶ, 死と同じ), y se anota aquí.
- **Superficies forzadas.** 掛ける, 所為, あの時, ように y 強そう solo dan su lema escritas así. En los diálogos se
  puede usar la grafía natural (声をかける, 僕のせいだ), pero entonces el token debe apuntar al mismo `lemmaId` y la
  lectura debe declararse.
- **Acepciones.** 霊, 現実, 死, 名 y ヴィラン se enseñan con una acepción original; en el corpus pueden usarse dentro de
  términos de la serie. 以上 se enseña como «eso es todo» y 〜以上 «más de» queda para otro bloque.
- **Tono.** 呪う, 死 y la confesión del muchacho acercan el registro a las series de referencia. Se encuadran en la
  ética del farol (devolver, no matar) y en la decisión del muchacho, sin sistema de energía ni escuelas.
- **Carga gramatical.** Los capítulos 13, 16, 17 y 18 tienen cuatro formas. Si la prueba con alumnos muestra
  saturación, `imperative`, `yasui-nikui` y `keigo-recognition` pueden quedarse como notas de reconocimiento sin
  ejercicio propio.
- **Orden de MnN.** `tame-ni-purpose` (MnN 42) va antes que `kadouka` (MnN 40) y `ba-conditional` antes que
  `toori-ni` por la escena. La pasiva se tokeniza como れる／られる y el causativo como せる／させる: se registran
  como `forms` de las entradas existentes.
- **Personajes y voces.** Seis hablantes nuevos. El muchacho y Haku son el mismo personaje con dos ids para que el
  nombre ハク no aparezca antes de c18-04. El hermano (`nao`) apenas habla: una línea en e18.
- **Mundo.** R8 (soltar un nombre por voluntad propia) y el pasado de Nazukeoya como antiguo tōmori deben
  registrarse en `docs/world.md` al producir los capítulos 15 y 18.
- **Continuidad con el capítulo 10.** El reloj de bolsillo es del hermano de Ren; el muchacho lo reconoce. Si el
  guion de c11-01 lo contradice, se corrige aquí antes de seguir.

## 16. Cierre del bloque 2

Medido con `benchmark.py` sobre `arc-18` (2026-11-23): 234 lemas compilados, MHA E2 contenido 52,4 % (total 59,1 %)
y JJK E2 contenido 47,2 % (total 56,3 %), registrado en
[`roadmap-anime.md`](../roadmap-anime.md#resultados-por-bloque). Meta del bloque: MHA 53,1 % (queda a 0,7 puntos)
y JJK 45,5 % (superada). Se produjeron 47 sesiones en los capítulos 11–18. Las desviaciones de cada capítulo están
en sus notas «Producido».

- **Prioridades 65–128:** 56 de 64 cubiertas. Quedan fuera del curso los 8 términos y nombres de las series de
  referencia (P77 呪, P81 虎杖, P82 谷, P97 緑, P102 術師, P104 高専, P109 帳, P121 特級), sustituidos según §12.
  P35 様 queda cubierto (〜ように en el capítulo 14 y 〜様 en el capítulo 18).
- **Sin tarjeta por el audio:** 手, 名, 自分 y 死 entran como palabras de función porque Piper Plus no genera el
  audio de tarjeta de lecturas de una mora y de algunas terminadas en ん. Se pueden convertir en tarjetas si el
  adaptador de TTS resuelve ese caso.
- **Para el bloque 3 (prioridades 129–192):** ya están cubiertas y hay que saltarlas P130 出す, P131 名, P134 欲しい,
  P136 直ぐ, P137 見える, P139 こう, P141 下さる, P143 付ける, P145 全然, P149 強い, P151 手, P154 考える, P162 入る,
  P175 一人, P176 仕舞う, P188 為さる y P191 積り. De bloques posteriores ya están cubiertas P197 顔, P207 取る,
  P226 どんな, P235 家, P262 好き, P275 走る y P292 夜.
- **Imágenes:** las nuevas del bloque están registradas en `docs/design/assets.md` y todavía no se han dibujado.
