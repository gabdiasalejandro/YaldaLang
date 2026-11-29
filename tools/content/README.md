# tools/content

`build.ts` (`pnpm content`) descubre los idiomas (`content/languages/*`) y las historias
(`content/stories/*`), valida cada historia × idioma y escribe el JSON estático de `generated/`.
El contrato completo está en `docs/arquitectura-remake.md` §3.

| Archivo | Función |
|---|---|
| `compile.ts` | `compileLanguage` (esquemas, temario, notas de gramática, enriquecimiento de palabras con el paquete de idioma) y `compileStory` (reglas i+1 de §3.7) |
| `legacy.ts` | inventario de tarjetas del piloto archivado en `content/languages/<lang>/legacy/` |
| `images.ts` | estado de cada ilustración referida: presente, pendiente o retrato vacío |

## Salidas

- `generated/content/<lang>/language.json`: idioma, temario, gramática y todas las palabras.
- `generated/content/<lang>/legacy-inventory.json`: inventario legacy, si existe la carpeta `legacy/`.
- `generated/stories/index.json` y `generated/stories/<story>/<lang>/chapters.json`.

## Reglas principales

- Se dan por sabidas las unidades del temario anteriores a `from` de la historia.
- Cada lección introduce en su preparación la gramática y el vocabulario nuevos. La gramática debe
  pertenecer a la unidad de la lección o a una anterior, y debe tener preguntas de concepto y al menos
  tres drills.
- Los ejemplos de cada palabra y de cada punto introducido, incluidas las celdas `example` de
  `explanationBlocks`, las líneas de la escena, las preguntas, la
  prosa de cierre y la evaluación solo usan lo ya introducido.
- Los nombres propios (`kind: "name"`) no se introducen ni son tarjetas: sus tokens quedan exentos de
  i+1, pero deben coincidir con su entrada. Ponerlos en `prep.vocab`, `prep.cards` o en el
  vocabulario del temario es un error.
- La narración del mentor puede ir en el idioma de la interfaz (`text: { es }`): no se tokeniza ni
  necesita audio.
- La puntuación la define el paquete de idioma (ja: `、。！？` con `lemmaId: "punct"`).
- Los IDs de capítulo y lección siguen el nombre del archivo: `01.json` → `<story>-<lang>-c01`,
  lecciones `…-l1`, `…-l2`.

## Audio

Cada línea en el idioma que se estudia necesita la clave `<story>/<lang>/<lineId>` del manifiesto
(`generated/audio/manifest.json`), y cada tarjeta `<lang>/word/<slug>` (o la clave antigua
`word-<slug>`). Con `--allow-missing-audio` la falta de audio es un aviso; se usa a mano mientras se
escribe contenido nuevo, antes de `pnpm audio`. Sin manifiesto, el build compila sin audio.

## Explicaciones didácticas

`grammar.explanationBlocks` admite párrafos, listas y tablas, con títulos y prosa localizados.
Las tablas deben ser rectangulares y empezar cada fila con una etiqueta de texto. Las oraciones
usan celdas `{ kind: "example", sentence }`: se prefijan y validan con las mismas reglas i+1,
formas registradas y traducciones que los demás ejemplos, por historia e idioma. No escribir
oraciones del idioma estudiado en celdas de texto para eludir esa comprobación.
El campo `explanation` se conserva para compatibilidad con puntos sin bloques.
