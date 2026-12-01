# AGENTS.md

Guía para agentes que trabajan en este repositorio. Léela completa antes de tocar código.
Si una decisión de aquí cambia, actualiza este archivo en el mismo cambio.

> Estado: diseño funcional en curso. Las secciones marcadas **(propuesta)** son valores por defecto
> razonables que aún pueden cambiar; lo demás está decidido.

---

## 1. Qué es el proyecto

App web (mobile-first, instalable como PWA) para aprender japonés. Mezcla dos ideas:

- **De Busuu:** lecciones estructuradas de gramática, lecturas y audios.
- **De Duolingo:** un camino claro, sesiones cortas y rápidas, racha y flashcards divertidas.

**Meta del usuario:** llegar lo más rápido posible a tener suficiente vocabulario y estructuras
para entender episodios sencillos de anime shōnen (referencia: My Hero Academia, Jujutsu Kaisen).

**Público inicial:** gente que ya lee hiragana y katakana.
**Alcance inicial:** estructuras de N5 y N4.
**A futuro:** más idiomas que se estudian (ruso, alemán) y más idiomas de interfaz (inglés).
La arquitectura tiene que soportarlo desde el día uno (ver §6 y §7).

---

## 2. Principios pedagógicos (decididos)

### 2.0 Propuesta pedagógica (decidida el 2026-12-01)

> «Enseñar idiomas siguiendo el orden de la gramática estándar de libros o cursos reconocidos a
> través de input comprensible, aspirando a que el usuario logre entender las 1000 palabras más
> comunes del idioma (shōnen para japonés), con pequeños añadidos de vocabulario para enriquecer
> la historia.»

Todo cambio de contenido o de producto se juzga contra esta frase. Cómo se comprueba cada parte:

| Parte | Criterio comprobable |
|---|---|
| Orden de la gramática de un curso reconocido | Cada idioma sigue el orden de un curso de referencia citado en su `syllabus.json` (ja: Minna no Nihongo). Si la paridad de una historia entre idiomas obliga a reordenar la gramática de uno de ellos, se consulta al usuario. |
| Input comprensible | El validador garantiza i+1 en todo lo que se lee y se escucha. Las palabras útiles reaparecen después de su lección: lo mide `tools/corpus` o un script equivalente y el informe de cada entrega lo reporta. |
| Las 1000 palabras más comunes | Cada idioma tiene una lista de frecuencia de referencia (ja: el corpus shōnen de §8.1). Se reporta cuántas de las 1000 primeras cubre el vocabulario enseñado y qué porcentaje de los tokens del corpus cubre. |
| Pequeños añadidos para la historia | Las palabras que no están en la lista de frecuencia son minoría en cada capítulo y se reportan. Las de escena pueden quedar solo en las flashcards. |
| Meta de fantasía (2026-12-01) | Al terminar fantasía se cubren al menos 800 palabras de la lista objetivo de cada idioma. Cada capítulo introduce unas 15–20 palabras nuevas de la lista objetivo, más de 0 a 5 palabras libres solo cuando la historia las exige. Cada palabra útil reaparece al menos 2 veces en los ~5 capítulos siguientes. |

1. **El vocabulario y los kanji son el centro.** Toda la gramática se practica con vocabulario
   útil para el objetivo (anime shōnen).
2. **Secuencia gramatical guiada por Minna no Nihongo.** Las lecciones 1–25 de MnN ≈ N5 y las
   26–50 ≈ N4, y se usan como guía del orden. **No** se copian sus personajes, escenarios ni
   textos: la app tiene **personajes, mundo y vocabulario propios, en clave shōnen**.
3. **La forma casual es la base y la formal es complemento.** Cada estructura se enseña primero
   en forma casual (食べる, 食べない, 食べた…) y luego en su equivalente formal (食べます…).
   Se incluyen cápsulas de "japonés de anime" para *reconocer* (俺, お前, 〜ぞ, 〜ぜ, てめえ…),
   no para producir.
4. **Kanji desde el principio, con furigana adaptativo.** El texto siempre va en kanji. El furigana
   solo aparece sobre las palabras que el usuario todavía no domina, y desaparece conforme las
   aprende (ver §5.3).
5. **El kanji se enseña a través del vocabulario.** No hay listas sueltas de lecturas on/kun. Cada
   palabra de vocabulario tiene una **mini-ficha de kanji** (significado, lecturas relevantes y
   partes/mnemotecnia) que se abre al tocar el kanji. No es una tarjeta obligatoria.
6. **i+1 estricto en los ejemplos.** Las oraciones de ejemplo y los ejercicios solo usan vocabulario
   y gramática ya vistos, más lo nuevo de la lección en curso. Esto se valida automáticamente en el
   build del contenido (§8.2).
7. **El corpus decide las prioridades.** El vocabulario se ordena según su frecuencia en los
   diálogos de referencia (§8.1). El corpus solo se usa por dentro: **no** hay un medidor de
   cobertura en la interfaz.

---

## 3. Experiencia de usuario

### 3.1 Estética
- **Pantallas de navegación y selección** (inicio, camino, menús, selección de lección, fin de
  sesión): con identidad juguetona, **estilo manga**.
- **Ejercicios y flashcards:** **limpios** y sin distracciones.
- La sensación general tiene que ser de **velocidad**: sin pantallas de carga entre ejercicios,
  interacciones de un toque y respuesta instantánea a cada intento.
- **Referencia visual:** `docs/design/README.md` (tokens y reglas) y `docs/design/mockups/`.

### 3.2 Pantalla principal
- **Camino (roadmap) dividido en arcos/unidades.** A diferencia de Duolingo, cada nodo muestra
  **claramente qué se va a aprender**: título del concepto gramatical, palabras nuevas (con vista
  previa) y si es un nodo de repaso.
- **Repasos pendientes** de flashcards, accesibles desde arriba. El mazo es del idioma: junta las
  tarjetas de todas sus historias.
- **Racha** diaria.
- Sin medidor de cobertura de anime y sin sistema de "vidas" (no se castiga equivocarse).

### 3.3 Capítulos
El formato está en `docs/direccion-remake.md` §4 y §7; la web lo implementa así:

- **Selección:** en Ajustes se elige el idioma que se estudia y la historia (solo las combinaciones
  compiladas). Por defecto, japonés + Tokio. La elección se guarda en el dispositivo.
- **Camino:** los capítulos de la historia en el orden sugerido. **Nada se bloquea.** Cada lección
  muestra su gramática y una vista previa de sus palabras nuevas. Un capítulo en modo lectura lleva
  su etiqueta, y uno con fallos en la evaluación recomienda «Repasa: …». Una lección completada
  lleva un pequeño sello «Hecho» arriba a la derecha de su tarjeta (su nodo conserva el número).
- **Reproductor:** «Antes, en…» → por lección, preparación en tarjetas que se pasan una a una, como
  en Busuu (puntos de progreso, atrás y siguiente, deslizar): primero una tarjeta por palabra nueva
  (ayuda de lectura, audio, significado, mini-ficha y un ejemplo) y después la gramática, partida en
  patrón, bloques breves de explicación (párrafos, listas y tablas), notas, ejemplos y una tarjeta por pregunta de concepto con reintento → escena (viñeta grande
  y luego novela visual: fondo, retrato de quien habla y una caja de texto que avanza con un toque,
  con audio por línea) → preguntas con reintento. Completar las preguntas guarda la lección y
  suma sus palabras y su gramática al mazo. Cierra la prosa larga y una evaluación: cada respuesta
  se registra, un fallo nunca bloquea y el resumen dice qué gramática repasar.
- **Relatos de lore:** hay dos clases (`kind`): **leyendas** (`legend`, por defecto) e **historias de
  repaso** (`story`), que reciclan palabras ya vistas (casi ninguna nueva). Una leyenda aparece como
  nodo «Leyenda» en el camino después del capítulo que recomienda; una historia de repaso no aparece en
  el camino. La pestaña **«Historias»** de la barra inferior (junto a Camino, Flashcards y Ajustes)
  lista ambas para la historia e idioma elegidos: título, clase («Leyenda» o «Historia»), personajes
  que aparecen (`featuring`, con su retrato), «Leída» o «Recomendada después del cap. N». Filtros:
  «Todas», «Recomendadas» (sin leer y con `after` ≤ último capítulo completado, en orden), «Por
  personaje» y «Leídas». Nada se bloquea. El camino enseña sobre todo gramática, las historias sirven de
  repaso y vocabulario, y las flashcards de repasos rápidos. El lector empieza con la preparación de palabras, que se puede saltar («Saltar a la
  lectura»). La lectura es en **modo cuento**: cada sección fluye como un párrafo continuo, con su
  viñeta entre secciones y sin botones de audio por línea. Un reproductor fijo abajo (anterior,
  reproducir/pausa y velocidad 0,8×/1×) lee el relato seguido, resalta la oración que suena y desplaza
  la página con suavidad (sin animación si se pide menos movimiento). Tocar fuera de las palabras de una
  oración la reproduce desde ahí. Tocar una palabra abre una burbuja con lectura, significado, audio,
  «Ver ficha» y «Escuchar desde aquí». Mantener presionada una oración (o abrir su menú contextual)
  muestra solo su traducción; no hay traducción completa. Al final van las preguntas con reintento;
  completarlas suma sus palabras al mazo.
- En **modo lectura** la preparación aparece plegada y se puede saltar.
- El capítulo guarda la posición y se retoma donde se dejó; tocar una lección del camino empieza
  en esa lección.
- **Diagnóstico** (opcional, desde el camino o Ajustes): preguntas de gramática por unidad del
  temario; se puede terminar en cualquier momento y lo no respondido cuenta como no sabido.

### 3.4 Tipos de ejercicio (MVP, propuesta)
- Elegir el significado (ja → es)
- Elegir la lectura de una palabra en kanji
- Escuchar y elegir (audio → significado u oración)
- Completar la partícula o la conjugación
- Armar la oración con bloques (es → ja)
- Emparejar (palabra ↔ significado)

### 3.5 Flashcards
- El algoritmo de repaso es **FSRS** (propuesta: librería `ts-fsrs`).
- Solo contienen lo que el usuario ya vio en lecciones.
- Cada tarjeta de vocabulario incluye **1–2 oraciones de ejemplo construidas solo con lo ya
  estudiado** y la mini-ficha de kanji.
- Los ejercicios de completar y ordenar muestran la traducción de la oración bajo el enunciado.
- Las tarjetas de gramática muestran un ejercicio (`drill`) con palabras ya ganadas y se califican
  solas: acierto = *Bien*, fallo = *Otra vez*. Tras responder, se puede desplegar la explicación
  y sus tablas; consultarlas no registra otro repaso.
- Variantes de tarjeta (propuesta): reconocimiento (ja → es), lectura (kanji → kana) y
  audio → significado. La producción (es → ja) queda para después del MVP.
- Tienen que sentirse ágiles y divertidas: microanimaciones, combos por aciertos seguidos y sesiones cortas.
- «Mi mazo» repasa todo mezclado. La sección Flashcards permite elegir el modo: mezclado, formas,
  vocabulario o ejercicios de gramática (ver el roadmap, §5).
- Las tarjetas de formas (`<lang>:f:<slug>`) son una por regla más una por irregular importante, con
  1–3 ejemplos que rotan. Se practican eligiendo la forma en una oración con hueco y entran al mazo
  con la lección que las enseña.

---

## 4. Stack (decidido salvo lo marcado)

| Capa | Tecnología |
|---|---|
| Lenguaje | TypeScript en todo el stack de la app |
| Monorepo | pnpm workspaces **(propuesta)** |
| Frontend | React + Vite, PWA **(Vite propuesta)** |
| Almacenamiento local | IndexedDB (propuesta: Dexie) |
| API | Hono |
| Base de datos | SQLite con `node:sqlite` de Node 26, sin ORM (un archivo en `/data` del contenedor) |
| Auth | Propia y mínima: **username + password** con scrypt (`node:crypto`) y cookie de sesión; correo opcional más adelante |
| Validación / tipos compartidos | Zod |
| Tests | Vitest **(propuesta)** |
| Herramientas de contenido | Python (tokenización japonesa, pipeline de TTS) **(propuesta)** |
| TTS | Piper (familia), detrás de un adaptador por idioma (§9) |
| Desarrollo | `pnpm dev:api` (Node directo) y una imagen Docker para Rosemary |

El backend tiene que ser **pequeño**. No hay que invertir en él más allá de lo descrito en §7.

**Cambio (2026-11-30):** SQLite y auth propia en lugar de PostgreSQL, Drizzle y Better Auth. La API
corre en un solo contenedor de Rosemary con un volumen persistente y tiene pocos usuarios; un archivo
SQLite y unas tablas propias bastan, sin otro servicio ni dependencias nativas.

---

## 5. Arquitectura del cliente

### 5.1 Local-first
- Todo funciona en el dispositivo y sin conexión: lecciones, ejercicios y flashcards. Con la carga
  diferida (planificada), lo garantizado sin conexión es lo ya abierto más lo siguiente del camino,
  además del mazo.
- El progreso se guarda en IndexedDB y se sincroniza con la API cuando hay red.
- El contenido (lecciones, vocabulario, audio) son **archivos estáticos** generados en el build.
  No pasan por la API.
- Actualizaciones: la versión nueva se instala en segundo plano y la app muestra «Hay una versión
  nueva» con «Actualizar»; nunca recarga sola. Solo se descargan los archivos cuyo contenido cambió
  (detalle en `docs/arquitectura-remake.md` §7.1). Ajustes muestra la versión instalada.

### 5.2 Historial de repasos como eventos
- Cada repaso, lección completada o cambio relevante es un **evento inmutable** con un UUID
  generado en el cliente (ej. `{id, cardId, rating, reviewedAt, deviceId}`).
- El estado de cada tarjeta (FSRS) y la racha se **recalculan** a partir de los eventos.
- Sincronizar = subir los eventos locales que faltan y bajar los ajenos desde un cursor. Como los
  eventos solo se agregan, no hay conflictos, y la operación es idempotente por `id`.
- Ventaja extra: si se cambia o reajusta el algoritmo de repaso, el historial se puede reprocesar.

### 5.3 Ayudas de lectura adaptativas (generalización del furigana)
El motor maneja el concepto genérico de **ayuda de lectura**: una ayuda visual sobre una palabra
que se muestra mientras el usuario no la domina y se oculta cuando sí.

- El motor decide *cuándo* mostrarla según el **puntaje de dominio** (0–100) de la palabra:
  hasta 60 puntos por la estabilidad FSRS de su tarjeta (completos a los `masteryStabilityDays`,
  por ahora 7 días) y hasta 40 por sus apariciones en la historia de sesiones completadas
  (completos a las 8 apariciones). La ayuda se oculta desde 60 puntos, así que las apariciones
  solas nunca bastan: hace falta haber recordado la tarjeta. El usuario puede tocar una palabra
  para ver la ayuda durante 2,5 s.
- Las flashcards no muestran la ayuda ni reproducen el audio hasta revelar la respuesta.
- «Practicar más» ofrece rondas de 10 tarjetas aunque no haya repasos pendientes: primero las de
  menor puntaje y al final las ya repasadas ese día, para que las rondas roten por el mazo.
- Las palabras sin tarjeta (palabras de función, nombres propios) nunca se dominan, así que
  conservan su ayuda. El paquete de idioma decide qué tokens llevan ayuda y recibe la palabra del
  token: en ja y ru, un token cuya superficie es igual a su lectura no lleva ayuda; en de, un
  sustantivo la lleva aunque se lea como se escribe.
- El motor define la interfaz `ReadingAid` (`needsAid` y `render`) y el paquete de idioma la
  implementa. En la web, todo texto tokenizado pasa por un solo componente (`ReadingText`).
- El paquete también decide si hay espacio entre dos tokens al mostrarlos (`spaceBetween`): ja
  nunca; de y ru entre palabras, con la puntuación pegada.
- Cada idioma define *qué* es la ayuda:
  - **ja:** furigana
  - **ru:** marca de acento tónico (за́мок / замо́к)
  - **de:** pista de género (der/die/das) por color o etiqueta

Para que esto sea posible, el contenido guarda las oraciones **tokenizadas**: cada token tiene su
superficie, su lectura y un `lemmaId` que apunta a la entrada de vocabulario (ver §8.2).

---

## 6. Multi-idioma: motor + paquetes de idioma

Separación estricta:

- **Motor (`packages/engine`):** SRS, reproductor de lecciones, tipos de ejercicio genéricos,
  progreso, camino, racha, ayudas de lectura, sincronización. **No conoce ningún idioma concreto.**
- **Idioma (`content/languages/<lang>/` + `packages/lang-<lang>/`):** temario, gramática,
  vocabulario y datos propios (kanji en ja), y un módulo `LanguagePack` con lo específico del idioma:
  cómo se renderiza la ayuda de lectura, la mini-ficha (kanji en ja), la puntuación, el gancho que
  enriquece las palabras al compilar y, más adelante, ejercicios exclusivos (ej. teclado de kana).
  Los paquetes se registran en `packages/shared/src/languages.ts`.
- **Historia (`content/stories/<story>/`):** personajes (nombre y voz por idioma) y capítulos por
  idioma. Contrato completo en `docs/arquitectura-remake.md`.

Regla: si un cambio en el motor necesita un `if (lang === 'ja')`, está en el lugar equivocado. Va
detrás de una interfaz que implementa el paquete de idioma.

**Idioma que se estudia ≠ idioma de la interfaz.** Son dos ejes independientes.

### 6.1 Internacionalización de la interfaz (obligatoria por tipos)
- Por ahora solo se usa **español** (`es`), pero el código tiene que estar listo para agregar `en`.
- `es` es la fuente de verdad de las claves. Cualquier otro idioma se declara con el tipo derivado
  de `es` (ej. `const en: Messages = {...}` o `satisfies Messages`), de modo que **una clave
  faltante rompe el typecheck y el build**.
- **Cero strings literales visibles al usuario en los componentes.** Configurar una regla de lint
  que lo prohíba.
- Las explicaciones de gramática y las traducciones dentro del contenido también se localizan
  (`{ es: "..." }`). El validador de contenido falla si un idioma de interfaz habilitado no tiene
  traducción.

---

## 7. Backend (mínimo)

Responsabilidades, y nada más por ahora:
1. Registro e inicio de sesión (username + password, sesión con cookie).
2. Sincronizar eventos: `POST /sync` sube eventos y devuelve los nuevos desde un cursor.
3. Ajustes del usuario (`GET/PUT /settings`).

Implementado en `apps/api` (Hono sobre Node 26, SQLite con `node:sqlite`). Endpoints:
`POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /sync` y
`GET /health`. El contrato vive en `packages/shared/src/sync.ts`. Tablas (migraciones por
`PRAGMA user_version` en `apps/api/src/db.ts`):
- `user` — `id`, `username` único, `password_hash` (`scrypt$N$r$p$sal$hash`, sal de 16 bytes).
- `session` — `token_hash` (SHA-256 del token de 32 bytes), `user_id`, `expires_at` (180 días,
  se extiende al usarse).
- `event` — `server_seq` autoincremental (el cursor de sync), `id` único (UUID del cliente),
  `user_id`, `type`, `payload` (JSON), `occurred_at`, `device_id`. Un `id` existente nunca se
  sobrescribe, sea de la misma cuenta o de otra.
- `user_settings` — pendiente, junto con `GET/PUT /settings`.

La racha y el estado de las tarjetas se derivan de los eventos; no se guardan como estado aparte
salvo como caché.

**Preparado para hacerse comercial, sin implementarlo:** la API no guarda estado salvo su archivo
SQLite (migrable a Postgres si hiciera falta) y la monetización entraría después como una tabla de suscripciones. No metas lógica de
pagos ni planes en el MVP.

---

## 8. Contenido y pipelines

### 8.1 Corpus de referencia (NO forma parte del repo)
- En `references/` hay diálogos de referencia en PDF: 5 episodios de My Hero Academia,
  4 episodios de Jujutsu Kaisen (falta el tercero de los cinco previstos) y la película Jujutsu Kaisen 0.
- **`references/` tiene que estar en `.gitignore`.** Nunca se commitea, nunca se copia al build y
  nunca se muestra en la app.
- Uso: un script en `tools/corpus/` extrae el texto, lo tokeniza (propuesta: SudachiPy o fugashi +
  UniDic), lo lleva a la forma de diccionario y genera **listas de frecuencia** de vocabulario y
  patrones gramaticales. Solo se commitean esas estadísticas derivadas (lema + conteo), nunca
  líneas de diálogo.
- **El contenido de la app es 100% original.** No copies ni parafrasees de cerca diálogos del
  corpus en lecciones o ejemplos.

### 8.2 Formato del contenido
- El contenido versionado vive en `content/languages/<lang>/` (`language.json`, `syllabus.json`,
  `grammar/`, `vocab/` y datos del paquete como `kanji/`) y en `content/stories/<story>/`
  (`story.json`, `characters.json` y `<lang>/chapters/<NN>.json`). Formato en
  `docs/arquitectura-remake.md` §2–§3.
- Los capítulos 1–18 del piloto están archivados en `content/languages/ja/legacy/` y la app ya no los
  reproduce. El build solo extrae de ellos el inventario de tarjetas que conservan los usuarios.
- Los IDs de tarjeta llevan prefijo (`ja:w:<slug>`, `ja:g:<slug>`) y no cambian nunca. En los archivos
  de contenido se escriben los slugs sin prefijo.
- Los nombres propios (personajes, reinos, lugares) se marcan con `kind: "name"` en el vocabulario.
  No son vocabulario: nunca van en `prep.vocab` ni como tarjeta, y sus tokens no necesitan introducción.
- Las oraciones se guardan tokenizadas (superficie, lectura y `lemmaId` por token), para no
  depender de un tokenizador en tiempo de ejecución.
- `tools/content/` compila el contenido a JSON estático para la app y **valida**:
  - el esquema (Zod);
  - **i+1** por historia × idioma: cada token de una oración ya fue introducido en una lección
    anterior de la historia, en la preparación actual o en una unidad del temario anterior al tramo
    de la historia, y lo mismo con cada punto gramatical;
  - que cada palabra de vocabulario tenga 1–2 ejemplos que cumplan i+1;
  - que estén todas las traducciones de los idiomas de interfaz habilitados;
  - que exista el audio de cada línea que lo requiere.
- Cualquier error de validación rompe el build.

### 8.3 Plan de lecciones
- Cada lección mapea a uno o más puntos gramaticales de MnN, en un orden ajustado para que la forma
  casual vaya primero.
- El vocabulario de cada lección se elige combinando la frecuencia del corpus (§8.1) con lo que la
  gramática de esa lección necesita.

---

## 9. Audio (TTS local)

- Los audios se **pregeneran** en un pipeline (`tools/tts/`), no en tiempo de ejecución.
- Cada archivo se nombra con un **hash de (texto + voz + parámetros)**, así que solo se regenera
  lo que cambió.
- Cada personaje tiene una voz fija por idioma (mapeo en `content/stories/<story>/characters.json`).
- El TTS va detrás de un **adaptador elegido por perfil de voz**, nunca amarrado a un modelo concreto. Piper sigue siendo el valor por defecto de cada idioma.
- **Ojo con Piper y japonés:** el Piper original (rhasspy/piper, ya archivado) no trae voces en
  japonés. Opciones dentro de la familia Piper:
  - **ja:** `piper-plus` (fork con licencia MIT y soporte de japonés vía OpenJTalk).
  - **ru / de:** Piper original o `piper1-gpl` (GPL-3.0); ambos tienen voces en ruso y alemán.
- Registra en `tools/tts/VOICES.md` el modelo, la voz y la **licencia** de cada voz que se use.
  Prioridad: que se entienda bien y que la voz se pueda usar en una app gratuita. Se admiten
  licencias no comerciales; no, las que impidan distribuir la app gratis. `VOICES.md` debe indicar en
  cada voz si sirve para una app gratuita y si permite uso comercial. Fantasía en alemán y japonés usa el reparto aprobado de ElevenLabs v4, con direcciones por
  intervención y japonés en kana (`content/stories/fantasy/tts.json`). Las palabras y flashcards
  compartidas de esos idiomas usan Johannes y Koichi Takase, voces masculinas neutras. Tokio conserva
  sus voces de personaje y ruso sigue con Piper. La caché WAV se versiona; la descarga es explícita. Una publicación
  comercial exige sustituir antes las voces que no lo permitan.
- El audio generado va a `generated/` (en `.gitignore`) y se regenera con un comando.
  Ver la decisión pendiente en §12 sobre si se versiona.

---

## 10. Estructura del repo (propuesta)

```
.
├── AGENTS.md
├── apps/
│   ├── web/              # React PWA
│   └── api/              # Hono + SQLite (node:sqlite) + auth propia
├── packages/
│   ├── engine/           # motor agnóstico de idioma (SRS, lecciones, sync, ayudas de lectura)
│   ├── shared/           # esquemas Zod y tipos compartidos web/api
│   ├── i18n/             # mensajes de interfaz (es como fuente de verdad)
│   └── lang-ja/          # LanguagePack de japonés (furigana, mini-ficha de kanji, puntuación)
├── content/
│   ├── languages/ja/     # temario, gramática, vocab, kanji y legacy/ (piloto archivado)
│   └── stories/tokyo/    # story.json, characters.json, ja/chapters/
├── tools/
│   ├── corpus/           # análisis de frecuencia sobre references/
│   ├── content/          # compilación + validación del contenido
│   └── tts/              # pipeline de audio
├── references/           # .gitignore — PDFs del corpus, solo locales
└── generated/            # .gitignore — audio y JSON compilados
```

`.gitignore` debe incluir como mínimo: `references/`, `generated/`, `node_modules/`, `.env*`,
caches de Python y de build.

---

## 11. Reglas de trabajo para el agente

- **Typecheck, lint, tests y validación de contenido pasan antes de dar algo por terminado.**
- Haz cambios pequeños y enfocados, cada uno con su propósito claro.
- No pongas strings de interfaz en los componentes: todo pasa por `packages/i18n`.
- No metas lógica específica de un idioma en `packages/engine`.
- Ningún archivo de `references/` sale de esa carpeta, y ninguna línea de diálogo del corpus
  aparece en el repo.
- Nada de secretos en el repo; usa `.env` (ignorado) con un `.env.example` versionado.
- Si una decisión de este documento resulta inviable, no la rodees en silencio: documenta el
  problema y propone la alternativa aquí.
- Comandos de desarrollo: documéntalos aquí en cuanto existan (instalar, levantar en dev, tests,
  compilar contenido, generar audio).

---

### Comandos disponibles
- Instalar con `pnpm install --frozen-lockfile`. El entorno verificado usa Node 26 y pnpm 12.
- En un checkout nuevo, preparar Piper Plus en `~/.local/share/piper-plus` como se indica en `tools/tts/VOICES.md` y ejecutar `pnpm audio` (sin variables de entorno) antes de compilar contenido.
- `pnpm audio:elevenlabs --dry-run` lista los clips ElevenLabs pendientes y sus caracteres; `pnpm audio:elevenlabs` los descarga explícitamente con `ELEVEN_LABS_API` (entorno o `.env` local opcional). La descarga requiere `ffmpeg` para los diálogos rápidos ajustados a 0.9× (capítulos 1–5) y 0.95× (6–10), conservando el tono; las voces calmadas y palabras van a ritmo natural. La caché en `tools/tts/cache/elevenlabs/` se versiona. `pnpm audio` usa esa caché sin red; el despliegue nunca llama a la API de ElevenLabs.
- `pnpm dev` inicia la web. `pnpm content` valida y compila el contenido en `generated/` (rutas en `docs/arquitectura-remake.md` §3.8). Falla si falta audio; mientras se escribe contenido nuevo se puede ejecutar a mano con `--allow-missing-audio` antes de `pnpm audio`. `pnpm test` compila el contenido antes de las pruebas, porque algunas leen `generated/`. `pnpm check` ejecuta lint, pruebas, typecheck y build.
- Las pruebas de la lógica pura de la web viven en `tools/web/*.test.ts` (Vitest busca en `packages/`, `tools/` y `apps/api/`).
- Para probar sin conexión, ejecutar `pnpm build`, iniciar `pnpm preview` y correr `pnpm test:offline` desde otra terminal. El service worker se instala al abrir la versión compilada. El recorrido completa el capítulo 1 de Tokio, revisa el mazo, repasa una tarjeta de gramática, practica un modo de Flashcards, abre la historia de fantasía y lee una leyenda desde la biblioteca. Con otro puerto, `PREVIEW_URL=http://localhost:<puerto>`; con `SHOTS=<carpeta>` guarda capturas.
- El análisis de frecuencias se reproduce con las instrucciones de `tools/corpus/README.md`.
- `pnpm vocab:coverage --lang ja|de [--story <historia>]` mide el vocabulario enseñado contra la lista objetivo (`tools/corpus/targets/`) y el reciclaje; `pnpm vocab:plan --lang ja|de --story <historia> --after <cap>` propone las siguientes palabras y `--check <cap>` comprueba la cuota de §2.0. Necesitan `tools/corpus/requirements.txt` instalado en `.venv`; las pruebas se ejecutan con `.venv/bin/python -m unittest discover -s tools/corpus -p 'test_*.py'`.
- `pnpm dev:api` inicia la API en `http://localhost:8080` con una base en `generated/api/dev.sqlite`, cookies sin `Secure` y CORS para `http://localhost:5173`. Sus pruebas viven en `apps/api/test/` y usan un SQLite temporal por prueba. Variables en `.env.example`.
- La PWA se publica como sitio estático con Rosemary en `lang.yaldapika.com` y la API como proyecto Docker `lang-api`. Ver [despliegue](docs/deploy.md).

## 12. Decisiones pendientes

- Examen diagnóstico futuro para recomendar por dónde empezar. Quedan por definir las habilidades evaluadas, la puntuación y cómo se refleja el resultado en el camino y en el mazo.
- Clases configurables por profesores y consulta del avance de su alumnado en una fase posterior. El progreso pertenece al alumno. Quedan por definir los permisos y el alcance temporal de la consulta.
- Ren y Sui protagonizan el piloto. Sus retratos evocan el anime de los noventa con facciones delicadas, expresiones introspectivas, trazo fino y sombras planas. Los perfiles vocales son provisionales.
- Tipografías y componentes concretos (la dirección visual ya está decidida, ver §12.1).
- Validar el ritmo de los dos primeros capítulos de manga con alumnos y comprobar los hitos de
  comprensión de anime a medida que se produzcan los siguientes.
- Alcance exacto del MVP. Propuesta: el equivalente a MnN 1–10 completo de punta a punta
  (lecciones, flashcards, audio y sync) antes de producir más contenido.
- Pesos y umbral del puntaje de dominio para ocultar las ayudas de lectura (provisional: 60/40, umbral 60, ver §5.3).
- Voces concretas de Piper por personaje y su licencia.
- Si el audio generado se versiona, se guarda en almacenamiento de objetos o se regenera en CI.
- Si es comercial o no (por ahora: MVP, pero sin decisiones que lo impidan).

### 12.1 Decididas (2026-11-21)

- **Nombre:** YaldaLang.
- **Mundo y tono:** cazadores urbanos en un Tokio moderno, con criaturas ocultas y un equipo
  pequeño que las caza. Tono algo oscuro (estilo JJK) que mezcla la vida diaria con misiones.
  Biblia del mundo, sistema del farol e historia de N5 en `docs/world.md`; ilustraciones en
  `docs/design/assets.md`.
- **Dirección visual de la navegación: manga nocturno.** Base de tinta con tramas, viñetas y líneas
  cinéticas sobre un azul tinta oscuro (no negro puro). Colores de ciudad apagados (ámbar de farola,
  rojo de linterna, verde de semáforo) y neón cian/magenta muy sutil, reservado para elementos
  activos (nodo actual, racha). Medio oscuro, pero animado. Los ejercicios y flashcards siguen
  limpios (§3.1). Tokens y mockups en `docs/design/`.

### 12.2 Decididas (2026-11-29): prioridad didáctica y expansión

- El [roadmap vigente](docs/roadmap-anime.md) es la referencia de prioridades. Tokio se amplía
  a unos **40–50 capítulos totales**, con más gramática y vocabulario. Los capítulos 1–18 cierran
  un arco; el inventario y reparto de la ampliación siguen pendientes. El primer relato de lore
  se adelanta en fantasía (ver la segunda ronda, abajo).
- La primera entrega es soporte de explicaciones didácticas con tablas en preparación y al
  consultar la respuesta de las tarjetas de gramática. Las tablas no adelantan contenido de
  unidades posteriores ni revelan la respuesta antes del drill. Implementado: bloques tipados
  compartidos, 21 puntos de fantasía en ja/de/ru y los 75 puntos de Tokio 1–18.
- En las fichas de Tokio se priorizan ejemplos: una idea clave, notas cortas y una tabla de
  contraste, con 4–5 ejemplos distintos por punto entre tabla y ejemplos. Evitar repetir teoría
  en párrafo, lista y notas; las tablas también respetan i+1 en fantasía.
- El roadmap separa vocabulario, gramática y formas (conjugaciones/declinaciones). Los modos de
  práctica y las tarjetas de formas están implementados (contratos en `docs/arquitectura-remake.md`
  §3.3 y §5.4.1). Las reglas de inflexión se escriben como contenido de cada idioma.
- Primer hito léxico: completar los pendientes de la lista editorial de 314 lemas; después
  avanzar hacia los 1.000 más frecuentes del corpus. Los conteos y presupuestos se actualizan
  sobre el contenido del remake; no se heredan sus porcentajes del piloto legacy.
- **Segunda ronda (2026-11-29):** modos de práctica en Flashcards → fantasía en ja y de → primer
  relato de lore (la leyenda de Iliá, adelantado a la ampliación de Tokio) → carga diferida sin
  servidor. El ruso queda en pausa con su capítulo 1. Detalle en el roadmap, §1.1.
- Meta de planificación para Tokio a 50 capítulos: aproximadamente 600–700 lemas y 100–130
  puntos gramaticales del inventario local, reforzando huecos de N5/N4 e introduciendo un tramo
  amplio de N3. Requiere auditar y repartir el temario; no equivale a un nivel JLPT acreditado.
