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
- Tarjeta = ID de la palabra o de la gramática. **El ID de una tarjeta no cambia nunca.**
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
  explanation: localized,                 // la sección de preparación
  notes?: [{ kind: string, text: localized }],  // las define el paquete: ja → casual/formal/anime
  examples: sentence[≥2],
  conceptChecks: choice[≥1],              // «¿por qué は y no が?»: comprueba la comprensión
  drills: drill[≥3],                      // ejercicios para la tarjeta de repaso
}
drill = cloze | build | choice            // cada uno con una oración tokenizada
```

### 3.4 Palabra

```ts
word = { id, surface, reading, meaning: localized, forms?, examples: sentence[1–2], extra?: unknown }
```

`extra` lo valida el esquema del paquete de idioma: kanji en ja, `gender` en de, nada en ru.

### 3.5 Token

`{ surface, reading, lemmaId }`, igual que ahora. `reading` es **la forma con ayuda de lectura**:
kana en ja, la forma con acento tónico en ru (за́мок) y la misma superficie en de. El género del
alemán se toma de `word.extra`.

### 3.6 Historia y capítulo

```ts
story = { id, title: localized, languages: { [lang]: { from: unitId, to: unitId } } }
character = { id, portraits: { [expression]: path }, names: { [lang]: text }, voices: { [lang]: voiceId } }

chapter = {
  id, title: localized, cover: path,
  recap?: line[],                         // «Antes, en…», narrado por el mentor
  lessons: [{
    id, unit: unitId, title: localized,
    prep: { grammar: slug[], vocab: slug[], cards: slug[] },
    scene: { panel?: path, background?: path, lines: line[] },  // novela visual, sin interrupciones
    questions: exercise[1–4],             // al terminar la escena
  }],
  closing: { prose: paragraph[], evaluation: exercise[≥3] },   // cada pregunta declara grammarIds
}
line = sentence + { id, kind: 'dialogue' | 'narration', speaker, expression? }
```

La narración del mentor es `kind: 'narration'` con `speaker` igual al mentor, y aparece en la misma
caja de texto de la escena.

### 3.7 Validaciones del compilador (por historia × idioma)

- **i+1:** se dan por sabidas las unidades anteriores a `from`. Cada lección puede usar la gramática y
  el vocabulario introducidos en lecciones anteriores de la historia o en su propia preparación.
  La prosa de cierre no introduce nada nuevo.
- Cada token coincide con su palabra o con una de sus formas.
- La gramática que se introduce en una lección pertenece a su unidad o a una unidad anterior.
- Las traducciones están completas para los idiomas de interfaz habilitados (hoy solo `es`).
- Hay audio para cada línea.
- La puntuación y los datos extra los define el paquete de idioma.

## 4. Contrato `LanguagePack` (`packages/shared` + `packages/lang-<lang>`)

```ts
interface LanguagePack {
  id: 'ja' | 'de' | 'ru'
  htmlLang: string
  punctuation: RegExp
  wordExtra: ZodType               // valida word.extra
  grammarNoteKinds: string[]       // ja: casual, formal, anime
  readingAid: ReadingAid           // needsAid(token, word?), render(token, word?, visible)
  WordNotes?: Component            // ja: mini-ficha de kanji
}
```

La web y el compilador eligen el paquete en un **registro único** (`packages/shared/src/languages.ts`
o equivalente). Fuera de `packages/lang-*` no puede existir `if (lang === 'ja')`.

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

`content/languages/ja/legacy/inventory.json` reúne en un solo lugar lo que hoy está repartido:

```ts
{ pilotLessons: { [lessonId]: cardId[] },    // antes content/ja/lessons
  chapters:     { [lessonId]: cardId[] },    // capítulos 1–18 archivados
  deferred:     { [lessonId]: cardId[] } }   // antes pilot-deferred-cards.json
```

Resolución de `lesson-completed`, con el mismo orden que hoy:
1. Si el evento trae un snapshot no vacío, se usa el snapshot.
2. Si el snapshot está vacío, se usa `deferred`.
3. Si no trae snapshot, se usa `pilotLessons`, luego `chapters` y por último el contenido actual.

El catálogo de palabras legacy se sigue compilando para que el mazo pueda mostrarlas.

### 5.4 Tarjetas de gramática

- Se ganan al completar la lección donde se presentan.
- Al repasarlas se muestra un `drill`. Se prefieren los que usan vocabulario ya ganado y, entre ellos,
  los que contienen palabras pendientes de repaso. Así se conectan con el vocabulario.
- La calificación es automática: un acierto cuenta como *Good* y un fallo como *Again*.
- Cada fallo en `evaluation-answered` cuenta como un repaso *Again* de las tarjetas implicadas.
  **Nunca se bloquea el avance.**

### 5.5 Diagnóstico y modo lectura

- `diagnostic-completed` siembra cada gramática conocida como repasada con *Easy*.
- Un capítulo está en **modo lectura** si conoce toda su gramática. En ese modo la preparación se
  muestra plegada y las tarjetas de gramática ya están ganadas. El vocabulario entra al mazo de forma
  normal.

## 6. Legacy

- `content/ja/chapters`, `content/ja/lessons`, `content/ja/arcs.json` y
  `pilot-deferred-cards.json` → `content/languages/ja/legacy/`.
- La web ya no los reproduce. Solo se compilan el inventario y el catálogo de palabras.
- Prueba obligatoria: un registro de eventos de la versión actual produce **los mismos estados FSRS**
  antes y después de la migración, salvo el prefijo de los IDs.

## 7. Web (`apps/web`)

- **Selección** de idioma de estudio y de historia (ajustes; por defecto ja + tokyo).
- **Camino** por historia × idioma. Nada se bloquea por dominio; el orden solo es sugerido.
- **Reproductor de capítulo:**
  1. Resumen.
  2. Para cada lección: preparación (gramática, preguntas de concepto, vocabulario), escena (viñeta
     inicial más novela visual línea por línea) y preguntas.
  3. Prosa de cierre y evaluación.
- **Diagnóstico:** una pantalla opcional desde el inicio.
- **Repaso:** las tarjetas de vocabulario se mantienen como están y se agregan las de gramática con
  sus drills.

## 8. Audio

`tools/tts/generate.py` lleva un registro `{ja, de, ru}` de adaptadores Piper y nombra las claves con
el idioma (`<story>/<lang>/<lineId>`, `<lang>/word/<slug>`). Las voces y sus licencias se anotan en
`tools/tts/VOICES.md`.

## 9. Roadmap

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Dirección, biblia de fantasía, guía de historias y dirección de arte | en curso |
| 1 | Legacy + IDs con namespace + inventario + prueba de preservación del mazo | pendiente |
| 2 | Esquemas v2, `LanguagePack`, compilador por historia × idioma, nueva estructura de carpetas | pendiente |
| 3 | Motor: tarjetas de gramática, eventos nuevos, diagnóstico, modo lectura | pendiente |
| 4 | Paquetes `lang-de` y `lang-ru`; adaptadores TTS de/ru | pendiente |
| 5 | Contenido: temario ja (N5 inicial), Tokio cap. 1 remake, fantasía cap. 1 en ja/de/ru, temarios A1 iniciales, diagnósticos | pendiente |
| 6 | Web: selección, reproductor de capítulo, diagnóstico, repaso de gramática | pendiente |
| 7 | Más capítulos de Tokio en formato nuevo; temarios hasta N2 y B2 | futuro |

Arte pendiente:
- Tokio: `docs/imagenes-pendientes.md`.
- Fantasía: `docs/stories/fantasy/arte.md`, con el prefijo de prompt y la tabla de imágenes que
  necesita el capítulo 1.
