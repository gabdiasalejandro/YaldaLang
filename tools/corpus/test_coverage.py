"""Tests for the vocabulary target, coverage and planning tools on small fixtures.

They never read references/ nor use the network. Run from the repository root:
.venv/bin/python -m unittest discover -s tools/corpus -p 'test_*.py'
"""
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parent))

from vocablib import Content, check_quota, classify, de_key, de_lemma, ja_excluded, ja_tokens, ja_word, load_targets, recycling  # noqa: E402
from targets import merge_ja  # noqa: E402
import plan  # noqa: E402


def line(*ids):
    return {'kind': 'dialogue', 'tokens': [{'surface': word, 'reading': word, 'lemmaId': word} for word in ids]}


def chapter(number, vocab, used=(), grammar=('identity',)):
    return {
        'id': f'test-c{number:02d}',
        'lessons': [{'prep': {'grammar': list(grammar), 'vocab': list(vocab), 'cards': []},
                     'scene': {'lines': [line(*vocab), line(*used)] if used else [line(*vocab)]}}],
    }


class Fixture:
    """A content root with one story under a temporary directory."""

    def __init__(self, lang, vocab, chapters, lore=()):
        self.dir = tempfile.TemporaryDirectory()
        root = Path(self.dir.name)
        (root / f'languages/{lang}/vocab').mkdir(parents=True)
        (root / f'languages/{lang}/vocab/test.json').write_text(json.dumps(vocab, ensure_ascii=False), encoding='utf-8')
        base = root / f'stories/test/{lang}'
        (base / 'chapters').mkdir(parents=True)
        for number, data in enumerate(chapters, start=1):
            (base / f'chapters/{number:02d}.json').write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
        if lore:
            (base / 'lore').mkdir()
            for number, data in enumerate(lore, start=1):
                (base / f'lore/{number:02d}.json').write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
        self.content = Content(lang, root)

    def close(self):
        self.dir.cleanup()


def targets_csv(rows, lang='ja'):
    handle = tempfile.NamedTemporaryFile('w', suffix='.csv', delete=False, encoding='utf-8')
    handle.write(f'# {lang}: fixture\nrank,lemma,reading,sources,corpus_count,general_rank,pos\n')
    for rank, (lemma, pos) in enumerate(rows, start=1):
        handle.write(f'{rank},{lemma},,corpus,{100 - rank},{rank},{pos}\n')
    handle.close()
    return load_targets(lang, handle.name)


class LemmaMappingTest(unittest.TestCase):
    def test_app_surfaces_map_to_unidic_lemmas(self):
        self.assertEqual(ja_word('する', 'する')[0], '為る')
        self.assertEqual(ja_word('いる', 'いる')[0], '居る')
        self.assertEqual(ja_word('それ', 'それ')[0], '其れ')
        self.assertEqual(ja_word('お前', 'おまえ')[0], '御前')

    def test_taught_kana_verb_matches_kanji_target(self):
        fixture = Fixture('ja', [{'id': 'suru', 'surface': 'する', 'reading': 'する'}], [chapter(1, ['suru'])])
        self.addCleanup(fixture.close)
        index = {row['lemma']: row for row in targets_csv([('為る', '動詞')])}
        self.assertEqual(classify(fixture.content, 'suru', index), ('target', 1))

    def test_german_keys_are_lowercase_lemmas(self):
        self.assertEqual(de_key('Könige'), 'könig')
        self.assertEqual(de_key('im'), 'in')
        self.assertEqual(de_key('heißen'), 'heißen')  # an infinitive stays a verb (not heiß)
        self.assertEqual(de_key('dir'), 'du')
        self.assertEqual(de_lemma('tag', {'tag': 2e-4, 'tagen': 1e-6}), 'Tag')
        self.assertEqual(de_lemma('habe', {'habe': 1e-3, 'haben': 2e-3}), 'haben')


class ExclusionTest(unittest.TestCase):
    def analysis(self, text):
        (lemma, pos1, pos2, _), = ja_tokens(text)
        return lemma, pos1, pos2

    def test_grammar_interjections_names_and_numerals_are_excluded(self):
        self.assertEqual(ja_excluded(*self.analysis('は')), 'gramática')
        self.assertEqual(ja_excluded('だ', '助動詞', '*'), 'gramática')
        self.assertEqual(ja_excluded('てる', '動詞', '*'), 'gramática')
        self.assertEqual(ja_excluded(*self.analysis('こんにちは')), 'interjección')
        self.assertEqual(ja_excluded('東京', '名詞', '固有名詞'), 'nombre')
        self.assertEqual(ja_excluded('五条', '名詞', '普通名詞'), 'nombre')
        self.assertEqual(ja_excluded('三', '名詞', '数詞'), 'numeral')
        self.assertIsNone(ja_excluded(*self.analysis('仲間')))

    def test_merge_puts_corpus_first_and_drops_excluded(self):
        tags = {'仲間': ('名詞', '普通名詞'), '敵': ('名詞', '普通名詞'), 'は': ('助詞', '係助詞'),
                'ああ': ('感動詞', '一般'), '虎杖': ('名詞', '普通名詞'), '学校': ('名詞', '普通名詞'),
                '海': ('名詞', '普通名詞'), '稀': ('名詞', '普通名詞')}
        corpus = {'は': 500, 'ああ': 40, '虎杖': 30, '敵': 10, '仲間': 10, '稀': 2}
        general = {'は': 1.0, '学校': 0.5, '海': 0.3, '仲間': 0.2, '稀': 0.01}
        rows = merge_ja(corpus, general, tags.get, size=10)
        # Tier A by corpus count (仲間 wins the tie through its general rank), then general rank.
        self.assertEqual([row[0] for row in rows], ['仲間', '敵', '学校', '海', '稀'])

    def test_vocab_particles_and_counters_are_not_free_words(self):
        vocab = [{'id': 'de', 'surface': 'で', 'reading': 'で'},
                 {'id': 'yori', 'surface': 'より', 'reading': 'より'},
                 {'id': 'hitotsu', 'surface': '一つ', 'reading': 'ひとつ'},
                 {'id': 'ren', 'kind': 'name', 'surface': 'レン', 'reading': 'レン'}]
        fixture = Fixture('ja', vocab, [chapter(1, ['de', 'hitotsu'])])
        self.addCleanup(fixture.close)
        self.assertEqual(classify(fixture.content, 'de', {})[0], 'excluded')
        self.assertEqual(classify(fixture.content, 'yori', {})[0], 'excluded')
        self.assertEqual(classify(fixture.content, 'hitotsu', {}), ('excluded', 'numeral'))
        self.assertEqual(classify(fixture.content, 'ren', {}), ('excluded', 'nombre'))


class QuotaTest(unittest.TestCase):
    def test_quota_limits(self):
        ok = check_quota(16, 2, {'a': 2, 'b': 3})
        self.assertTrue(ok['target_ok'] and ok['free_ok'] and ok['reuse_ok'])
        bad = check_quota(3, 7, {'a': 1, 'b': 2})
        self.assertFalse(bad['target_ok'])
        self.assertFalse(bad['free_ok'])
        self.assertEqual(bad['short_reuse'], ['a'])

    def test_check_counts_target_and_free_words_of_a_chapter(self):
        vocab = [{'id': 'nakama', 'surface': '仲間', 'reading': 'なかま'},
                 {'id': 'teki', 'surface': '敵', 'reading': 'てき'},
                 {'id': 'suisha', 'surface': '水車', 'reading': 'すいしゃ'}]
        chapters = [chapter(1, ['nakama', 'teki', 'suisha'])] + [chapter(n, [], used=['nakama', 'teki']) for n in range(2, 7)]
        fixture = Fixture('ja', vocab, chapters)
        self.addCleanup(fixture.close)
        report = plan.check(fixture.content, targets_csv([('仲間', '名詞'), ('敵', '名詞')]), 'test', 1)
        self.assertEqual(report['target'], ['nakama', 'teki'])
        self.assertEqual(report['free'], ['suisha'])
        self.assertFalse(report['target_ok'])
        self.assertTrue(report['free_ok'] and report['reuse_ok'] and report['complete'])


class RecyclingTest(unittest.TestCase):
    def setUp(self):
        vocab = [{'id': word, 'surface': word, 'reading': word} for word in ('a', 'b', 'c', 'd')]
        lore = {'id': 'test-lore01', 'after': 1, 'prep': {'vocab': ['d'], 'cards': []},
                'sections': [{'lines': [line('d', 'b')]}]}
        chapters = [chapter(1, ['a', 'b', 'c']), chapter(2, [], used=['a']), chapter(3, [], used=['a', 'b']),
                    chapter(4, []), chapter(5, []), chapter(6, []), chapter(7, [], used=['c'])]
        self.fixture = Fixture('ja', vocab, chapters, [lore])
        self.addCleanup(self.fixture.close)

    def test_reuse_counts_and_window(self):
        units = self.fixture.content.units('test')
        self.assertEqual([unit['pos'] for unit in units], [1, 1.5, 2, 3, 4, 5, 6, 7])
        result = recycling(units, ['a', 'b', 'c', 'd'])
        self.assertEqual((result['a']['window'], result['a']['later']), (2, 2))
        self.assertEqual(result['b']['window'], 2)  # once in the lore, once in chapter 3
        self.assertEqual((result['c']['window'], result['c']['later']), (0, 1))  # chapter 7 is outside 2–6
        self.assertEqual((result['d']['window'], result['d']['later']), (0, 0))  # never reappears
        self.assertTrue(result['a']['complete'])
        self.assertEqual(result['a']['window_units'], 6)  # the lore after chapter 1 and chapters 2–6


class PlanTest(unittest.TestCase):
    def test_suggestions_skip_taught_words_and_mark_grammar(self):
        vocab = [{'id': 'nakama', 'surface': '仲間', 'reading': 'なかま'}]
        fixture = Fixture('ja', vocab, [chapter(1, ['nakama'])])
        self.addCleanup(fixture.close)
        targets = targets_csv([('仲間', '名詞'), ('食べる', '動詞'), ('敵', '名詞')])
        targets[1]['reading'] = 'たべる'
        targets[2]['reading'] = 'てき'
        rows = plan.suggest(fixture.content, targets, 'test', 1, 5)
        self.assertEqual([row['lemma'] for row in rows], ['食べる', '敵'])
        self.assertFalse(rows[0]['usable'])
        self.assertEqual(rows[0]['requires'], 'verb-dictionary')
        self.assertTrue(rows[1]['usable'])
        self.assertEqual(rows[1]['new_kanji'], ['敵'])


if __name__ == '__main__':
    unittest.main()
