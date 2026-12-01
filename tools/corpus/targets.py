"""Builds the vocabulary target lists tools/corpus/targets/{ja,de}.csv.

General frequencies: wordfreq (Robyn Speer), data CC BY-SA 4.0. The shōnen corpus contributes only
lemma counts (tools/corpus/frequency.csv); no corpus text is read or written.

Japanese merge rule:
1. Every lemma is analysed with UniDic (fugashi + unidic-lite). Grammar (助詞, 助動詞, contracted
   auxiliaries such as てる/ちゃう, 接頭辞), interjections (感動詞), proper nouns, numerals,
   series-specific names and non-Japanese tokens are excluded.
2. Tier A: corpus lemmas with a count of 3 or more (--min-corpus), by count descending; ties by
   general rank. A count of 1 or 2 in a corpus of ~26 000 tokens is noise, not priority.
3. Tier B: the remaining eligible lemmas (rare corpus lemmas and general-only lemmas), by general
   rank; lemmas without a general rank go last, by corpus count.
4. The first --size lemmas form the list.

German: the wordfreq list is lemmatized with simplemma and ranked by summed frequency, without
numerals, symbols, fillers and the detectable proper names and foreign words.
"""
import argparse
from collections import Counter, defaultdict
import csv
from pathlib import Path

from vocablib import KANJI, CORPUS_DIR, TARGETS_DIR, de_excluded, de_lemma, de_pos, hiragana, ja_excluded, ja_tagger, target_key

HEADER = '# {lang}: wordfreq (Robyn Speer), data CC BY-SA 4.0{extra}. Built by tools/corpus/targets.py.\n'
COLUMNS = ['rank', 'lemma', 'reading', 'sources', 'corpus_count', 'general_rank', 'pos']
# Short contexts that make UniDic produce the lemmas of auxiliaries and inflections.
JA_CONTEXTS = ('{}', '行か{}', '行っ{}', '食べ{}', '犬{}')
GRAMMAR_POS = {'助詞', '助動詞'}


def ja_pos_index(words, frequency):
    """lemma -> (pos Counter, reading Counter) from tagging the general words.

    Standalone words weigh by their frequency and decide; the short verb contexts only add the
    lemmas of auxiliaries and inflections that never appear alone.
    """
    pos = defaultdict(Counter)
    reading = defaultdict(Counter)
    extra_pos = defaultdict(Counter)
    tagger = ja_tagger()
    for word in words:
        weight = frequency.get(word, 0) or 1e-9
        for template in JA_CONTEXTS:
            for token in tagger(template.format(word)):
                lemma = token.feature.lemma
                if not lemma:
                    continue
                tags = (token.feature.pos1, token.feature.pos2)
                if template == '{}':
                    pos[lemma][tags] += weight
                    # The reading of uninflected occurrences (わたし, not the base ワタクシ of 私).
                    # Kana spellings settle the reading of kanji with several (私: わたし, not わたくし).
                    uninflected = token.surface == token.feature.orthBase
                    factor = (1 if uninflected else 0.01) * (1 if KANJI.search(token.surface) else 10)
                    reading[lemma][(token.feature.kana if uninflected else token.feature.kanaBase) or ''] += weight * factor
                else:
                    extra_pos[lemma][tags] += 1
    for lemma, tags in extra_pos.items():
        # A kana lemma that is a particle after a noun (が, で, から) is grammar even when UniDic
        # reads the bare word as a conjunction.
        top = tags.most_common(1)[0][0]
        if lemma not in pos or top[0] == '助詞' and not KANJI.search(lemma):
            pos[lemma] = tags
    return pos, reading


def ja_general(words, frequency):
    """Summed frequency per UniDic lemma of standalone words (only words that are one token)."""
    totals = Counter()
    tagger = ja_tagger()
    for word in words:
        tokens = [token for token in tagger(word) if token.feature.pos1 not in {'補助記号', '記号', '空白'}]
        after_noun = [token.feature.pos1 for token in tagger('犬' + word)][1:]
        if tokens and tokens[0].feature.pos1 != '動詞' and after_noun and all(pos1 in GRAMMAR_POS for pos1 in after_noun):
            continue  # a particle or auxiliary (や, よう) read alone as a content word
        if len(tokens) == 1 and tokens[0].feature.lemma:
            totals[tokens[0].feature.lemma] += frequency[word]
    return totals


def merge_ja(corpus, general, pos_of, size, min_corpus=3):
    """Ordered eligible lemmas following the merge rule of the module docstring.

    corpus: lemma -> count; general: lemma -> summed frequency; pos_of: lemma -> (pos1, pos2) or None.
    Returns rows (lemma, corpus_count, general_rank, pos1).
    """
    eligible = {}
    for lemma in set(corpus) | set(general):
        tags = pos_of(lemma)
        if tags and not ja_excluded(lemma, *tags):
            eligible[lemma] = tags[0]
    ranked = [lemma for lemma, _ in sorted(general.items(), key=lambda item: (-item[1], item[0])) if lemma in eligible]
    general_rank = {lemma: index + 1 for index, lemma in enumerate(ranked)}
    missing = len(general_rank) + 1
    tier_a = sorted((lemma for lemma in eligible if corpus.get(lemma, 0) >= min_corpus),
                    key=lambda lemma: (-corpus[lemma], general_rank.get(lemma, missing), lemma))
    chosen = set(tier_a)
    tier_b = sorted((lemma for lemma in eligible if lemma not in chosen),
                    key=lambda lemma: (general_rank.get(lemma, missing), -corpus.get(lemma, 0), lemma))
    return [(lemma, corpus.get(lemma, 0), general_rank.get(lemma), eligible[lemma]) for lemma in (tier_a + tier_b)[:size]]


def build_ja(size, general_size, min_corpus=3):
    import wordfreq
    with (CORPUS_DIR / 'frequency.csv').open(encoding='utf-8') as handle:
        corpus = {row['lemma']: int(row['count']) for row in csv.DictReader(handle)}
    frequency = wordfreq.get_frequency_dict('ja')
    words = wordfreq.top_n_list('ja', general_size)
    pos, reading = ja_pos_index(words, frequency)
    for lemma in corpus:
        if lemma not in pos:
            # A corpus lemma never produced by the general words: accept the analysis of the lemma
            # itself only when UniDic gives back the same lemma (為る alone reads as 成る).
            tokens = list(ja_tagger()(lemma))
            if len(tokens) == 1 and tokens[0].feature.lemma == lemma:
                pos[lemma][(tokens[0].feature.pos1, tokens[0].feature.pos2)] += 1
                reading[lemma][tokens[0].feature.kana or ''] += 1
    general = ja_general(words, frequency)

    def pos_of(lemma):
        return pos[lemma].most_common(1)[0][0] if pos.get(lemma) else None

    rows = []
    for lemma, count, rank, pos1 in merge_ja(corpus, general, pos_of, size, min_corpus):
        sources = '+'.join(name for name, present in (('corpus', count), ('general', rank)) if present)
        kana = reading[lemma].most_common(1)[0][0] if reading.get(lemma) else ''
        shown = kana if all('ァ' <= ch <= 'ヺ' or ch == 'ー' for ch in lemma.split('-')[0]) else hiragana(kana)
        rows.append([len(rows) + 1, lemma, shown, sources, count, rank or '', pos1])
    unknown = sorted((lemma for lemma in corpus if not pos.get(lemma)), key=lambda lemma: -corpus[lemma])
    return rows, unknown


def build_de(size, general_size):
    import wordfreq
    frequency = wordfreq.get_frequency_dict('de')
    totals = Counter()
    display = {}
    for word in wordfreq.top_n_list('de', general_size):
        if de_excluded(word):
            continue
        lemma = de_lemma(word, frequency)
        if de_excluded(lemma):
            continue
        key = target_key('de', lemma)
        totals[key] += frequency[word]
        display.setdefault(key, Counter())[lemma] += frequency[word]
    rows = []
    for key, _ in sorted(totals.items(), key=lambda item: (-item[1], item[0]))[:size]:
        lemma = display[key].most_common(1)[0][0]
        rows.append([len(rows) + 1, lemma, '', 'general', '', len(rows) + 1, de_pos(lemma, frequency)])
    return rows, []


def write(lang, rows, path):
    extra = '; shōnen corpus: lemma counts only (frequency.csv)' if lang == 'ja' else ''
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('w', encoding='utf-8', newline='') as output:
        output.write(HEADER.format(lang=lang, extra=extra))
        writer = csv.writer(output, lineterminator='\n')
        writer.writerow(COLUMNS)
        writer.writerows(rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--lang', choices=['ja', 'de'], action='append', help='Idioma (por defecto, ambos)')
    parser.add_argument('--size', type=int, default=1500)
    parser.add_argument('--general-size', type=int, default=40000, help='Palabras de wordfreq analizadas')
    parser.add_argument('--min-corpus', type=int, default=3, help='Conteo mínimo del corpus para el primer tramo (ja)')
    parser.add_argument('--out', type=Path, default=TARGETS_DIR)
    args = parser.parse_args()
    for lang in args.lang or ['ja', 'de']:
        if lang == 'ja':
            rows, unknown = build_ja(args.size, args.general_size, args.min_corpus)
        else:
            rows, unknown = build_de(args.size, args.general_size)
        write(lang, rows, args.out / f'{lang}.csv')
        print(f'{lang}: {len(rows)} lemas en {args.out / f"{lang}.csv"}')
        if unknown:
            print(f'{lang}: {len(unknown)} lemas del corpus sin categoría UniDic, excluidos; los más frecuentes:',
                  ' '.join(unknown[:30]))


if __name__ == '__main__':
    main()
