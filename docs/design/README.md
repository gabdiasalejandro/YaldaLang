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

### Reproductor de capítulos
- **Escena (novela visual):** fondo a sangre con degradado hacia `bg.app`, retrato de quien habla
  con borde `ink` y una caja de texto con borde `neon.cyan` (diálogo) o `city.amber` (narración).
  La viñeta inicial va grande, con borde `ink` y sombra dura: es el único elemento manga del paso.
- **Preparación, preguntas, prosa de cierre y evaluación:** estilo limpio de ejercicios.
- **Preparación en tarjetas:** una tarjeta limpia a la vez (esquinas de 12 px, `surface`), con
  puntos de progreso (`neon.cyan` la actual, `city.green` las vistas) y una barra con atrás y
  siguiente de toque único; también se desliza.
- **Camino:** una lección completada no cambia su nodo por una palomita: lleva un sello tipo hanko
  pequeño (`city.green`, girado −12°, texto «Hecho») arriba a la derecha de su tarjeta. Las lecciones
  muestran su gramática en etiquetas ámbar y las palabras nuevas en
  pastillas; el modo lectura usa `city.green` y «Repasa: …» un recuadro ámbar.

## Retratos del piloto

Ren y Sui comparten el andén nocturno de la primera escena. Cada intervención lleva el retrato del personaje junto a su nombre. Los archivos WebP son locales para que la escena siga disponible sin conexión.

| Personaje | Retrato | Rasgos de continuidad |
|---|---|---|
| Ren | [ren.webp](../../apps/web/public/characters/ren.webp) | Mechón claro, chaqueta ámbar y radio al hombro. |
| Sui | [sui.webp](../../apps/web/public/characters/sui.webp) | Melena corta con trenza lateral, impermeable azul y bufanda roja. |

Indicaciones de edición para el generador integrado de imágenes.

> Rediseño original para YaldaLang tomando como referencia el tono íntimo y contemplativo de Evangelion y la animación japonesa en cel de los años noventa. Imagen de referencia = personaje a rediseñar. Un solo personaje original en un retrato cuadrado de busto en el andén nocturno de Tokio. Anatomía juvenil delicada, silueta esbelta, hombros estrechos, ojos expresivos de iris gris con un solo reflejo discreto, trazo fino en tinta añil, 2 tonos de sombra plana, paleta gris lavanda, azul apagado y luz cálida de farola. Fondo geométrico mínimo. Sencillo y legible en móvil. Evitar reproducir personajes, uniformes o iconografía de la serie. Sin letras.

- Ren: recrear completamente su rostro y silueta. Amable, sensible, rostro fino, nariz pequeña, cejas suaves ligeramente levantadas, boca cerrada con sonrisa apenas perceptible. Cabello oscuro suave de mechones largos que caen hacia la frente, pequeño mechón claro. Actitud un poco tímida, barbilla baja y mirada atenta hacia la derecha. Chaqueta liviana ocre desaturada con cuello doblado blando y pequeña radio discreta. Nada de pose heroica ni sonrisa desafiante.
- Sui: rostro ovalado delicado y expresivo, cejas finas, párpados relajados, mirada pensativa hacia la izquierda, boca pequeña entreabierta como si acabara de reconocer a alguien. Melena oscura ligera hasta la mandíbula, trenza lateral fina, bufanda rojo teja, impermeable azul de hombros suaves. Brisa leve, escena quieta.
