# Roadmap de aprendizaje y expansión de Tokio

Actualizado el 2026-11-29 tras la entrevista con el usuario. Esta es la fuente de verdad para
prioridades de producto y producción; los contratos que ya funcionan están en
[arquitectura](arquitectura-remake.md) y la continuidad de Tokio en [su biblia](world.md).

## 1. Decisiones de la entrevista

- **Primero, explicaciones didácticas con tablas:** en la preparación y al consultar la respuesta
  de las tarjetas de gramática. La primera entrega no incluye filtros ni una tercera categoría
  de tarjetas.
- **Separación prevista:** vocabulario, gramática y formas. «Formas» abarca conjugaciones y
  declinaciones, con contenido propio de cada idioma. La separación no elimina las sesiones mixtas.
- **Vocabulario:** completar primero los lemas pendientes de la lista editorial de 314 y después
  avanzar hacia los 1.000 más frecuentes del corpus. No se exige alcanzar los 1.000 en Tokio.
- **Tokio continúa hasta unos 40–50 capítulos totales**, introduciendo más gramática y vocabulario.
  El capítulo 18 cierra un arco, no toda la historia del producto. Los relatos de lore no
  sustituyen a los capítulos 19 en adelante.
- Ningún hito de contenido se presenta como nivel JLPT acreditado ni como comprensión demostrada
  de anime. Los porcentajes del corpus siguen siendo herramientas editoriales internas.

### 1.1 Segunda ronda (2026-11-29)

- **Orden de trabajo:** práctica por categorías en Flashcards → capítulos de fantasía en ja y de →
  primer relato de lore → carga diferida del contenido. Después, probablemente, una pequeña
  remodelación de Tokio para integrar relatos en lo ya producido (alcance por definir).
- **Flashcards no lleva un filtro de cola:** «Mi mazo» sigue repasando todo mezclado y la sección
  Flashcards permite elegir qué practicar (§5).
- **El ruso queda en pausa.** Conserva el capítulo 1 de fantasía y sigue disponible en la app;
  los capítulos nuevos, el lore y las formas se producen por ahora en japonés y alemán.
- **El primer relato de lore se adelanta** a la ampliación de Tokio para probar la función (§7).
- **Sin servidor de contenido por ahora:** el crecimiento del paquete se resuelve con carga
  diferida en el cliente (§3).

## 2. Línea base actual

| Medida | Estado del remake de Tokio 1–18 |
|---|---:|
| Capítulos y lecciones | 18 capítulos, 76 lecciones |
| Gramática introducida | 75 puntos: 46 etiquetados N5 y 29 N4 en el temario local |
| Vocabulario preparado, incluidas partículas y auxiliares | 165 entradas |
| Tarjetas de vocabulario | 138 |
| Coincidencia aproximada con el top 1.000 del corpus | 149 lemas; faltan 851 |
| Coincidencia con la lista editorial de 314 | 87 lemas; faltan 227 |

Los cruces léxicos usan superficies de `prep.vocab` sin nombres propios, normalizadas con
Fugashi/UniDic Lite, y los CSV derivados de `tools/corpus/`. No incluyen palabras solo presentes
en el catálogo o en legacy. Son una foto del contenido, no del dominio de una persona. El ranking
incluye función gramatical y particularidades de extracción; no es una lista de japonés general.

El catálogo completo contiene aproximadamente 213 de los primeros 1.000 lemas, pero la presencia
en un archivo no significa que ya se enseñen. Las cifras de cobertura de episodios del anexo
pertenecen al piloto anterior y no se trasladan al remake.

## 3. Orden de trabajo

| Fase | Entrega | Estado y dependencia |
|---|---|---|
| 1 | Explicaciones por bloques y tablas consultables | **Implementada: fantasía (21 puntos en ja/de/ru) y Tokio 1–18 (75 puntos)** |
| 2 | Modos de práctica en Flashcards: mezclado, formas, vocabulario y gramática | **Implementada** |
| 3 | Datos y repaso independiente de formas en ja/de (ru en pausa) | **Implementada**: 25 reglas ja y 3 de |
| 4 | Fantasía ja/de: capítulos según la gramática mínima del primer relato | **Implementada**: capítulos 2–5 |
| 4b | Remodelación visual de Flashcards: hoy se ve todo volcado; organizar modos, conteos y listas | Pendiente (pedido del 2026-11-29) |
| 5 | Primer relato de lore: la leyenda de Iliá, con nodo y biblioteca | **Implementada** (§7) |
| 6 | Carga diferida del contenido y caché por capítulo | **Siguiente** |
| 7 | Tokio: integrar relatos en lo producido, ampliar temario y planificar 19–40/50 | Alcance por definir; antes de escribir el capítulo 19 |
| 8 | Producir los nuevos arcos de Tokio y completar primero la lista editorial | Entregas pequeñas y validadas |
| 9 | Pruebas de transferencia | Después del primer relato |

Los cambios de interfaz y contratos de las fases 1–3 se hacen con las comprobaciones del repo,
sin cambiar los IDs existentes ni perder eventos o estados FSRS. Los capítulos ya producidos
siguen reproducibles durante la transición.

**Carga diferida (fase 6).** Hoy todo el contenido compilado entra en el JS inicial (2 MB, unos
340 KB comprimidos) y el service worker descarga los 53 MB del sitio al instalarse, 38 de ellos de
audio. No hace falta un servidor: el contenido se carga por historia e idioma, y sin conexión queda
garantizado lo ya abierto más lo siguiente del camino. Al instalar solo se descargan la app y lo
necesario para el mazo. Un servidor solo haría falta si el contenido cambiara sin desplegar.

**Ejercicios de ordenar y completar.** A veces no se entendía qué frase había que formar, porque
dos o más órdenes son gramaticalmente correctos. La causa era que la traducción, que fija la
respuesta, nunca se mostraba. Desde el 2026-11-29, la web la muestra bajo el enunciado en los
ejercicios de ordenar y completar. **Pendiente:** si aun con la traducción quedan oraciones con
varios órdenes naturales, el contenido podrá declarar órdenes alternativos.

## 4. Primera entrega: tablas y explicaciones didácticas

### Experiencia acordada

- Preparación: conservar vocabulario antes de gramática. Dividir la explicación en piezas breves:
  **una idea clave breve**, notas de construcción solo cuando aporten algo, tabla de contraste,
  ejemplos y comprobación de concepto. Priorizar ejemplos frente a prosa y evitar repetir la
  misma regla en párrafo, lista y notas.
- Repaso de gramática: mantener el drill como primer paso. Tras responder, ofrecer la consulta de
  la explicación y sus tablas; no adelantar una tabla que revele la respuesta. Consultarla no
  registra otro repaso ni modifica la calificación ya guardada.
- La misma explicación se reutiliza en preparación y consulta. El repaso debe poder continuar
  rápidamente sin abrir toda la ficha.
- Mantener los contenidos actuales que solo tienen `explanation`, notas y ejemplos. No reescribir
  de golpe los 75 puntos para estrenar el formato.

### Diseño técnico implementado

Se usan bloques de explicación tipados y ordenados: párrafo, lista y tabla. Evitar HTML libre y
un intérprete general de Markdown. Las etiquetas y la prosa se localizan; los ejemplos en el
idioma estudiado conservan tokens, lecturas y referencias de gramática. Los patrones abstractos
se distinguen de las oraciones: no se usa una celda de texto libre para eludir i+1.

El esquema está documentado en arquitectura §3.3.
El renderer es compartido por preparación y consulta, con tablas HTML semánticas, cabeceras
claras y adaptación móvil. Cada tarjeta debe seguir siendo breve; una tabla grande puede ser
una pieza propia de la preparación.

Las tablas muestran **solo el contraste que se está introduciendo y lo ya visto**. Una tabla de
forma de diccionario no adelanta pasados, potenciales o condicionales de unidades posteriores.
Los ejemplos de tabla deben pasar i+1 también en fantasía y en cualquier otra historia que
introduzca el mismo punto. No se modifica el reparto de tarjetas ni el calendario de FSRS.

### Primer lote de contenido implementado

| Idioma | Primeros contrastes | Límite del lote |
|---|---|---|
| Japonés | Identidad, negación nominal, preguntas, も, posesión y demostrativos | Los seis puntos de fantasía; también benefician al inicio de Tokio |
| Alemán | sein, ein/kein, preguntas, heißen, kommen aus, auch, das ist y artículos | Ocho puntos de fantasía; sin paradigmas de casos futuros |
| Ruso | Identidad, negación, preguntas, зовут, из, тоже y это | Siete puntos de fantasía; sin paradigma completo de casos |

El primer lote incorporó una explicación de uso, una lista de construcción y un contraste en tabla,
además de sus notas, ejemplos y comprobaciones existentes. Las tablas reutilizan ejemplos originales del catálogo y añaden un sintagma nominal neutro
en alemán, siempre con palabras y formas ya introducidas; no se han ampliado las escenas.

### Extensión a Tokio 1–18

Los 75 puntos ya usan el formato de tarjetas. Cada uno tiene una idea clave, notas casual/formal
breves y una tabla con dos ejemplos adicionales, además de los 2–3 ejemplos anteriores.
En total hay **308 ejemplos distintos**, contando tablas y fichas: 150 añadidos. La prosa de
explicaciones y notas se redujo aproximadamente un 68 % frente a la entrega anterior. Se han
abreviado también los seis puntos compartidos con fantasía en japonés. Los contenidos de
alemán y ruso conservan su primer lote.

Las tablas comparan usos o registros con vocabulario ya disponible al introducir el punto;
no muestran paradigmas de unidades futuras. Se conservan los IDs, los drills, las preguntas
de concepto y las escenas. Se registran siete inflexiones adicionales de palabras conocidas,
sin añadir vocabulario ni tarjetas nuevas al mazo.

### Criterios de cierre

- Un punto puede combinar párrafos, listas y tablas; los puntos antiguos se siguen mostrando.
- La explicación se ve tanto en preparación como al consultar el resultado del drill.
- La tabla permanece oculta antes de responder al repaso, y abrirla no genera eventos de repaso.
- Contenido legible a 320 y 390 px, con cabeceras accesibles; si hace falta desplazamiento, se
  limita a la tabla, sin desbordar la página.
- Ejemplos tokenizados, traducciones e i+1 validados por historia e idioma.
- Lint, pruebas pertinentes, typecheck, contenido y build pasan. La experiencia compilada mantiene
  disponibilidad sin conexión.

**Fuera de esta primera entrega:** filtros de mazo, nuevas tarjetas de formas, generación de
paradigmas completos, un temario A1 ampliado de ruso/alemán y capítulos nuevos de Tokio.

## 5. Separar vocabulario, gramática y formas

### Fase 2: modos de práctica en Flashcards

No es un filtro de la cola. «Mi mazo», en la pantalla de inicio, sigue repasando todo mezclado,
como hasta ahora. La sección Flashcards permite elegir qué practicar:

| Modo | Qué practica |
|---|---|
| Mezclado | Todas las categorías, igual que «Mi mazo» |
| Formas | Conjugaciones, declinaciones y demás inflexiones (fase 3) |
| Vocabulario | Solo las tarjetas de vocabulario |
| Gramática | Los ejercicios de las tarjetas de gramática |

Cada modo muestra sus pendientes. Ningún modo duplica tarjetas, reinicia estabilidad ni altera los
eventos anteriores: un repaso hecho en un modo cuenta igual en «Mi mazo». «Practicar más» trabaja
dentro del modo elegido. **Propuesta:** el último modo elegido se recuerda en el dispositivo.
El modo Formas usa las tarjetas de la fase 3.

### Fase 3: formas

| Categoría | Aprendizaje que representa | Ejemplo de tarea |
|---|---|---|
| Vocabulario | Significado y reconocimiento de una palabra | Identificar el significado de un verbo en contexto |
| Gramática | Función y elección de una estructura | Distinguir petición, permiso y prohibición |
| Formas | Construcción y selección de una inflexión | Producir o reconocer una forma verbal, un artículo o un caso requerido |

Progreso FSRS independiente para formas. Los rasgos, reglas y excepciones pertenecen a cada
paquete de idioma: en alemán, artículos, adjetivos, pronombres y sustantivos; en japonés, grupos
verbales, irregularidades y contrastes casual/formal. El ruso queda en pausa. El motor solo recibe
contratos genéricos de tarjeta y ejercicio.

**Decisiones (2026-11-29):**

1. **Granularidad: regla más irregulares.** Una tarjeta por familia de transformación (por
   ejemplo, forma 〜た de los verbos godan en 〜く, o acusativo masculino der → den) y una tarjeta
   propia por cada irregular importante (行く → 行った, する, くる; sein, haben). La idea es
   practicar las conjugaciones, declinaciones y formas generales. No se crea una tarjeta por cada
   combinación de palabra y forma.
2. **Ejemplos:** de 1 a 3 oraciones escritas a mano por regla, que rotan en cada repaso y cumplen
   i+1. **Riesgo conocido:** con pocos ejemplos se puede memorizar la oración en lugar de la regla.
   Si pasa, se añade generación de ejemplos sin cambiar los IDs.
3. **Identidad:** IDs `<lang>:f:<slug>`, con el mismo contrato que `w` y `g`: no cambian nunca y
   ninguna tarjeta existente se convierte en tarjeta de formas.
4. **Desbloqueo:** la preparación de una lección declara qué reglas e irregulares introduce, y entran
   al mazo al completarla, como la gramática. El progreso las deriva de las lecciones completadas y
   de lo que el curso declara hoy, así que quien ya completó lecciones las recibe sin eventos nuevos
   ni cambios en los existentes. `word.forms` sigue sirviendo solo para reconocer tokens.
5. **Ejercicio: elegir la forma en contexto.** Una oración con hueco y la palabra base, con 3 o 4
   opciones que son otras formas de la misma palabra. Tras responder se puede consultar la
   explicación y su tabla, como en las tarjetas de gramática.
6. **Errores:** cada pregunta de lección o de evaluación declara un solo objetivo (punto de
   gramática, regla de formas o palabra), y un fallo solo adelanta ese repaso. En las flashcards,
   cada repaso califica solo su propia tarjeta.
7. **Primer lote:** solo las formas que ya se enseñan, es decir, las conjugaciones de Tokio 1–18 y,
   en alemán, *sein* y los artículos de fantasía. Los capítulos nuevos añaden las suyas.

## 6. Tokio hasta 40–50 capítulos

Los capítulos 1–18 conservan sus cierres y se abren arcos posteriores en el mismo mundo. Quedan
**22–32 capítulos** para el objetivo de extensión. Las franjas siguientes son presupuestos de
trabajo, no sinopsis ni unidades ya escritas:

| Franja propuesta | Trabajo antes de producir |
|---|---|
| 19–26 | Revisar huecos de N5/N4 y comenzar el siguiente tramo de gramática; definir el nuevo arco y sus consecuencias |
| 27–34 | Desarrollar ese tramo con nuevas situaciones, más vocabulario y recuperación de formas anteriores |
| 35–40/50 | Cerrar los arcos nuevos y el tramo pedagógico que se haya aprobado; validar transferencia antes de darlo por cubierto |

**Meta aceptada para 50 capítulos:** aproximadamente **600–700 lemas** y **100–130 puntos
gramaticales del inventario local**, reforzando huecos de N5/N4 e introduciendo un tramo amplio
de N3. Es un presupuesto de contenido: falta auditar el inventario y asignarlo por capítulo.
No se promete completar N3 o N2 ni acreditar un nivel por llegar al capítulo 50.

Tomando las 165 entradas actuales como referencia provisional, harían falta unas 14–17 altas
por cada uno de los 32 capítulos restantes. El cierre debe contar lemas normalizados, no sumar
superficies o inflexiones como palabras nuevas. Para gramática, el margen orientativo es de
25–55 puntos adicionales, con recuperación de los anteriores.

Antes del capítulo 19 se necesita una tabla de unidad → gramática → vocabulario → capítulo y
una ampliación de la biblia con nuevos arcos. El reparto se ajusta a i+1 y al ritmo; no se llena
cada capítulo por alcanzar un número de puntos. La forma casual sigue siendo base y la formal,
complemento; el habla brusca se trabaja para reconocimiento.

### Presupuesto de vocabulario

El primer hito tiene aproximadamente **227 lemas pendientes** de la lista editorial. Repartidos
en 22–32 capítulos, equivalen a unos 7–11 lemas objetivo por capítulo, antes de extras narrativos.
Es una referencia de planificación; habrá que contar por separado entradas, lemas normalizados,
acepciones, nombres y formas. A ocho lemas por capítulo harían falta unas 29 entregas.

Después se avanza hacia el top 1.000. Completar la lista editorial actual llevaría el conjunto
aproximado de lemas del remake a 392, incluidas funciones; no bastaría para completar ese top.
No se fuerzan términos de las series ni nombres propios para mejorar un porcentaje.

Las herramientas `benchmark.py` y `roadmap.py` y parte de sus instrucciones conservan rutas del
formato anterior. Antes de publicar métricas de episodios para la ampliación se deben adaptar
al contenido compilado del remake y fijar una nueva línea base. No es necesario acceder a los
PDF para el cruce de los CSV ya derivados con el inventario de vocabulario.

## 7. Lore y comprensión

El primer relato de lore se produce en fantasía antes de ampliar Tokio, para probar la función
(decisión del 2026-11-29). Los relatos introducen vocabulario sin gramática nueva, preparado antes
de la lectura, y usan las tres categorías de repaso. La comprensión se puede observar durante toda
la producción: no se aplazan las pruebas con alumnos ni las evaluaciones de los capítulos.

### 7.1 Formato

- **Nodo especial** en el camino, con su propia etiqueta, entre dos capítulos.
- **Mini biblioteca** de la historia: lista todos sus relatos, sin bloquear ninguno, con la
  etiqueta «Leído» o «Recomendado después del cap. N». Se pueden releer.
- Preparación de las palabras nuevas, lectura en prosa con ilustración y audio, y preguntas de
  comprensión con reintento.
- Al completar la lectura, sus palabras entran al mazo, como al completar una lección.

### 7.2 Primer relato: la leyenda de Iliá

- Vasilisa se la cuenta al grupo, con su voz. Se narra **en pasado**.
- Solo en japonés y alemán.
- Cuenta la espada que deshacía cualquier hechizo al primer contacto y su final: la espada
  desapareció; se cree que está en una tumba protegida con sellos mágicos que nadie ha podido
  deshacer (biblia de fantasía, Q5).
- Los capítulos de fantasía se planifican hacia atrás desde la gramática mínima que el relato
  necesita. **Sin prisa:** el relato tiene que entenderse bien con la gramática estudiada. El
  inventario de gramática por capítulo se fija antes de escribir el capítulo 2.

### 7.3 Pruebas de transferencia (después del primer relato)

**Propuesta de evaluación a pilotar:** distinguir relatos para aprender de pruebas de transferencia.
Las pruebas usan escenas inéditas con vocabulario y gramática ya estudiados. Registrar primer
intento, lectura o escucha, ayudas consultadas, repeticiones y versión del contenido. Separar
idea general, detalles, causas e inferencias. La ilustración y el conocimiento previo del lore no
deben bastar para acertar. Los reintentos didácticos siguen disponibles después de medir la
primera respuesta. No se ha fijado todavía un umbral de dominio.

## 8. Historia de las métricas

El anexo conserva la proyección y los resultados anteriores por trazabilidad. Sus porcentajes,
ritmo de ocho altas y final en el capítulo 42 **no son el compromiso vigente**. La entrevista de
esta página sustituye ese orden de producción. Las mediciones históricas no prueban comprensión.

---

## Anexo: proyección léxica anterior al remake

El objetivo editorial es cubrir el **60 % de las apariciones de palabras de contenido** en dos episodios con el mismo vocabulario de YaldaLang. Los episodios de control son *My Hero Academia* E2 y *Jujutsu Kaisen* E2. El piloto cubre 84 de 918 apariciones en el primero y 114 de 1.235 en el segundo. Los porcentajes de esta página se usan para planificar el curso.

### Inventario y ritmo de producción

El ranking agrega palabras de contenido de los diez PDF de referencia. Cada lema cuenta por sus apariciones, y se ordena por frecuencia global. Se saltan los lemas que ya aparecen en el currículo y los que solo se detectan como nombres propios. Los nombres propios siguen en los denominadores. La lista conserva interjecciones porque son parte de la escucha coloquial. El inventario describe lemas, así que el guion debe comprobar que la acepción y la forma que se enseñan corresponden al uso objetivo.

El mismo prefijo de **314 lemas adicionales** da **66,7 % en MHA E2 y 60,0 % en JJK E2**. A ocho altas por capítulo, el presupuesto es de **40 capítulos adicionales**, unas **220 sesiones** contando clímax y prácticas de cierre. Es una proyección que supone una tarjeta por lema y que se aprende el inventario completo de cada entrega. Las palabras de mundo que queden fuera del ranking, las acepciones que haya que enseñar por separado y los cambios de ritmo pueden aumentar el presupuesto. [Inventario por prioridad](../tools/corpus/roadmap-60.csv)

| Capítulos del camino | Lemas nuevos acumulados desde el piloto | MHA E2 | JJK E2 | Historia y trabajo de japonés |
|---|---:|---:|---:|---|
| 1–2 · Piloto | 0 | 9,2 % | 9,2 % | El reflejo del andén, la estación y la pista del plano. |
| 3–10 · De la plaza a las torres | 64 | 43,2 % | 36,2 % | Completar los tres capítulos troncales de N5 y entrelazar misiones breves de testigos y entrenamiento. Dar prioridad a verbos de acción, referentes, preguntas y reacciones de escucha. |
| 11–18 · El puente de los nombres | 128 | 53,1 % | 45,5 % | Cuatro capítulos troncales de N4 más escenas de investigación, preparación y recuperación. Practicar intención, citas, condiciones y lo que cada testigo sabe. |
| 19–26 · Encargos de la ciudad | 192 | 58,8 % | 51,3 % | Una serie de encargos breves en comercios, estaciones y barrios. Alternar ayuda cotidiana y patrulla. Usar pasado, instrucciones y comparaciones para resolverlos. |
| 27–34 · Voces del turno nocturno | 256 | 63,1 % | 56,4 % | Casos contados por voz, radio y cara a cara. Recuperar las mismas palabras con otros hablantes, reducciones casuales y motivos contradictorios. MHA E2 supera el 60 % a partir de 210 altas. |
| 35–42 · La red de guardianes | 314 | **66,7 %** | **60,0 %** | Misiones donde las células comparten pistas, con conversaciones de negociación, consecuencias y decisiones en grupo. Reservar escenas originales de escucha a ritmo natural para comprobar transferencia. |

Los tres próximos capítulos troncales siguen la plaza de las caras iguales, el coste del hilo y la voz de Sen’na. Para iniciar la primera tanda editorial se revisan los puestos prioritarios de verbos, reacciones y referencias. Por ejemplo, する, 言う, いる, いい y なる se pueden repartir entre los testimonios de la plaza y las decisiones del equipo. Las palabras muy asociadas a un solo episodio, como 個性 o 呪い, llevan una escena original con una acepción explícita. Si su acepción relevante queda fuera del guion, se registra como pendiente y se vuelve a calcular la cobertura real antes de cerrar la entrega.

### Cómo se cierra cada entrega

- Cada sesión presenta una o dos palabras en contexto y admite tres cuando el guion lo necesita. Cada tarjeta tiene audio, una aparición en diálogo y al menos una recuperación en una sesión posterior. El mazo permite empezar a repasar tras la primera sesión.
- Cada forma tiene un patrón y una explicación visible de una línea. Los ejemplos ampliados quedan desplegables. Se cruza el [mapa de formas N5 y N4](curriculum.md#4-progresión) con las escenas de presentación y práctica antes de pasar a producción.
- Las escenas troncales conservan su clímax y su práctica de cierre. Los encargos cortos permiten aumentar el vocabulario sin alargar el mismo episodio ni repetir el mismo ejercicio.
- Al cerrar cada bloque se mide el **contenido realmente compilado** con `benchmark.py`. El inventario ordenado se puede regenerar con `roadmap.py`. Los lemas programados son un presupuesto y el resultado del compilador es el que cuenta como avance.
- Se conserva la meta de comprensión de **seis de diez hechos** del episodio con subtítulos japoneses al cerrar N5. Esa meta se evalúa con alumnos. Los capítulos 3–5 de N5 siguen siendo el primer corte gramatical y el programa posterior amplía el vocabulario para el 60 % léxico. [Protocolo de prueba](../tools/corpus/README.md#prueba-con-personas)

### Resultados por bloque

Cada fila se completa al cerrar el bloque con `tools/corpus/benchmark.py` sobre el contenido compilado (MHA E2 y JJK E2, cifras acumuladas). Las filas «Contenido» son el porcentaje de apariciones de palabras de contenido.

| Bloque | Capítulos | Lemas compilados | Lemas del CSV (`tools/corpus/roadmap-60.csv`) | MHA E2 contenido % | JJK E2 contenido % | Fecha | Notas |
|---|---|---|---|---|---|---|---|
| 0 (piloto) | 1-2 | 57 | n/a (piloto previo al CSV) | 9,2 | 9,2 | 2026-11-22 | Línea base: arc-2 del benchmark; total 35,3 % MHA y 34,6 % JJK. |
| 1 | 3-10 | 154 | prioridad 1-64 (61 de 64) | 42,6 | 38,6 | 2026-11-22 | arc-10 del benchmark; total 53,7 % MHA y 51,5 % JJK. Sustituciones: P21→P65, P25→P66, P35→P67 (様 pasa al bloque 2). Adelantos de bloques posteriores: P68, P71, P72, P79, P115, P134, P141, P143, P162, P235, P275; también entran como extras P149 強い, P226 どんな y P262 好き. Meta del bloque: MHA 43,2 % (queda a 0,6 puntos) y JJK 36,2 % (superada). |
| 2 | 11-18 | 234 | prioridad 65-128 (56 de 64) y P35 様 | 52,4 | 47,2 | 2026-11-23 | arc-18 del benchmark; total 59,1 % MHA y 56,3 % JJK. Fuera del curso: P77, P81, P82, P97, P102, P104, P109 y P121 (términos y nombres de las series), sustituidos por P130, P131, P136, P137, P139, P145, P151 y P154. Adelantos: P175, P176, P188, P191, P197, P207 y P292. Meta del bloque: MHA 53,1 % (queda a 0,7 puntos) y JJK 45,5 % (superada). Detalle en [bloque 2](bloques/bloque-2.md#16-cierre-del-bloque-2). |
| 3 | 19-26 | | prioridad 129-192 | | | | |
| 4 | 27-34 | | prioridad 193-256 | | | | |
| 5 | 35-42 | | prioridad 257-314 | | | | |

Regla: si se cambia un lema por razones del guion, se vuelve a ejecutar `roadmap.py` y `benchmark.py` y se ajustan los bloques siguientes.

La comprensión de la trama es una evaluación separada de esta cobertura léxica: se mide con personas según la prueba descrita en `tools/corpus/README.md`, no con estas cifras.
