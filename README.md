# YaldaLang

YaldaLang es una PWA en español para quienes ya leen hiragana y katakana y quieren entender mejor los diálogos de anime shōnen. El curso empieza en un andén de Tokio, donde Ren y Sui se presentan y distinguen a un aliado de un enemigo.

## Qué puedes probar

El piloto incluye una lección sobre は, だ y です. Pulsa **Empezar lección** para seguir la escena frase a frase. Cada ejemplo presenta su significado y las palabras nuevas. Practicas con preguntas breves sobre lo que acabas de ver, primero en forma casual y después en forma cortés. La misión cierra con una lectura corta y una última pregunta de escucha. Al completar la lección, las nueve palabras pasan a **Flashcards** para repasarlas con FSRS.

El navegador guarda el progreso en IndexedDB. Para retomar la sesión, vuelve desde el mismo perfil y dirección. La sincronización entre dispositivos, el examen diagnóstico y las clases de profesores están previstos para fases posteriores.

## Levantar el proyecto

El entorno probado usa Node.js 26 y pnpm 12.17.0. Ejecuta los comandos desde la raíz.

1. Instala las dependencias con `pnpm install --frozen-lockfile`.
2. En un clon nuevo, prepara Python 3.11 o superior, Piper Plus y las voces japonesas CSS10 y Tsukuyomi-chan. Sigue los pasos de descarga y ejecuta `pnpm audio` como indica la [guía de voces](tools/tts/VOICES.md). Esto crea los archivos locales de `generated/audio/`. Si ya están generados, puedes pasar al siguiente paso.
3. Para desarrollar con recarga automática, ejecuta `pnpm dev` y abre la dirección que muestra Vite.

### Probar la versión sin conexión

Compila la PWA y deja la vista previa corriendo en una terminal.

```sh
pnpm build
pnpm preview --host 127.0.0.1 --port 4187 --strictPort
```

Abre la aplicación una vez con conexión para que el service worker descargue el contenido, los retratos y los audios. Después puedes desactivar la red y recargar la página. [Abrir la vista previa local](http://127.0.0.1:4187/)

## Validación

- `pnpm check` ejecuta lint, pruebas unitarias, validación del contenido, typecheck y compilación de producción.
- `pnpm content` comprueba, entre otras cosas, que las frases solo usen vocabulario y gramática introducidos hasta esa lección.
- Con la vista previa anterior activa y Chromium instalado, ejecuta `PREVIEW_URL=http://127.0.0.1:4187 pnpm test:offline` desde otra terminal. Puedes indicar el ejecutable mediante `CHROMIUM_PATH`. La prueba completa la lección sin red y comprueba el repaso después de cerrar y reabrir la página.

## Despliegue

La PWA se publica con Rosemary. La guía cubre cómo generar el audio, empaquetar
el build con sus ilustraciones y verificar el sitio. [Guía de despliegue](docs/deploy.md)

## Dónde trabajar

| Ruta | Contenido |
|---|---|
| `apps/web/` | Interfaz React, retratos y recursos de la PWA |
| `packages/engine/` | Historial local, programación de repasos y racha |
| `packages/shared/`, `packages/i18n/`, `packages/lang-ja/` | Esquemas de contenido, mensajes de interfaz y ayudas de lectura japonesas |
| `content/ja/` | Lecciones, vocabulario, kanji, gramática y personajes |
| `tools/` | Compilación de lecciones, generación de audio y análisis del corpus |

Las decisiones pedagógicas y de arquitectura están en la [guía del proyecto](AGENTS.md). El [sistema visual](docs/design/README.md) recoge los colores, las pantallas y las referencias de los personajes.
