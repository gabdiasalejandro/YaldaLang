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
