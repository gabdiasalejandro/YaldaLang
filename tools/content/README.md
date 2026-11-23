# tools/content

- `build.ts` (`pnpm content`): valida y compila el contenido a JSON estático.
- `gen.ts` (`pnpm content:gen <script.json> [--out ruta.json]`): expande un guion compacto de sesión al JSON
  verboso de `content/ja/chapters/NN/NN.json` (sin `--out` imprime por stdout). El formato de salida es el
  de los archivos existentes. Ejemplos reales en `fixtures/*.script.json`; `generate.test.ts` comprueba que
  reproducen los JSON versionados byte a byte.

## Guion compacto

```json
{ "id": "ja-c10-01", "title": "…", "goal": "…", "intro": "…", "vocab": ["toki"], "cards": ["toki"], "grammar": ["toki"],
  "story": [{ "id": "c10-kai-light", "speaker": "kai", "register": "casual", "expression": "angry",
    "text": "電気 が すごい 。 何:nani|なん", "es": "Traducción.", "grammar": ["subject-ga"] }],
  "exercises": [{ "id": "c10-why", "kind": "comprehension", "word": "jikan", "line": "c10-kai-light",
    "prompt": "…", "options": ["A", "B"], "answer": 0, "feedback": "…" },
    { "id": "c10-build", "kind": "build", "line": "c10-kai-light", "prompt": "…", "feedback": "…", "distractors": ["ni"] }],
  "reading": [], "pages": [["panel full: /scenes/x.webp | alt", "caption: texto", "dialogue: id1 id2", "intro: w1 w2 ; g1", "exercise: c10-why"]] }
```

- Textos `{es}` se escriben como cadenas. `kind` (`episode`/`practice`) y `after` (por defecto `scene`) son opcionales.
- Tokens separados por espacios: `superficie[:lemaId][|lectura]`. La lectura se toma del catálogo
  (`content/ja/vocab`, incluidas las `forms`); si la superficie es ambigua (何: なに/なん) el error lista las
  opciones y se elige con `何:nani|なん`. Puntuación `、。！？` es automática (`punct`).
- Bloques de página: `panel [full|wide]: ruta | alt`, `caption:`, `dialogue:`, `intro: palabras ; gramática`, `exercise:`.
- El generador no valida i+1 ni imágenes: eso lo hace `pnpm content`.
