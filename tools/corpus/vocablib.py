"""Shared helpers for the vocabulary target lists, coverage and planning tools.

Only lemma keys, counts and app content are handled here; no corpus text is read.
"""
from collections import Counter
import csv
from functools import lru_cache
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
CORPUS_DIR = Path(__file__).resolve().parent
TARGETS_DIR = CORPUS_DIR / 'targets'
WINDOW = 5
JAPANESE = re.compile(r'[぀-ヿ㐀-鿿]')
KANJI = re.compile(r'[㐀-鿿]')

# UniDic categories that are grammar, not vocabulary.
JA_EXCLUDED_POS1 = {'助詞', '助動詞', '感動詞', '補助記号', '記号', '空白', '接頭辞'}
JA_EXCLUDED_POS2 = {'固有名詞', '数詞'}
# Contracted auxiliaries and grammar-only lemmas that UniDic may tag as verbs in isolation.
JA_GRAMMAR_LEMMAS = {'てる', 'ちゃう', 'じゃう', 'とく', 'とる', 'てく', 'たい', 'そう-様態', 'らしい', 'みたい'}
# Corpus-only names (characters, techniques) that UniDic does not tag as proper nouns.
JA_SERIES_TERMS = {
    # names and their pieces (緑谷, 釘崎, 雄英, 爆豪, 術師...)
    'デク', 'マイト', 'オール-all', 'かっちゃん', '虎杖', '五条', '伏黒', '釘崎', '乙骨', '里香', '梨花', '夏油',
    '宿儺', '狗巻', '真希', 'まき', 'すぐる', 'パンダ-panda', '爆豪', '轟', '麗日', '飯田', '相澤', '緑谷', '出久',
    '勝己', '悟', '恵', '野薔薇', '悠仁', '憂太', '傑', '棘', '谷', '緑', '釘', '崎', '雄', '英', '豪', '師',
    # series terms (呪術高専, 帳, 特級 read as 特急, One For All, Present Mic, 狗巻's onigiri words)
    '呪術', '呪', '高専', '帳', '特急', '百鬼', 'ワン-one', 'フォー-four', 'リスナー-listener', 'プレゼント-present',
    'スマッシュ-smash', 'ウルトラ-ultra', 'イレイザー', '鮭', '明太', 'ツナ-tuna', '術師', '特級', '呪力', '呪物',
    '術式', '式神', '受胎', '呪詛', 'クナ', 'オッコツ', 'オリモト', 'カツミ', 'イタドリ', 'ミミコ', '節黒', '言祝ぎ',
}
# Particles that UniDic reads alone as adverbs or nouns (より = more).
JA_AMBIGUOUS_PARTICLES = {'より', 'まで', 'だけ', 'しか', 'ほど', 'など', 'くらい', 'ぐらい'}
# Onomatopoeia (sound effects in subtitles), besides any lemma ending in っ (ぐっ, ちっ).
JA_SOUND_WORDS = {'はあはあ', 'ぜえぜえ', 'うう', 'ああ', 'おお'}
# Fillers and interjections that wordfreq lists for German.
DE_INTERJECTIONS = {'ah', 'äh', 'ähm', 'oh', 'hm', 'hmm', 'haha', 'hey', 'ok', 'okay', 'na', 'ach', 'naja', 'tja', 'wow', 'oje'}
# Proper names, foreign words and abbreviations frequent in the German list.
DE_EXCLUDED = {
    'deutschland', 'berlin', 'europa', 'österreich', 'schweiz', 'usa', 'münchen', 'hamburg', 'köln', 'wien',
    'frankfurt', 'china', 'russland', 'frankreich', 'england', 'amerika', 'israel', 'türkei', 'polen', 'italien',
    'spanien', 'japan', 'ukraine', 'bayern', 'sachsen', 'stuttgart', 'düsseldorf', 'dresden', 'leipzig', 'bremen',
    'hannover', 'zürich', 'eu', 'cdu', 'spd', 'afd', 'fdp', 'csu', 'dfb', 'uefa', 'fc', 'bvb', 'ard', 'zdf', 'trump',
    'merkel', 'putin', 'obama', 'hitler', 'gott', 'jesus', 'christus', 'google', 'facebook', 'twitter', 'youtube',
    'apple', 'microsoft', 'amazon', 'peter', 'michael', 'thomas', 'andreas', 'stefan', 'hans', 'klaus', 'frank',
    'the', 'of', 'and', 'to', 'you', 'is', 'it', 'for', 'on', 'that', 'this', 'with', 'my', 'me', 'be', 'are',
    'i', 'a', 'de', 'la', 'le', 'et', 'en', 'el', 'y', 'ii', 'iii', 'dr', 'nr', 'st', 'co', 'bzw', 'ca',
    'usw', 'etc', 'z', 'b', 'dpa', 'cm', 'km', 'kg', 'mio', 'mrd', 'prozent', 'euro', 'dollar', 'uhr',
    'martin', 'paris', 'john', 'york', 'new', 'london', 'christian', 'karl', 'max', 'paul', 'maria', 'david',
    'deutschlands', 'berliner', 'nazi', 'http', 'https', 'www', 'com', 'nen', 'gmbh', 'ag', 'tv',
}
# German short words that are real words despite their length.
DE_SHORT = {'du', 'er', 'es', 'so', 'da', 'um', 'an', 'in', 'im', 'am', 'ab', 'ob', 'wo', 'ja', 'zu', 'ich', 'wir', 'ihr', 'man', 'oh'}
# Corrections for the case-insensitive wordfreq list (word -> lemma).
# Corrections for the case-insensitive wordfreq list (word -> lemma): plurals of nouns in -e that
# simplemma reads as verbs, and verb or adjective forms that it reads as nouns.
DE_OVERRIDES = {
    'arbeit': 'Arbeit', 'teil': 'Teil', 'recht': 'Recht', 'mann': 'Mann', 'ende': 'Ende', 'zeit': 'Zeit',
    'nacht': 'Nacht', 'abend': 'Abend', 'preis': 'Preis', 'strasse': 'Straße', 'freund': 'Freund',
    'stunden': 'Stunde', 'gruppen': 'Gruppe', 'grenzen': 'Grenze', 'schulen': 'Schule', 'karten': 'Karte',
    'pflanzen': 'Pflanze', 'reihen': 'Reihe', 'mengen': 'Menge', 'quellen': 'Quelle', 'gemeinden': 'Gemeinde',
    'tränen': 'Träne', 'tagen': 'Tag', 'dingen': 'Ding', 'freunden': 'Freund', 'fällen': 'Fall', 'rollen': 'Rolle',
    'soll': 'sollen', 'denke': 'denken', 'tolle': 'toll', 'geile': 'geil', 'irre': 'irre', 'hasse': 'hassen',
    'male': 'Mal', 'habe': 'haben', 'hab': 'haben', 'mach': 'machen', 'zimmern': 'Zimmer', 'himmeln': 'Himmel',
    'marken': 'Marke', 'rahmen': 'Rahmen', 'herzen': 'Herz', 'raum': 'Raum', 'brief': 'Brief',
}
# Words the app teaches as fixed expressions (danke, bitte), kept apart from their verbs.
DE_FIXED = {'danke': 'danke', 'bitte': 'bitte', 'hallo': 'hallo', 'tschüss': 'tschüss'}
DE_CONTRACTIONS = {'im': 'in', 'ins': 'in', 'am': 'an', 'ans': 'an', 'zum': 'zu', 'zur': 'zu', 'vom': 'von', 'beim': 'bei'}
DE_VERB_ENDINGS = ('en', 'ern', 'eln')


def read_json(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def hiragana(text):
    return ''.join(chr(ord(ch) - 0x60) if 'ァ' <= ch <= 'ヶ' else ch for ch in text or '')


# ---------------------------------------------------------------- Japanese


@lru_cache(maxsize=1)
def ja_tagger():
    from fugashi import Tagger
    import unidic_lite
    return Tagger(f'-d "{unidic_lite.DICDIR}"')


def ja_tokens(text):
    """UniDic analyses of a string, without punctuation: (lemma, pos1, pos2, kana reading)."""
    out = []
    for token in ja_tagger()(text):
        feature = token.feature
        if feature.pos1 in {'補助記号', '記号', '空白'}:
            continue
        out.append((feature.lemma or token.surface, feature.pos1, feature.pos2, feature.lForm or token.surface))
    return out


def ja_excluded(lemma, pos1, pos2):
    """Reason a lemma is not a target word, or None."""
    if not lemma or not JAPANESE.search(lemma):
        return 'no-japonés'
    if pos1 in JA_EXCLUDED_POS1 or pos2 == '助動詞語幹' or lemma in JA_GRAMMAR_LEMMAS:
        return 'interjección' if pos1 == '感動詞' else 'gramática'
    if lemma.endswith('っ') or lemma in JA_SOUND_WORDS:
        return 'interjección'
    if pos2 == '固有名詞' or lemma in JA_SERIES_TERMS:
        return 'nombre'
    if pos2 == '数詞':
        return 'numeral'
    return None


def ja_word(surface, reading=None):
    """Lemma key and POS of a vocabulary entry, analysed with the same tagger as the corpus.

    A surface that UniDic splits is retried with its reading; a word that still splits is a
    compound: it counts as grammar when it contains a particle or auxiliary (じゃない) and
    otherwise keeps its surface as key.
    """
    tokens = ja_tokens(surface)
    if any(pos2 == '数詞' for _, _, pos2, _ in tokens):
        return surface, '名詞', '数詞'  # numbers and counters: 一つ, 三枚, 八時
    if surface in JA_AMBIGUOUS_PARTICLES:
        return surface, '助詞', '*'
    if len(tokens) == 1 and tokens[0][1] in {'接続詞', '助詞', '助動詞'}:
        after_noun = ja_tokens('犬' + surface)[1:]
        if after_noun and all(pos1 in {'助詞', '助動詞'} for _, pos1, _, _ in after_noun):
            return surface, '助詞', '*'  # で, が, から, より read alone as conjunctions
    for text in (surface, reading):
        if text:
            tokens = ja_tokens(text)
            if len(tokens) == 1:
                lemma, pos1, pos2, _ = tokens[0]
                return lemma, pos1, pos2
    tokens = ja_tokens(surface)
    if any(pos1 in {'助詞', '助動詞'} for _, pos1, _, _ in tokens):
        return surface, '助動詞', '*'
    return surface, tokens[0][1] if tokens else '名詞', '*'


# ---------------------------------------------------------------- German


def de_lemma(word, frequency=None):
    """Lemma of a word of the lowercase wordfreq list, with the noun case restored when possible.

    simplemma reads lowercase forms as non-nouns (tag -> tagen). When the word is a bare verb stem or
    a first person (tag, frage) and its capitalized form is a known noun, the noun wins if the word
    itself is more frequent than the infinitive. Known mistakes are fixed in DE_OVERRIDES.
    """
    import simplemma
    for table in (DE_FIXED, DE_OVERRIDES, DE_CONTRACTIONS):
        if word in table:
            return table[word]
    frequency = frequency or {}
    low = simplemma.lemmatize(word, lang='de')
    cap = word[:1].upper() + word[1:]
    if simplemma.is_known(cap, lang='de'):
        noun = simplemma.lemmatize(cap, lang='de')
        if noun[:1].isupper() and low.endswith('en') and word in (low[:-1], low[:-2]):
            return noun if frequency.get(word, 0) > frequency.get(low, 0) else low
        if low == word and not simplemma.is_known(word, lang='de') and noun[:1].isupper():
            return noun
    return low


def de_key(surface):
    """Lowercase lemma key of an app vocabulary surface (real case, so nouns lemmatize as nouns)."""
    import simplemma
    lower = surface.lower()
    for table in (DE_FIXED, DE_CONTRACTIONS):
        if lower in table:
            return table[lower].lower()
    if surface == lower and lower.endswith(DE_VERB_ENDINGS):
        return lower  # an infinitive is already the lemma (simplemma reads heißen as heiß)
    return simplemma.lemmatize(surface, lang='de').lower()


def de_excluded(word):
    if not word or any(ch.isdigit() for ch in word) or not word.isalpha() and '-' not in word:
        return 'numeral' if any(ch.isdigit() for ch in word) else 'símbolo'
    lower = word.lower()
    if lower in DE_INTERJECTIONS:
        return 'interjección'
    if lower in DE_EXCLUDED or len(lower) <= 2 and lower not in DE_SHORT:
        return 'nombre'
    return None


def de_pos(lemma, frequency=None):
    """Rough POS for planning (simplemma has none): capitalized = noun; a lowercase lemma in -en is a
    verb when its third person (stem + t) is attested in the frequency list."""
    if lemma[:1].isupper():
        return 'noun'
    if lemma.endswith(DE_VERB_ENDINGS) and len(lemma) > 3:
        stem = (lemma[:-2] if lemma.endswith('en') else lemma[:-1]).replace('ß', 'ss')  # wordfreq folds ß
        if frequency is None or frequency.get(stem + 't', 0) > 1e-7 or frequency.get(stem + 'et', 0) > 1e-7:
            return 'verb'
    return 'other'


# ---------------------------------------------------------------- targets


def load_targets(lang, path=None):
    path = Path(path or TARGETS_DIR / f'{lang}.csv')
    with path.open(encoding='utf-8') as handle:
        rows = [row for row in csv.DictReader(line for line in handle if not line.startswith('#'))]
    for row in rows:
        row['rank'] = int(row['rank'])
        row['corpus_count'] = int(row['corpus_count'] or 0)
        row['general_rank'] = int(row['general_rank']) if row['general_rank'] else None
    return rows


def target_key(lang, lemma):
    """Matching key: German lowercased with ß folded to ss, as wordfreq spells both."""
    return lemma.lower().replace('ß', 'ss') if lang == 'de' else lemma


# ---------------------------------------------------------------- app content


class Content:
    """Stories and vocabulary of one language under a content root."""

    def __init__(self, lang, root=ROOT / 'content'):
        self.lang = lang
        self.root = Path(root)
        self.vocab = {}
        for path in sorted((self.root / 'languages' / lang / 'vocab').glob('*.json')):
            for entry in read_json(path):
                self.vocab[entry['id']] = entry
        self._keys = {}

    def stories(self):
        return sorted(path.parent.parent.name for path in self.root.glob(f'stories/*/{self.lang}/chapters'))

    def units(self, story):
        """Chapters and lore of a story in reading order: pos = chapter number, lore = after + 0.5."""
        base = self.root / 'stories' / story / self.lang
        units = []
        for path in sorted((base / 'chapters').glob('*.json')):
            data = read_json(path)
            lessons = data.get('lessons', [])
            units.append({
                'id': data['id'], 'label': f'cap. {int(path.stem):02d}', 'chapter': int(path.stem),
                'pos': float(int(path.stem)), 'kind': 'chapter',
                'vocab': [word for lesson in lessons for word in lesson['prep']['vocab']],
                'grammar': [g for lesson in lessons for g in lesson['prep'].get('grammar', [])],
                'tokens': token_counts(data),
            })
        for path in sorted((base / 'lore').glob('*.json')) if (base / 'lore').is_dir() else []:
            data = read_json(path)
            units.append({
                'id': data['id'], 'label': f'relato {path.stem} (tras cap. {data["after"]})',
                'chapter': int(data['after']), 'pos': data['after'] + 0.5, 'kind': 'lore',
                'vocab': list(data['prep']['vocab']), 'grammar': [], 'tokens': token_counts(data),
            })
        return sorted(units, key=lambda unit: unit['pos'])

    def key(self, word_id):
        """(key, pos1, pos2) of a vocabulary id, matching target-list keys."""
        if word_id not in self._keys:
            entry = self.vocab.get(word_id, {'surface': word_id, 'reading': word_id})
            if self.lang == 'ja':
                self._keys[word_id] = ja_word(entry['surface'], entry.get('reading'))
            else:
                self._keys[word_id] = (de_key(entry['surface']), None, None)
        return self._keys[word_id]


def token_counts(data):
    counts = Counter()

    def walk(node):
        if isinstance(node, dict):
            if isinstance(node.get('tokens'), list):
                counts.update(token['lemmaId'] for token in node['tokens'] if token.get('lemmaId') != 'punct')
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    walk(data)
    return counts


def classify(content, word_id, index):
    """('target', rank) | ('free', None) | ('excluded', reason) for a taught vocabulary id."""
    entry = content.vocab.get(word_id, {})
    if entry.get('kind') == 'name':
        return 'excluded', 'nombre'
    key, pos1, pos2 = content.key(word_id)
    if content.lang == 'ja':
        reason = ja_excluded(key, pos1, pos2)
        if reason and reason != 'nombre':
            return 'excluded', reason
    else:
        reason = de_excluded(entry.get('surface', key))
        if reason == 'interjección':
            return 'excluded', reason
    row = index.get(target_key(content.lang, key))
    return ('target', row['rank']) if row else ('free', None)


def recycling(units, word_ids, window=WINDOW):
    """Reuse of each word after the unit that teaches it.

    Returns {word_id: {'unit', 'later', 'window', 'window_units', 'complete'}} where `later` counts
    token occurrences in every later unit and `window` those in units up to `window` chapters later.
    """
    taught = {}
    for unit in units:
        for word in unit['vocab']:
            taught.setdefault(word, unit)
    last_chapter = max((unit['chapter'] for unit in units if unit['kind'] == 'chapter'), default=0)
    result = {}
    for word in word_ids:
        unit = taught.get(word)
        if unit is None:
            continue
        limit = int(unit['pos']) + window
        later = [other for other in units if other['pos'] > unit['pos']]
        inside = [other for other in later if other['pos'] <= limit]
        result[word] = {
            'unit': unit,
            'later': sum(other['tokens'][word] for other in later),
            'window': sum(other['tokens'][word] for other in inside),
            'window_units': len(inside),
            'complete': last_chapter >= limit,
        }
    return result


def check_quota(new_target, new_free, reuse, min_target=15, max_target=20, max_free=5, min_reuse=2):
    """Quota of AGENTS.md §2.0 for one chapter. `reuse` maps target ids to window reuse counts."""
    short = sorted(word for word, count in reuse.items() if count < min_reuse)
    return {
        'target_ok': min_target <= new_target <= max_target,
        'free_ok': new_free <= max_free,
        'reuse_ok': not short,
        'short_reuse': short,
    }
