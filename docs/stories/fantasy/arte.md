# Dirección de arte: historia de fantasía

Guía para el agente que genera las imágenes (Codex). La historia y los personajes están en
[biblia.md](biblia.md). Las reglas comunes del proyecto (formato WebP, peso, sin texto) siguen
`docs/design/assets.md`.

Todo lo de este documento es **Propuesta:** salvo las reglas que vienen de `docs/direccion-remake.md`
(sin texto dentro del dibujo, viñeta grande al abrir cada escena, retrato del personaje que habla).

---

## 1. Estilo: manga de fantasía pintado

**Qué es.** Línea de tinta firme y limpia, como en el manga, con **acuarela suave** encima y una
textura ligera de trama solo en las sombras. Luz de día o de interior cálido, aire y profundidad
en los paisajes.

**Por qué.**
- **Se distingue de Tokio** al primer vistazo: Tokio es nocturno, de cel plano, con dos tonos de
  sombra y un solo acento rojo. Esta historia es diurna, pintada y con un acento de color por reino.
  Quien cambia de historia sabe en qué mundo está.
- **Conserva la identidad manga de la app:** la línea de tinta, la trama en las sombras y el
  encuadre de viñeta son los mismos recursos, así que convive con la navegación manga sin chocar.
- **Sirve a la trama:** la acuarela permite que los tres reinos se lean por su luz y su color, y que
  la historia se oscurezca por actos (más contraste y menos saturación en los actos III y IV) sin
  cambiar de estilo.

## 2. Paleta

| Uso | Color |
|---|---|
| Base común | Crema pergamino, blanco abedul, verde musgo, azul pizarra, gris piedra |
| Rhenmark | Acento **rojo vino** y marrón roble; luz dorada de tarde |
| Zarjana | Acento **bermellón y oro** sobre blanco nieve; luz fría de mañana |
| Akitsu | Acento **índigo** y verde cedro; luz difusa de niebla |
| Magia (sellos) | Blanco azulado luminoso, con borde fino |
| Signos del demonio | Negro carbón con brasa naranja apagada; único color "sucio" del mundo |
| Tanya | Cobre y plata (pelo y aretes) |

No usar el rojo de farol de papel de Tokio como acento, ni faroles rojos de papel.

## 3. Línea y acabado

- Tinta marrón oscuro (no negra pura), grosor variable, contornos cerrados.
- Acuarela en capas planas con bordes suaves; trama de puntos solo en sombras profundas.
- Rostros expresivos y legibles a 640 px; ojos de tamaño manga moderado, no exagerado.
- Fondos con perspectiva clara; los personajes se recortan bien contra ellos.

## 4. Motivos por reino

| Reino | Arquitectura y paisaje | Objetos y ropa |
|---|---|---|
| **Rhenmark** | Castillos de piedra sobre acantilados de río, aldeas de entramado de madera, molinos de agua, robledales, viñedos en terraza | Armaduras de placas, escudos con robles, jarras de cerámica, gremios con herramientas |
| **Zarjana** | Ciudades de madera tallada con marcos de ventana decorados, cúpulas de bulbo genéricas sin símbolos religiosos, abedules, llanuras nevadas, ríos helados | Sobrevestes blancas bordadas en rojo, gorros de piel, pañuelos estampados, sables curvos, trineos |
| **Akitsu** | Montañas con niebla, cedros, terrazas de arroz, puentes de madera, portales de madera sin inscripciones | Ropa de viaje cruzada, cordones trenzados, morrales de hierbas, paraguas de papel |

**Sellos de magia:** formas geométricas de luz (hexágonos, círculos concéntricos, líneas rectas).
Nunca se parecen a letras, runas legibles ni a ningún alfabeto real.

**Signo del demonio:** círculo roto con siete puntas, quemado en la superficie.

## 5. Pauta común del prompt

Se antepone a cada prompt de la tabla:

> *Original fantasy manga illustration, clean confident dark-brown ink linework with soft layered watercolor washes and light dot screentone only in deep shadows, airy daylight lighting, base palette of parchment cream, birch white, moss green and slate blue. Eurasian-inspired invented fantasy world. Original characters only, do not reproduce any existing series, film, game or historical person. Magic appears as geometric glowing pale-blue shapes, never as letters or runes. No text, no letters, no writing, no speech balloons, no panel border, no watermark.*

Para retratos se añade:

> *Bust portrait, character centered, shoulders visible, simple soft watercolor background in the character's kingdom accent colour, consistent character design.*

## 6. Rasgos de continuidad

| Personaje | Rasgos |
|---|---|
| Aljoscha | Hombre de unos 18 años, pelo castaño rizado y corto, pecas, sonrisa abierta. Cota de malla ligera sobre túnica bermellón, cinturón bordado, espada recta de empuñadura sencilla. |
| Brunhild | Mujer de unos 20 años, alta y ancha de hombros, trenza rubia corta, mandíbula firme, mirada seria. Armadura de placas gastada, escudo torre de madera y hierro con un roble grabado. |
| Tsuru | Mujer de unos 19 años, pelo negro largo atado con un cordón blanco, rostro sereno. Ropa de viaje cruzada gris claro con mangas estampadas de plumas de grulla, morral de hierbas cruzado. Su magia de curación son plumas de luz blanca. |
| Volker | Hombre de unos 22 años, delgado y alto, coleta castaña larga, gafas redondas de metal, sonrisa nerviosa. Abrigo verde musgo con muchos bolsillos. Sus escudos son hexágonos pequeños de luz azul pálido que flotan junto a su mano. |
| Vasilisa | Mujer de unos 45 años, trenza gris larga, cicatriz que cruza la ceja izquierda, mirada tranquila. Cota de malla bajo sobreveste blanca con bordados rojos, capa corta, sable curvo al costado. |
| Tanya | Mujer de unos 30 años, pelo cobrizo bajo un pañuelo bordado, ojos entornados, sonrisa de lado. Abrigo largo con ribete de piel, aretes de plata en forma de media luna, muchos anillos. |

## 7. Imágenes del capítulo 1

Rutas bajo `apps/web/public/stories/fantasy/`. Tamaños: viñetas y fondos 4:5 (1080×1350),
portada 2:1 (1080×600), retratos 1:1 (640×640). Los fondos de novela visual van sin personajes.
Las imágenes son las mismas para alemán, ruso y japonés.

| Ruta final | Estado | Formato | Descripción | Prompt de generación |
|---|---|---|---|---|
| `stories/fantasy/covers/ch01.webp` | Pendiente de encargar | 2:1 · 1080×600 | Portada: los cuatro jóvenes y Vasilisa en la puerta del cuartel de Zarjana, mañana de invierno. | Wide banner, a winter morning at the carved wooden gate of a royal guard barracks in a snowy birch-wood city with generic onion domes. Five figures seen from behind, walking out: a veteran woman captain with a long grey braid and red-embroidered white surcoat leading, a curly-haired young knight, a tall broad young woman with a tower shield, a lanky young mage in a moss-green coat, and a young healer with long black hair tied with white cord. Vermilion and gold accents on snow white. |
| `stories/fantasy/panels/ch01-cold-open.webp` | Pendiente de encargar | 4:5 · 1080×1350 | Apertura: noche en una aldea; la rueda del molino está cubierta de hielo y una mujer, de espaldas en el tejado, deja ver el brillo de sus aretes. | Night in a sleeping wooden village by a river, the water wheel of a mill completely frozen with long icicles, the river frozen still. On the mill roof a woman seen from behind, copper hair under an embroidered headscarf, long fur-trimmed coat, silver crescent earrings catching the moonlight. Cool blue night watercolor, the only warm light a small window far away. |
| `stories/fantasy/panels/ch01-l1-gate.webp` | Pendiente de encargar | 4:5 · 1080×1350 | L1: Aljoscha, sonriente, llega a la puerta del cuartel; Brunhild la bloquea con su escudo. | Low angle at a carved wooden barracks gate in snow. A cheerful curly-haired young knight with freckles, light chainmail over a vermilion tunic and a straight sword, waves. In front of the gate a tall broad-shouldered young woman with a short blonde braid in worn plate armour stands firm behind a huge oak-engraved tower shield, serious look. Morning light. |
| `stories/fantasy/panels/ch01-l2-courtyard.webp` | Pendiente de encargar | 4:5 · 1080×1350 | L2: en el patio, Volker hace flotar un escudo de luz y Tsuru venda la mano de Aljoscha; al fondo llega Vasilisa. | Snowy barracks courtyard with training dummies. A lanky young man with round glasses and a moss-green coat holds up a small floating hexagon of pale-blue light. A calm young woman with long black hair tied with white cord, grey travel clothes with crane-feather sleeves, bandages the hand of a sheepish curly-haired young knight. In the background a veteran woman captain with a grey braid and scar walks in. |
| `stories/fantasy/panels/ch01-l3-map.webp` | Pendiente de encargar | 4:5 · 1080×1350 | L3: Vasilisa extiende un mapa sin letras del continente sobre una mesa; los cuatro se inclinan a mirarlo. | Interior of a wooden hall with carved beams and a warm stove. A veteran woman captain with a long grey braid spreads a large hand-painted map on a table: an invented continent with three regions marked only by drawings (oak forests and castles to the west, birch plains and domes in the middle, misty mountains and islands to the east). No writing on the map. Four young people lean over it. Top-down three-quarter view. |
| `stories/fantasy/panels/ch01-l4-letter.webp` | Pendiente de encargar | 4:5 · 1080×1350 | L4: Vasilisa sostiene una carta sellada; en el sello de cera hay un molino dibujado. Los jóvenes, detrás, esperan. | Close-up of a veteran woman captain's gloved hands holding a folded letter with a wax seal stamped with a small water-mill drawing, no writing visible. Behind her, slightly out of focus, a curly-haired young knight grinning, a tall woman with a tower shield, a mage with round glasses and a healer with long black hair. Window light. |
| `stories/fantasy/panels/ch01-closing.webp` | Pendiente de encargar | 4:5 · 1080×1350 | Cierre: el grupo llega a la aldea de día; el molino helado y, en el tejado, la misma mujer que sonríe hacia ellos. | Daylight in a snowy wooden village. The frozen water mill in the centre. In the foreground five travellers seen from behind (grey-braided captain, curly-haired knight, tall shield woman, mage in green coat, black-haired healer). On the mill roof a woman with copper hair under an embroidered headscarf and silver crescent earrings sits lazily and smiles down at them, half-lidded eyes. |
| `stories/fantasy/backgrounds/barracks-gate.webp` | Pendiente de encargar | 4:5 · 1080×1350 | Fondo: puerta de madera tallada del cuartel en la nieve. Sin personajes. | Background only, no characters. Carved wooden gate of a royal guard barracks in a snowy city of wooden houses with decorated window frames and generic onion domes behind, birch trees, morning light. Key elements centred so a horizontal crop keeps them. |
| `stories/fantasy/backgrounds/barracks-courtyard.webp` | Pendiente de encargar | 4:5 · 1080×1350 | Fondo: patio de entrenamiento nevado con muñecos de paja y armero. Sin personajes. | Background only, no characters. Snowy training courtyard enclosed by wooden galleries, straw training dummies, a weapon rack with shields and swords, footprints in the snow, soft morning light. |
| `stories/fantasy/backgrounds/map-hall.webp` | Pendiente de encargar | 4:5 · 1080×1350 | Fondo: sala de madera con estufa de azulejos y mesa grande. Sin personajes. | Background only, no characters. Warm wooden hall with carved beams, a large tiled stove, a long table with a rolled map and candles, embroidered cloth on the walls, window with falling snow. |
| `stories/fantasy/backgrounds/village-mill.webp` | Pendiente de encargar | 4:5 · 1080×1350 | Fondo: aldea de día con el molino helado. Sin personajes. | Background only, no characters. Snowy wooden village on a frozen river, the water wheel of a mill encased in ice with long icicles, smoke from chimneys, birch forest behind, pale daylight. |
| `stories/fantasy/characters/aljoscha-neutral.webp` | Pendiente de encargar | 1:1 · 640×640 | Aljoscha, expresión neutral y amable. | Young man about 18, short curly chestnut hair, freckles, friendly relaxed expression, light chainmail over a vermilion tunic, embroidered belt, hilt of a straight sword at the shoulder. |
| `stories/fantasy/characters/aljoscha-grin.webp` | Pendiente de encargar | 1:1 · 640×640 | Aljoscha, sonrisa enorme y entusiasta. | Same young man, short curly chestnut hair, freckles, wide enthusiastic grin, eyes bright, one fist raised, light chainmail over a vermilion tunic. |
| `stories/fantasy/characters/brunhild-neutral.webp` | Pendiente de encargar | 1:1 · 640×640 | Brunhild, seria y tranquila. | Young woman about 20, tall and broad-shouldered, short blonde braid, firm jaw, calm serious look, worn plate armour, rim of an oak-engraved tower shield at the edge. |
| `stories/fantasy/characters/brunhild-annoyed.webp` | Pendiente de encargar | 1:1 · 640×640 | Brunhild, molesta, con los brazos cruzados. | Same young woman, short blonde braid, arms crossed over plate armour, one eyebrow raised, annoyed look. |
| `stories/fantasy/characters/tsuru-neutral.webp` | Pendiente de encargar | 1:1 · 640×640 | Tsuru, serena y atenta. | Young woman about 19, long black hair tied with a white cord, serene attentive expression, light grey wrap travel clothes with crane-feather patterned sleeves, strap of an herb satchel across the chest. |
| `stories/fantasy/characters/tsuru-curious.webp` | Pendiente de encargar | 1:1 · 640×640 | Tsuru, curiosa, inclinando la cabeza. | Same young woman, long black hair tied with white cord, head tilted, curious wide eyes, a small feather of white light hovering over her palm. |
| `stories/fantasy/characters/volker-neutral.webp` | Pendiente de encargar | 1:1 · 640×640 | Volker, con una sonrisa nerviosa. | Young man about 22, lanky, long chestnut ponytail, round metal glasses, nervous smile, moss-green coat with many pockets. |
| `stories/fantasy/characters/volker-proud.webp` | Pendiente de encargar | 1:1 · 640×640 | Volker, orgulloso, con un escudo de luz junto a la mano. | Same young man, round glasses, ponytail, proud smile, holding up a small floating hexagon of pale-blue light beside his hand, moss-green coat. |
| `stories/fantasy/characters/vasilisa-neutral.webp` | Pendiente de encargar | 1:1 · 640×640 | Vasilisa, mirada tranquila con un punto de ironía. Es también el retrato de la narradora. | Woman about 45, long grey braid over the shoulder, scar crossing the left eyebrow, calm slightly ironic look, chainmail under a white surcoat with red embroidery, short cape. |
| `stories/fantasy/characters/vasilisa-stern.webp` | Pendiente de encargar | 1:1 · 640×640 | Vasilisa, seria y firme, con la mano en el sable. | Same woman, long grey braid, scar across the left eyebrow, stern commanding look, hand resting on the hilt of a curved sabre, white surcoat with red embroidery. |

**Tanya** no habla en el capítulo 1: solo aparece en las viñetas. Sus retratos (`tanya-neutral`,
`tanya-smirk`) se encargan con el capítulo en que hable por primera vez.

## 8. Reutilización

- Los fondos de novela visual se reutilizan en cualquier escena del mismo lugar.
- Cada personaje suma expresiones solo cuando una escena las pide; la lista de cada capítulo
  reutiliza primero las existentes.
- El mapa de L3 puede volver como fondo en capítulos posteriores.
