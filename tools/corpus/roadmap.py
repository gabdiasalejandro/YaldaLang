"""Proyecta la cobertura de vocabulario a partir del ranking agregado del corpus."""
import argparse
from collections import Counter
import csv
from pathlib import Path

from benchmark import catalog, CONTENT_POS, JAPANESE, ROOT, subtitles
from fugashi import Tagger
import unidic_lite


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('episodes', nargs=2, type=Path, help='Dos PDF de referencia')
    parser.add_argument('--csv', type=Path, help='Guardar solo lemas y conteos editoriales')
    args = parser.parse_args()
    reference = ROOT / 'references'
    targets = [path.resolve() for path in args.episodes]
    if len(set(targets)) != 2 or any(not path.is_relative_to(reference) or not path.is_file() for path in targets):
        parser.error('Se necesitan dos PDF diferentes dentro de references/')

    tagger = Tagger(f'-d "{unidic_lite.DICDIR}"')
    ranking = Counter()
    eligible = set()
    episodes = {}
    for path in sorted(reference.rglob('*.pdf')):
        counts = Counter()
        for line in subtitles(path):
            for token in tagger(line):
                lemma = token.feature.lemma
                if lemma and JAPANESE.search(lemma) and token.feature.pos1 in CONTENT_POS:
                    counts[lemma] += 1
                    if token.feature.pos2 != '固有名詞':
                        eligible.add(lemma)
        ranking.update(counts)
        if path in targets:
            episodes[path] = counts
    if len(episodes) != 2:
        parser.error('Faltan los PDF de los episodios en el corpus')

    groups, words = catalog('chapters')
    known = {
        token.feature.lemma
        for _, lessons in groups
        for lesson in lessons
        for word_id in lesson['vocab']
        for token in tagger(words[word_id]['surface'])
    }
    totals = [episodes[path].total() for path in targets]
    covered = [sum(episodes[path][lemma] for lemma in known) for path in targets]
    rows = []
    print('Episodios en orden:', ', '.join(path.stem for path in targets))
    for lemma, count in sorted(ranking.items(), key=lambda row: (-row[1], row[0])):
        if lemma in known or lemma not in eligible:
            continue
        hits = [episodes[path][lemma] for path in targets]
        covered = [old + hits[index] for index, old in enumerate(covered)]
        rows.append((len(rows) + 1, lemma, count, *hits, *covered))
        if all(value * 100 >= total * 60 for value, total in zip(covered, totals)):
            break
    else:
        raise SystemExit('El inventario ordinario del corpus no alcanza el 60 % en ambos episodios.')

    for index in sorted({min(i, len(rows)) for i in (32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, len(rows))}):
        values = rows[index - 1][-2:]
        print(f'{index} lemas nuevos: ' + ' / '.join(f'{value}/{total} ({value / total:.1%})' for value, total in zip(values, totals)))
    if args.csv:
        if args.csv.resolve().is_relative_to(reference):
            parser.error('Guarda las estadísticas fuera de references/')
        with args.csv.open('w', encoding='utf-8', newline='') as output:
            writer = csv.writer(output, lineterminator='\n')
            writer.writerow(['priority', 'lemma', 'corpus_count', 'episode_1_hits', 'episode_2_hits', 'episode_1_covered', 'episode_2_covered'])
            writer.writerows(rows)


if __name__ == '__main__':
    main()
