# Arquitectura del remake

Diseño técnico que implementa `docs/direccion-remake.md`. Este documento contiene los **contratos** que
comparten los paquetes. Si un contrato cambia, se actualiza aquí en el mismo cambio.

## 1. Problemas de la versión actual

Resumen del mapa del código (2026-11-29), del más grave al menos grave:

1. El temario, la historia y el curso son **una sola lista lineal** (`tools/content/compile.ts`,
   `apps/web/src/course.ts`). No hay entidades de temario, historia ni idioma.
2. El ID de cada tarjeta es el **ID desnudo de la palabra** (`nakama`). No admite tarjetas de
   gramática ni más de un idioma sin colisiones.
3. `ja` está **fijo** en `tools/content/build.ts`, `apps/web/src/App.tsx`, `ReadingText.tsx`,
   `tools/tts/generate.py` y en la puntuación del compilador.
4. Los esquemas compartidos tienen **campos japoneses** (`minnaLessons`, `casual`/`formal`/`anime`,
   `kanji`).
5. La ayuda de lectura solo conoce `surface`/`reading` y no puede expresar el género alemán.
6. El formato de sesión está fijado en dos sitios (`course.ts:lessonSteps` y `build.ts`).
7. Solo hay dos eventos. No existen la gramática como tarjeta, el diagnóstico ni el modo lectura.
8. El legacy está repartido en `lessons/`, `pilot-deferred-cards.json` y fallbacks por `lessonId`.

## 2. Estructura de carpetas

```
content/
  languages/<lang>/          # todo lo que pertenece al idioma, sin historia
    language.json            # id, nombre, niveles del temario (N5…N2 / A1…B2)
    syllabus.json            # unidades ordenadas del temario
    grammar/<level>.json     # puntos gramaticales (esquema genérico + notas del paquete)
    vocab/<group>.json       # vocabulario del idioma (núcleo y de cada historia)
    kanji/*.json             # solo ja: datos del paquete
    diagnostic.json          # preguntas del diagnóstico por unidad
    legacy/                  # solo ja: contenido archivado (§6), no aparece en la app
      lessons/ chapters/<NN>/ arcs.json pilot-deferred-cards.json
  stories/<story>/
    story.json               # idiomas que cubre y tramo del temario por idioma
    characters.json          # personajes compartidos; nombre y voz por idioma
    <lang>/chapters/<NN>.json
packages/
  shared/                    # esquemas Zod genéricos y contrato LanguagePack
  engine/                    # SRS, eventos, progreso, dominio, diagnóstico (sin idiomas concretos)
  i18n/                      # mensajes de interfaz
  lang-ja/ lang-de/ lang-ru/ # implementación de LanguagePack por idioma
tools/
  content/                   # compila por (idioma, historia) y valida
  tts/                       # un adaptador por idioma
docs/
  stories/<story>/           # biblia, arte y notas de cada historia
```

Regla para encontrar cosas: **lo del idioma va en `languages/<lang>`, lo de la historia en
`stories/<story>` y el código específico de un idioma en `packages/lang-<lang>`.**

## 3. Contratos de contenido (`packages/shared`)

### 3.1 Identificadores

- Palabra: `<lang>:w:<slug>`. Ejemplo: `ja:w:nakama`.
- Gramática: `<lang>:g:<slug>`. Ejemplo: `ja:g:te-iru`.
- Formas: `<lang>:f:<slug>`. Ejemplo: `ja:f:past-g1`.
- Tarjeta = ID de la palabra, de la gramática o de la regla de formas. **El ID de una tarjeta no cambia nunca.**
- Capítulo: `<story>-<lang>-c<NN>`. Ejemplo: `tokyo-ja-c01`.
- Lección: `<capítulo>-l<N>`. Ejemplo: `tokyo-ja-c01-l2`.
- Dentro de los archivos de contenido, los slugs se escriben **sin prefijo**. El compilador agrega el
  prefijo según la carpeta del idioma.

### 3.2 Temario

```ts
syllabus = { language, units: [{ id, level, title: localized, grammar: slug[], vocab: slug[] }] }
```

Las unidades están en el orden de aprendizaje. `vocab` es el vocabulario núcleo de la unidad. Cada
historia agrega además su propio vocabulario.

### 3.3 Gramática (genérica)

```ts
grammar = {
  id, level, title: localized, pattern: text,
  explanation: localized,                 // compatibilidad con contenido sin bloques
  explanationBlocks?: explanationBlock[≥1], // reemplazan el párrafo simple en la interfaz
  notes?: [{ kind: string, text: localized }],  // las define el paquete: ja → casual/formal/anime
  examples: sentence[≥2],
  conceptChecks?: choice[≥1],             // «¿por qué は y no が?»: comprueba la comprensión
  drills?: drill[≥3],                     // ejercicios para la tarjeta de repaso
}
drill = cloze | build | choice            // cada uno con una oración tokenizada
```

`conceptChecks` y `drills` son opcionales en el esquema para que los puntos convertidos del piloto
sigan siendo válidos. El compilador los exige para cada punto que introduce una lección de historia.
Los puntos de ja se convirtieron desde el formato anterior: `level` sale de `minnaLessons` (1–25 → N5,
26–50 → N4), `explanation` del antiguo `brief` y las notas `casual`, `formal` y `anime` de los campos
del mismo nombre. `minnaLessons` desaparece: el orden lo da el temario.

Los bloques son datos tipados, sin HTML ni Markdown libre:

```ts
explanationBlock =
  | { kind: 'paragraph', title: localized, text: localized }
  | { kind: 'list', title: localized, items: localized[≥1] }
  | { kind: 'table', title: localized, columns: localized[≥2], rows: explanationCell[≥2][≥1] }
explanationCell = { kind: 'text', text: localized } | { kind: 'example', sentence }
```

Cada fila tiene tantas celdas como cabeceras; su primera celda es texto y actúa como cabecera de
fila. Las celdas de texto son etiquetas o explicación en el idioma de interfaz; las oraciones
del idioma estudiado van en `example`, con tokens, traducción y `grammarIds`. El compilador
aplica nombres de idioma e i+1 a todas esas oraciones en cada historia que introduce el punto,
igual que a sus ejemplos normales. Tener tablas no permite adelantar formas ni vocabulario.

`GrammarExplanation` comparte la presentación entre preparación y consulta: una tarjeta por
bloque, después del patrón y antes de notas, ejemplos y preguntas. Las tablas usan cabeceras
HTML semánticas y desplazamiento horizontal contenido. Los puntos sin bloques conservan su
explicación simple. En repaso, la consulta solo aparece tras responder al drill y empieza cerrada;
abrirla no genera eventos ni altera la calificación o FSRS.

Ejercicios (`packages/shared/src/content.ts`):

```ts
exercise = choice | cloze | build         // todos: { id, prompt, feedback, grammarIds? }
choice = { kind: 'choice', lineId?, sentence?, options: localized[≥2], answer }
cloze  = { kind: 'cloze', sentence, blank: índiceDeToken, options: text[≥2], answer }
build  = { kind: 'build', sentence, distractors: slug[] }
```

En `cloze` y `build`, la web muestra la traducción de la oración bajo el enunciado: es lo que fija
una sola respuesta cuando hay varios órdenes, registros o tiempos correctos. `choice` no la muestra,
porque puede preguntar justo por el significado.

**Formas** (`content/languages/<lang>/forms/*.json`, roadmap §5):

```ts
formRule = {
  id: slug, title: localized, kind: 'rule' | 'irregular',
  grammar: slug,                           // punto que enseña la forma
  pattern: text, explanationBlocks: explanationBlock[≥1],
  examples: formExample[1..3],             // rotan en cada repaso
}
formExample = { sentence, blank: índiceDeToken, base: text, options: text[3..4], answer }
```

Una lección declara las reglas que introduce en `prep.forms` (slugs, por defecto `[]`).
### 3.4 Palabra

```ts
word = { id, kind?: 'name', surface, reading, meaning: localized, forms?, examples: sentence[1–2], extra?: unknown }
```

`kind: 'name'` marca un nombre propio (personaje, reino, lugar, criatura). No es vocabulario: nunca
aparece en el vocabulario de una lección ni del temario, ni como tarjeta, y conserva siempre su ayuda
de lectura. `extra` lo valida el esquema del paquete de idioma: kanji en ja, `gender` en de, nada en ru.

### 3.5 Token

`{ surface, reading, lemmaId }`, igual que ahora. `reading` es **la forma con ayuda de lectura**:
kana en ja, la forma con acento tónico en ru (за́мок) y la misma superficie en de. El género del
alemán se toma de `word.extra`.

### 3.6 Historia y capítulo

```ts
story = { id, title: localized, languages: { [lang]: { from: unitId, to: unitId } } }
character = { id, portraits: { neutral: path, [expression]: path }, names: { [lang]: text }, voices: { [lang]: voiceId } }

chapter = {
  id, title: localized, cover: path,
  opening?: path,                         // viñeta de apertura, grande antes de «Antes, en…»
  recap?: line[],                         // «Antes, en…», narrado por el mentor
  lessons: [{
    id, unit: unitId, title: localized,
    prep: { grammar: slug[], vocab: slug[], cards: slug[] },
    scene: { panel?: path, background?: path, lines: line[] },  // novela visual, sin interrupciones
    questions: exercise[1–4],             // al terminar la escena
  }],
  closing: { panel?: path, prose: paragraph[], evaluation: exercise[≥3] },   // panel: sobre la prosa; cada pregunta declara grammarIds
}
paragraph = sentence[≥1]
line = studiedLine | interfaceLine
studiedLine   = sentence + { id, kind: 'dialogue' | 'narration', speaker, expression? }
interfaceLine = { id, kind: 'narration', speaker, expression?, text: localized }
```

La narración del mentor es `kind: 'narration'` con `speaker` igual al mentor, y aparece en la misma
caja de texto de la escena. **Empieza en el idioma de la interfaz y pasa poco a poco al idioma que se
estudia** conforme la gramática lo permite (decisión del 2026-11-29). Por eso una narración (y una línea
del resumen) puede ser de dos formas:

- **En el idioma que se estudia:** tokenizada, con las reglas normales de i+1 y con audio.
- **En el idioma de la interfaz:** `text: localized`, sin tokens, sin comprobación de i+1 y sin audio
  del idioma que se estudia. Sí se exige que la traducción esté completa.

El diálogo (`kind: 'dialogue'`) siempre va tokenizado en el idioma que se estudia.

**Relatos de lore** (`content/stories/<story>/<lang>/lore/NN.json`, opcionales; roadmap §7.1):

```ts
lore = {
  id, title: localized, cover: path,
  after: number,                          // capítulo tras el que se recomienda; nada se bloquea
  kind?: 'legend' | 'story',              // por defecto 'legend'; 'story' = historia de repaso
  featuring?: slug[],                     // IDs de characters.json que aparecen; por defecto []
  prep: { vocab: slug[], cards: slug[] },  // solo palabras nuevas: el relato no introduce gramática
  sections: [{ panel?: path, lines: studiedLine[≥1] }],   // líneas narradas, con audio
  questions: exercise[1–4],               // comprensión con reintento
}
```

Las **leyendas** (`legend`) aparecen en el camino después de su capítulo y en la sección Historias.
Las **historias de repaso** (`story`) usan la misma ubicación, las mismas reglas i+1 respecto de
`after`, el mismo lector en modo cuento y las mismas preguntas, pero solo aparecen en Historias:
reciclan palabras ya vistas (de 0 a 5 nuevas) y sirven de repaso de vocabulario. En la salida
compilada `kind` siempre está presente y `featuring` pasa a `{ id, name, portrait }[]`, con el nombre
en el idioma que se estudia y el retrato neutral.

La salida compilada tiene la preparación con forma de lección (`grammar: []`, `vocab`, `cards`,
`forms: []`, con prefijo) para reutilizar la preparación y el evento `lesson-completed` de las
lecciones, con el ID del relato.

### 3.7 Validaciones del compilador (por historia × idioma)

- **i+1:** se dan por sabidas las unidades anteriores a `from`. Cada lección puede usar la gramática y
  el vocabulario introducidos en lecciones anteriores de la historia o en su propia preparación.
  La prosa de cierre no introduce nada nuevo.
- Cada token coincide con su palabra o con una de sus formas.
- Los nombres propios (`kind: 'name'`) no se introducen: sus tokens quedan exentos de i+1, pero deben
  coincidir con su entrada. Un nombre en `prep.vocab`, en `prep.cards` o en el vocabulario del temario
  es un error.
- La gramática que se introduce en una lección pertenece a su unidad o a una unidad anterior.
- Las traducciones están completas para los idiomas de interfaz habilitados (hoy solo `es`).
- Hay audio para cada línea en el idioma que se estudia (`<story>/<lang>/<lineId>`) y para cada
  palabra de una preparación, sea tarjeta o no (`<lang>/word/<slug>`; durante la transición también
  vale la clave antigua `word-<slug>`). Las narraciones en el idioma de la interfaz no llevan audio.
- La puntuación y los datos extra los define el paquete de idioma.
- Los identificadores siguen §3.1: el capítulo `NN.json` debe tener el ID `<story>-<lang>-cNN` y sus
  lecciones `…-l1`, `…-l2`… Las líneas no se repiten dentro de una historia × idioma.
- Las imágenes (portada, viñeta, fondo y retratos de expresión) deben estar registradas en
  `docs/design/assets.md` o en `docs/stories/<story>/arte.md`. Los retratos `neutral` siempre se
  aceptan. Un archivo que aún no existe es un aviso, no un error.
- Cada token, `grammarId` y distractor de las preguntas de concepto y de los drills también cumple i+1
  en la lección que introduce el punto.
- Relatos de lore: `NN.json` tiene el ID `<story>-<lang>-loreNN` y `after` es un capítulo de la misma
  historia × idioma. Sus líneas, sus preguntas y los ejemplos de sus palabras cumplen i+1 con lo sabido
  al terminar el capítulo `after` más su propio `prep.vocab`. No introducen gramática; una palabra ya
  sabida en ese punto es un error (`Lema reintroducido`), `cards` ⊂ `vocab` y los nombres propios
  siguen las reglas de las lecciones. Sus palabras **no** cuentan como sabidas para los capítulos
  siguientes, porque el relato se puede saltar. Sus líneas comparten la unicidad de IDs de la historia,
  su audio (`<story>/<lang>/<lineId>`) y el de las palabras de su preparación se exige como en las escenas, y su portada
  y sus viñetas se validan como las demás imágenes. Cada sección exige además su audio unido
  (`<story>/<lang>/<loreId>/s<N>`, `N` desde 1) y sus tiempos, uno por línea y en orden; si el número no
  coincide, el build falla (`Tiempos desalineados`). Cada ID de `featuring` existe en
  `characters.json` (`Personaje desconocido en featuring: <id> (<loreId>)`) y tiene nombre en el idioma.
- Formas: cada ejemplo y cada ejemplo de tabla de una regla cumple i+1 en la lección que la declara;
  el token del hueco es `options[answer]` y las opciones no se repiten; la regla existe, se declara
  una sola vez por historia × idioma y su `grammar` ya se introdujo. Una regla que ninguna lección
  declara es un aviso, no un error.

**Audio.** `pnpm content` exige el audio de cada línea en el idioma estudiado y de cada palabra de
`prep.vocab` (capítulos y relatos), porque la preparación muestra una tarjeta por cada una. La
bandera `--allow-missing-audio` convierte la falta en un aviso; solo se usa a mano mientras se escribe
contenido nuevo, antes de ejecutar `pnpm audio`. Sin `generated/audio/manifest.json` el build compila
sin audio y lo avisa. Los tiempos de las secciones de lore se leen de `generated/audio/timings.json`;
una sección sin audio unido o sin tiempos cuenta como audio que falta. Las frases de la prosa de cierre todavía no tienen ID ni audio.

### 3.8 Salidas del compilador

`tools/content/build.ts` descubre los idiomas (`content/languages/*`) y las historias
(`content/stories/*`) por carpeta; no hay rutas fijas de un idioma. Escribe:

| Ruta | Contenido |
|---|---|
| `generated/content/<lang>/language.json` | `{ language, syllabus, grammar, forms, words }` con IDs con prefijo; cada palabra lleva su `extra` del paquete y su audio si existe |
| `generated/content/<lang>/legacy-inventory.json` | inventario legacy (§5.3), solo si existe `content/languages/<lang>/legacy/` |
| `generated/stories/index.json` | historias declaradas (`story.json`) |
| `generated/stories/<story>/<lang>/chapters.json` | capítulos compilados: tokens con `lemmaId` y `grammarIds` con prefijo, líneas con `speakerName`, `portrait` y `audio` |
| `generated/stories/<story>/<lang>/lore.json` | relatos de lore compilados en orden de número (tipo `Lore`), con `story`, `language`, `kind` y `featuring` (`{ id, name, portrait }[]`); cada sección lleva `audio` (sus líneas unidas) y `timings: { start, end }[]` en segundos, uno por línea; `[]` si no hay carpeta `lore/` |

La web carga estos archivos con `import.meta.glob` (`apps/web/src/course.ts`).

## 4. Contrato `LanguagePack` (`packages/shared` + `packages/lang-<lang>`)

```ts
interface LanguagePack<Node, Notes> {     // packages/shared/src/languagePack.ts
  id: string
  htmlLang: string
  punctuation: RegExp
  wordExtra: ZodType               // valida word.extra ya enriquecido
  grammarNoteKinds: string[]       // ja: casual, formal, anime
  readingAid: ReadingAid           // needsAid(token, word?), render(token, visible, word?)
  spaceBetween(prev, next): boolean // ja: nunca; de/ru: spaceBetweenWords
  WordNotes?: Component            // ja: mini-ficha de kanji (lee word.extra.kanji)
  enrichment?: WordEnrichment      // gancho de compilación para word.extra
}
interface WordEnrichment {
  dataFolders: string[]            // ja: ['kanji']
  createEnricher(data: { [folder]: unknown[] }): (word) => extra
}
```

**Gancho de enriquecimiento.** El compilador lee cada carpeta de `dataFolders` dentro de
`content/languages/<lang>/` como una lista plana de entradas JSON y llama a `createEnricher` con ellas.
La función devuelta calcula el `extra` de cada palabra (combinándolo con el `extra` escrito en la
fuente, si lo hay) o lanza un error si faltan datos. El resultado se valida con `wordExtra`. En ja,
el `extra` es `{ kanji: [...] }`, una ficha por kanji distinto de la superficie
(`packages/lang-ja/src/data.ts`); la puntuación `、。！？` y la expresión regular de kanji también viven ahí.

La web y el compilador eligen el paquete en un **registro único**: `packages/shared/src/languages.ts`
(`languagePack(id)`). El registro importa los paquetes por ruta relativa para no crear una dependencia
circular entre `@yalda/shared` y `@yalda/lang-*`. Fuera de `packages/lang-*` no puede existir
`if (lang === 'ja')`. La única excepción es la normalización de IDs del motor (§5.2), que es un hecho
del historial y no una regla del idioma.

**Espacios entre tokens.** `spaceBetween` decide si se muestra un espacio entre dos tokens
consecutivos. ja no separa palabras. de y ru usan `spaceBetweenWords` (`languagePack.ts`): espacio
entre palabras, ninguno antes de `. , ! ? ; : … ) » “ %` y ninguno después de `( « „` (las mismas
reglas que `tools/tts/piper_espeak.py`). `joinTokens(pack, tokens)` une las superficies con esa
regla. `ReadingText` y la oración de `cloze` la aplican a todo el texto del idioma estudiado.

Ayuda de lectura de cada idioma:
- **ja:** furigana. Se oculta según el dominio de la palabra.
- **ru:** acento tónico. Se oculta según el dominio de la palabra.
- **de:** color del artículo según el género. Se oculta según el dominio de la palabra.

## 5. Motor (`packages/engine`)

### 5.1 Eventos (inmutables; solo se agregan nuevos tipos)

```ts
'lesson-completed'      { lessonId, cards?: cardId[] }         // existente
'card-reviewed'         { cardId, rating }                     // existente
'evaluation-answered'   { chapterId, grammarIds, correct }      // cierre de capítulo
'diagnostic-completed'  { language, knownGrammar: cardId[] }
```

### 5.2 Normalización de IDs antiguos

Los eventos antiguos guardan IDs desnudos. Al **leer**, el motor convierte cualquier ID sin `:` en
`ja:w:<id>`. Los eventos guardados no se reescriben, así que la operación es reversible y FSRS
conserva todo el historial.

### 5.3 Inventario legacy

El build compila el inventario a partir de los archivos archivados en `content/languages/ja/legacy/`
(`tools/content/legacy.ts`) y lo escribe en `generated/content/ja/legacy-inventory.json`. No se versiona
un `inventory.json` aparte: así no puede desincronizarse del archivo.

```ts
{ pilotLessons: { [lessonId]: cardId[] },    // antes content/ja/lessons
  chapters:     { [lessonId]: cardId[] },    // capítulos 1–18 archivados, en el orden del curso v1
  deferred:     { [lessonId]: cardId[] },    // antes pilot-deferred-cards.json
  exposures:    { [lessonId]: { [cardId]: n } } }  // apariciones en la historia (dominio, §5.3 de AGENTS.md)
```

`exposures` no estaba en el contrato inicial, pero hace falta para conservar el puntaje de dominio:
en v1 las apariciones de una palabra en las sesiones completadas sumaban hasta 40 puntos. Solo se
guardan las de palabras con tarjeta. El motor recibe el inventario en `deriveProgress(events, lessons,
{ legacy, knownCards })`. El filtro del mazo es el conjunto de todos los IDs conocidos, en este orden:
capítulos archivados, sesiones del piloto, diferidas, contenido actual y `knownCards` (gramática).

Resolución de `lesson-completed`, con el mismo orden que hoy:
1. Si el evento trae un snapshot no vacío, se usa el snapshot.
2. Si el snapshot está vacío, se usa `deferred`.
3. Si no trae snapshot, se usa `pilotLessons`, luego `chapters` y por último el contenido actual.

El catálogo de palabras legacy es el mismo vocabulario del idioma (`content/languages/ja/vocab/`), que
se compila completo en `language.json`. El build falla si una tarjeta del inventario no está en él.

### 5.4 Tarjetas de gramática

- Se ganan al completar la lección donde se presentan.
- Al repasarlas se muestra un `drill`. Se prefieren los que usan vocabulario ya ganado y, entre ellos,
  los que contienen palabras pendientes de repaso. Así se conectan con el vocabulario.
- La calificación es automática: un acierto cuenta como *Good* y un fallo como *Again*.
- Cada fallo en `evaluation-answered` cuenta como un repaso *Again* de las tarjetas implicadas.
  **Nunca se bloquea el avance.**

### 5.4.1 Tarjetas de formas y modos de práctica

- Se derivan del curso: cada lección completada desbloquea las formas que su `prep.forms` declara
  hoy, aunque el evento `lesson-completed` guarde otra lista. Las palabras y la gramática siguen
  saliendo de esa lista; no se acreditan hacia atrás.
- El repaso muestra un ejemplo que rota con `reps` (`pickFormExample`) y se califica como un drill.
  Cada repaso califica solo su tarjeta.
- `filterByMode(ids, mode)` separa `mixed`, `forms`, `vocab` y `grammar` sin alterar el orden. «Mi
  mazo» usa siempre `mixed`; la sección Flashcards guarda el modo elegido en el dispositivo
  (`settings:practice-mode`).

### 5.5 Diagnóstico y modo lectura

- `diagnostic-completed` siembra cada gramática conocida como repasada con *Easy*.
- Un capítulo está en **modo lectura** cuando introduce gramática y cada punto que presentan sus
  lecciones (`prep.grammar`) se conoce por el diagnóstico o ya está dominado (puntaje de dominio ≥
  `masteryThreshold`, hoy 60). Un capítulo sin gramática nueva queda en modo estudio. En modo lectura
  la preparación se muestra plegada; el vocabulario entra al mazo de forma normal.
- En el diagnóstico, cada punto del temario aporta su primera pregunta de concepto y su primer drill.
  Un punto se da por sabido solo si se aciertan todos sus ítems; una pregunta sin responder cuenta
  como fallo. Los puntos sin ítems nunca se marcan como sabidos.
- API del motor: `answerEvaluation`, `completeDiagnostic`, `lessonCardIds(prep)` (las tarjetas de una
  lección = palabras + gramática; la web lo usa al completar), `pickDrill`, `drillRating`,
  `diagnosticItems`, `scoreDiagnostic`, `chapterMode`. `deriveProgress` agrega `grammar`,
  `knownGrammar` y `evaluationMisses` (puntos fallados en la última evaluación de cada capítulo).
- Una respuesta correcta en la evaluación no modifica la tarjeta: solo los fallos cuentan (§5.4).

## 6. Legacy

- `content/ja/chapters`, `content/ja/lessons`, `content/ja/arcs.json` y
  `pilot-deferred-cards.json` → `content/languages/ja/legacy/`.
- La web ya no los reproduce. Solo se compilan el inventario y el catálogo de palabras.
- Prueba obligatoria: un registro de eventos de la versión actual produce **los mismos estados FSRS**
  antes y después de la migración, salvo el prefijo de los IDs. Está en
  `packages/engine/src/preservation.test.ts` (con el registro y la salida de v1 grabados en
  `packages/engine/src/fixtures/v1-deck.json`) y en `tools/content/legacy.test.ts`, que compila el
  inventario desde los archivos archivados y reproduce el mismo mazo.
- `content:gen` (el generador de guiones del formato v1) se eliminó junto con el compilador v1. Se puede
  recuperar del historial de git si se quiere un generador para el formato v2.

## 7. Web (`apps/web`)

| Archivo | Qué hace |
|---|---|
| `course.ts` | Carga `generated/` con `import.meta.glob`. `availableSelections` (historia × idioma compilados con capítulos), `resolveSelection` y `studyContent`, que arma el curso del mazo con **todas las historias del idioma** (el mazo es del idioma) y `lessonCardIds(prep)` como tarjetas de cada lección |
| `settings.ts` | Guarda la selección en el almacén `metadata` de la base del motor (clave `settings:selection`). El motor aún no tiene API de ajustes; si la agrega, este módulo pasa a usarla |
| `flow.ts` | Lógica pura: pasos del capítulo, tarjetas de la preparación (`prepCards`), reanudación, corrección de ejercicios, bloques de `build`, vista previa de cada lección y puntos por repasar |
| `App.tsx` | Pantallas: camino, mazo, ajustes, reproductor, repaso y diagnóstico |
| `Path.tsx` | Camino de la historia × idioma: nada bloqueado, gramática y palabras nuevas por lección, sello «Hecho» arriba a la derecha de cada lección completada, modo lectura y «Repasa: …» con `evaluationMisses` |
| `ChapterPlayer.tsx`, `Prep.tsx`, `Scene.tsx` | Resumen → (preparación → escena → preguntas) por lección → prosa de cierre → evaluación → resumen. La posición se guarda con `saveBookmark(chapterId, { step })`. La preparación son tarjetas que se pasan una a una (puntos de progreso, atrás y siguiente, deslizar): primero una por palabra nueva (ayuda, audio, significado, `WordNotes`, un ejemplo) y después cada punto gramatical en patrón con explicación, notas, ejemplos y una tarjeta por comprobación de concepto |
| `Exercise.tsx` | `choice`, `cloze` y `build` con respuesta inmediata; con reintento (preguntas de escena y de concepto) o con una sola respuesta que cuenta (evaluación, drills, diagnóstico) |
| `Review.tsx` | Palabras como antes; la gramática muestra `pickDrill` (palabras ganadas y pendientes, `cardWords`, semilla = repasos de la tarjeta) y califica con `drillRating` |
| `Diagnostic.tsx` | `diagnosticItems` por unidad; se puede terminar antes; `scoreDiagnostic` → `completeDiagnostic` |
| `ReadingText.tsx` | Todo texto tokenizado. Busca la palabra de cada token por `lemmaId` y se la pasa a `needsAid` y `render` del paquete. `inline` lo pone dentro de un párrafo y `onWord` reemplaza la ficha al tocar una palabra |
| `Stories.tsx` | Pestaña Historias: leyendas e historias de repaso de la historia × idioma elegidos, con clase, personajes, estado y los filtros Todas, Recomendadas, Por personaje y Leídas. La lógica pura (`legendsAfter`, `shelf`, `lastCompletedChapter`, `featuredCharacters`, `loreKind`) está en `lore.ts` |
| `LorePlayer.tsx`, `StoryReader.tsx`, `StoryPlayerBar.tsx` | Relato de lore: preparación que se puede saltar → lectura en modo cuento → preguntas. La lectura une las oraciones de cada sección en un párrafo, reproduce los audios de sección uno tras otro con un solo `<audio>`, resalta la oración activa (`activeSentence` sobre `timings`), la mantiene visible, salta a una oración tocada y abre burbujas de palabra y de traducción de una oración. La lógica pura (oración activa, anterior, desplazamiento, pulsación larga y posición de la burbuja) está en `lore.ts` |

- Las líneas en el idioma de la interfaz se muestran como texto localizado; las del idioma estudiado,
  con `ReadingText` (ayuda al tocar durante 2,5 s, ficha de la palabra) y su traducción a demanda.
- El audio viene ya resuelto en `line.audio` y `word.audio`; si falta, no hay botón. La prosa de
  cierre todavía no tiene audio.
- Una imagen que falta conserva la proporción y muestra su descripción («Ilustración pendiente»).
- La evaluación registra una respuesta por pregunta; para cada punto cuenta la última, así que
  el resumen recomienda los puntos cuya última respuesta fue un fallo.
- Las pruebas de la lógica pura están en `tools/web/*.test.ts`, y la del mazo legado a través de
  `studyContent` en `tools/content/legacy.test.ts`. `tools/web/smoke.mjs` recorre la versión
  compilada sin conexión.

### 7.1 Sin conexión y actualizaciones

- `pnpm build` termina con `tools/web/offline.mjs`, que escribe `dist/sw.js` con `tools/web/sw.mjs`.
  Cada archivo de `dist` tiene una revisión: los primeros 16 hex del sha256 de sus bytes. El worker
  lleva el manifiesto `{ ruta: revisión }` y guarda cada archivo con la clave `ruta?rev=<revisión>`
  en la caché `yaldalang-<hash de rutas y revisiones>`.
- Al instalarse, copia de las cachés `yaldalang-*` anteriores las entradas con la misma clave y
  descarga el resto con `cache: 'reload'` (8 a la vez). Un archivo que no se obtiene hace fallar la
  instalación, así que nunca se activa una caché a medias. Un archivo con la misma ruta y bytes
  nuevos (una ilustración reemplazada) cambia de revisión y se descarga; el audio sin cambios no.
  La primera actualización desde un worker anterior a este formato lo descarga todo una vez.
- Al activarse borra las demás cachés `yaldalang-*`. Las navegaciones se sirven con `/index.html`.
- El worker nuevo espera hasta que la página le manda `{ type: 'SKIP_WAITING' }`. `pwa.ts` registra
  `/sw.js` con `updateViaCache: 'none'`, busca versiones al volver a la pestaña y cada 30 minutos
  mientras está visible, y `UpdateBanner.tsx` muestra «Hay una versión nueva» arriba (fijo, se puede
  cerrar) cuando hay un worker instalado esperando, también si ya esperaba al abrir la app. Al tocar
  «Actualizar», la página recarga una sola vez en `controllerchange`; sin el toque nunca recarga.
- Ajustes muestra `__APP_VERSION__` (hash corto de git y hora UTC del build), que define `vite.config.ts`.
- Rosemary sirve `sw.js` como un archivo estático más; no hay una regla de cabeceras documentada
  para él, así que su frescura depende de `updateViaCache: 'none'`.

## 8. Audio

`tools/tts/generate.py` lleva un registro `{ja, de, ru}` de adaptadores Piper y nombra las claves con
el idioma (`<story>/<lang>/<lineId>`, `<lang>/word/<slug>`; los helpers `lineAudioKey` y
`wordAudioKey` de `packages/shared/src/ids.ts`). Genera un audio de palabra por cada palabra de
cualquier `prep.vocab` de capítulos y relatos, no solo de las tarjetas, y la lee desde su `reading`.
El adaptador de cada idioma puede añadir lo que muestra su ayuda de lectura: en alemán, los
sustantivos (con `extra.gender`) se sintetizan con su artículo («der Freund», «die Mühle», «das Rad»),
como la pista de género. El nombre del archivo es un hash del texto, la voz y los parámetros, así que
un texto nuevo se regenera solo. Las voces y sus licencias se anotan en `tools/tts/VOICES.md`.

Cada sección de un relato de lore tiene además un audio unido (`<story>/<lang>/<loreId>/s<N>`, helper
`sectionAudioKey`) para leerlo seguido. Se arma con los audios de sus líneas, que se conservan: cada
uno ya trae su silencio inicial (0,15 s) y final (0,45 s), y entre dos oraciones se añaden 0,1 s más.
Si las voces tienen distinta frecuencia de muestreo, se remuestrean a la más alta. El nombre del
archivo es un hash de los nombres de sus líneas, así que solo se regenera si cambia alguna.
`generated/audio/timings.json` guarda, por clave de sección, el inicio y el fin de cada oración en
segundos (`[{ start, end }]`), y conserva las claves de los idiomas que no se regeneran, como el
manifiesto.

## 9. Roadmap

La prioridad vigente está en [el roadmap de aprendizaje](roadmap-anime.md), actualizado tras la
entrevista del 2026-11-29. Los contratos de este documento describen lo ya implementado; los
bloques didácticos y las tarjetas de formas siguientes todavía no forman parte de esos contratos.

| Entrega | Estado | Alcance |
|---|---|---|
| Legacy, contenido por historia/idioma y paquetes ja/de/ru | Implementado | IDs estables, validación, ayudas de lectura y audio por idioma |
| Motor y web de gramática | Implementado | FSRS, drills, diagnóstico, modo lectura y reproductor |
| Tokio 1–18 y fantasía inicial ja/de/ru | Implementado | Tokio recorre las 75 unidades locales N5/N4; esto no acredita un nivel JLPT |
| Bloques de explicación y tablas | Implementado | Preparación y consulta después de responder; compatibilidad con párrafos actuales |
| Modos de práctica en Flashcards | Implementado | Mezclado, formas, vocabulario y gramática sin duplicar progreso; «Mi mazo» sigue mezclado |
| Tarjetas de formas | Implementado | 25 reglas ja (Tokio 1–18) y 3 de (fantasía c01); derivadas del curso |
| Fantasía ja/de y primer relato de lore | Planificado | Nodo especial y mini biblioteca; el ruso queda en pausa |
| Carga diferida | Planificado | Contenido por historia e idioma; sin conexión, lo abierto más lo siguiente |
| Tokio 19–40/50 | Planificado | Integrar relatos y ampliar temario y biblia antes de escribir; nivel final pendiente |

Arte pendiente:
- Tokio: `docs/imagenes-pendientes.md`.
- Fantasía: `docs/stories/fantasy/arte.md`, con el prefijo de prompt y la tabla de imágenes que
  necesita el capítulo 1.
