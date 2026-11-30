# Dirección de arte: historia de fantasía

Guía para el agente que genera las imágenes (Codex). La historia y los personajes están en
[biblia.md](biblia.md). Las reglas comunes del proyecto (formato WebP, peso, sin texto) siguen
`docs/design/assets.md`.

Todo lo de este documento es **Propuesta:** salvo las reglas que vienen de `docs/direccion-remake.md`
(sin texto dentro del dibujo, viñeta grande al abrir cada escena, retrato del personaje que habla).

---

## 1. Estilo: anime de fantasía de los 90 con toques de finales de los 2010

Decisión del usuario (2026-11-29). **Base:** anime de fantasía de los noventa, con personajes
estilizados de proporciones largas y elegantes, en cel con sombras planas y fondos pintados a mano.
El tono es **dark fantasy moderado**: hay peligro, ruinas y signos del demonio, pero sin gore y
dejando siempre luz y color en la escena. **Acentos:** en ciertas escenas y matices se toman recursos
del anime de finales de los 2010: iluminación de composición digital (*bloom* suave, rayos de luz,
partículas de magia, profundidad de campo) y gradación de color cinematográfica.

**Cuándo se usa cada uno:**
- **Base de los 90:** retratos, escenas cotidianas, fondos de los reinos y la mayoría de las viñetas.
- **Acentos de los 2010:** momentos de magia (sellos, el amuleto, la intangibilidad de Tanya),
  apariciones del signo del demonio, clímax de capítulo y portadas.

**Por qué funciona con el resto de la app:**
- **Se distingue de Tokio,** que comparte el cel de los 90 pero es nocturno, de tinta índigo y con un
  solo acento rojo. Esta historia es mayormente diurna, con fondos pintados más cálidos y un acento
  de color por reino.
- **Sirve a la trama:** la historia puede oscurecerse por actos, con más contraste y menos saturación
  en los actos III y IV, sin cambiar de estilo.

## 2. Paleta

| Uso | Color |
|---|---|
| Base común | Crema pergamino, blanco abedul, verde musgo, azul pizarra, gris piedra |
| Rhenmark | Acento **rojo vino** y marrón roble; luz dorada de tarde |
| Zarjana | Acento **bermellón y oro** sobre blanco nieve; luz fría de mañana |
| Akitsu | Acento **índigo** y verde cedro; luz difusa de niebla |
| Magia (sellos) | Blanco azulado luminoso, con borde fino, salvo las paletas propias de cada personaje |
| Signos del demonio | Negro carbón con brasa naranja apagada; único color "sucio" del mundo |
| Tanya | Carbón en el abrigo y su ribete de pelo. Negro en el vestido, los guantes y el pelo. Mechones blancos, maquillaje negro con un toque ciruela y aretes de plata |
| Hechizos de Tanya (decidido) | Morado amatista con brillos lila, también en los rastros que deja su magia |

No usar el rojo de farol de papel de Tokio como acento, ni faroles rojos de papel.

## 3. Línea y acabado

- Línea fina y limpia de cel de los 90, en marrón oscuro o índigo (no negro puro), con contornos cerrados.
- Sombras planas en dos tonos y brillos duros en el pelo y en el metal de las armaduras.
- Personajes estilizados con ojos almendrados de tamaño moderado, rostros legibles a 640 px y siluetas
  reconocibles por reino.
- Fondos pintados a mano con perspectiva clara, de modo que los personajes se recorten bien contra ellos.
- Acentos de los 2010, solo donde se indique: *bloom*, rayos de luz, partículas y desenfoque de fondo.

## 4. Motivos por reino

| Reino | Arquitectura y paisaje | Objetos y ropa |
|---|---|---|
| **Rhenmark** | Castillos de piedra sobre acantilados de río, aldeas de entramado de madera, molinos de agua, robledales, viñedos en terraza | Armaduras de placas, escudos con robles, jarras de cerámica, gremios con herramientas |
| **Zarjana** | Ciudades de madera tallada con marcos de ventana decorados, cúpulas de bulbo genéricas sin símbolos religiosos, abedules, llanuras nevadas, ríos helados | Sobrevestes blancas bordadas en rojo, gorros de piel, pañuelos estampados, sables curvos, trineos |
| **Akitsu** | Montañas con niebla, cedros, terrazas de arroz, puentes de madera, portales de madera sin inscripciones | Ropa de viaje cruzada, cordones trenzados, morrales de hierbas, paraguas de papel |

**Sellos de magia:** formas geométricas de luz (hexágonos, círculos concéntricos, líneas rectas).
Nunca se parecen a letras, runas legibles ni a ningún alfabeto real. En el molino, el hechizo
de Tanya se reconoce por el brillo morado bajo el hielo de la rueda y unas partículas lila.

**Signo del demonio:** círculo roto con siete puntas, quemado en la superficie.

**Escala del molino:** el edificio de dos plantas y su rueda grande deben leerse completos
en los planos del tejado. Tanya conserva proporciones humanas respecto a las puertas, al
tejado y al resto del grupo, también cuando se vuelve intangible. Para el contrapicado,
la cámara se coloca a ras del suelo y a distancia suficiente para conservar esa escala.

## 5. Pauta común del prompt

Se antepone a cada prompt de la tabla:

> *Original 1990s fantasy anime illustration, hand-painted cel style with thin clean dark-brown linework, two-tone flat cel shading and painted backgrounds, elegant stylized characters with long proportions and almond eyes, moderate dark-fantasy mood (danger and ruins but never gory, always some warm light), base palette of parchment cream, birch white, moss green and slate blue. Eurasian-inspired invented fantasy world. Original characters only, do not reproduce any existing series, film, game or historical person. Magic seals appear as glowing geometric shapes, typically pale blue unless a character's palette specifies otherwise. Tanya's spells and their residual glow are always violet, from amethyst to lilac. Magic never appears as letters or runes. No text, no letters, no writing, no speech balloons, no panel border, no watermark.*

Para escenas marcadas como **acento 2010** (magia, signo del demonio, clímax, portadas) se añade:

> *With late-2010s anime digital compositing touches: soft bloom, volumetric light rays, glowing magic particles, shallow depth of field and cinematic color grading, keeping the 1990s cel character rendering.*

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
| Tanya | Bruja joven de unos 30 años, de aire vampírico y espectral, con una estética emo. Piel de marfil frío, pómulos marcados, ojos entornados con sombra de carbón ahumada, delineado negro alado y un toque ciruela. Sonrisa de lado con labial negro mate. Pelo largo, ondulado y negro, con dos mechones blancos que enmarcan el rostro como parte del peinado. Lleva la cabeza descubierta, un abrigo amplio color carbón, con caída suelta y ribete de pelo oscuro en el cuello y los puños, abierto sobre un vestido largo negro de bajo vaporoso, guantes negros ajustados y aretes de plata en forma de media luna. Sus hechizos brillan en morado. |

## 7. Imágenes del capítulo 1

Rutas bajo `apps/web/public/stories/fantasy/`. Tamaños: viñetas y fondos 4:5 (1080×1350),
portada 2:1 (1080×600), retratos 1:1 (640×640). Los fondos de novela visual van sin personajes.
Las imágenes son las mismas para alemán, ruso y japonés.

**Acento 2010:** el prompt de estas imágenes se completa con el añadido de §5: `covers/ch01.webp`,
`panels/ch01-cold-open.webp` (el hielo mágico del molino), `panels/ch01-l2-courtyard.webp` (el escudo
de luz de Volker), `panels/ch01-closing.webp` (el clímax) y `characters/volker-proud.webp`. Las demás
usan solo la base de los 90.

| Ruta final | Estado | Formato | Descripción | Prompt de generación |
|---|---|---|---|---|
| `stories/fantasy/covers/ch01.webp` | Integrada | 2:1 · 1080×600 | Portada: los cuatro jóvenes y Vasilisa en la puerta del cuartel de Zarjana, mañana de invierno. | Wide banner, a winter morning at the carved wooden gate of a royal guard barracks in a snowy birch-wood city with generic onion domes. Five figures seen from behind, walking out: a veteran woman captain with a long grey braid and red-embroidered white surcoat leading, a curly-haired young knight, a tall broad young woman with a tower shield, a lanky young mage in a moss-green coat, and a young healer with long black hair tied with white cord. Vermilion and gold accents on snow white. |
| `stories/fantasy/panels/ch01-cold-open.webp` | Integrada | 4:5 · 1080×1350 | Apertura nocturna: Tanya, de espaldas en el tejado, deja ver el brillo de un arete. La rueda congelada conserva un rastro de magia morada. | Night in a sleeping wooden village by a frozen river. The mill wheel is encased in ice with long icicles, with restrained amethyst light beneath the ice and a few lilac particles. On the roof, show Tanya from behind as a ghostly, vampire-like silhouette: long wavy jet-black hair with two deliberate white streaks, bare head, a loose draped charcoal winter coat with a broad dark fur collar and fur cuffs, worn open over a long black dress with a wispy hem, fitted black gloves and a silver crescent earring catching the moonlight. Cool blue night watercolor, with a warm window far away. |
| `stories/fantasy/panels/ch01-l1-gate.webp` | Integrada | 4:5 · 1080×1350 | L1: Aljoscha, sonriente, llega a la puerta del cuartel; Brunhild la bloquea con su escudo. | Low angle at a carved wooden barracks gate in snow. A cheerful curly-haired young knight with freckles, light chainmail over a vermilion tunic and a straight sword, waves. In front of the gate a tall broad-shouldered young woman with a short blonde braid in worn plate armour stands firm behind a huge oak-engraved tower shield, serious look. Morning light. |
| `stories/fantasy/panels/ch01-l2-courtyard.webp` | Integrada | 4:5 · 1080×1350 | L2: en el patio, Volker hace flotar un escudo de luz y Tsuru venda la mano de Aljoscha; al fondo llega Vasilisa. | Snowy barracks courtyard with training dummies. A lanky young man with round glasses and a moss-green coat holds up a small floating hexagon of pale-blue light. A calm young woman with long black hair tied with white cord, grey travel clothes with crane-feather sleeves, bandages the hand of a sheepish curly-haired young knight. In the background a veteran woman captain with a grey braid and scar walks in. |
| `stories/fantasy/panels/ch01-l3-map.webp` | Integrada | 4:5 · 1080×1350 | L3: Vasilisa extiende un mapa sin letras del continente sobre una mesa; los cuatro se inclinan a mirarlo. | Interior of a wooden hall with carved beams and a warm stove. A veteran woman captain with a long grey braid spreads a large hand-painted map on a table: an invented continent with three regions marked only by drawings (oak forests and castles to the west, birch plains and domes in the middle, misty mountains and islands to the east). No writing on the map. Four young people lean over it. Top-down three-quarter view. |
| `stories/fantasy/panels/ch01-l4-letter.webp` | Integrada | 4:5 · 1080×1350 | L4: Vasilisa sostiene una carta sellada; en el sello de cera hay un molino dibujado. Los jóvenes, detrás, esperan. | Close-up of a veteran woman captain's gloved hands holding a folded letter with a wax seal stamped with a small water-mill drawing, no writing visible. Behind her, slightly out of focus, a curly-haired young knight grinning, a tall woman with a tower shield, a mage with round glasses and a healer with long black hair. Window light. |
| `stories/fantasy/panels/ch01-closing.webp` | Integrada | 4:5 · 1080×1350 | Cierre: el grupo llega de día al molino helado. Tanya, con aire espectral, sonríe desde el tejado. El hielo aún brilla en morado. | Daylight in a snowy wooden village. A frozen water mill in the centre with a residual amethyst glow under the wheel's ice and a few lilac particles. In the foreground five travellers seen from behind (grey-braided captain, curly-haired knight, tall shield woman, mage in green coat, black-haired healer). The same youthful witch from the opening sits lazily on the roof and smiles down at them: cool ivory skin, sharp cheekbones, half-lidded eyes with smoked charcoal shadow, winged black eyeliner and a hint of plum, a crooked smile with matte black lipstick, long wavy jet-black hair with two deliberate white face-framing streaks, bare head, a loose draped charcoal winter coat with a broad dark fur collar and fur cuffs, worn open over a long black dress with a wispy hem, fitted black gloves and silver crescent earrings. Keep the rest of the scene in natural daylight. |
| `stories/fantasy/backgrounds/barracks-gate.webp` | Integrada | 4:5 · 1080×1350 | Fondo: puerta de madera tallada del cuartel en la nieve. Sin personajes. | Background only, no characters. Carved wooden gate of a royal guard barracks in a snowy city of wooden houses with decorated window frames and generic onion domes behind, birch trees, morning light. Key elements centred so a horizontal crop keeps them. |
| `stories/fantasy/backgrounds/barracks-courtyard.webp` | Integrada | 4:5 · 1080×1350 | Fondo: patio de entrenamiento nevado con muñecos de paja y armero. Sin personajes. | Background only, no characters. Snowy training courtyard enclosed by wooden galleries, straw training dummies, a weapon rack with shields and swords, footprints in the snow, soft morning light. |
| `stories/fantasy/backgrounds/map-hall.webp` | Integrada | 4:5 · 1080×1350 | Fondo: sala de madera con estufa de azulejos y mesa grande. Sin personajes. | Background only, no characters. Warm wooden hall with carved beams, a large tiled stove, a long table with a rolled map and candles, embroidered cloth on the walls, window with falling snow. |
| `stories/fantasy/backgrounds/village-mill.webp` | Integrada | 4:5 · 1080×1350 | Fondo: aldea de día con el molino helado. Sin personajes. | Background only, no characters. Snowy wooden village on a frozen river, the water wheel of a mill encased in ice with long icicles, smoke from chimneys, birch forest behind, pale daylight. |
| `stories/fantasy/characters/aljoscha-neutral.webp` | Integrada | 1:1 · 640×640 | Aljoscha, expresión neutral y amable. | Young man about 18, short curly chestnut hair, freckles, friendly relaxed expression, light chainmail over a vermilion tunic, embroidered belt, hilt of a straight sword at the shoulder. |
| `stories/fantasy/characters/aljoscha-grin.webp` | Integrada | 1:1 · 640×640 | Aljoscha, sonrisa enorme y entusiasta. | Same young man, short curly chestnut hair, freckles, wide enthusiastic grin, eyes bright, one fist raised, light chainmail over a vermilion tunic. |
| `stories/fantasy/characters/brunhild-neutral.webp` | Integrada | 1:1 · 640×640 | Brunhild, seria y tranquila. | Young woman about 20, tall and broad-shouldered, short blonde braid, firm jaw, calm serious look, worn plate armour, rim of an oak-engraved tower shield at the edge. |
| `stories/fantasy/characters/brunhild-annoyed.webp` | Integrada | 1:1 · 640×640 | Brunhild, molesta, con los brazos cruzados. | Same young woman, short blonde braid, arms crossed over plate armour, one eyebrow raised, annoyed look. |
| `stories/fantasy/characters/tsuru-neutral.webp` | Integrada | 1:1 · 640×640 | Tsuru, serena y atenta. | Young woman about 19, long black hair tied with a white cord, serene attentive expression, light grey wrap travel clothes with crane-feather patterned sleeves, strap of an herb satchel across the chest. |
| `stories/fantasy/characters/tsuru-curious.webp` | Integrada | 1:1 · 640×640 | Tsuru, curiosa, inclinando la cabeza. | Same young woman, long black hair tied with white cord, head tilted, curious wide eyes, a small feather of white light hovering over her palm. |
| `stories/fantasy/characters/volker-neutral.webp` | Integrada | 1:1 · 640×640 | Volker, con una sonrisa nerviosa. | Young man about 22, lanky, long chestnut ponytail, round metal glasses, nervous smile, moss-green coat with many pockets. |
| `stories/fantasy/characters/volker-proud.webp` | Integrada | 1:1 · 640×640 | Volker, orgulloso, con un escudo de luz junto a la mano. | Same young man, round glasses, ponytail, proud smile, holding up a small floating hexagon of pale-blue light beside his hand, moss-green coat. |
| `stories/fantasy/characters/vasilisa-neutral.webp` | Integrada | 1:1 · 640×640 | Vasilisa, mirada tranquila con un punto de ironía. Es también el retrato de la narradora. | Woman about 45, long grey braid over the shoulder, scar crossing the left eyebrow, calm slightly ironic look, chainmail under a white surcoat with red embroidery, short cape. |
| `stories/fantasy/characters/vasilisa-stern.webp` | Integrada | 1:1 · 640×640 | Vasilisa, seria y firme, con la mano en el sable. | Same woman, long grey braid, scar across the left eyebrow, stern commanding look, hand resting on the hilt of a curved sabre, white surcoat with red embroidery. |

**Tanya** no habla en el capítulo 1: solo aparece en las viñetas. Sus retratos (`tanya-neutral`,
`tanya-smirk`) se encargan con el capítulo en que hable por primera vez.

## 8. Reutilización

- Los fondos de novela visual se reutilizan en cualquier escena del mismo lugar.
- Cada personaje suma expresiones solo cuando una escena las pide; la lista de cada capítulo
  reutiliza primero las existentes.
- El mapa de L3 puede volver como fondo en capítulos posteriores.

## 9. Imágenes de los capítulos 2–5 y de la leyenda de Iliá (pendientes, para Codex)

Guion en la [biblia](biblia.md) §8b. Se antepone la pauta común del prompt (§5) y, en las marcadas
**acento 2010**, el añadido correspondiente; los retratos llevan su añadido de retrato. Los
personajes conservan los rasgos de continuidad (§6). Las escenas son una propuesta: si el guion
cambia al escribir los capítulos, se ajusta esta tabla antes de generar.

| Ruta final | Estado | Formato | Descripción | Prompt de generación |
|---|---|---|---|---|
| `stories/fantasy/covers/ch02.webp` | Integrada | 2:1 · 1080×600 | Portada: Tanya, aburrida, sentada en el tejado del molino helado; abajo, el grupo la mira. | Wide banner. A frozen wooden water mill in a snowy village by day. The young witch Tanya sits bored on the mill roof, chin on her hand, faint amethyst glow under the wheel's ice. Below, five travellers look up at her: grey-braided captain, curly-haired knight, tall shield woman, lanky mage in a green coat, black-haired healer. |
| `stories/fantasy/covers/ch03.webp` | Integrada | 2:1 · 1080×600 | Portada: noche en el puente; una bolsa de monedas en medio, el grupo escondido. | Wide banner, night. A small wooden bridge over a half-frozen river, a leather coin pouch left in the middle of the bridge in moonlight. Hidden silhouettes in the reeds and birch trees on both banks. Cool blue night with one warm lantern far away. |
| `stories/fantasy/covers/ch04.webp` | Integrada | 2:1 · 1080×600 | Portada: la plaza de la aldea; Vasilisa y Tanya, frente a frente, negocian. | Wide banner, village square of wooden houses in snow, villagers watching. The grey-braided captain with a scar and the youthful pale witch in a charcoal fur-collared coat face each other across a barrel used as a table, both with poker faces. A small pile of coins between them. |
| `stories/fantasy/covers/ch05.webp` | Integrada | 2:1 · 1080×600 | Portada (acento 2010): la rueda gira y bajo el agua se ve el signo quemado. | Wide banner. The mill wheel turning again, water rushing. In the shallow riverbed below, a burned broken circle with seven points, charcoal black with dull orange embers, glowing faintly through the water. The group stands frozen on the bank. |
| `stories/fantasy/panels/ch02-l1-mill.webp` | Integrada | 4:5 · 1080×1350 | L1: Mikula, el molinero, enseña la rueda helada al grupo. | A broad middle-aged miller dusted with flour, worried face, points at a water wheel encased in ice with long icicles. The curly-haired knight, the captain and the mage look at it; the healer touches the ice. Snowy daylight. |
| `stories/fantasy/panels/ch02-l2-roof.webp` | Integrada | 4:5 · 1080×1350 | L2: Tanya habla desde el tejado, aburrida, con la mano extendida para cobrar. | Low angle from the ground: the youthful witch sits on the mill roof edge, bored half-lidded eyes, one gloved hand held out palm up as if asking for payment, silver crescent earrings, charcoal coat with dark fur collar, long black hair with two white streaks. |
| `stories/fantasy/panels/ch02-l3-escape.webp` | Integrada | 4:5 · 1080×1350 | L3 (acento 2010): la espada de Aljoscha atraviesa a Tanya, que se ha vuelto intangible. | Dynamic action. The curly-haired knight leaps and swings a straight sword through the witch, whose body has turned translucent and ghostly with violet shimmer; her silver earrings glow bright. Her expression is amused. Snow particles. |
| `stories/fantasy/panels/ch02-closing.webp` | Integrada | 4:5 · 1080×1350 | Cierre: atardecer; el grupo mira el tejado vacío. | Sunset over the snowy village. The mill roof is empty, only a few lilac particles fading in the air. The five travellers stand below, the knight scratching his head, the captain calm. |
| `stories/fantasy/panels/ch03-l1-plan.webp` | Integrada | 4:5 · 1080×1350 | L1: Volker explica su plan con una bolsa de monedas sobre una mesa de la taberna. | Inside a warm wooden tavern. The lanky mage with round glasses leans over a table, tapping a leather coin pouch, explaining eagerly. The others listen around the table; the captain looks sceptical. |
| `stories/fantasy/panels/ch03-l2-bridge.webp` | Integrada | 4:5 · 1080×1350 | L2: de noche, el grupo se esconde junto al puente. | Night by a small wooden bridge over a half-frozen river. The tall shield woman crouches behind her tower shield near the bridge; the healer waits among birch trees; the coin pouch lies on the bridge in moonlight. |
| `stories/fantasy/panels/ch03-l3-seal.webp` | Integrada | 4:5 · 1080×1350 | L3 (acento 2010): Tanya sale riéndose a través del sello de escudos de Volker, con la bolsa. | Night. A cage of small floating pale-blue hexagon shields surrounds the witch on the bridge; she walks straight through it, translucent with violet shimmer, laughing, holding the coin pouch. The mage stares open-mouthed. |
| `stories/fantasy/panels/ch03-closing.webp` | Integrada | 4:5 · 1080×1350 | Cierre: el puente vacío; en el suelo, solo un rastro de partículas lila. | The empty bridge at dawn, a trail of faint lilac particles on the frosty planks. Five tired figures sit on the riverbank. |
| `stories/fantasy/panels/ch04-l1-square.webp` | Integrada | 4:5 · 1080×1350 | L1: en la plaza, los aldeanos muestran lo poco que tienen: pan, sacos, pocas monedas. | Snowy village square. Villagers in simple wool clothes show bread loaves, grain sacks and a few coins on a cloth. The healer and the knight listen with concern. |
| `stories/fantasy/panels/ch04-l2-haggle.webp` | Integrada | 4:5 · 1080×1350 | L2: Vasilisa se burla del abrigo de Tanya; Tanya ofrece un descuento muy solemne. | Close two-shot. The grey-braided captain with a dry ironic smile points at the witch's dramatic charcoal fur coat; the witch answers with exaggerated solemnity, one finger raised as if granting a discount. |
| `stories/fantasy/panels/ch04-l3-deal.webp` | Integrada | 4:5 · 1080×1350 | L3: Tanya deshace el hielo con un gesto; brillos morados sobre la rueda. | The witch flicks her gloved fingers; amethyst and lilac light runs over the frozen wheel and the ice cracks. Villagers and the group watch from the bank. |
| `stories/fantasy/panels/ch04-closing.webp` | Integrada | 4:5 · 1080×1350 | Cierre: el hielo se rompe en grandes placas. | The ice on the mill wheel shattering into large plates falling into the river, water starting to move, morning light, steam. |
| `stories/fantasy/panels/ch05-l1-sign.webp` | Integrada | 4:5 · 1080×1350 | L1 (acento 2010): bajo la rueda, en el lecho del río, el signo quemado. | Looking down into clear shallow river water under the turning mill wheel: a burned broken circle with seven points on the riverbed stones, charcoal black with dull orange embers. Reflections of the group's faces on the water surface. |
| `stories/fantasy/panels/ch05-l2-notes.webp` | Integrada | 4:5 · 1080×1350 | L2: Tanya, seria por primera vez, toma notas del signo en un cuaderno y se va. | The witch crouches by the river, no smile, eyes wide, quickly sketching the seven-pointed broken circle in a small black notebook; behind her the captain watches her silently. |
| `stories/fantasy/panels/ch05-closing.webp` | Integrada | 4:5 · 1080×1350 | Cierre: noche junto al fuego; Vasilisa empieza a contar una historia. | Night campfire at the edge of the village, five figures around the fire wrapped in cloaks. The grey-braided captain speaks, firelight on her scar; the curly-haired knight listens intently. |
| `stories/fantasy/backgrounds/river-bridge-night.webp` | Integrada | 4:5 · 1080×1350 | Fondo: puente de madera sobre el río medio helado, de noche. Sin personajes. | Background only, no characters. Small wooden bridge over a half-frozen river at night, birch trees, reeds with frost, moonlight, a distant warm window. Key elements centred. |
| `stories/fantasy/backgrounds/village-square.webp` | Integrada | 4:5 · 1080×1350 | Fondo: plaza de la aldea nevada con un pozo y un barril. Sin personajes. | Background only, no characters. Snowy village square of wooden houses with carved window frames, a well, a barrel, smoke from chimneys, pale daylight. |
| `stories/fantasy/backgrounds/riverbank.webp` | Integrada | 4:5 · 1080×1350 | Fondo: la orilla junto al molino, con la rueda girando. Sin personajes. | Background only, no characters. Riverbank beside a wooden mill whose wheel turns again, melting ice plates on the water, birch forest, morning light. |
| `stories/fantasy/backgrounds/campfire-night.webp` | Integrada | 4:5 · 1080×1350 | Fondo: fuego de campamento de noche al borde de la aldea. Sin personajes. | Background only, no characters. A campfire with logs around it at the edge of a snowy village at night, stars, dark birch silhouettes, warm firelight. |
| `stories/fantasy/characters/tanya-neutral.webp` | Integrada | 1:1 · 640×640 | Tanya, aburrida, ojos entornados. | Youthful witch about 30, vampire-like and ghostly, cool ivory skin, half-lidded eyes with smoked charcoal shadow and winged black eyeliner, crooked smile with matte black lipstick, long wavy black hair with two white face-framing streaks, charcoal coat with dark fur collar, silver crescent earrings. Bored expression. |
| `stories/fantasy/characters/tanya-smirk.webp` | Integrada | 1:1 · 640×640 | Tanya, sonrisa de lado, divertida. | Same witch, amused crooked smirk, one eyebrow raised, a faint violet glow at her fingertips. |
| `stories/fantasy/characters/tanya-scared.webp` | Integrada | 1:1 · 640×640 | Tanya, asustada por primera vez, sin sonreír. | Same witch, no smile, eyes wide, pale and tense, holding a small black notebook to her chest. |
| `stories/fantasy/characters/mikula-neutral.webp` | Integrada | 1:1 · 640×640 | Mikula, el molinero, preocupado. | Broad man about 50, flour-dusted beard and apron, wool cap, rough hands, worried practical expression. |
| `stories/fantasy/characters/mikula-relieved.webp` | Integrada | 1:1 · 640×640 | Mikula, aliviado. | Same miller, relieved tired smile, wiping his forehead. |
| `stories/fantasy/characters/vasilisa-amused.webp` | Integrada | 1:1 · 640×640 | Vasilisa, burlona, con media sonrisa seca. | Woman about 45, long grey braid, scar across the left eyebrow, dry half smile, arms crossed, white surcoat with red embroidery. |
| `stories/fantasy/lore/iliya-cover.webp` | Integrada | 2:1 · 1080×600 | Portada del relato en la biblioteca (acento 2010): Iliá de espaldas con su espada. | Wide banner, legendary hero seen from behind on a hill, a massive warrior in old chainmail and a fur cloak holding a long straight sword whose blade gives off a pale clean light, storm clouds parting. Painted like a heroic legend. |
| `stories/fantasy/lore/iliya-01.webp` | Integrada | 4:5 · 1080×1350 | Leyenda (acento 2010): la espada de Iliá rompe un sello enorme sobre una ciudad. | The legendary hero strikes a gigantic geometric sealing dome of light covering a walled city; the dome shatters into fragments at the first touch of his sword. Epic scale, painterly. |
| `stories/fantasy/lore/iliya-02.webp` | Integrada | 4:5 · 1080×1350 | Leyenda: la tumba sellada donde dicen que está la espada. | A stone tomb door in a misty mountain forest, covered with layered geometric seals of faint light that nobody has broken, moss, old offerings. No characters. Mysterious and quiet. |

**Reutilización:** `backgrounds/village-mill.webp` sirve para el capítulo 2 y el retrato de Vasilisa
para la narración de la leyenda.
