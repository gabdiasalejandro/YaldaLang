# Plan pedagógico y de progresión

Objetivo: entender episodios sencillos de anime shōnen lo antes posible. Este documento conserva
el molde de lección anterior al remake y su mapa de formas N5 y N4.
Complementa `AGENTS.md` §2 y §3.

> Mapa histórico de formas N5/N4 y del piloto anterior. El orden actual lo define `content/languages/ja/syllabus.json`; el formato vigente está en [dirección del remake](direccion-remake.md) y las prioridades en el [roadmap](roadmap-anime.md). No usar el molde antiguo de esta página para escribir capítulos nuevos.

---

## 1. Enfoque

- **Estructura de Busuu.** Cada lección tiene una meta concreta, que se puede formular como
  «al terminar podrás…». Primero se presentan las palabras, luego se ven en una escena, después
  se explica la regla y al final se practica y se lee.
- **Ritmo de Duolingo.** Son pantallas cortas, de un toque, con corrección inmediata. Se
  practica lo recién aprendido antes de añadir lo siguiente.
- **El anime decide qué entra primero.** El orden de Minna no Nihongo es la columna vertebral,
  pero lo que es muy frecuente en el corpus (§3) se adelanta: la forma casual, 〜てる,
  〜って, el volitivo 〜よう, 〜ちゃう…

## 2. Molde de lección (5–8 min)

| # | Sección | Qué pasa | Límite |
|---|---|---|---|
| 0 | Meta | Una frase «Al terminar podrás…» y la situación de la escena. | 1 pantalla |
| 1 | Palabras | Una tarjeta por palabra (kanji con furigana, audio y significado) y justo después un ejercicio rápido con esa palabra. | 4–6 palabras |
| 2 | Escena | Cómic vertical con viñetas en línea, audio secuencial y traducción desplegable. Solo usa palabras ya presentadas. Después viene una pregunta de comprensión auditiva. | 3–6 líneas |
| 3 | Gramática | Una sola pantalla: el patrón, la forma casual con su ejemplo y la formal con el suyo. | 1 punto gramatical |
| 4 | Práctica | Ejercicios mezclados: completar, armar la oración, escuchar, leer. | 3–5 ejercicios |
| 5 | Lectura | Un mini-texto nuevo hecho solo con lo visto. | 2–4 frases |

Reglas del molde:

- **Una sola idea nueva por pantalla.** Nunca se presentan palabras y gramática a la vez.
- **Las palabras de función** (は, だ, です, か…) no tienen tarjeta propia: se aprenden en la
  sección de gramática y **no entran al mazo**. Al mazo solo van las palabras con tarjeta.
- **Los nombres propios** (レン, スイ) están en el vocabulario para el validador i+1, pero no
  tienen tarjeta ni van al mazo.
- **Japonés de anime:** la pantalla de gramática puede llevar una nota para *reconocer* formas
  bruscas (俺, じゃねえ, お前は誰だ！). Nunca se piden en los ejercicios de producción.
- **Errar no castiga.** La corrección explica la pista y deja intentarlo otra vez.
- **Texto en kanji desde el principio.** El furigana se muestra mientras la palabra no se domina.

## 3. Prioridades del corpus

Las listas de `tools/corpus/frequency.csv` indican qué adelantar. Las más frecuentes, después
de las partículas, son だ, 〜て, 〜た, する, ない, 〜てる, 何, 言う, いる, ある, なる, 俺, 僕,
君, お前 y 行く/来る. Por eso:

- だ y la forma casual van primero (lección 1).
- El verbo en forma de diccionario y ない llegan en el arco 2, antes que ます.
- 〜て, 〜てる y 〜た se adelantan respecto a MnN.
- 俺, 僕, 君 y お前 se ven en cápsulas de **reconocimiento** desde el arco 1.

## 4. Progresión

Cada arco reúne de 5 a 7 lecciones. Termina con un nodo **Episodio**: una escena original más
larga (10–15 líneas), centrada en escuchar, que solo usa lo visto en el arco. Después del
episodio hay un nodo de repaso del mazo. Las lecciones de MnN indican el contenido equivalente,
no el orden exacto.

En el contenido, un episodio es una lección con `"kind": "episode"`: no trae vocabulario, tarjetas
ni gramática nuevos, tiene de 10 a 15 líneas y el validador aplica i+1 a todas. Los arcos se
declaran en `content/ja/arcs.json` (título, portada y lecciones en orden). Las escenas pueden
indicar una viñeta de localización (`scene`) y, por línea, la expresión del personaje (`expression`), una viñeta
(`panel`) y un nanashi (`monster`). Los nombres de las imágenes deben estar en
`docs/design/assets.md`; si el archivo todavía no existe, `pnpm content` solo lo avisa.

### N5

| Arco | Título | MnN | Contenido principal | Cápsula de anime |
|---|---|---|---|---|
| 1 | Primera misión | 1–3 | A は B だ/です · じゃない · か (pregunta) · の (posesión) · これ/それ/あれ, この/その/あの · ここ/そこ/あそこ, どこ · 何 | 俺 / 僕 / 私, お前 / 君 |
| 2 | Patrulla nocturna | 4–6 | Verbo en forma de diccionario (行く, 来る, 帰る, 見る, する) · ない · へ/に (destino), で (lugar y medio), を · hora con に · ます como versión formal | 〜よ, 〜ぞ, 〜ぜ |
| 3 | El barrio oculto | 7–10 | ある/いる + に · adjetivos い/な (強い, 弱い, 危ない, 大丈夫) · 好き/嫌い · から (causa) | ヤバい, 〜じゃねえ |
| 4 | Entrenamiento | 11–13, 19 | 〜た y 〜かった · cantidades y contadores · より / 一番 · 〜たい · ほしい | 〜ねえ (〜ない) |
| 5 | Cazadores | 14–18 | Forma て · 〜て! (orden casual) · 〜てる · 〜てもいい / 〜ちゃだめ · 〜ないで · 〜ことができる | 〜てる, 〜ちゃう |
| 6 | La sombra de la ciudad | 20–25 | Estilo casual completo · と思う · 〜って (cita) · oraciones de relativo · とき · 〜たら · 〜ても | てめえ, 〜んだ |

### N4

| Arco | Título | MnN | Contenido principal |
|---|---|---|---|
| 7 | Rastro | 26–29 | 〜んだ / 〜のだ · potencial (できる, 行ける) · 〜ながら · 〜し · 〜てしまう / 〜ちゃう |
| 8 | Juramento | 30–33 | Volitivo (行こう!) · つもり · 〜ておく · imperativo (行け!, 〜な) |
| 9 | Infiltración | 34–37 | 〜ように · 〜ために · 〜ば · pasiva |
| 10 | El sello | 38–42 | 〜のが好き · 〜かどうか · 〜てみる · あげる/くれる/もらう · 〜そう |
| 11 | Traición | 43–46 | 〜すぎる · 〜やすい / にくい · 〜ところ · 〜ばかり · causativa |
| 12 | Arco final | 47–50 | 〜そうだ / 〜らしい (rumor) · 〜ようだ · keigo para **reconocer** |

## 5. Arco 1 en detalle

| Lección | Meta («al terminar podrás…») | Gramática | Palabras con tarjeta |
|---|---|---|---|
| 1 | Presentarte y decir si alguien es aliado o enemigo | A は B だ / です | 私, 仲間, 敵, 人, あの |
| 2 | Decir lo que alguien no es | A は B じゃない / じゃありません | 学生, 人間, 先生, 化け物 |
| 3 | Preguntar quién es alguien | B？ / B ですか, 誰, 何 | 何, 誰, お前, 君 |
| 4 | Decir de quién es algo y reconocer las formas de «yo» | の | 俺, 僕, 力, 本当, 大丈夫 |
| 5 | Señalar cosas cerca y lejos | これ/それ/あれ, この/その/あの | それ, これ, この, その, 物, あれ |
| 6 | Preguntar dónde está algo | ここ/そこ/あそこ, どこ | 今, ここ, そこ, どこ, 名前, あそこ |
| E | Episodio 1: Emboscada en el andén | Repaso del arco (escucha) | Ninguna: solo lo visto |

Las tarjetas de las lecciones 4 a 6 salen de `tools/corpus/frequency.csv` por rango (las palabras
más frecuentes que la gramática y la escena pueden usar y que aún no se enseñaron): 俺 (32),
僕 (35), それ (36, 其れ), これ (41, 此れ), 今 (58), この (60, 此の), その (62, 其の), ここ (73, 此処),
物 (74), 力 (82), 本当 (108), 大丈夫 (133), そこ (137, 其処), どこ (222, 何処), あれ (298, 彼れ) y
あそこ (947, 彼処). 名前 es una palabra del mundo: el corpus la cuenta poco (2323; 名, 225), pero la
historia gira en torno a los nombres. カイ y ミカ son nombres propios, sin tarjeta.

Historia del arco (ver `docs/world.md` §4):

- **Lecciones 1–3.** Ren y Sui se conocen en el andén, encuentran a una «estudiante» que no es
  humana en la azotea de la escuela y alguien los observa desde la oscuridad.
- **Lección 4.** Kai baja del depósito de agua (viñeta `arc1-kai-watching`): «あの化け物は、俺の敵だ».
  Ren presenta a Sui como 僕の仲間. Kai pregunta por su poder y Ren no sabe qué responder.
- **Lección 5.** En el pasillo, Ren pregunta por el farol de Kai (それは何？). La estudiante
  aparece al fondo (あれ！) y Kai la reclama como suya.
- **Lección 6.** En la azotea, Hayato llega con el farol apagado. Dice el nombre robado
  (その名前は、ミカのです) y el nanashi queda atado (viñeta `arc1-hayato-binds`). Nadie lo explica;
  Kai solo pregunta 今のは、何だ？
- **Episodio 1.** Emboscada en el andén. Kai ayuda a regañadientes (お前の仲間じゃない。今は、敵じゃない)
  y Hayato advierte que el nanashi tenía un compañero: 本当の敵は、誰ですか。

Continuidad: en las lecciones 1 y 3 Ren dice 私 y お前, aunque `docs/world.md` le asigna 僕. Desde
la lección 4 usa 僕, y la cápsula de anime explica las formas de «yo». Las lecciones 1–3 no se
reescribieron.

## 6. Arco 2 en detalle

Cada lección enseña su punto en casual y, en la misma pantalla, su versión formal con ます／ません.

| Lección | Meta («al terminar podrás…») | Gramática | Palabras con tarjeta |
|---|---|---|---|
| 8 | Decir lo que haces | Verbo en forma de diccionario · 〜ます | する, 来る, 行く, 見る, 帰る, 分かる |
| 9 | Decir lo que no haces | 〜ない · 〜ません | 言う, できる, もう, まだ, やめる, 知る |
| 10 | Decir qué usas, qué llevas y a quién proteges | を | 助ける, 使う, 待つ, 持つ, 守る, 灯 |
| 11 | Decir adónde vas | に / へ (destino) | 皆, 学校, 家, 先, 駅 |
| 12 | Decir dónde y cómo | で (lugar y medio) | やる, 中, 一人, 仕事, 電気, つく |
| 13 | Decir cuándo | に (momento) · いつ | 時間, いつ, 今日, 夜, 食べる, 終わる |
| E | Episodio 2: El turno que no termina | Repaso del arco (escucha) | Ninguna: solo lo visto |

Rangos del corpus: する (9, 為る), 言う (22), 来る (38), 行く (54), やる (57, 遣る), できる (59, 出来る),
見る (67), もう (71), 分かる (77), まだ (79, 未だ), 助ける (85), 時間 (106), 皆 (113), 中 (118),
使う (119), やめる (135, 止める), 待つ (139), 知る (140), いつ (155, 何時), 持つ (183), 学校 (213),
家 (248), 一人 (288), 今日 (316), 仕事 (383), 先 (421), 夜 (425), 食べる (455), 守る (485),
終わる (615), 駅 (1643) y 電気 (3522). 帰る no aparece en el corpus, pero lo pide el plan del arco.
守る, 駅 y 電気 entran antes que otras palabras más frecuentes porque la historia las necesita
(proteger a Sui, la estación, la regla R1). 灯 y つく son palabras del mundo: el corpus no las
cuenta. よ, ぞ y ぜ son palabras de función, sin tarjeta.

Historia del arco (ver `docs/world.md` §4):

- **Lección 8.** Bajo las farolas, Ren dice que se va a casa (僕は帰るよ). Kai se lleva a Sui
  (行くぞ). Sui está segura de que Ren vendrá.
- **Lección 9.** En la base (un sentō cerrado), Ren dice que lo deja (もう、やめる). Sui no lo deja
  y Hayato no lo presiona (私は、言いません).
- **Lección 10.** Hayato le da un farol (これは、君の灯です) y dice que protege los nombres. Kai
  le pregunta a quién va a salvar. Ren decide llevarlo.
- **Lección 11.** Primera patrulla hacia la estación. Hayato cumplió su promesa de llegar a la
  hora y ahora va delante (私は、先に行きます).
- **Lección 12.** El empleado que nunca vuelve a casa (nanashi `gate-disguise`). El farol de Ren
  no se enciende y Kai lo descubre a gritos: 電気の中で、灯はつかない (R1).
- **Lección 13.** El turno no termina nunca. Hayato promete cenar todos juntos esa noche y Ren
  decide que esa noche se acaba.
- **Episodio 2.** Hayato apaga los fluorescentes. El nanashi se revela (viñeta
  `arc2-gate-revealed`). El farol de Ren no prende mientras duda (できない。分からない); Hayato solo
  dice 灯は、君を見ます (R2). Sui finge estar bien para protegerlo y Ren grita スイを守る: el
  farol se enciende (viñeta `arc2-first-light`). Hayato nombra al nanashi y cumple su promesa:
  皆、食べますか？

## 7. Audio

- Cada línea de escena y cada palabra con tarjeta tienen audio pregenerado.
- Cada personaje tiene su voz fija. La palabra aislada usa una voz de narración clara.
- El ritmo es algo más lento que el natural (≈10 %) sin alterar el tono.
