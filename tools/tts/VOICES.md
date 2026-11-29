# Voces de YaldaLang

`generate.py` tiene un adaptador por idioma (`ja`, `de`, `ru`) con la misma interfaz:
`parameters(voice)`, `text(tokens, field)` y `generate(text, params, dest)`. Cada personaje de
`content/stories/<historia>/characters.json` indica en `voices[<idioma>]` el ID de un perfil de
este documento. Las líneas sin `speaker` (prosa de cierre) y el audio de cada palabra usan el
perfil `narrator` del idioma.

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
| `narrator` | Audio de cada palabra con tarjeta | Tsukuyomi-chan | 1.3 | 1.0 |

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

| ID del perfil | Modelo | Ajustes | Uso comercial |
| --- | --- | --- | --- |
| `de-male-1` | `de_DE-thorsten-medium` | `length_scale` 1.15 | Sí |
| `de-male-2` | `de_DE-thorsten-high` | `length_scale` 1.0, `pitch_ratio` 0.88 | Sí |
| `de-female-1` | `de_DE-kerstin-medium` | `length_scale` 1.15, `noise_scale` 0.333 | Sí, con atribución |
| `de-female-2` | `de_DE-kerstin-medium` | `length_scale` 1.03, `noise_scale` 0.333, `pitch_ratio` 0.9 | Sí, con atribución |
| `narrator` (de) | `de_DE-thorsten-medium` | `length_scale` 1.25 | Sí |
| `ru-male-1` | `ru_RU-dmitri-medium` | `length_scale` 1.15 | Sí, con atribución |
| `ru-male-2` | `ru_RU-denis-medium` | `length_scale` 1.15 | Sí |
| `ru-female-1` | `ru_RU-irina-medium` | `length_scale` 1.15 | No (licencia desconocida) |
| `narrator` (ru) | `ru_RU-dmitri-medium` | `length_scale` 1.25 | Sí, con atribución |

`de-male-2` es la misma persona que `de-male-1` (Thorsten), pero con otro modelo y el tono más
grave (≈ 102 Hz frente a ≈ 110 Hz). `de-female-2` es Kerstin con el tono más grave (≈ 146 Hz
frente a ≈ 170 Hz). No hay otra voz alemana de Piper con licencia comercial clara.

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
un 15 %, pero su licencia no permite uso comercial, así que no se cambiaron.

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
- `de_DE-thorsten-high`: conjunto [Thorsten-Voice](https://github.com/thorstenMueller/Thorsten-Voice), CC0.
- `de_DE-kerstin-medium`: [OHF-Voice/voice-datasets](https://github.com/OHF-Voice/voice-datasets), CC0.
  Afinado desde el modelo base `hifi_tts_92` (voz de Cori Samuel, conjunto Hi-Fi TTS, CC BY 4.0), por lo
  que se conserva esa atribución.
- `de_DE-thorsten_emotional-medium` (CC0) se probó, pero es la misma voz que `de-male-1`.
- `ru_RU-dmitri-medium`: [OHF-Voice/voice-datasets](https://github.com/OHF-Voice/voice-datasets),
  CC0. Afinado desde el modelo base `hifi_tts_92` (voz de Cori Samuel, conjunto Hi-Fi TTS, CC BY 4.0),
  por lo que se conserva esa atribución.
- `ru_RU-denis-medium`: [OHF-Voice/voice-datasets](https://github.com/OHF-Voice/voice-datasets), CC0.
  Afinado desde el modelo base `rdh` (CC0).
- `ru_RU-irina-medium`: conjunto de [RHVoice](https://github.com/RHVoice/RHVoice); la ficha indica
  licencia «Unknown». Además, se afinó desde `en_US-lessac`, cuyo corpus (Blizzard 2013) solo
  permite uso no comercial. Es la única voz femenina rusa disponible; una publicación comercial
  exige sustituirla.
- Se descartaron `de_DE-mls-medium` (CC BY 4.0, ininteligible, ver arriba), `de_DE-kerstin-low`
  (afinado desde `en_US-ryan`, CC BY-NC-SA 4.0), `de_DE-ramona-low`, `de_DE-eva_k-x_low` y
  `de_DE-karlsson-low` (licencia M-AILABS sin aclarar; karlsson además se afinó desde `en_US-ryan`),
  `de_DE-pavoque-low` (CC BY-NC-SA 4.0) y `ru_RU-ruslan-medium` (CC BY-NC-SA 4.0).

Instalación (fuera del repositorio):

```sh
uv venv --python 3.13 ~/.local/share/piper-tts/venv
uv pip install --python ~/.local/share/piper-tts/venv/bin/python piper-tts==1.8.0
cd ~/.local/share/piper-tts
venv/bin/python -m piper.download_voices --download-dir voices \
  de_DE-thorsten-medium de_DE-thorsten-high de_DE-kerstin-medium ru_RU-dmitri-medium ru_RU-denis-medium ru_RU-irina-medium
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
