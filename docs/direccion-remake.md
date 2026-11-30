# Dirección del remake

Decisiones tomadas en la entrevista del 2026-11-29. Este documento define **qué** se rehace y por qué.
La revisión técnica de la arquitectura viene después y actualizará `AGENTS.md`.

## 1. Por qué se rehace

La versión actual (capítulos 1–18) va bien encaminada, pero:

- La historia es difícil de seguir: las tarjetas cortan la escena, falta quien explique el mundo y
  hay saltos en la trama.
- La gramática aparece "arriba en chiquito", sin una sección propia.
- Nada comprueba que el usuario comprendió la gramática ni que la aplica en textos largos.
- Es difícil de adaptar a otros idiomas.

## 2. Lo que se conserva

- Las flashcards (FSRS) y su sensación ágil.
- El concepto de seguir una historia mientras se introducen conceptos gramaticales.
- Las ayudas de lectura adaptativas (furigana que desaparece con el dominio).
- La trama, el mundo y el arte de la historia de Tokio.
- El vocabulario como centro de la app.

## 3. Temario e historias

- **Cada idioma tiene su temario**, independiente de las historias: secuencia de bloques de
  gramática y vocabulario.
  - Japonés: N5 → N2.
  - Alemán y ruso: A1 → B2.
- **Una historia se monta sobre un tramo del temario.** Antes de escribirla se decide si continúa
  donde terminó otra o si recorre de nuevo un tramo ya cubierto. No es una regla rígida.
- La app acepta **varias historias**, y cada una declara los idiomas y el tramo del temario que cubre.
- El diagnóstico ubica al usuario en el **temario**, no en una historia.

## 4. Formato de capítulo

Un capítulo encadena varias **lecciones** y cierra con una prosa larga.

1. **Antes, en…**: un resumen breve narrado por el mentor.
2. **Lección** (se repite varias veces por capítulo):
   1. **Preparación**: una sección propia, antes de leer.
      - Gramática: explicación, ejemplos y 1–2 preguntas de concepto.
      - Vocabulario nuevo: vista previa con audio y mini-ficha.
   2. **Escena**: diálogo continuo, sin ejercicios en medio. El mentor interviene para explicar
      las reglas del mundo. Se puede tocar una palabra para ver su lectura o su ficha.
   3. **Preguntas** sobre la escena.
3. **Prosa de cierre**: un texto más largo que integra toda la gramática del capítulo, con una
   **evaluación de comprensión**.

**Idioma de la narración** (2026-11-29): en los primeros niveles el mentor narra en el **idioma de
la interfaz** (español). La narración pasa poco a poco al idioma estudiado conforme la gramática lo
permite. El diálogo siempre está en el idioma estudiado.

Cada lección suma un bloque pequeño de gramática y vocabulario sobre todo lo anterior (i+1), así
que las escenas se vuelven más densas conforme se avanza.

## 5. Gramática

- Cada punto gramatical es una **tarjeta con repaso espaciado**, igual que el vocabulario.
- Los dos sistemas están **conectados**: los ejercicios de gramática usan el vocabulario ya
  aprendido, y al repasar una palabra aparecen estructuras que la usan.
- **Nunca se bloquea el avance.** Si el usuario falla un punto en la evaluación de cierre, ese
  punto vuelve antes a sus repasos y el capítulo le recomienda repasarlo.

## 6. Examen diagnóstico

- Evalúa **solo la gramática**.
- Los capítulos cuya gramática ya se domina pasan a **modo lectura**: la historia se lee completa,
  las explicaciones aparecen plegadas y las tarjetas de gramática quedan marcadas como sabidas.
- El vocabulario de esos capítulos entra al mazo de forma normal. FSRS despacha rápido lo que
  ya se sabe.

## 7. Interfaz de lectura

Formato mixto: **una viñeta grande abre cada escena** y el diálogo sigue como novela visual, con
fondo, retrato del personaje que habla y caja de texto, avanzando línea por línea con un toque.
El mentor narra en la misma caja. El texto nunca va dentro del dibujo.

## 8. Historias

### 8.1 Historia 1: Tokio (piloto, solo japonés)

- `docs/world.md` pasa a ser la biblia de esta historia, no del proyecto.
- Se conservan los hitos de la trama y se cuentan de nuevo en el formato nuevo, con escenas puente,
  resúmenes y explicaciones de Hayato donde hoy hay saltos.
- **Hayato (隼人先生)** es el mentor: explica las reglas del mundo a los protagonistas y al usuario.
  Su propia historia y su fuerza se descubren con la trama, no se explican.
- Se recicla todo el arte posible. Las ilustraciones que falten se registran como pendientes.

### 8.2 Historia 2: fantasía (multi-idioma)

Se escribe **un solo capítulo inicial**, en alemán, ruso y japonés, para comprobar que la
arquitectura separa la historia del idioma. Más adelante será la historia principal de alemán y ruso.

- **Mundo:** reinos de Eurasia, uno inspirado en Europa (Alemania), uno en Rusia y uno en Japón,
  cada uno con su propio nombre. El multiculturalismo sirve para introducir palabras de varios
  idiomas.
- **Nombres:** se toman de personajes de las historias clásicas de cada región.
- **Grupo protagonista:** caballero de espada, optimista (hombre); sanador; tanque (mujer); mago a
  distancia con escudos.
- **Mentora:** capitana veterana de la guardia real. Al inicio es mejor espadachina que el
  protagonista y sabe más magia que el resto del grupo, sin llegar a ser maga experta. Muere
  conteniendo a la secta justo después de que el demonio renace, para que el grupo pueda
  enfrentarlo.
- **Lore:**
  - Un rey con una corte de magos, al que los héroes sirven al principio.
  - Un héroe legendario, el más fuerte que ha existido del lado de los buenos, cuya espada
    deshacía cualquier hechizo al primer contacto.
  - **El demonio del continente**, con nombre inspirado en los demonios de *El paraíso perdido*.
    Deja signos por todo el continente y una secta busca revivirlo; lo consigue.
  - **El señor oscuro**, distinto del demonio. Es el villano final, mueve hilos desde las sombras y
    tiene una armadura con sellos que lo hace casi invulnerable. Cómo se le vence se descubre en la
    batalla final. Probablemente mueran varios personajes.
  - **Dos amuletos** de unos reyes antiguos que conquistaron el mundo gracias a ellos y murieron
    jóvenes. Dan una fuerza física extrema a cambio de años de vida. El protagonista recibe uno y
    lo rompe contra el villano de la invasión de otro continente, perdiendo 6–7 años de vida;
    durante esa guerra Tanya roba el gemelo y no participa en ella. Lo usará en la batalla final.
  - **Arcos tras el demonio (2026-11-29):** una armada de otro continente busca recuperar algo para
    quitar el sello del señor oscuro, al que Iliá derrotó con un equipo más fuerte; después, un arco
    de entrenamiento con una catástrofe natural mientras un grupo de élite roba lo necesario para
    traerlo; y el final contra el señor oscuro y ese grupo. Detalle en la biblia de fantasía, §5.
- **Tanya (bruja, villana recurrente):** no le gusta trabajar. Congela molinos, frena cosechas o
  amarga la cerveza y luego cobra por deshacer el hechizo. Es escurridiza: unos aretes disfrazados
  ocultan una reliquia robada a un reino vecino que la vuelve intangible unos segundos. Esconde
  muchos más objetos poderosos y todo lo hace por amor, para proteger a una persona. Cuando el
  demonio se libera, ayuda al grupo a detenerlo. En la batalla final crea una versión reducida del
  demonio con la esencia que recolectó y la usa contra el señor oscuro. Tiene un aire vampírico y
  espectral, con estética emo. Sus hechizos brillan en morado. Vasilisa se burla de sus tarifas
  y de su atuendo, que atribuye a sus ganas de llamar la atención. Durante varios capítulos,
  el grupo comparte la impresión de la capitana de que Tanya es escurridiza e inofensiva. Ver la
  [guía de arte](stories/fantasy/arte.md).
- Los villanos menores se inventan conforme avance la trama.

## 9. Módulos de alemán y ruso (mini)

Su fin es **probar la arquitectura**, no cubrir mucho contenido.

- Temario A1: solo los primeros bloques.
- El capítulo 1 de la historia de fantasía, con el formato completo.
- Una ayuda de lectura propia: marca de acento tónico en ruso y color de género en alemán.
- Audio TTS con Piper y un diagnóstico básico.

## 10. Legacy

Los capítulos 1–18 actuales se **archivan solo en el repo** (carpeta `legacy/`) como referencia.
No aparecen en la app. Las tarjetas que los usuarios ya ganaron se conservan en su mazo.

## 11. Documentos que hay que crear

- **Guía para escribir historias:** estructura narrativa, construcción de mundo y oficio de la
  fantasía y el manga, aplicados al formato de capítulo de este proyecto.
- **Pendientes de arte:** cada imagen que falte, con su prompt, para que un agente la genere.
- **Biblia de la historia de fantasía.**

## 12. Siguiente paso

Revisión técnica de la arquitectura: estructura de archivos para temarios, historias e idiomas;
tarjetas de gramática; diagnóstico y modo lectura; migración de las tarjetas legacy. Prioridad:
que todo sea fácil de encontrar y lo más modular posible, para poder modificarlo, reescribirlo o
migrarlo a otro lenguaje o formato.
