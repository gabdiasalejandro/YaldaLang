"""Vocabulary coverage of the app content against the target list of a language.

Reports (a) how many target words are taught (the union of prep.vocab of chapters and lore) and the
token coverage of the shōnen corpus (ja) and of the general wordfreq list, (b) per chapter, the new
words split into target, free and excluded (grammar, interjections, names), and (c) recycling:
target words that never reappear after their chapter, or reappear fewer than 2 times in the next
5 chapters. Reuse counts token occurrences in chapters and lore (lore after chapter N sits at N.5).
"""
import argparse
import csv
import json

from vocablib import CORPUS_DIR, WINDOW, Content, classify, load_targets, recycling, target_key

TOPS = (300, 500, 800, 1000, 1500)


def corpus_coverage(taught_keys, targets):
    """Token coverage of frequency.csv: (all tokens, tokens of the target-list lemmas)."""
    with (CORPUS_DIR / 'frequency.csv').open(encoding='utf-8') as handle:
        counts = {row['lemma']: int(row['count']) for row in csv.DictReader(handle)}
    total = sum(counts.values())
    covered = sum(count for lemma, count in counts.items() if lemma in taught_keys)
    listed = {row['lemma'] for row in targets}
    target_total = sum(count for lemma, count in counts.items() if lemma in listed)
    target_covered = sum(count for lemma, count in counts.items() if lemma in listed and lemma in taught_keys)
    return covered / total, target_covered / target_total


def general_coverage(lang, taught_keys, targets):
    """Share of the general frequency mass of the target list that the taught words cover."""
    import wordfreq
    from targets import ja_general
    from vocablib import de_excluded, de_lemma
    if lang == 'ja':
        frequency = wordfreq.get_frequency_dict('ja')
        mass = ja_general(wordfreq.top_n_list('ja', 40000), frequency)
    else:
        mass = {}
        frequency = wordfreq.get_frequency_dict('de')
        for word in wordfreq.top_n_list('de', 40000):
            if not de_excluded(word):
                key = target_key('de', de_lemma(word, frequency))
                mass[key] = mass.get(key, 0) + frequency[word]
    keys = {target_key(lang, row['lemma']) for row in targets}
    total = sum(value for key, value in mass.items() if key in keys)
    covered = sum(value for key, value in mass.items() if key in keys and key in taught_keys)
    return covered / total if total else 0.0


def analyse(content, stories, targets):
    index = {target_key(content.lang, row['lemma']): row for row in targets}
    report = {'lang': content.lang, 'stories': stories, 'chapters': [], 'recycling': []}
    taught_keys = set()
    for story in stories:
        units = content.units(story)
        target_ids = []
        for unit in units:
            entry = {'story': story, 'unit': unit['label'], 'target': [], 'free': [], 'excluded': []}
            for word in unit['vocab']:
                key = content.key(word)[0]
                taught_keys.add(target_key(content.lang, key))
                kind, detail = classify(content, word, index)
                if kind == 'target':
                    entry['target'].append({'id': word, 'lemma': index[target_key(content.lang, key)]['lemma'], 'rank': detail})
                    target_ids.append(word)
                elif kind == 'free':
                    entry['free'].append({'id': word, 'lemma': key})
                else:
                    entry['excluded'].append({'id': word, 'reason': detail})
            report['chapters'].append(entry)
        for word, data in recycling(units, target_ids).items():
            if data['later'] == 0 or data['window'] < 2:
                report['recycling'].append({
                    'story': story, 'id': word, 'unit': data['unit']['label'], 'later': data['later'],
                    'window': data['window'], 'complete': data['complete'],
                })
    ranks = sorted(row['rank'] for row in targets if target_key(content.lang, row['lemma']) in taught_keys)
    report['taught_words'] = len(taught_keys)
    report['tops'] = {top: sum(1 for rank in ranks if rank <= top) for top in TOPS}
    if content.lang == 'ja':
        report['corpus_all'], report['corpus_content'] = corpus_coverage(taught_keys, targets)
    report['general'] = general_coverage(content.lang, taught_keys, targets)
    return report


def show(report):
    print(f"Idioma {report['lang']} · historias: {', '.join(report['stories'])}")
    print(f"Palabras enseñadas (lemas distintos): {report['taught_words']}")
    print('Lista objetivo cubierta: ' + ' · '.join(f'top {top}: {count}' for top, count in report['tops'].items()))
    if 'corpus_all' in report:
        print(f"Corpus shōnen: {report['corpus_all']:.1%} de todos los tokens; {report['corpus_content']:.1%} de los tokens de la lista objetivo")
    print(f"Lista general (wordfreq): {report['general']:.1%} de la frecuencia de la lista objetivo")
    print('\nPor capítulo (nuevas: objetivo / libres / excluidas)')
    for entry in report['chapters']:
        free = ', '.join(word['id'] for word in entry['free'])
        print(f"  {entry['story']} {entry['unit']}: {len(entry['target'])} / {len(entry['free'])} / {len(entry['excluded'])}"
              + (f'  libres: {free}' if free else ''))
    never = [item for item in report['recycling'] if item['later'] == 0]
    short = [item for item in report['recycling'] if item['later'] > 0 and item['window'] < 2]
    print(f'\nReciclaje (palabras objetivo): {len(never)} no reaparecen; {len(short)} reaparecen < 2 veces en los {WINDOW} capítulos siguientes')
    for title, items in (('No reaparecen', never), (f'< 2 usos en {WINDOW} capítulos', short)):
        if items:
            print(f'  {title}:')
            for item in items:
                note = '' if item['complete'] else ' (ventana incompleta)'
                print(f"    {item['story']} {item['unit']}: {item['id']} ({item['window']} en ventana, {item['later']} después){note}")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--lang', choices=['ja', 'de'], required=True)
    parser.add_argument('--story', help='Una historia (por defecto, todas las del idioma)')
    parser.add_argument('--json', action='store_true', help='Salida JSON')
    args = parser.parse_args()
    content = Content(args.lang)
    stories = [args.story] if args.story else content.stories()
    if args.story and args.story not in content.stories():
        parser.error(f'La historia {args.story} no tiene capítulos en {args.lang}')
    report = analyse(content, stories, load_targets(args.lang))
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        show(report)


if __name__ == '__main__':
    main()
