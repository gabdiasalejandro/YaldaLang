# Ilustraciones

Lista de imágenes rasterizadas que necesita la app. La historia y los personajes están en
`docs/world.md`. El estilo base y los retratos existentes están en `docs/design/README.md`
(sección «Retratos del piloto»).

Lo que **no** va aquí porque se hace en SVG o CSS: el farol como objeto e ícono, su resplandor,
tramas, líneas cinéticas, onomatopeyas, nodos del camino, íconos y transiciones.

## Reglas para todas las imágenes

- **Estilo:** animación en cel de los años noventa, trazo fino en tinta añil, 2 tonos de sombra
  plana, paleta nocturna (gris lavanda, azul tinta apagado, luz cálida de farola). El rojo del
  farol de papel es el único acento saturado.
- **Original:** no reproducir personajes, uniformes, símbolos ni escenarios de ninguna serie.
  **Sin texto ni letras** dentro de la imagen.
- **Formato:** WebP, calidad ≈ 82, idealmente menos de 200 KB por archivo (la app los guarda para
  usarlos sin conexión).
- **Ruta:** `apps/web/public/<carpeta>/<archivo>.webp`.
- **Continuidad:** usar los retratos existentes como referencia del estilo y de los rasgos.

| Tipo | Carpeta | Tamaño | Composición |
|---|---|---|---|
| Retrato | `characters/` | 640×640 | Busto, fondo geométrico mínimo y nocturno |
| Nanashi | `monsters/` | 640×640 | Cuerpo entero o busto, centrado, fondo oscuro liso para recortar |
| Fondo de escena | `scenes/` | 1080×1350 | Sin personajes. Elementos clave visibles en un recorte horizontal centrado |
| Viñeta clave | `panels/` | 1080×1350 | Momento cumbre en el cómic, encuadre dramático conservado completo |
| Portada de arco | `arcs/` | 1080×600 | Banner horizontal del camino |

## Rasgos de continuidad

| Personaje | Rasgos |
|---|---|
| Ren | Rostro fino, cabello oscuro suave con un mechón claro, chaqueta ocre desaturada, pequeña radio al hombro. Amable y tímido. |
| Sui | Melena oscura hasta la mandíbula, trenza lateral fina, impermeable azul, bufanda rojo teja. Directa y valiente. |
| Kai | Alto, de unos 17 años, laterales rapados y flequillo largo, chaqueta negra con cuello alto, farol rojo abollado y atado a la espalda, cicatriz pequeña en la ceja. Mirada desafiante. |
| Hayato | Unos 40 años, traje gris gastado sin corbata, camisa abierta en el cuello, ojeras, pelo corto con canas. Mirada serena. Lleva el farol apagado colgado del cinturón. |
| Hiruko | Hombre delgado de unos 45 años, abrigo marrón largo con el forro lleno de amuletos de papel, pelo negro engominado hacia atrás, sonrisa servil y manos juntas. Ex-tōmori sin farol. |
| Farol de tōmori | Farol de papel rojo plegable (tipo chōchin), estructura de bambú oscuro, sin letras ni emblemas. |
| Nanashi | Nunca tienen rostro definido en la forma real: borrones, trazos repetidos o huecos donde va la cara. Bajo la luz del farol se ven con contornos rojos. |

## Arcos 1 y 2 (prioridad)

Marca `[x]` al terminar cada uno.

### Retratos
- [x] `characters/ren-determined.webp`: Ren con la mandíbula apretada y la mirada al frente, iluminado por luz roja desde abajo.
- [x] `characters/ren-shaken.webp`: Ren con los ojos abiertos, sudor y la mirada baja. Duda.
- [x] `characters/sui-determined.webp`: Sui sonriendo de lado, con la bufanda movida por el viento.
- [x] `characters/sui-shaken.webp`: Sui asustada, conteniendo el miedo.
- [x] `characters/kai-neutral.webp`: Kai indiferente, con las manos en los bolsillos.
- [x] `characters/kai-smirk.webp`: Kai con una sonrisa burlona.
- [x] `characters/kai-angry.webp`: Kai gritando, con los dientes apretados.
- [x] `characters/hayato-calm.webp`: Hayato con una media sonrisa cansada.
- [x] `characters/hayato-serious.webp`: Hayato con una mirada fija que impone sin violencia.

`ren.webp` y `sui.webp` ya existen y cuentan como su expresión neutral. No los reemplaces.

### Nanashi
- [x] `monsters/student-disguise.webp`: estudiante de preparatoria de espaldas en la azotea, con un uniforme genérico original. Algo se siente mal: su sombra no coincide con su cuerpo.
- [x] `monsters/student-revealed.webp`: la misma figura bajo luz roja. El uniforme se deshace en trazos de tinta, tiene brazos demasiado largos y un hueco donde debería estar la cara.
- [x] `monsters/gate-disguise.webp`: empleado de estación con gorra, inmóvil junto a un torniquete, con la sonrisa congelada.
- [x] `monsters/gate-revealed.webp`: el empleado convertido en una figura alargada hecha de boletos y tarjetas, con muchas manos que perforan boletos.

### Fondos de escena
- [x] `scenes/platform.webp`: andén de metro vacío a medianoche, con una lámpara parpadeante y vías que se pierden en la oscuridad.
- [x] `scenes/school-rooftop.webp`: azotea de escuela con reja metálica, luna velada y la ciudad al fondo.
- [x] `scenes/school-hallway.webp`: pasillo de escuela de noche, con taquillas y luz de luna por las ventanas.
- [x] `scenes/street-lamps.webp`: calle residencial estrecha con farolas ámbar, máquinas expendedoras y cables.
- [x] `scenes/base-sento.webp`: interior de un sentō cerrado convertido en base, con bancos de madera, mural de montaña descolorido y faroles colgados.
- [x] `scenes/station-gates.webp`: vestíbulo de estación con torniquetes, luces fluorescentes apagadas salvo una.

### Viñetas clave
- [x] `panels/arc1-hayato-binds.webp`: Hayato, de espaldas y con el farol apagado, extiende una mano hacia el nanashi de la azotea, que queda inmóvil bajo hilos rojos.
- [x] `panels/arc1-kai-watching.webp`: Kai en lo alto de un depósito de agua, a contraluz de la luna, mirando hacia abajo.
- [x] `panels/arc2-first-light.webp`: primer plano de las manos de Ren encendiendo el farol. La luz roja ilumina su cara y la oscuridad retrocede.
- [x] `panels/arc2-gate-revealed.webp`: vestíbulo de la estación con el nanashi de boletos alzándose y Ren y Sui pequeños en primer plano.

### Portadas de arco
- [x] `arcs/arc-1.webp`: «Primera misión». Ren y Sui de espaldas en el andén y una sombra al fondo.
- [x] `arcs/arc-2.webp`: «Patrulla nocturna». Ren, Sui y Kai caminando por una calle con farolas, con el farol rojo encendido.

## Arcos 3 a 6 (después)

- Retratos: `hiruko-{smirk,shaken}`, `nazukeoya` (silueta a contraluz, sin rostro, con un hilo rojo entre los dedos), `kai-…` adicionales según haga falta.
- Nanashi: `crowd-*` (arco 3), `small-{a,b,c}` (arco 4), `hound-*` (arco 5), `senna-{disguise,revealed,final}` (arco 6).
- Fondos: entrada e interior de 裏町, puente sobre el río, azotea de un rascacielos.
- Viñetas: 2 por arco. Portadas: `arc-3` a `arc-6`.

## Viñetas de los dos primeros capítulos

Estas viñetas se generaron con ImageGen integrado. La pauta común del prompt fue una ilustración
original de manga nocturno en formato vertical, cel japonés de los años noventa, tinta añil, dos
tonos de sombra plana y lámparas ámbar. El arte se compone sin rótulos, marco ni globos.

- `panels/arc1-reflection.webp` · Plano medio del cristal del metro. El reflejo de Ren en chaqueta ocre y con radio tiene detrás la silueta de una estudiante sin rostro legible.
- `panels/arc1-empty-platform.webp` · Contraplano desde el mismo cristal. Ren se vuelve hacia un espacio vacío y Sui se acerca a lo lejos con su impermeable azul y bufanda roja.
- `panels/arc1-lost-property.webp` · Encuadre de mesa en la taquilla con bufanda azul, llave y reverso de una foto con pictograma abstracto. Se ve la manga ocre de Ren y a Sui tras el mostrador.
- `panels/arc2-sui-across-gates.webp` · El hombro de Ren en primer plano, Sui agarrada a la barandilla del otro lado y un empleado en sombra al fondo. Fluorescentes apagados.
- `panels/arc2-sento-map.webp` · Cena cálida en el sentō. Sui señala una interrupción del plano, Ren acerca la foto y Hayato ofrece un cuenco.

## Capítulo 3 · La plaza de las caras iguales

- [x] `arcs/arc-3.webp`: portada. La plaza olvidada de noche, con la multitud de caras iguales de espaldas y dos faroles rojos encendidos al fondo.
- [x] `characters/fumi.webp`: Fumi, mujer mayor con delantal y pañuelo, sostiene una lámpara de aceite y mira con desconfianza tras una persiana entreabierta. Retrato del reparto y viñeta de apertura de c3-03.
- [x] `scenes/urami-plaza.webp`: plaza olvidada con persianas bajadas, cables cruzados, un poste de luz que parpadea y un pasaje bajo un puente al fondo. Sin personajes.
- [x] `monsters/crowd-disguise.webp`: grupo de vecinos inmóviles en la plaza, todos con exactamente la misma cara inexpresiva.
- [x] `monsters/crowd-revealed.webp`: dos figuras alargadas sin rostro que se separan de la multitud, con contornos rojos bajo la luz de los faroles.
- [x] `panels/ch03-sealed-exit.webp`: Sui apoya la oreja en un muro de azulejos detrás de los torniquetes. Ren, a su lado, sostiene el plano con un hueco en blanco.
- [x] `panels/ch03-two-lanterns.webp`: Ren y Kai alzan dos faroles rojos. Los hilos de luz solo envuelven a una de las dos figuras sin rostro.
- [x] `panels/ch03-fumi-map.webp`: Fumi da un croquis doblado a Sui. En un portal oscuro al fondo asoma el borde de un abrigo marrón.

## Capítulo 4 · Testigos de la plaza

Se reutilizan `scenes/urami-plaza.webp`,
`characters/sui-determined.webp`, `panels/arc1-kai-watching.webp`, `panels/ch03-fumi-map.webp`,
`characters/kai-angry.webp` y `scenes/base-sento.webp`.

- [x] `arcs/arc-4.webp`: portada. Yū, con gorra, señala con su linterna de juguete una puerta entreabierta en la plaza olvidada. Ren, Sui y Kai lo siguen con el farol.
- [x] `characters/yuu.webp`: Yū, niño de unos 9 años con gorra y una linterna de juguete, que señala algo fuera de cuadro. Retrato del reparto y viñeta de apertura de c4-02.
- [x] `panels/ch04-empty-house.webp`: mesa vacía en una casa a oscuras, con la marca de un papel arrancado y una nota doblada al lado.

## Capítulo 5 · Lo que pasó ayer

Se reutilizan `scenes/base-sento.webp`,
`characters/hayato-serious.webp`, `characters/ren-determined.webp` y `panels/arc2-sento-map.webp`.

- [x] `arcs/arc-5.webp`: portada. La sala de calderas del sentō, con una caja de madera abierta y tres borrones de tinta que saltan hacia las tuberías. Hayato observa; Ren, Sui y Kai se preparan con el farol.
- [x] `monsters/small-a.webp`: borrón de tinta del tamaño de un gato, con un hueco en lugar de cara, que salta de una caja de madera abierta.
- [x] `panels/ch05-boiler-chase.webp`: dos borrones corren por las tuberías de la sala de calderas. Sui alza el farol y Ren espera detrás de ella.

## Capítulo 6 · El precio del hilo

Se reutilizan `scenes/street-lamps.webp`,
`characters/sui-shaken.webp`, `characters/ren-shaken.webp`, `panels/arc1-hayato-binds.webp` y
`characters/hayato-serious.webp`.

- [x] `arcs/arc-6.webp`: portada. Hayato ata un hilo rojo a la muñeca de un oficinista en un callejón con farolas; detrás, un nanashi hinchado llena el callejón. Ren, Sui y Kai miran; Hiruko observa desde un portal.
- [x] `panels/ch06-wrong-name.webp`: los hilos rojos se rompen y un nanashi se hincha hasta tapar el callejón. Ren retrocede con el farol en alto; en el suelo, una placa con un nombre medio borrado.
- [x] `characters/hiruko.webp`: Hiruko, hombre delgado con abrigo marrón, sonrisa servil y las manos juntas. Retrato del reparto y viñeta de c6-03 y de la práctica.
- [x] `panels/ch06-hiruko-offer.webp`: Hiruko abre el abrigo lleno de amuletos de papel y muestra entre los dedos una ficha con la silueta de una mujer.
- [x] `panels/ch06-hayato-thread.webp`: Hayato ata un hilo rojo a la muñeca de un oficinista asustado; detrás, la tinta del nanashi sube por una alcantarilla.

## Capítulo 7 · Tras el sabueso

Se reutilizan `characters/yuu.webp`,
`characters/hiruko.webp` y `panels/arc2-first-light.webp`.

- [x] `arcs/arc-7.webp`: portada. Un perro callejero demasiado largo mira hacia atrás desde la barandilla del río; Ren, Sui y Kai lo siguen con el farol encendido.
- [x] `scenes/river-alley.webp`: callejón junto al río de noche, con barandilla de hierro, charcos y farolas ámbar. Sin personajes.
- [x] `monsters/hound-disguise.webp`: perro callejero de cuerpo demasiado largo y ojos sin pupila, inmóvil en la barandilla.
- [x] `panels/ch07-rescue.webp`: Ren se interpone con el farol entre el perro alargado y Yū, acorralado contra la barandilla.
- [x] `monsters/hound-revealed.webp`: el sabueso de Sen'na deshecho en trazos de tinta con muchas fauces, bajo luz roja.

## Capítulo 8 · La puerta del túnel

Se reutilizan `monsters/hound-revealed.webp`,
`panels/arc2-first-light.webp` y `scenes/base-sento.webp`.

- [x] `arcs/arc-8.webp`: portada. Una reja oxidada bajo un puente de hierro, abierta hacia un pasaje oscuro; Ren, Sui y Kai bajan con el farol apagado y Hiruko los mira desde la orilla.
- [x] `scenes/tunnel-gate.webp`: reja oxidada bajo un puente junto al río, con una cerradura nueva y brillante; detrás, un pasaje de hormigón que baja a oscuras. Sin personajes.
- [x] `characters/hiruko-smirk.webp`: Hiruko con una sonrisa torcida, mirando por encima del hombro. Viñeta de c8-02 y retrato de sus globos con esa expresión.
- [x] `panels/ch08-tunnel-trap.webp`: la reja se cierra de golpe detrás de Ren, Sui y Kai; al otro lado, Hiruko sonríe con las manos juntas.
- [x] `panels/ch08-sui-fading.webp`: primer plano de Sui en el túnel con media cara borrada por trazos de tinta.
- [x] `panels/ch08-first-knot.webp`: las manos de Ren atan un hilo rojo que sale del farol a la muñeca de Sui.
- [x] `characters/hiruko-shaken.webp`: Hiruko sudando y retrocediendo, con el abrigo abierto y los amuletos revueltos. Viñeta de la práctica y retrato de sus globos con esa expresión.

## Capítulo 9 · El recuerdo de Sui

Se reutilizan `characters/ren-shaken.webp`,
`characters/sui-shaken.webp` y `characters/fumi.webp`.

- [x] `arcs/arc-9.webp`: portada. Sui sostiene una cinta de pelo vieja en el sentō; detrás, por la ventana, las torres del centro parpadean y la radio de Ren crepita.
- [x] `panels/ch09-sui-memento.webp`: Sui, sentada en un banco del sentō, sostiene una cinta de pelo vieja junto a su bufanda roja y la mira sin reconocerla.
- [x] `panels/ch09-radio-voices.webp`: la radio del hombro de Ren suelta una estática dibujada con muchas bocas; Ren se queda inmóvil en una calle de noche. Viñeta de c9-03 y del clímax.
- [x] `characters/radio.webp`: la radio de hombro de Ren en primer plano, con la rejilla del altavoz llena de bocas de tinta diminutas. Retrato de los globos de la radio (las voces que imitan a Fumi y al hermano de Ren).

## Capítulo 10 · La voz del techo

Se reutilizan `characters/hayato-calm.webp` y
`scenes/base-sento.webp`.

- [x] `arcs/arc-10.webp`: portada. La azotea de la torre más alta de noche, entre antenas; Ren, Sui, Kai y Hayato miran la ciudad iluminada y, en el borde, una mujer de traje sin rostro.
- [x] `scenes/tower-rooftop.webp`: azotea de rascacielos de noche con antenas y la ciudad llena de luces eléctricas debajo. Sin personajes.
- [x] `monsters/senna-disguise.webp`: Sen'na disfrazada, una mujer de traje oscuro sin rasgos en la cara, de pie en el borde de la azotea.
- [x] `characters/senna.webp`: retrato de Sen'na para sus globos. Silueta femenina sin rostro con muchas bocas sombreadas en el contorno.
- [x] `panels/ch10-first-voice.webp`: con la ciudad apagada, Ren alza el farol ante Sen'na; de las muchas bocas de su contorno solo una brilla en rojo.
- [x] `monsters/senna-revealed.webp`: la forma real de Sen'na, una masa de siluetas superpuestas, cada una con una boca abierta, bajo luz roja.
- [x] `panels/ch10-sui-name-returns.webp`: la luz roja vuelve a la cara de Sui, que se tambalea con la cinta de pelo en la mano; Kai y Hayato la sostienen.
- [x] `panels/ch10-figure-bridge.webp`: un puente con niebla de noche; al otro lado, una figura espera de espaldas a la ciudad. Ren se acerca con el farol y un reloj de bolsillo.

## Capítulo 11 · El hermano del otro lado

Se reutilizan `panels/ch10-figure-bridge.webp`,
`characters/ren-shaken.webp` y `scenes/base-sento.webp`. Continuidad: Ren tiene una cicatriz fina en el dorso de la
mano izquierda, de la infancia; su hermano sabe cómo se la hizo.

- [x] `arcs/arc-11.webp`: portada. Un puente sobre el río con niebla de madrugada; en un extremo, Ren con el farol; en el otro, un muchacho de abrigo claro con la cara de su hermano.
- [x] `characters/boy.webp`: retrato del muchacho del puente para sus globos. Unos 20 años, rasgos del hermano de Ren (rostro fino, pelo oscuro), abrigo claro, mirada triste.
- [x] `panels/ch11-dropped-key.webp`: una llave con un número junto a los pies de Ren, sobre el asfalto mojado del puente; al fondo, el muchacho mira el reloj de bolsillo que Ren tiene en la mano.
- [x] `scenes/coin-lockers.webp`: pasillo de taquillas de consigna en una estación cerrada de noche, con una puerta abierta y luz de fluorescente apagándose. Sin personajes.
- [x] `panels/ch11-locker-labels.webp`: dentro de una taquilla abierta, tres etiquetas de cartón iguales atadas con hilo y una hoja con horas escritas a mano, sin texto legible.
- [x] `scenes/name-bridge.webp`: puente sobre el río con niebla de madrugada y farolas apagadas, sin personajes. Sirve también para el capítulo 18.

## Capítulo 12 · La lavandería de los turnos

Se reutilizan `scenes/base-sento.webp`,
`characters/hayato-calm.webp`, `characters/hayato-serious.webp` y `characters/hiruko-smirk.webp`. Continuidad: el
sustituto tiene la misma cara y el mismo delantal que el empleado; solo cambian la sonrisa fija y los ojos sin brillo.

- [x] `arcs/arc-12.webp`: portada. Una lavandería de barrio de noche vista desde la calle, con las lavadoras encendidas; en el banco, Ren y Sui; tras el mostrador, un empleado con delantal.
- [x] `scenes/laundromat.webp`: lavandería nocturna con lavadoras en marcha, un banco de plástico, una fila de secadoras al fondo y una lista de turnos escrita a mano en la pared, sin texto legible. Sin personajes.
- [x] `characters/worker.webp`: retrato del empleado de la lavandería para sus globos. Unos 30 años, delantal, ojeras, una lista de turnos en la mano y sonrisa cansada.
- [x] `monsters/substitute-disguise.webp`: el empleado idéntico al del retrato, con el mismo delantal, sonrisa fija y ojos sin brillo.
- [x] `panels/ch12-two-workers.webp`: en primer plano, el empleado de la sonrisa fija; detrás, a través del cristal redondo de una secadora, la misma cara golpea con el puño.
- [x] `panels/ch12-boy-vanishes.webp`: la puerta trasera de la lavandería abierta a un callejón con niebla; el muchacho del puente se aleja con el sustituto.
- [x] `monsters/substitute-revealed.webp`: el sustituto deshecho en etiquetas de papel atadas con hilo, con un hueco donde tenía la cara, bajo luz roja.

## Capítulo 13 · El trato de Hiruko

Se reutilizan `scenes/base-sento.webp`,
`characters/hiruko-smirk.webp`, `characters/hiruko.webp`, `characters/kai-angry.webp`, `characters/kai-neutral.webp`,
`characters/hayato-calm.webp`, `characters/hayato-serious.webp` y `scenes/tunnel-gate.webp`. Continuidad: la carpeta de
Hiruko es de cartón gris con gomas; el reloj de bolsillo del hermano de Ren lleva un puente dibujado en la tapa.

- [x] `arcs/arc-13.webp`: portada. La carpeta abierta de Hiruko sobre la mesa del sentō, con hojas de nombres tachados y sellos rojos; al fondo, desenfocados, Hiruko inclinado en una reverencia y Kai de brazos cruzados.
- [x] `panels/ch13-hiruko-deal.webp`: las manos de Hiruko abren una carpeta gris sobre la mesa; hojas con columnas de nombres tachados con tinta negra y sellos rojos municipales, sin texto legible. Al lado, un plano del río con una reja marcada.
- [x] `panels/ch13-objects-table.webp`: un mapa de 裏町 desplegado sobre la mesa del sentō, con tres casas marcadas en rojo; al lado, un cuaderno pequeño y un reloj de bolsillo con un puente dibujado en la tapa. Sin texto legible.

## Capítulo 14 · Objetos que recuerdan

Se reutilizan `scenes/street-lamps.webp`,
`characters/hayato-calm.webp`, `characters/fumi.webp`, `characters/yuu.webp`, `scenes/urami-plaza.webp`,
`characters/sui-determined.webp` y `panels/arc2-sento-map.webp`. Continuidad: la bufanda de la madre de Yuki es de
lana gris, de punto grueso y muy larga; en su recibidor hay unas zapatillas de hombre grandes y gastadas.

- [x] `arcs/arc-14.webp`: portada. Tres ventanas encendidas en distintos edificios de 裏町 de noche; en cada una se adivina un objeto (un cuaderno, un reloj de bolsillo, una bufanda gris). Abajo, en la calle, Sui y Ren con el farol.
- [x] `panels/ch14-sui-door.webp`: Sui ante una puerta de un bloque de pisos, entreabierta con la cadena puesta; por la rendija asoma media cara de una mujer de unos cincuenta años. Ren espera un paso atrás, con el farol apagado.
- [x] `characters/mother.webp`: retrato de la madre de Yuki para sus globos. Mujer de unos cincuenta años, cansada y amable, con una rebeca y una bufanda de lana gris muy larga entre las manos.

## Capítulo 15 · El depósito a oscuras

Se reutilizan `panels/ch11-dropped-key.webp` y `characters/ren-shaken.webp`. Continuidad:
Nazukeoya nunca muestra la cara; viste un traje de corte antiguo y lleva entre los dedos el mismo hilo rojo del lazo
de los tōmori. Las etiquetas del depósito son de cartón atadas con hilo, iguales a las del andén y la consigna. Los
sustitutos visten uniformes genéricos de oficina municipal, sin emblemas.

- [x] `arcs/arc-15.webp`: portada. Un depósito de objetos perdidos a oscuras, con estanterías altas; una sola luz roja de farol avanza por el pasillo central.
- [x] `scenes/lost-depot.webp`: depósito municipal con estanterías de metal hasta el techo llenas de objetos con etiquetas de cartón (paraguas, zapatos, mochilas, un peluche), a oscuras salvo por un resplandor rojo en el pasillo. Sin personajes.
- [x] `characters/nazukeoya.webp`: retrato de Nazukeoya para sus globos. Silueta a contraluz sin rostro, de espaldas o de tres cuartos, con un traje de corte antiguo y un hilo rojo entre los dedos.
- [x] `panels/ch15-substitutes-line.webp`: bajo una claraboya, una fila de figuras inmóviles con uniformes de oficina municipal; la silueta de Nazukeoya ata una etiqueta en la muñeca de la primera, que tiene la cara del empleado de la lavandería y acaba de abrir los ojos.
- [x] `panels/ch15-boy-confesses.webp`: el muchacho en un pasillo estrecho bajo la luz roja del farol; los bordes de su cara (la de Nao) tiemblan y se corren como tinta mojada. Al fondo, una puerta con una etiqueta atada al pomo.

## Capítulo 16 · Lo que cuesta devolver

Se reutilizan `scenes/lost-depot.webp`, `characters/hayato-serious.webp`,
`characters/worker.webp`, `characters/hiruko-smirk.webp`, `characters/yuu.webp`, `characters/kai-angry.webp`,
`characters/sui-determined.webp` y `characters/fumi.webp`. Continuidad: Nao tiene unos treinta años, el pelo largo
y descuidado y los rasgos del muchacho, pero mayor; su abrigo oscuro le queda grande y lleva en el codo izquierdo una
costura torcida de puntadas enormes, cosida por Ren de niño. El hilo rojo del lazo de Hayato queda atado a la muñeca
de Yuki. El farol de Hayato, apagado, pasa a las manos de Ren.

- [x] `arcs/arc-16.webp`: portada. Primer plano de la manga de un abrigo oscuro con una costura torcida de puntadas grandes; una mano joven la sujeta. Luz roja de farol desde abajo.
- [x] `characters/nao.webp`: retrato de Nao, el hermano de Ren. Hombre de unos treinta años sentado entre cajas etiquetadas, mirada vacía, pelo largo, abrigo oscuro que le queda grande con una costura torcida en la manga.
- [x] `panels/ch16-sleeve-seam.webp`: las manos de Ren sobre la manga de un abrigo viejo; una costura torcida, de puntadas grandes y desiguales, cruza el codo. Luz roja de farol.
- [x] `panels/ch16-hayato-name-stolen.webp`: en la calle frente a la puerta de carga del depósito, Hayato sostiene un hilo rojo que se pierde calle abajo; a su espalda, un nanashi alargado y sin cara se aleja arrastrando un trazo de tinta con forma de nombre, sin letras legibles.
- [x] `monsters/thief-revealed.webp`: el nanashi ladrón bajo la luz roja: un cuerpo largo y sin cara, casi un trazo de pincel, que se arrastra por el asfalto llevando consigo una mancha de tinta con forma de nombre.

## Capítulo 17 · La célula de Kai

Se reutilizan `scenes/base-sento.webp`, `characters/ren-shaken.webp`,
`scenes/school-hallway.webp` y `characters/kai-neutral.webp`. Continuidad: la escuela de la célula de Mio está cerrada
desde hace años, al otro lado del río; su aula tiene los pupitres apilados contra la pared y una pizarra llena de
marcas. Mio lleva gafas de montura fina, el pelo recogido y un farol rojo plegado colgado de la cadera. Los otros dos
tōmori de la célula (un chico alto con un farol de bambú y una chica callada con un farol pequeño de papel) no tienen
nombre ni voz. El hilo rojo del horario es igual al de las etiquetas del depósito.

- [x] `arcs/arc-17.webp`: portada. Un aula de escuela a oscuras vista desde la puerta; cuatro faroles distintos (uno rojo plegado, uno de bambú, uno pequeño de papel y el de Kai) iluminan una pizarra con un plano y marcas rojas.
- [x] `characters/mio.webp`: retrato de Mio para sus globos. Tōmori de unos veinte años, con gafas de montura fina y el pelo recogido, un farol rojo plegado en la cadera y los brazos cruzados; gesto mandón y una media sonrisa burlona.
- [x] `panels/ch17-old-cell.webp`: aula a oscuras con los pupitres apilados. Junto a la pizarra esperan tres tōmori con faroles distintos (rojo plegado, de bambú, pequeño de papel); Kai, mojado, se ha parado en la puerta. Ren y Sui asoman detrás de él.
- [x] `panels/ch17-train-timetable.webp`: el horario impreso de una estación, sin texto legible, iluminado por luz roja de farol; un hilo rojo está atado alrededor de la primera fila de la mañana.

## Capítulo 18 · El primer tren

Se reutilizan `scenes/platform.webp`, `characters/nazukeoya.webp`,
`characters/hayato-serious.webp` y `scenes/name-bridge.webp`. Continuidad: amanece; la niebla del río se vuelve gris
clara y la luz eléctrica de la estación queda al fondo. El primer expreso es un tren de cercanías corriente, sin logotipos.
Kai lleva un hilo rojo atado a la muñeca de Ren, y Mio otro a la de Kai. Nao viste el abrigo oscuro con la costura
torcida. Haku es el muchacho con rasgos propios: más joven y suave que Nao, pelo claro y corto, el mismo abrigo claro.
Hiruko sube al tren con su carpeta.

- [x] `arcs/arc-18.webp`: portada. El primer tren de la mañana cruza el puente del río entre la niebla; en la barandilla, varios faroles rojos encendidos en fila.
- [x] `panels/ch18-false-order.webp`: Sui en un rincón oscuro bajo el andén, con la radio pegada a la oreja y el farol en la otra mano; el cielo empieza a clarear detrás de la estación.
- [x] `panels/ch18-boy-lets-go.webp`: el muchacho en mitad del puente, con una mano en el pecho como si se quitara algo; los rasgos de su cara (la de Nao) se borran en trazos de tinta. A su lado, Nao lo mira sin entender.
- [x] `panels/ch18-hayato-name-returns.webp`: luz roja sobre la cara de Hayato, que abre los ojos como si despertara; delante, de espaldas, Ren sostiene en alto el farol de Hayato. Un trazo de tinta se deshace entre los dos.
- [x] `panels/ch18-nao-hears.webp`: Nao se vuelve al oír a Ren, con los ojos por fin vivos; detrás pasa el primer tren, borroso por la velocidad.
- [x] `characters/haku.webp`: retrato de Haku para sus globos. El muchacho sin la cara de Nao: rasgos propios, más suaves, pelo claro y corto, abrigo claro; sonrisa tímida.
- [x] `panels/ch18-haku-register.webp`: un cuaderno abierto sobre la mesa del sentō, con dos líneas escritas a mano sin texto legible; Ren sostiene el lápiz y Haku mira por encima de su hombro.

## Fondos añadidos para el remake de Tokio

Generados con ImageGen integrado; WebP 1080×1350, calidad 82. Sin texto ni personajes.

- [x] `scenes/sento-boiler-room.webp`: Sala de calderas del sentō: caja de entrenamiento abierta, tuberías y caldera, sin personajes.
- [x] `scenes/river-tunnel-interior.webp`: Interior del túnel del río, reja atrás, tuberías y grieta en el techo. Sin personajes.
- [x] `scenes/fumi-home-interior.webp`: Casa de Fumi vista desde la puerta, mesa baja, nota y lámpara de aceite. Sin personajes.

- [x] `scenes/apartment-hallway.webp`: descansillo del bloque de Yuki, puerta con cadena y calzado visible al fondo, sin personajes. ImageGen integrado, WebP 1080×1350, calidad 82.

- [x] `scenes/old-cell-classroom.webp`: aula de la antigua célula de Kai: pizarra sin texto, pupitres apilados, mapa y tres faroles distintos, sin personajes. ImageGen integrado, WebP 1080×1350, calidad 82.
