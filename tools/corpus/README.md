# Frecuencias de los subtítulos de referencia

Desde la raíz del repositorio, con Python 3.10 o superior y `pdftotext` (Poppler) disponible en el PATH:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r tools/corpus/requirements.txt
.venv/bin/python tools/corpus/count.py
```

El script recorre los PDF locales de `references/`. Poppler devuelve a memoria las palabras con sus coordenadas. El script reconstruye las líneas principales por posición, descarta la letra pequeña del furigana y las anotaciones entre paréntesis de una misma línea, y cuenta los lemas identificados por Fugashi con UniDic Lite. El único archivo que escribe es [frequency.csv](frequency.csv), con las columnas `lemma,count`, ordenadas por frecuencia descendente y luego por lema.

La edición actual contiene cinco episodios de My Hero Academia, cuatro de Jujutsu Kaisen y la película Jujutsu Kaisen 0. Las medidas tipográficas corresponden a este formato de PDF. El conteo depende de la extracción y de la segmentación: puede conservar fragmentos de acotaciones partidas, omitir palabras desconocidas y agrupar homógrafos. UniDic usa formas de diccionario como 彼の para あの y 私-代名詞 para 私. Las partículas y los auxiliares también se cuentan. Los patrones gramaticales compuestos requieren un análisis aparte.

Para la primera lección, は, だ, です, 私 y 人 aportan formas frecuentes para presentarse. 敵 y 仲間 aparecen en el corpus y permiten distinguir las dos figuras del relato. レン es un nombre propio del mundo de la app. Estas estadísticas son material editorial interno.

## Comprobación interna de cobertura y comprensión

`benchmark.py` compara el inventario acumulado con PDF locales sin escribir texto extraído. Usa las mismas dependencias y el mismo extractor que `count.py`. Compila el catálogo antes de medirlo; por defecto lee las sesiones y el orden de `generated/lessons.json` y `generated/arcs.json`:

```sh
.venv/bin/python tools/corpus/benchmark.py "references/ruta/al/episodio.pdf"
```

Se pueden pasar varios PDF. `--catalog chapters` lee las sesiones fuente en `content/ja/chapters/<capítulo>/*.json`, ordenadas por nombre; `--catalog legacy` recorre `content/ja/lessons/` por nombre de archivo y usa cada episodio para cerrar el arco del piloto anterior. Cada sesión declara `vocab` y cada entrada tiene una superficie en el vocabulario compartido. El modo compilado usa las entradas compiladas. Los resultados son acumulados por arco o capítulo, incluyendo vocabulario de función sin tarjeta. Si se modifica el contenido, se debe volver a compilar antes de usar el modo predeterminado.

La cobertura es el porcentaje de apariciones de lemas de UniDic que coinciden con los lemas obtenidos al tokenizar las superficies del inventario. «Contenido» agrupa sustantivos, verbos, adjetivos, adverbios, interjecciones y prenominales según UniDic. El resto se cuenta como función. La segmentación de superficies compuestas puede contar varios lemas por entrada; homógrafos, nombres, variantes y errores del PDF pueden inflar o reducir coincidencias. La cifra supone que todas las palabras introducidas se dominan y reconoce sus formas sin error. No evalúa gramática, escucha ni comprensión.

El cálculo «ideal» selecciona, para cada episodio, los 21 o 63 lemas de contenido más frecuentes en **ese mismo episodio** y supone que se conocen todos los elementos de función. Los límites vienen de hasta tres tarjetas por sesión en siete sesiones introductorias de los dos primeros capítulos y en 21 sesiones introductorias de N5, respectivamente. Es una cota optimista bajo el supuesto simplificado de una tarjeta por lema de contenido, sin presupuesto para nombres propios ni restricciones narrativas; no es una predicción, ni una cota general si una tarjeta abarca varios lemas o se enseñan palabras de contenido sin tarjeta. Como usa el episodio evaluado para elegir palabras, tampoco estima rendimiento en episodios nuevos.

### Prueba con personas

Al cerrar los dos capítulos activos se han presentado 16 tarjetas. La cobertura acumulada de MHA E2 es 35,3 % del total y 9,2 % de contenido. Para JJK E2, 34,6 % del total y 9,2 % de contenido. El cierre de N5 todavía no tiene un inventario medible de lemas y formas.

El objetivo del capítulo 4 de N5 es seguir una escena breve de MHA E2 con subtítulos japoneses. Al terminar N5, el objetivo es recuperar seis de diez hechos clave del mismo episodio con subtítulos japoneses. El objetivo de N4 es repetir la prueba en otro episodio de la muestra con audio japonés. Son objetivos de evaluación pendientes de una prueba con alumnos. Una prueba piloto debe congelar el inventario de vocabulario y formas, conservar episodios no usados para elegir vocabulario y registrar la versión del contenido. Elegir varias escenas breves de episodios reservados y, cuando resulte viable, un episodio completo; evitar que las personas hayan estudiado previamente los fragmentos. Comprobar por separado que los derechos y permisos permitan utilizarlos en la prueba.

1. Tras completar el capítulo, presentar audio y vídeo sin subtítulos, con un número fijo de reproducciones igual para todas las personas. El vídeo aporta contexto visual, por lo que esta condición mide comprensión audiovisual.
2. Pedir un resumen libre y preguntas preparadas de antemano sobre personajes, acciones, objetivos y relaciones causales. Incluir preguntas cuya respuesta requiera escuchar, y distractores plausibles; calificar con una clave ciega y criterios iguales por escena. Registrar respuestas correctas, incorrectas y «no sé», por persona y escena.
3. Repetir con subtítulos japoneses o transcripción autorizada como condición diagnóstica, usando escenas equivalentes o teniendo en cuenta el efecto de la primera exposición. Registrar por separado la comprensión lectora y la audiovisual; no combinar ambos resultados en una sola puntuación.
4. Resumir distribución por persona y escena, frecuencia de respuestas correctas y errores recurrentes. Comparar con la cobertura léxica de los mismos episodios y documentar la muestra, experiencia previa, criterios y límites. Los números pequeños no justifican generalizar.

Fijar antes de la prueba qué cuenta como cada uno de los diez hechos y qué información cuenta como parcial. La cobertura de tokens es una medición editorial separada.

## Roadmap conjunto

`roadmap.py` usa el ranking de palabras de contenido de todos los PDF para calcular un único
inventario destinado a los dos episodios. Se excluyen como candidatos los lemas que solo
aparecen como nombres propios. Los denominadores conservan esas apariciones. El inventario
solo contiene lemas y conteos derivados.

```sh
.venv/bin/python tools/corpus/roadmap.py \
  'references/anime/MHA/My Hero Academia E2 What It Takes to Be a Hero.pdf' \
  'references/anime/JJK/Jujutsu Kaisen E2 For Myself.pdf' \
  --csv tools/corpus/roadmap-60.csv
```

El [roadmap editorial](../../docs/roadmap-anime.md) usa la versión del ranking a partir del
piloto de dos capítulos. La proyección se recalcula con el inventario fuente al volver a ejecutar
el comando.
