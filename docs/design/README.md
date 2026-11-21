# Diseño visual de YaldaLang

Fuente de verdad visual de la app. Dirección: **manga nocturno** (ver `AGENTS.md` §3.1 y §12.1).

Lienzo original (privado, del dueño del proyecto): https://claude.ai/artifact/PMEXNCBRQ5uXCyYYW8REFg

## Mockups

En `mockups/` están las 5 pantallas de móvil (390×844). Están escritas en el formato del lienzo
de diseño (`<x-dc>`, `{{hole}}`, `<script type="text/x-dc">`), así que **son referencia visual y
de tokens, no código para copiar**. Se reimplementan en React, con todos los textos pasando por
`packages/i18n` (§6.1).

| Archivo | Pantalla | Estilo |
|---|---|---|
| `Main.dc.html` | Camino (inicio): racha, repasos pendientes, arco, nodos | Manga |
| `Story.dc.html` | Lección · Historia, con la mini-ficha de kanji abierta | Manga suave |
| `Exercise.dc.html` | Lección · Práctica (completar la partícula, estado de acierto) | Limpio |
| `Flashcard.dc.html` | Repaso FSRS (reconocimiento, 4 botones de calificación) | Limpio |
| `Done.dc.html` | Fin de sesión | Manga |

Los nombres アオイ y レン son de relleno: los personajes siguen pendientes (§12).

## Tokens

### Color

| Token | Valor | Uso |
|---|---|---|
| `bg.app` | `#121726` | Fondo de navegación (azul tinta, nunca negro puro) |
| `bg.exercise` | `#141A2A` | Fondo de ejercicios y flashcards |
| `bg.deep` | `#0C101B` / `#0E1220` | Fondo exterior y barra inferior |
| `surface` | `#1B2236` | Tarjetas |
| `surface.raised` | `#232B45` / `#1E2640` | Paneles con trama (banner de arco, escena) |
| `line.muted` | `#2C3550` / `#4A5573` | Bordes secundarios y pistas de progreso |
| `ink` | `#ECE7DA` | Texto principal, bordes manga, tarjeta de flashcard (papel) |
| `ink.on-paper` | `#121726` | Texto sobre fondo papel |
| `text.muted` | `#9AA3B8` | Texto secundario |
| `text.disabled` | `#7D869B` | Nodos bloqueados |
| `city.amber` | `#E8A84A` | Farola: acento principal, repasos, combo, "Difícil" |
| `city.red` | `#D9574A` | Linterna: "Otra vez", errores |
| `city.green` | `#5FB98A` | Semáforo: completado, acierto, "Bien" |
| `neon.cyan` | `#5FD4E0` | Neón: nodo actual, CTA principal, "Fácil" |
| `neon.magenta` | `#E06AB8` | Neón: racha |

### Reglas del neón
- Solo en elementos **activos**: nodo actual, racha, CTA principal y quien habla en la historia.
- Glow sutil: `box-shadow: 0 0 12–16px` con alfa entre 0.2 y 0.35. Nunca degradados ni fondos neón.

### Tipografía
- Títulos y números grandes: **Dela Gothic One**.
- Texto y japonés: **Noto Sans JP** (400/500/700/900).
- Furigana: `<ruby>` con `<rt>` a 9–12 px en `text.muted`.

### Lenguaje manga (solo en pantallas de navegación)
- Bordes `ink` de 2 px con sombra dura `4px 4px 0 #0A0D16`.
- Trama de puntos: `radial-gradient` con puntos a 6 px y alfa 0.12.
- Líneas cinéticas o explosión: `repeating-conic-gradient` con alfa 0.08–0.10.
- Paneles inclinados (`skewY(-2deg)` o `rotate(-3deg)`) y onomatopeyas (ドン！) como decoración.
- Para no saturar: solo un elemento con sombra dura por zona. Las tarjetas del camino usan borde
  `line.muted` sin sombra.

### Ejercicios y flashcards (limpios)
- Sin tramas, sin sombras duras y sin rotaciones.
- Esquinas de 12 px, botones de 52–64 px de alto y feedback en una barra inferior de color.
- Toque mínimo de 44 px en todo.
