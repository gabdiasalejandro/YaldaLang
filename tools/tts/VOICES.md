# Voces de YaldaLang

`generate.py` elige el adaptador por perfil de voz; por defecto usa Piper para `ja`, `de` y `ru`. Todos tienen la misma interfaz:
`parameters(voice)`, `text(tokens, field)` y `generate(text, params, dest)`. Cada personaje de
`content/stories/<historia>/characters.json` indica en `voices[<idioma>]` el ID de un perfil de
este documento. Las líneas sin `speaker` (prosa de cierre) usan `narrator`, salvo la
sustitución explícita de `narratorVoices` en el `tts.json` de la historia.
Las palabras de preparación y flashcards usan `STUDY_VOICES` de `elevenlabs.py` para alemán y
japonés; el resto conserva `narrator`. La voz de estudio es independiente del reparto.

## Japonés (Piper Plus)

Cada perfil usa un modelo de Piper Plus. El adaptador ajusta la duración en
Piper Plus y cambia el tono al cambiar la tasa de reproducción del WAV. El ritmo
efectivo (duración / tono) queda en torno a 1.25, más lento que el natural para
quien aprende. Cada clip empieza con 0.15 s de silencio para que no se pierda la
primera sílaba. El audio de cada palabra se sintetiza desde su lectura en kana,
porque un kanji aislado es ambiguo (人: ひと, じん, にん).

| ID del perfil | Uso | Modelo | Escala de duración | Relación de tono |
| --- | --- | --- | --- | --- |
| `ren` | Ren (voz de chico joven) | Tsukuyomi-chan con el tono bajado | 0.98 | 0.78 |
| `sui` | Sui | Tsukuyomi-chan | 1.25 | 1.0 |
| `kai` | Kai (rival brusco) | Tsukuyomi-chan con el tono bajado y `noise_scale` 0.6 | 0.85 | 0.70 |
| `hayato` | Hayato (mentor tranquilo) | Tsukuyomi-chan con el tono más bajo y `noise_scale` 0.3 | 0.84 | 0.60 |
| `fumi` | Fumi (vecina mayor, pausada) | Tsukuyomi-chan con el tono algo bajado y `noise_scale` 0.5 | 1.12 | 0.88 |
| `yuu` | Yū (niño de unos 9 años, vivo) | Tsukuyomi-chan con el tono subido y `noise_scale` 0.7 | 1.4 | 1.12 |
| `hiruko` | Hiruko (adulto servil y untuoso) | Tsukuyomi-chan con el tono bajado y `noise_scale` 0.8 | 0.9 | 0.66 |
| `radio` | Voces de la radio (imitan a Fumi y al hermano de Ren) y Sen'na | Tsukuyomi-chan con el tono bajado y `noise_scale` 0.9 | 1.0 | 0.84 |
| `boy` | El muchacho del puente (capítulo 11; Haku comparte el perfil) | Tsukuyomi-chan con el tono algo bajado y `noise_scale` 0.5 | 1.05 | 0.82 |
| `worker` | El empleado de la lavandería (capítulo 12) | Tsukuyomi-chan con el tono bajado y `noise_scale` 0.4 | 0.92 | 0.72 |
| `mother` | La madre de Yuki (capítulo 14) | Tsukuyomi-chan con el tono algo bajado y `noise_scale` 0.4 | 1.15 | 0.92 |
| `nazukeoya` | Nazukeoya, antiguo tōmori (capítulo 15) | Tsukuyomi-chan con el tono bajado y `noise_scale` 0.15 | 0.9 | 0.64 |
| `mio` | Mio, antigua senpai de Kai (capítulo 17) | Tsukuyomi-chan con el tono algo bajado y `noise_scale` 0.65 | 1.08 | 0.95 |
| `nao` | Nao, el hermano de Ren (capítulo 18) | Tsukuyomi-chan con el tono bajado y `noise_scale` 0.35 | 1.1 | 0.76 |
| `narrator` | Perfil anterior de palabras; prosa sin hablante | Tsukuyomi-chan | 1.3 | 1.0 |

Solo hay dos voces japonesas listas en Piper Plus: CSS10 (masculina, descartada
para Ren por su calidad) y Tsukuyomi-chan. El modelo multilingüe `base` clona
voces a partir de un audio de referencia y no trae voces listas.

Yū también usa Tsukuyomi-chan (no se descargó ningún modelo nuevo). Es la voz más aguda del reparto, con
un ritmo efectivo de 1.25 y más variación. Uso comercial: el de Tsukuyomi-chan (pendiente de revisar, ver abajo).

Hiruko también usa Tsukuyomi-chan (no se descargó ningún modelo nuevo). Su tono queda entre el de Kai y el de
Hayato, con un ritmo de 1.36 y la variación más alta del reparto, para que suene untuoso. Uso comercial: el de
Tsukuyomi-chan (pendiente de revisar, ver abajo).

La radio también usa Tsukuyomi-chan (no se descargó ningún modelo nuevo). Tiene un tono intermedio, un ritmo de 1.19
y la variación más alta del reparto, para que suene a imitación. Uso comercial: el de Tsukuyomi-chan (pendiente de
revisar, ver abajo).

Sen'na (`senna`, capítulo 10) usa el mismo perfil `radio`: las voces de la radio eran suyas. No se descargó
ningún modelo nuevo. Uso comercial: el de Tsukuyomi-chan (pendiente de revisar, ver abajo).

El muchacho del puente (`boy`, capítulo 11) también usa Tsukuyomi-chan (no se descargó ningún modelo nuevo). Su
tono queda justo por encima del de Ren, con un ritmo pausado (1.28) y poca variación, para que suene suave y triste.
Uso comercial: el de Tsukuyomi-chan (pendiente de revisar, ver abajo).

El empleado de la lavandería (`worker`, capítulo 12) también usa Tsukuyomi-chan (no se descargó ningún modelo nuevo).
Su tono queda entre el de Kai y el de Ren, con un ritmo de 1.28 y poca variación, para que suene cansado y educado.
El sustituto que copia su cara habla con la misma voz. Uso comercial: el de Tsukuyomi-chan (pendiente de revisar, ver abajo).

La madre de Yuki (`mother`, capítulo 14) también usa Tsukuyomi-chan (no se descargó ningún modelo nuevo). Su tono
queda entre el de Fumi y el de Sui, con un ritmo pausado (1.25) y poca variación, para que suene cansada y amable.
Uso comercial: el de Tsukuyomi-chan (pendiente de revisar, ver abajo).

Nazukeoya (`nazukeoya`, capítulo 15) también usa Tsukuyomi-chan (no se descargó ningún modelo nuevo). Su tono queda
justo por encima del de Hayato, con un ritmo de 1.41 y la variación más baja del reparto, para que suene frío, cortés y
de otra época. Uso comercial: el de Tsukuyomi-chan (pendiente de revisar, ver abajo).

Mio (`mio`, capítulo 17) también usa Tsukuyomi-chan (no se descargó ningún modelo nuevo). Su tono queda justo por
debajo del de Sui, con un ritmo más vivo que el de ella y bastante variación, para que suene mandona y desenfadada.
Uso comercial: el de Tsukuyomi-chan (pendiente de revisar, ver abajo).

Nao (`nao`, capítulo 18) también usa Tsukuyomi-chan (no se descargó ningún modelo nuevo). Su tono queda por debajo
del del muchacho, que llevaba su nombre, con un ritmo lento (1.45) y poca variación, para que suene débil, como alguien
que acaba de recuperar la voz. Haku (`haku`, capítulo 18) es el muchacho con su propio nombre y conserva el perfil `boy`.
Uso comercial: el de Tsukuyomi-chan (pendiente de revisar, ver abajo).

Fumi también usa Tsukuyomi-chan (ya instalado; no se descargó ningún modelo nuevo). Su tono queda
entre el de Sui y el de Ren, con un ritmo pausado (1.27), y sus licencias son las de Tsukuyomi-chan.

Kai y Hayato también usan Tsukuyomi-chan. CSS10 se probó para ellos, pero no
hace una pausa fiable antes de la oración de relleno (ver abajo) y la generación
falla en varias frases. Las tres voces masculinas se distinguen por el tono y el
ritmo, medidos con la misma frase (frecuencia fundamental mediana aproximada):

- Ren: ≈ 270 Hz, ritmo 1.26. Suave.
- Kai: ≈ 245 Hz, ritmo 1.21, más rápido y con más variación (`noise_scale` 0.6).
- Hayato: ≈ 205 Hz, ritmo 1.40, el más grave y lento, con entonación más plana
  (`noise_scale` 0.3).

Bajar tanto el tono de una voz femenina oscurece también el timbre. Si se consigue
una voz masculina con licencia compatible, Kai y Hayato son los primeros perfiles
que conviene cambiar. Sus licencias son las de Tsukuyomi-chan (abajo).

> El proyecto no es comercial por ahora. Antes de un uso comercial hay que revisar
> los términos de Tsukuyomi-chan y, si no encajan, cambiar de voz.

## Alemán y ruso (Piper)

Usan `piper-tts` 1.8.0 (OHF-Voice/piper1-gpl, GPL-3.0), con espeak-ng como fonemizador. Los
perfiles son genéricos, para que cualquier historia los reutilice. El ritmo es algo más lento
que el natural (`length_scale` 1.15, y 1.25 para el narrador). Cada clip lleva 0.15 s de silencio
al principio y 0.45 s al final. En ruso se sintetiza la lectura con el acento tónico (за́мок),
porque espeak-ng respeta la marca; en alemán, la superficie. Un perfil puede definir
`pitch_ratio`: igual que en japonés, el WAV se escribe con una tasa de muestreo multiplicada por
ese valor, lo que baja el tono y alarga el clip; por eso su `length_scale` se reduce para que el
ritmo efectivo (`length_scale / pitch_ratio`) quede en torno a 1.15. Cada perfil puede además
sustituir `noise_scale` (0.5 por defecto).

Criterio (decisión del 2026-11-29): primero que se entienda bien y que la voz se pueda usar en una
app gratuita; después, que cada personaje suene distinto. Se admiten licencias no comerciales
(CC BY-NC, CC BY-NC-SA, «Unknown» derivada de lessac); no se admiten las que impidan distribuir la
app gratis. Si algún día hace falta una voz comercial, se sustituirán (por ejemplo, con ElevenLabs).

| ID del perfil | Uso | Modelo | Ajustes | WER sin nombres | F0 | Licencia | App gratuita | Uso comercial |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `de-male-1` | Aljoscha | `de_DE-thorsten-medium` | `length_scale` 1.15 | 1.5 % | 113 Hz | CC0 | Sí | Sí |
| `de-male-2` | Volker | `de_DE-thorsten_emotional-medium`, hablante 0 («amused») | `length_scale` 0.98, `pitch_ratio` 0.85 | 8.0 % | 132 Hz | CC0 | Sí | Sí |
| `de-female-1` | Brunhild (antes también Tsuru) | `de_DE-kerstin-medium` | `length_scale` 1.15, `noise_scale` 0.333 | 7.4 % | 170 Hz | CC0 + CC BY 4.0 (base) | Sí, con atribución | Sí, con atribución |
| `de-female-2` | Perfil anterior de Wassilissa | `de_DE-kerstin-medium` | `length_scale` 1.03, `noise_scale` 0.333, `pitch_ratio` 0.9 | 6.0 % | 154 Hz | CC0 + CC BY 4.0 (base) | Sí, con atribución | Sí, con atribución |
| `de-female-3` | Perfil anterior de Tanja; maga de la corte | `de_DE-kerstin-medium` | `length_scale` 1.3, `noise_scale` 0.333, `pitch_ratio` 1.1 | 12.5 % (una ronda, ver abajo) | 182 Hz | CC0 + CC BY 4.0 (base) | Sí, con atribución | Sí, con atribución |
| `de-male-3` | Mikula | `de_DE-karlsson-low` | `length_scale` 1.06, `pitch_ratio` 0.92 | pendiente (criba: 10.3 % sin ajustes) | ≈110 Hz (estimado) | M-AILABS tipo BSD; afinado desde `en_US-ryan` (CC BY-NC-SA 4.0) | Sí, con atribución y misma licencia | No |
| `narrator` (de) | Perfil anterior de palabras; prosa sin hablante | `de_DE-thorsten-medium` | `length_scale` 1.25 | — | — | CC0 | Sí | Sí |
| `ru-male-1` | Volker | `ru_RU-ruslan-medium` | `length_scale` 1.06, `noise_scale` 0.333, `pitch_ratio` 0.92 | 13.3 % | 118 Hz | CC BY-NC-SA 4.0 (base lessac, no comercial) | Sí, con atribución y misma licencia | No |
| `ru-male-2` | Aljoscha | `ru_RU-denis-medium` | `length_scale` 1.15, `noise_scale` 0.333 | 14.3 % | 158 Hz | CC0 | Sí | Sí |
| `ru-female-1` | Brunhild | `ru_RU-irina-medium` | `length_scale` 1.15 | 12.7 % | 168 Hz | «Unknown» (base lessac, no comercial) | Sí | No |
| `ru-female-2` | Tsuru, Tanja | `ru_RU-irina-medium` | `length_scale` 1.26, `pitch_ratio` 1.1 | 13.3 % | 184 Hz | «Unknown» (base lessac, no comercial) | Sí | No |
| `ru-female-3` | Vasilisa | `ru_RU-irina-medium` | `length_scale` 1.08, `noise_scale` 0.333, `pitch_ratio` 0.94 | 12.9 % | 157 Hz | «Unknown» (base lessac, no comercial) | Sí | No |
| `narrator` (ru) | Palabras sueltas y prosa sin hablante | `ru_RU-irina-medium` | `length_scale` 1.25 | 25 % (palabras sueltas) | — | «Unknown» (base lessac, no comercial) | Sí | No |

La columna «Uso» describe el reparto de `content/stories/fantasy/characters.json`. El WER es el promedio
de las rondas del 2026-11-29 con `medium` sobre las 41 líneas del capítulo 1 (abajo). `pitch_ratio` > 1
sube el tono y acelera el clip, por eso `ru-female-2` alarga `length_scale`. En alemán, Volker deja de ser
Thorsten con el tono bajado: el hablante «amused» de `thorsten_emotional` tiene otra entonación y, con el
tono bajado, queda entre Aljoscha y las voces femeninas. Las voces femeninas alemanas no cambian: las
alternativas son menos inteligibles (abajo).

Tanja (`de-female-3`, 2026-11-29) deja de compartir `de-female-2` con Wassilissa. Usa la misma Kerstin
(no se descargó ningún modelo nuevo), con el tono subido (`pitch_ratio` 1.1) y un ritmo lento, como si
todo le aburriera (`length_scale` 1.3, ritmo efectivo 1.18). Queda unos 30 Hz por encima de Wassilissa y
unos 15 Hz por encima de Brunhild y Tsuru. Se midió en una sola ronda con el método de abajo, sobre 20
líneas del capítulo 1 (una de cada dos) y `medium`: 12.5 %, frente al 25.0 % de `de-female-2` en la misma
ronda. Las dos cifras solo se comparan entre sí; falta repetir la medición en varias rondas, como en la
tabla de abajo. Las F0 de esa ronda fueron 182 Hz (Tanja), 150 Hz (Wassilissa) y 165 Hz (`de-female-1`).

Mikula (`de-male-3`, 2026-11-29) es el molinero de los capítulos 2–5. Necesitaba un hombre distinto de
Aljoscha y Volker, que ya usan Thorsten, así que se usa Karlsson (ya instalado, sin descargas nuevas): en
la criba de abajo fue el hombre más inteligible después de Thorsten (10.3 %, 120 Hz). Se baja un poco el
tono (`pitch_ratio` 0.92) para que suene mayor y más ancho, con un ritmo efectivo de 1.15. Se comprobó solo
que sintetiza un clip; la medición de WER y F0 con las líneas de Mikula está pendiente. Por la base
`en_US-ryan` (CC BY-NC-SA 4.0) sirve para una app gratuita, pero una publicación comercial exige sustituirla.

### Inteligibilidad medida con reconocimiento de voz (2026-11-29)

Nadie del equipo podía escuchar cada voz, así que se midió con un reconocedor automático: se
sintetizan frases de `content/stories/fantasy/<idioma>/chapters/01.json`, se transcriben con
`faster-whisper` (modelo `small` para la criba, `medium` para la comprobación final, CPU int8,
idioma fijado, `beam_size` 5) y se calcula la tasa de error de palabras (WER) frente al texto, en
minúsculas y sin puntuación. Buena parte del error que queda son nombres propios (Aljoscha,
Zarjana, Tsuru, Wassilissa), que el reconocedor no conoce. La frecuencia fundamental mediana (F0)
se estimó por autocorrelación.

Criba alemana (7 frases, `small`; las cifras por encima del 100 % significan que el reconocedor
«oye» frases largas que no existen):

| Voz | WER | F0 |
| --- | --- | --- |
| `de_DE-thorsten-medium` | 2.5 % | 111 Hz |
| `de_DE-thorsten-high` | 5.0 % | 109 Hz |
| `de_DE-kerstin-medium` (`noise_scale` 0.333) | 2.5 % | 167 Hz |
| `de_DE-kerstin-medium` (`noise_scale` 0.5) | 15 % | 168 Hz |
| `de_DE-thorsten-medium`, `pitch_ratio` 0.9 | 2.5 % | 101 Hz |
| `de_DE-kerstin-medium`, `pitch_ratio` 0.9 | 2.5 % | 150 Hz |
| `de_DE-thorsten_emotional-medium` (8 emociones) | 2.5–22.5 % | 117–292 Hz |
| `de_DE-mls-medium`, 62 hablantes (0, 4, 8 … 232, 6, 10, 15) | 157–330 % | — |

Ningún hablante de `de_DE-mls-medium` resultó inteligible, incluidos el 6, el 10 y el 15 que se
usaban: el modelo alarga cada frase (unos 4 s para «Die Mühle ist aus Eis.», frente a 1.6 s con
Thorsten) y produce un balbuceo con apariencia de alemán. Bajar `noise_scale` y `noise_w` (0.1–0.333)
no lo corrige, y `piper-tts` 1.2.0 se comporta igual, así que no es un fallo del fonemizador.

Clips reales del capítulo 1 (`medium`, antes y después del cambio):

| Perfil | Antes | Después |
| --- | --- | --- |
| `de-male-1` | 11.6 % | 14.0 % |
| `de-male-2` | 316.7 % (MLS 6) | 0 % |
| `de-female-1` | 300.0 % (MLS 15) | 18.2 % |
| `de-female-2` | 211.6 % (MLS 10) | 20.9 % |
| `narrator` (de, palabras sueltas) | 26.7 % | 6.7 % |
| `ru-male-1` | 42.9 % | sin cambio |
| `ru-male-2` | 43.3 % | sin cambio |
| `ru-female-1` | 11.1 % | sin cambio |
| `narrator` (ru, palabras sueltas) | 66.7 % | sin cambio |

Las voces masculinas rusas se entienden bastante peor que Irina (23 frases, `medium`: Dmitri 35 %,
Denis 38.8 %, Irina 13.8 %). Bajar el ruido (`noise_scale` 0.2, `noise_w` 0.1) apenas mejora (36.2 % y
32.5 %) y quitar las marcas de acento tampoco. Irina con el tono bajado (`pitch_ratio` 0.78–0.85) da
un 15 %, pero entonces se exigía uso comercial y no se cambiaron. Esta primera medición cuenta los
nombres propios; la segunda (abajo) los excluye y sustituye este reparto.

#### Segunda medición (2026-11-29, voces no comerciales admitidas)

Mismo método, pero sobre las 41 líneas con texto del capítulo 1 (las rondas de 20 líneas usan una de
cada dos) y con un WER que excluye los nombres propios (Aljoscha, Brunhild, Tsuru, Volker, Vasilisa,
Tanja, Zarjana, Akitsu, Rhenmark): no cuentan los errores en esas palabras ni las inserciones junto a
ellas. Como la síntesis es aleatoria, los finalistas se generaron de 2 a 4 veces; cada celda da los
resultados de cada ronda y su promedio. Parte del error que queda en ruso es ortográfico o de
homófonos para el reconocedor (маг → «мак», вы маг → «вымаг»), no de pronunciación.

Ruso (WER sin nombres):

| Variante | Rondas (20 / 41 líneas) | Promedio | F0 |
| --- | --- | --- | --- |
| `ruslan` (`noise_scale` 0.5) | 23.4 | 23.4 % | 129 Hz |
| `ruslan`, `noise_scale` 0.333 | 10.6 / 20.4, 14.3, 16.3 | 15.4 % | 126 Hz |
| `ruslan`, `noise_scale` 0.333, `pitch_ratio` 0.92 → `ru-male-1` | 10.2, 12.2, 12.2, 18.4 | 13.3 % | 118 Hz |
| `ruslan`, `noise_scale` 0.333, `pitch_ratio` 1.12 | 14.3, 18.4, 20.4 | 17.7 % | 143 Hz |
| `ruslan`, `pitch_ratio` 0.9 | 17.0 | 17.0 % | 119 Hz |
| `denis` (`noise_scale` 0.5, perfil anterior) | 23.4 | 23.4 % | 149 Hz |
| `denis`, `noise_scale` 0.333 → `ru-male-2` | 16.3, 10.2, 16.3, 14.3 | 14.3 % | 158 Hz |
| `dmitri` (perfil anterior) | 14.9 / 22.4, 22.4 | 19.9 % | 184 Hz |
| `dmitri`, `noise_scale` 0.333 | 26.5 | 26.5 % | 184 Hz |
| `irina` → `ru-female-1` | 12.8 / 10.2, 16.3, 12.2 | 12.9 % | 168 Hz |
| `irina`, `noise_scale` 0.333 | 10.6 / 12.2 | 11.4 % | 167 Hz |
| `irina`, `pitch_ratio` 1.1 → `ru-female-2` | 12.8 / 14.3, 14.3, 10.2 | 12.9 % | 184 Hz |
| `irina`, `noise_scale` 0.333, `pitch_ratio` 0.94 → `ru-female-3` | 12.2, 12.2, 14.3 | 12.9 % | 157 Hz |
| `irina`, `pitch_ratio` 0.92 | 16.3, 16.3 | 16.3 % | 155 Hz |
| `irina`, `pitch_ratio` 0.85–0.88 | 14.9 / 18.4, 14.3, 16.3 | 16.0 % | 142–150 Hz |

Palabras sueltas del vocabulario ruso (40 palabras, `length_scale` 1.25 o equivalente): `dmitri` 62.5 %,
`ruslan` (como `ru-male-1`) 31.2 %, `irina` 25 %. Por eso el narrador ruso pasa a Irina. Una palabra sin
contexto es difícil para el reconocedor (я, ты, мы), así que la cifra exagera el problema.

Alemán (WER sin nombres):

| Variante | Rondas (20 / 41 líneas) | Promedio | F0 |
| --- | --- | --- | --- |
| `thorsten-medium` → `de-male-1` | 1.6 / 1.4 | 1.5 % | 113 Hz |
| `thorsten-high`, `pitch_ratio` 0.88 (perfil anterior de `de-male-2`) | 6.2 / 4.3 | 5.2 % | 101 Hz |
| `thorsten_emotional` «amused» | 8.7, 5.8 | 7.3 % | 158 Hz |
| `thorsten_emotional` «amused», `pitch_ratio` 0.85 → `de-male-2` | 10.1, 5.8 | 8.0 % | 132 Hz |
| `thorsten_emotional` «neutral» / «surprised» / «angry» | 7.2 / 10.1 / 11.6 | — | 121 / 127 / 229 Hz |
| `karlsson-low` | 9.4 / 8.7, 10.1, 13.0 | 10.3 % | 120 Hz |
| `karlsson-low`, `noise_scale` 0.333 | 15.6 | 15.6 % | 124 Hz |
| `pavoque-low` (`noise_scale` 0.5 / 0.333) | 12.5 / 12.5 | 12.5 % | 121 Hz |
| `kerstin-medium`, `noise_scale` 0.333 → `de-female-1` | 4.7 / 10.1 | 7.4 % | 170 Hz |
| `kerstin-medium`, `noise_scale` 0.333, `pitch_ratio` 0.9 → `de-female-2` | 4.7 / 7.2 | 6.0 % | 154 Hz |
| `eva_k-x_low`, `noise_scale` 0.333 | 9.4 / 10.1, 13.0 | 10.8 % | 196 Hz |
| `eva_k-x_low`, `noise_scale` 0.333, `pitch_ratio` 0.9 | 10.1, 13.0 | 11.6 % | 175 Hz |
| `eva_k-x_low` (`noise_scale` 0.5) / `noise_scale` 0.2 y `noise_w` 0.2 | 18.8 / 13.0 | — | 195–200 Hz |
| `ramona-low` (`noise_scale` 0.5 / 0.333) | 32.8 / 39.1 | — | 182–186 Hz |

Karlsson y Pavoque son hombres distintos de Thorsten, pero se entienden peor que el hablante «amused»;
Eva K. es una mujer distinta de Kerstin, pero su error es casi el doble, así que no se usó. El script de
medición es desechable y no se versiona.

Para repetir la medición (fuera del repositorio):

```sh
uv venv --python 3.12 ~/.local/share/whisper-venv
uv pip install --python ~/.local/share/whisper-venv/bin/python faster-whisper numpy
# Modelos en ~/.local/share/whisper-models/{small,medium} (config.json, model.bin,
# tokenizer.json y vocabulary.txt de Systran/faster-whisper-<tamaño> en Hugging Face).
```

Licencias según la ficha de cada modelo en
[rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices):

- `de_DE-thorsten-medium`: conjunto [Thorsten-Voice](https://github.com/thorstenMueller/Thorsten-Voice),
  CC0. Afinado desde el modelo base `rdh` (neerlandés de Flandes, CC0).
- `de_DE-thorsten-high` (ya no se usa): conjunto [Thorsten-Voice](https://github.com/thorstenMueller/Thorsten-Voice), CC0.
- `de_DE-kerstin-medium`: [OHF-Voice/voice-datasets](https://github.com/OHF-Voice/voice-datasets), CC0.
  Afinado desde el modelo base `hifi_tts_92` (voz de Cori Samuel, conjunto Hi-Fi TTS, CC BY 4.0), por lo
  que se conserva esa atribución.
- `de_DE-thorsten_emotional-medium`: conjunto [Thorsten-Voice](https://github.com/thorstenMueller/Thorsten-Voice)
  (8 emociones), CC0. Afinado desde `de_DE-thorsten-medium`.
- `ru_RU-dmitri-medium` (ya no se usa): [OHF-Voice/voice-datasets](https://github.com/OHF-Voice/voice-datasets),
  CC0, afinado desde `hifi_tts_92` (CC BY 4.0).
- `ru_RU-denis-medium`: [OHF-Voice/voice-datasets](https://github.com/OHF-Voice/voice-datasets), CC0.
  Afinado desde el modelo base `rdh` (CC0).
- `ru_RU-ruslan-medium`: corpus [RUSLAN](https://ruslan-corpus.github.io/), CC BY-NC-SA 4.0; afinado desde
  `en_US-lessac` (Blizzard 2013, solo no comercial). Se puede usar en una app gratuita con atribución al
  corpus RUSLAN y compartiendo el audio derivado con la misma licencia.
- `ru_RU-irina-medium`: conjunto de [RHVoice](https://github.com/RHVoice/RHVoice); la ficha indica
  licencia «Unknown». Además, se afinó desde `en_US-lessac`, cuyo corpus (Blizzard 2013) solo
  permite uso no comercial. Es la única voz femenina rusa disponible.
- Una publicación comercial exige sustituir Ruslan e Irina (por ejemplo, con ElevenLabs).
- `de_DE-karlsson-low` (`de-male-3`, Mikula): M-AILABS, licencia tipo BSD que permite uso comercial,
  pero afinado desde `en_US-ryan`, CC BY-NC-SA 4.0, así que no permite uso comercial.
- Probadas y no usadas por inteligibilidad (licencias admitidas para una app gratuita):
  `de_DE-pavoque-low` (CC BY-NC-SA 4.0), `de_DE-eva_k-x_low` y
  `de_DE-ramona-low` (M-AILABS, tipo BSD, entrenadas desde cero) y `de_DE-mls-medium` (CC BY 4.0,
  ininteligible, ver arriba). `de_DE-kerstin-low` (afinado desde `en_US-ryan`) no se probó.

Instalación (fuera del repositorio):

```sh
uv venv --python 3.13 ~/.local/share/piper-tts/venv
uv pip install --python ~/.local/share/piper-tts/venv/bin/python piper-tts==1.8.0
cd ~/.local/share/piper-tts
venv/bin/python -m piper.download_voices --download-dir voices \
  de_DE-thorsten-medium de_DE-thorsten_emotional-medium de_DE-kerstin-medium de_DE-karlsson-low ru_RU-ruslan-medium ru_RU-denis-medium ru_RU-irina-medium
```

Sin `PIPER_TTS` el adaptador usa `~/.local/share/piper-tts/venv/bin/piper`, y sin
`PIPER_VOICE_DIR` lee las voces de `~/.local/share/piper-tts/voices`.

| Archivo de voz | SHA-256 de la versión comprobada |
| --- | --- |
| `de_DE-thorsten-medium.onnx` | `fd270eb3d1ebf91d763f8a0f949b1b1bebdfefaea18c3aaf8577dd34536e064f` |
| `de_DE-thorsten-medium.onnx.json` | `e5bb7410dcbbcc0be6f4544f6bc66612b315ab5cb3099ec44bb46d860bc7cca9` |
| `de_DE-thorsten-high.onnx` | `9df1c43c61149ef9b39e618e2b861fbe41e1fcea9390b2dac62e8761573ea4f1` |
| `de_DE-thorsten-high.onnx.json` | `6de734444e4c3f9e33b7ebe2746dbc19b71e85f613e79c65acf623200b99a76a` |
| `de_DE-kerstin-medium.onnx` | `c56d70475fb99248a20e60dafbcd107475e60d7e01deec18ba65201d288d015d` |
| `de_DE-kerstin-medium.onnx.json` | `cf620f4fa16400f7e49d16b08fda3979d50f12d245870c0657e3b2e7ebf05081` |
| `ru_RU-dmitri-medium.onnx` | `9ed9941bac7373f2ec1be36627e0e71a349a59ca5522d4363fd50701db05193a` |
| `ru_RU-dmitri-medium.onnx.json` | `c3741c9c1558fc38e902fd80d39155c32a7d019d7d17e3a43eac66b7bd3fbe09` |
| `de_DE-thorsten_emotional-medium.onnx` | `c1764e652266cd6dcebf1b95c61973df5970a5f5272e94b655ff1ddf9a99d1ff` |
| `de_DE-thorsten_emotional-medium.onnx.json` | `92895b9e99f7cfc13f4a9879da615c3d6e0baa4d660e26d7b685abdd27a6d1d3` |
| `ru_RU-ruslan-medium.onnx` | `72a5f88e0b20928064eb45d88e1daa21f8af62d18613580d32cbb4aed48dcf7f` |
| `ru_RU-ruslan-medium.onnx.json` | `706a4fb17bc304abd07809b552deae615e64dcbffbfbd09854ba37ca59e88117` |
| `ru_RU-denis-medium.onnx` | `879bc365cb14d1380e3f5ed6044162ccf54c99f6161871569b7f830aec3ce841` |
| `ru_RU-denis-medium.onnx.json` | `5891b94580ae739a8cdc5d17591db6800333f85164d13599aca893883d99b9eb` |
| `ru_RU-irina-medium.onnx` | `8ff38212d23da300bbe3705c645e6e5b9475f0bfde01558eb17813e22acaaaaa` |
| `ru_RU-irina-medium.onnx.json` | `c2ec28bb38e2b59e93b959b3e40348c1afebbd272f30fed5d41205d08e98a9d7` |

## Licencias y atribución (japonés)

- Piper Plus v2.1.0 de ayutaz, basado en Piper de Michael Hansen, se distribuye
  bajo MIT. Las distribuciones del ejecutable incluyen avisos de dependencias.
  [Distribución y código fuente](https://github.com/ayutaz/piper-plus/releases/tag/v2.1.0)
- La ficha de CSS10 Japanese identifica la voz como `css10-public-domain` y
  remite al corpus CSS10 de Kyubyong Park y Thomas Mulc. El repositorio del
  corpus lleva licencia Apache-2.0 y acredita a ekzemplaro como lector de
  *Meian* para LibriVox.
  [Ficha del modelo](https://huggingface.co/ayousanz/piper-plus-css10-ja-6lang)
  · [CSS10 y fuentes de las grabaciones](https://github.com/Kyubyong/css10)
- La voz se afinó a partir de Piper Plus Base de ayousanz, cuyo checkpoint
  original lleva licencia CC BY 4.0. Conserva esta atribución y los enlaces de
  procedencia al redistribuir los recursos correspondientes.
  [Modelo base](https://huggingface.co/ayousanz/piper-plus-base)
  · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

- Tsukuyomi-chan (`ayousanz/piper-plus-tsukuyomi-chan`) se basa en el corpus de
  つくよみちゃん (personaje de 夢前黎). El audio generado debe acreditar
  «Piper Plus:つくよみちゃん» y respetar sus términos y usos prohibidos.
  [Ficha del modelo](https://huggingface.co/ayousanz/piper-plus-tsukuyomi-chan)

## Generar los audios

Usa Python 3.11 o posterior y el ejecutable C++ de Piper Plus v2.1.0. Descomprime
el archivo Linux x64 de la release en `~/.local/share/piper-plus`, de forma que
existan `bin/piper-plus` y `lib/` (con las bibliotecas de ONNX Runtime). Esa ruta
persiste entre reinicios y es la que usa `pnpm audio` por defecto.

```sh
mkdir -p ~/.local/share/piper-plus
# Descomprime aquí el release Linux x64 de Piper Plus v2.1.0 (bin/ y lib/).
export LD_LIBRARY_PATH="$HOME/.local/share/piper-plus/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
~/.local/share/piper-plus/bin/piper-plus --download-model tsukuyomi --model-dir "$PWD/generated/tts-models/tsukuyomi"
pnpm audio
```

`pnpm audio` no necesita variables de entorno. Sin `PIPER_PLUS` usa
`~/.local/share/piper-plus/bin/piper-plus` y añade su carpeta `lib/` a
`LD_LIBRARY_PATH` solo para el subproceso. Sin `PIPER_MODEL_DIR` lee los modelos de
`generated/tts-models/`. Si defines `PIPER_PLUS`, el entorno se usa tal cual.

El descargador requiere red. Con el modelo local, la síntesis funciona sin
red y escribe WAV y un manifiesto en `generated/audio/`.

`generate.py` recorre `content/stories/<historia>/<idioma>/chapters/*.json` (resumen, líneas de
cada escena y oraciones de la prosa de cierre) y crea un clip por cada tarjeta (`prep.cards`) con
la entrada de `content/languages/<idioma>/vocab/`. El contenido de `legacy/` no lleva audio. Las
claves del manifiesto son `<historia>/<idioma>/<idLínea>` y `<idioma>/word/<slug>`. Opciones:
`--language` (repetible; por defecto, todos), `--content-root`, `--output` y `--list` (muestra las
claves y sus perfiles sin sintetizar). Al generar un solo idioma se conservan las claves de los
demás. Las pruebas se ejecutan con `python -m unittest discover -s tools/tts`. El nombre de cada
WAV incluye el hash del texto, el perfil de voz, los archivos del modelo y
los parámetros de síntesis. Las ejecuciones sucesivas reutilizan los clips
vigentes.

El modelo recorta la vocal final de cada enunciado. Por eso el adaptador
sintetiza una oración de relleno (`ね。`) después del texto, corta el clip en
la pausa anterior al relleno, aplica un fundido de 15 ms y añade silencio al
final. Como la síntesis es aleatoria, lo intenta hasta cuatro veces. Si el modelo
une la frase al relleno, intenta de nuevo con una pausa explícita. La generación
falla con el ID del clip si no encuentra un corte limpio. Algunas palabras cortas (まえ) se funden
siempre con el relleno tras un punto; como último recurso, el punto final se cambia por «！», que deja
una pausa limpia. El nombre del archivo no cambia, porque el hash usa el texto original.

| Archivo del modelo | SHA-256 de la versión comprobada |
| --- | --- |
| `css10/css10-ja-6lang-fp16.onnx` | `5ebc51dbf897238523f3df0d6e0f6c93033bc5cda3f8602a8379ebe2a4738c42` |
| `css10/config.json` | `3c613dacf139349c20159433559b2e94e6364e9a340d95245f3de6006f453fcc` |
| `tsukuyomi/tsukuyomi-chan-6lang-fp16.onnx` | `5289e9b6eaf21080803b7fe1c4dc85b5491d4c216121207a41df18dd5f68e5d7` |
| `tsukuyomi/config.json` | `516058f405ec914140f34832a9d8bb5d8272ba62af9bc7ffb29349715a539780` |

El [repositorio de CSS10](https://huggingface.co/ayousanz/piper-plus-css10-ja-6lang/tree/bd0d812)
conserva los archivos comprobados en la revisión `bd0d812`.


## ElevenLabs v4 (fantasía y mazo compartido)

El reparto aprobado de fantasía usa `eleven_v4` en alemán y japonés. Los IDs, el
modelo y los ajustes viven en `tools/tts/fantasy-voices.json`; `characters.json`
solo referencia perfiles. Se conservan los perfiles de las pruebas anteriores en
`elevenlabs.py` para no cambiar sus hashes. Tokio conserva sus perfiles de personaje
y su narración; ruso continúa con Piper.

El audio de ElevenLabs se generó con el plan Creator (confirmado por el usuario el 2026-12-01),
cuya licencia permite uso comercial; las voces de este reparto no bloquean una publicación comercial.

| Personaje | Perfil alemán | Voz alemana | Perfil japonés | Voz japonesa |
|---|---|---|---|---|
| Aljoscha | `de-fantasy-aljoscha-v4` | Ben - Effortless and Casual (`aTTiK3YzK3dXETpuDE2h`) | `ja-fantasy-aljoscha-v4` | Akira - Bright, Clear & Friendly (`CtUbzbpXB2NakSL8sYID`) |
| Brunhild | `de-fantasy-brunhild-v4` | Anna - Excited & Journalistic  (`DEZHhPbmb8LVZmWufkCh`) | `ja-fantasy-brunhild-v4` | itsuki - Anime energetic voice (`oAlEJuW30knHWhA6cF0e`) |
| Tsuru | `de-fantasy-tsuru-v4` | Lucy Fennek -  Friendly and Open (`KXxZd16DiBqt82nbarJx`) | `ja-fantasy-tsuru-v4` | Shizuka - Natural and Soft (`WQz3clzUdMqvBf0jswZQ`) |
| Volker | `de-fantasy-volker-v4` | Charlie Chatlin - Real & Casual (`vmVmHDKBkkCgbLVIOJRb`) | `ja-fantasy-volker-v4` | Minto - Encouraging, Clear and Steady (`lfG6BR3yQRoBrnUm4Z8N`) |
| Vasilisa · capitana | `de-fantasy-vasilisa-v4` | Clara - Warm, clear & Calm (`E13qNLHLLuVPKQvesCoy`) | `ja-fantasy-vasilisa-v4` | Kazusa - Warm, Measured and Soft (`TTFPf9GdFfg1WOEncIAI`) |
| Tanya | `de-fantasy-tanya-v4` | Mila - Confident and Opinionated (`dCnu06FiOZma2KVNUoPZ`) | `ja-fantasy-tanya-v4` | Ayame - Anime (`Y1JL3teRC0POFnlfftJe`) |
| Mikula | `de-fantasy-mikula-v4` | Otto - Casual and Normal (`FTNCalFNG5bRnkkaP5Ug`) | `ja-fantasy-mikula-v4` | Ishibashi - Inviting, Natural and Smoky (`Mv8AjrYZCBkdsmDHNwcB`) |
| Raikō | `de-fantasy-raiko-v4` | Juan - Understanding and Serious (`lx8LAX2EUAKftVz0Dk5z`) | `ja-fantasy-raiko-v4` | Nayuta - Dark Anime Hero (`ZcX76PwFSkrkyI78RBTK`) |
| Kuzu | `de-fantasy-kuzu-v4` | Jorin - Captivating and Soft (`wloRHjPaKZv3ucH7TQOT`) | `ja-fantasy-kuzu-v4` | Ritsuto - Anime Prince Voice (`A4AyGcPAjb1pHgflyZZp`) |
| Berendéi | `de-fantasy-berendei-v4` | Helmut - Distinctive and Authentic (`5KvpaGteYkNayiswuX2h`) | `ja-fantasy-berendei-v4` | Jun - Calm, Clear and Husky (`JOcmGzB8OFjY8MhjHHEf`) |
| Maga de la corte | `de-fantasy-court-mage-v4` | Annika - Calm, Confident and Pleasant (`ViKqgJNeCiWZlYgHiAOO`) | `ja-fantasy-court-mage-v4` | Konoha - Professional JP Explainer (`T7yYq3WpB94yAuOXraRi`) |
| Anciano del pueblo | `de-fantasy-elder-v4` | William - Soothing and Calm (`oae6GCCzwoEbfc5FHdEu`) | `ja-fantasy-elder-v4` | Akio - 47-Year Japanese Authority (`eRD4wLHoHH7P30TZIexm`) |
| Voz neutra · masculina | `de-fantasy-study-v4` | Johannes - Clear and Neutral (`r8MyP4qUsq5WFFSkPdfV`) | `ja-fantasy-study-v4` | Koichi Takase - Clear and Measured (`aEdqPekRcUrJjvnAh1Eb`) |
| Iliá · reserva futura | `de-fantasy-ilia-v4` | Leon Stern - Rich and Deep (`re2r5d74PqDzicySNW0I`) | `ja-fantasy-ilia-v4` | Kenshow - Conviction, Leadership (`VDClGpojHSdifnTtoT9y`) |
| Adramor · reserva futura | `de-fantasy-adramor-v4` | Anton - Formal and Strong (`Ay1WwRHxUsu3hEeAp8JZ`) | `ja-fantasy-adramor-v4` | Hiro - Ultra Deep Japanese Voice (`qaCSabKToUUT4sTqBZtz`) |
| Señor oscuro · reserva futura | `de-fantasy-dark-lord-v4` | Niander Wallace - Mature, Deep (`bAFkvitDGeDMmqo9gJzO`) | `ja-fantasy-dark-lord-v4` | Henry - Neutral, Clear and Smoky (`2UGDsJpBJAiAlF0jQQ7x`) |

Tanya usa la opción 1 (Mila/Ayame); Vasilisa, la opción 2 (Clara/Kazusa). Los tres
perfiles de figuras futuras quedan reservados: no generan clips sin líneas publicadas.
Los personajes usan estabilidad 0.5 y similitud 0.75; las voces neutras masculinas,
estabilidad 0.75 y similitud 0.75. V4 no recibe `style` ni `speed`.

### Pronunciación, actuación y ritmo

- Todas las líneas japonesas de estos perfiles se envían desde `reading`, en kana,
  incluidas las partículas con su pronunciación (`は` → `わ`). El texto visible sigue
  en kanji. Las palabras japonesas también usan su lectura; las alemanas conservan
  el artículo de género.
- `content/stories/fantasy/tts.json` contiene direcciones explícitas por
  `<idioma>/<idLínea>` y perfiles para las frases sin hablante. Las etiquetas actúan
  sobre la intervención concreta; no se fija una emoción permanente por personaje.
  Se parte de las expresiones de las viñetas y preguntas; las líneas sin dirección
  se interpretan naturalmente. La narración conserva su tono narrativo. En las cuatro
  líneas donde Kuzu lleva el rostro de Tsuru, `voiceOverrides` usa su voz para no revelar
  la suplantación antes de tiempo; el resto usa su propia voz.
- Las voces de Aljoscha, Volker y Raikō se ajustan a 0.9× en capítulos 1–5 y 0.95×
  en 6–10; después van a ritmo natural. Solo se ajustan sus diálogos. Las voces calmadas,
  la narración y las palabras van a ritmo natural.
- V4 no aplica `speed`. El comando explícito de descarga usa **ffmpeg con `atempo`**
  para conservar el tono, sin reinterpretar la tasa de muestreo. Se necesita `ffmpeg`
  instalado solo para descargar clips con ajuste de ritmo, no para compilar, desplegar
  ni generar desde la caché. Es una pauta editorial por tramo, no una adaptación
  automática al dominio individual del alumno.
- Las tarjetas comparten audio por idioma: Johannes y Koichi Takase se usan en todas
  las palabras de alemán y japonés, incluidas las de Tokio. Cambiar la voz no cambia
  IDs, progreso ni historial. Los ejemplos de oración aún no tienen clips independientes.

### Descarga explícita y caché sin red

El adaptador usa `POST /v1/text-to-speech/{voice_id}?output_format=pcm_22050` y envuelve
el PCM en WAV mono de 16 bits a 22.050 Hz. Los relatos continúan concatenando los
clips y calculando sus tiempos de oración después del ajuste de ritmo.

`ELEVEN_LABS_API` se lee del entorno o de `.env` local opcional, sin dependencias Python.
Nunca debe guardarse en `.env.example`. Solo el comando explícito llama a la API:

```sh
pnpm audio:elevenlabs --dry-run
pnpm audio:elevenlabs
pnpm audio
```

El primer comando muestra archivos y caracteres pendientes sin peticiones. La descarga
usa hasta tres peticiones paralelas y reintentos acotados. Cada WAV válido se reutiliza
por su hash de texto enviado (incluidas etiquetas), perfil, modelo, ID, ajustes y tempo.
La caché `tools/tts/cache/elevenlabs/` se versiona. `pnpm audio` la copia a `generated/audio/`
sin red y falla si falta un clip; el despliegue nunca llama a ElevenLabs.

Las direcciones y los tempos de líneas inexistentes o inválidas hacen fallar `pnpm audio`.
El protocolo editorial y sus claves se describen en `tts.json`; para añadir una escena,
se revisa su dirección y ritmo antes de ejecutar la descarga y versionar su caché.

### Licencia y coste

La cuenta consultada tiene plan **Creator**, de pago. Para el audio generado durante
esa suscripción con v4: **app gratuita: sí; uso comercial: sí**, sujeto a los términos
y derechos aplicables. La atribución depende del acuerdo con ElevenLabs: **pendiente de
confirmar**. No se extiende este permiso a Beta Services ni a audio generado fuera de
la suscripción de pago. [Publicación y licencia](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform).

Las candidatas elegidas tenían multiplicador de biblioteca 1.0. La audición v4 de
2.871 caracteres consumió 1.334 créditos en esta cuenta; la tarifa efectiva puede
cambiar. Las etiquetas cuentan como caracteres y repetir una toma consume cuota.
Ajustar `atempo`, concatenar relatos, reutilizar la caché y desplegar no consumen créditos.
[Facturación](https://elevenlabs.io/docs/overview/administration/billing) ·
[Conteo de caracteres](https://elevenlabs.io/docs/help-center/account/general/how-is-character-length-calculated) ·
[Síntesis REST](https://elevenlabs.io/docs/api-reference/text-to-speech/convert).
