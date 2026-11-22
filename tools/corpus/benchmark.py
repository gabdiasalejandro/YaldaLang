"""Medidas internas agregadas; nunca escribe ni imprime líneas del corpus."""
import argparse
from collections import Counter
import json
from pathlib import Path

from count import JAPANESE, ROOT, subtitles
from fugashi import Tagger
import unidic_lite

CONTENT_POS = {'名詞', '動詞', '形容詞', '形状詞', '副詞', '感動詞', '連体詞'}


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def catalog(mode):
    words = {word['id']: word for path in sorted((ROOT / 'content/ja/vocab').glob('*.json')) for word in read_json(path)}
    if mode == 'compiled':
        lessons = read_json(ROOT / 'generated/lessons.json')
        arcs = read_json(ROOT / 'generated/arcs.json')
        by_id = {lesson['id']: lesson for lesson in lessons}
        groups = [(arc['id'], [by_id[id_] for id_ in arc['lessons']]) for arc in arcs]
    elif mode == 'chapters':
        groups = [(d.name, [read_json(p) for p in paths]) for d in sorted((ROOT / 'content/ja/chapters').glob('*')) if d.is_dir() and (paths := sorted(d.glob('*.json')))]
    else:
        groups = []
        chunk = []
        for path in sorted((ROOT / 'content/ja/lessons').glob('*.json')):
            lesson = read_json(path)
            chunk.append(lesson)
            if lesson.get('kind') == 'episode':
                groups.append((f'piloto-{len(groups) + 1}', chunk))
                chunk = []
        if chunk:
            groups.append((f'piloto-{len(groups) + 1}', chunk))
    if not groups:
        raise ValueError(f'No hay sesiones para {mode}')
    return groups, words


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--catalog', choices=['compiled', 'chapters', 'legacy'], default='compiled')
    parser.add_argument('pdf', nargs='+', type=Path, help='PDF locales dentro de references/')
    args = parser.parse_args()
    groups, words = catalog(args.catalog)
    tagger = Tagger(f'-d "{unidic_lite.DICDIR}"')

    def tokens(text):
        return [(w.feature.lemma, w.feature.pos1 in CONTENT_POS) for w in tagger(text) if w.feature.lemma and JAPANESE.search(w.feature.lemma) and w.feature.pos1 not in {'補助記号', '記号', '空白'}]

    episodes = []
    for path in args.pdf:
        path = path.resolve()
        if not path.is_relative_to((ROOT / 'references').resolve()) or not path.is_file():
            parser.error('Cada PDF debe existir dentro de references/')
        counts = Counter(token for line in subtitles(path) for token in tokens(line))
        episodes.append((path.name, counts))
    known = set()
    for group, lessons in groups:
        for lesson in lessons:
            for item in lesson['vocab']:
                word = item if isinstance(item, dict) else words[item]
                known.update(lemma for lemma, _ in tokens(word['surface']))
        for name, counts in episodes:
            total = sum(counts.values())
            covered = sum(n for (lemma, _), n in counts.items() if lemma in known)
            ct = sum(n for (_, content), n in counts.items() if content)
            cc = sum(n for (lemma, content), n in counts.items() if content and lemma in known)
            print(f'{group} | {name} | lemas={len(known)} | total={covered}/{total} ({100*covered/total:.1f}%) | contenido={cc}/{ct} ({100*cc/ct:.1f}%)')
    for name, counts in episodes:
        total = sum(counts.values())
        function = sum(n for (_, content), n in counts.items() if not content)
        content = Counter()
        for (lemma, is_content), n in counts.items():
            if is_content:
                content[lemma] += n
        for budget in (21, 63):
            best = sum(n for _, n in content.most_common(budget))
            print(f'ideal {budget} tarjetas | {name} | contenido={best}/{sum(content.values())} ({100*best/sum(content.values()):.1f}%) | con todas las funciones conocidas={100*(best+function)/total:.1f}%')


if __name__ == '__main__':
    main()
