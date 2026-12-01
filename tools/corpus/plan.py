"""Plans the vocabulary of the next chapter of a story against the target list.

--after N suggests the next target words that the story has not taught yet, in list order, and
marks whether each one is usable with the grammar introduced up to chapter N. The heuristic: nouns,
adverbs and other uninflected words are always usable; verbs and adjectives need the grammar that
introduces their basic form (REQUIRES). For ja it also flags kanji that no taught word has shown yet.

--check N reports chapter N against the quota of AGENTS.md §2.0: 15–20 new target words, 0–5 free
words, and each new target word reused at least 2 times in the next 5 chapters. It exits with 1
when the chapter misses the quota.
"""
import argparse
from functools import lru_cache
import sys

from vocablib import KANJI, WINDOW, Content, check_quota, classify, hiragana, load_targets, recycling, target_key

# Grammar that makes an inflected word usable, per language and rough POS.
REQUIRES = {
    'ja': {'動詞': 'verb-dictionary', '形容詞': 'adjectives', '形状詞': 'adjectives'},
    'de': {'verb': 'verben-praesens'},
}


@lru_cache(maxsize=1)
def ja_frequency():
    import wordfreq
    return wordfreq.get_frequency_dict('ja')


def written_form(row):
    """How a Japanese target word is usually written: the kana reading when wordfreq sees it more
    often than the UniDic lemma spelling (為る -> する, 其れ -> それ)."""
    lemma = row['lemma'].split('-')[0]
    reading = hiragana(row['reading']) if not KANJI.search(row['reading']) else row['reading']
    frequency = ja_frequency()
    if not KANJI.search(lemma):
        return lemma
    # One-kana readings (き, ら) are mostly fragments of other words in wordfreq.
    if len(reading) < 2:
        return lemma
    return reading if frequency.get(reading, 0) > frequency.get(lemma, 0) else lemma


def story_state(content, story, chapter):
    """Units of the story, ids taught anywhere in it, and grammar and keys taught up to `chapter`."""
    units = content.units(story)
    if not any(unit['kind'] == 'chapter' and unit['chapter'] == chapter for unit in units):
        raise SystemExit(f'La historia {story} no tiene capítulo {chapter} en {content.lang}')
    taught_anywhere = {target_key(content.lang, content.key(word)[0]) for unit in units for word in unit['vocab']}
    before = [unit for unit in units if unit['pos'] <= chapter + 0.5]
    grammar = {g for unit in before for g in unit['grammar']}
    surfaces = ''.join(content.vocab.get(word, {}).get('surface', '') for unit in before for word in unit['vocab'])
    return units, taught_anywhere, grammar, set(KANJI.findall(surfaces))


def suggest(content, targets, story, after, count):
    _, taught, grammar, kanji = story_state(content, story, after)
    needs = REQUIRES.get(content.lang, {})
    rows = []
    for row in targets:
        if target_key(content.lang, row['lemma']) in taught:
            continue
        required = needs.get(row['pos'])
        entry = {'rank': row['rank'], 'lemma': row['lemma'], 'pos': row['pos'],
                 'usable': required is None or required in grammar, 'requires': required}
        if content.lang == 'ja':
            entry['written'] = written_form(row)
            entry['reading'] = hiragana(row['reading'])
            entry['new_kanji'] = sorted(set(KANJI.findall(entry['written'])) - kanji)
        rows.append(entry)
        if len(rows) >= count:
            break
    return rows


def check(content, targets, story, chapter):
    index = {target_key(content.lang, row['lemma']): row for row in targets}
    units = content.units(story)
    unit = next(unit for unit in units if unit['kind'] == 'chapter' and unit['chapter'] == chapter)
    kinds = {word: classify(content, word, index) for word in unit['vocab']}
    target = [word for word, (kind, _) in kinds.items() if kind == 'target']
    free = [word for word, (kind, _) in kinds.items() if kind == 'free']
    reuse = recycling(units, target)
    result = check_quota(len(target), len(free), {word: reuse[word]['window'] for word in target})
    complete = all(data['complete'] for data in reuse.values())
    return {'target': target, 'free': free, 'reuse': {word: reuse[word]['window'] for word in target},
            'complete': complete, **result}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--lang', choices=['ja', 'de'], required=True)
    parser.add_argument('--story', required=True)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--after', type=int, help='Sugerir palabras para el capítulo siguiente a este')
    mode.add_argument('--check', type=int, help='Comprobar la cuota de este capítulo')
    parser.add_argument('--count', type=int, default=25)
    args = parser.parse_args()
    content = Content(args.lang)
    if args.story not in content.stories():
        parser.error(f'La historia {args.story} no tiene capítulos en {args.lang}')
    targets = load_targets(args.lang)

    if args.after is not None:
        print(f'Siguientes palabras objetivo para {args.story} ({args.lang}) tras el cap. {args.after}:')
        for entry in suggest(content, targets, args.story, args.after, args.count):
            shown = entry.get('written', entry['lemma'])
            reading = f" [{entry['reading']}]" if KANJI.search(shown) else ''
            usable = 'sí' if entry['usable'] else f"no (falta {entry['requires']})"
            kanji = f" · kanji nuevos: {''.join(entry['new_kanji'])}" if entry.get('new_kanji') else ''
            print(f"  #{entry['rank']:>4} {shown}{reading} ({entry['pos']}) · usable: {usable}{kanji}")
        return

    report = check(content, targets, args.story, args.check)
    mark = {True: 'OK', False: 'FALLA'}
    print(f'Cuota del cap. {args.check} de {args.story} ({args.lang}), AGENTS.md §2.0:')
    print(f"  Palabras objetivo nuevas: {len(report['target'])} (15–20) {mark[report['target_ok']]}")
    print(f"  Palabras libres: {len(report['free'])} (0–5) {mark[report['free_ok']]}"
          + (f" — {', '.join(report['free'])}" if report['free'] else ''))
    note = '' if report['complete'] else ' (ventana incompleta: la historia aún no tiene 5 capítulos más)'
    print(f"  Reutilización ≥ 2 en {WINDOW} capítulos: {mark[report['reuse_ok']]}{note}")
    for word in report['short_reuse']:
        print(f"    {word}: {report['reuse'][word]}")
    sys.exit(0 if report['target_ok'] and report['free_ok'] and report['reuse_ok'] else 1)


if __name__ == '__main__':
    main()
