import json
from pathlib import Path
import sys
import tempfile
import unittest
import unittest.mock
import wave

sys.path.insert(0, str(Path(__file__).resolve().parent))

import generate  # noqa: E402
from piper_espeak import VOICE_PROFILES, EspeakPiper, join_tokens  # noqa: E402
import piper_ja  # noqa: E402
from array import array  # noqa: E402


def token(surface, reading=None, lemma="x"):
    return {"surface": surface, "reading": reading or surface, "lemmaId": lemma}


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


def build_fixture(root):
    write(root / "stories/fable/characters.json", [
        {"id": "mentor", "names": {"de": "Meister"}, "voices": {"de": "de-male-1", "ru": "ru-male-1"}},
        {"id": "hero", "names": {"de": "Held"}, "voices": {"de": "de-female-1", "ru": "ru-female-1"}},
    ])
    write(root / "stories/fable/de/chapters/01.json", {
        "id": "c1",
        "recap": [
            {"id": "c1-recap-1", "kind": "narration", "speaker": "mentor", "tokens": [token("Früher")]},
            # Narration in the interface language has no tokens and gets no studied-language audio.
            {"id": "c1-recap-es", "kind": "narration", "speaker": "mentor", "text": {"es": "Antes"}},
        ],
        "lessons": [{
            "id": "c1-l1",
            "prep": {"grammar": [], "vocab": ["haus"], "cards": ["haus"]},
            "scene": {"lines": [
                {"id": "c1-l1-1", "kind": "dialogue", "speaker": "hero", "tokens": [token("Das"), token("Haus"), token("!")]},
            ]},
            "questions": [],
        }],
        "closing": {"prose": [
            {"sentences": [{"id": "c1-prose-1", "tokens": [token("Ende"), token(".")]}]},
            [{"id": "c1-prose-2", "speaker": "mentor", "tokens": [token("Gut")]}],
            # Compiled prose sentences carry no id and get no audio yet.
            [{"tokens": [token("Still")], "grammarIds": []}],
        ], "evaluation": []},
    })
    write(root / "stories/fable/ru/chapters/01.json", {
        "id": "c1",
        "lessons": [{
            "id": "c1-l1",
            "prep": {"cards": ["zamok"]},
            "scene": {"lines": [{"id": "c1-l1-1", "speaker": "hero", "tokens": [token("Замок", "За́мок")]}]},
        }],
    })
    write(root / "languages/de/vocab/core.json", [{"id": "haus", "surface": "Haus", "reading": "Haus"}])
    write(root / "languages/ru/vocab/core.json", [{"id": "zamok", "surface": "замок", "reading": "за́мок"}])
    # Legacy content never gets audio.
    write(root / "languages/ja/legacy/chapters/01/01.json", {"story": [{"id": "old", "speaker": "ren", "tokens": []}]})


class FakeAdapter:
    calls = []

    def __init__(self, root):
        pass

    def parameters(self, voice):
        return {"voice": voice}

    def text(self, tokens, field="surface"):
        return "".join(t[field] for t in tokens)

    def generate(self, text, parameters, destination):
        FakeAdapter.calls.append(text)
        with wave.open(str(destination), "wb") as output:
            output.setnchannels(1)
            output.setsampwidth(2)
            output.setframerate(8000)
            output.writeframes(bytes(16))


class WalkerTest(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.root = Path(self.directory.name)
        build_fixture(self.root / "content")

    def tearDown(self):
        self.directory.cleanup()

    def test_keys_and_voices(self):
        clips = {clip.key: clip for clip in generate.collect(self.root / "content", ["ja", "de", "ru"])}
        self.assertEqual({key: clip.voice for key, clip in clips.items()}, {
            "fable/de/c1-recap-1": "de-male-1",
            "fable/de/c1-l1-1": "de-female-1",
            "fable/de/c1-prose-1": "narrator",
            "fable/de/c1-prose-2": "de-male-1",
            "fable/ru/c1-l1-1": "ru-female-1",
            "de/word/haus": "narrator",
            "ru/word/zamok": "narrator",
        })
        self.assertEqual(clips["de/word/haus"].field, "reading")
        self.assertEqual(clips["fable/de/c1-l1-1"].field, "surface")

    def test_lore_lines_and_cards_get_audio(self):
        write(self.root / "content/stories/fable/de/lore/01.json", {
            "id": "fable-de-lore01",
            "prep": {"vocab": ["held"], "cards": ["held"]},
            "sections": [{"lines": [
                {"id": "lore01-1", "kind": "narration", "speaker": "mentor", "tokens": [token("Held"), token(".")]},
            ]}],
        })
        vocab = self.root / "content/languages/de/vocab/core.json"
        write(vocab, [{"id": "haus", "surface": "Haus", "reading": "Haus"}, {"id": "held", "surface": "Held", "reading": "Held"}])
        clips = {clip.key: clip.voice for clip in generate.collect(self.root / "content", ["de"])}
        self.assertEqual(clips["fable/de/lore01-1"], "de-male-1")
        self.assertEqual(clips["de/word/held"], "narrator")

    def test_prep_vocab_words_without_cards_get_audio(self):
        chapter = self.root / "content/stories/fable/de/chapters/01.json"
        data = json.loads(chapter.read_text(encoding="utf-8"))
        data["lessons"][0]["prep"]["vocab"] = ["haus", "hallo"]
        write(chapter, data)
        write(self.root / "content/stories/fable/de/lore/01.json", {
            "id": "fable-de-lore01", "prep": {"vocab": ["ich"], "cards": []}, "sections": [],
        })
        write(self.root / "content/languages/de/vocab/core.json", [
            {"id": "haus", "surface": "Haus", "reading": "Haus", "extra": {"gender": "n"}},
            {"id": "hallo", "surface": "hallo", "reading": "hallo"},
            {"id": "ich", "surface": "ich", "reading": "ich"},
        ])
        clips = {clip.key: clip for clip in generate.collect(self.root / "content", ["de"])}
        self.assertEqual(sorted(key for key in clips if "/word/" in key), ["de/word/hallo", "de/word/haus", "de/word/ich"])
        self.assertEqual(clips["de/word/hallo"].voice, "narrator")
        self.assertEqual(clips["de/word/hallo"].field, "reading")

    def test_unknown_prep_word_fails(self):
        chapter = self.root / "content/stories/fable/de/chapters/01.json"
        data = json.loads(chapter.read_text(encoding="utf-8"))
        data["lessons"][0]["prep"]["vocab"].append("fehlt")
        write(chapter, data)
        with self.assertRaisesRegex(ValueError, "fehlt"):
            generate.collect(self.root / "content", ["de"])

    def test_card_and_line_audio_keep_their_text(self):
        output = self.root / "audio"
        adapters = {"ja": FakeAdapter, "de": FakeAdapter, "ru": FakeAdapter}
        manifest = generate.generate(self.root / "content", output, ["de", "ru"], adapters)
        self.assertEqual(manifest["de/word/haus"], generate.clip_filename("Haus", "narrator", {"voice": "narrator"}))
        self.assertEqual(manifest["fable/ru/c1-l1-1"],
                         generate.clip_filename("Замок", "ru-female-1", {"voice": "ru-female-1"}))

    def test_language_filter(self):
        keys = [clip.key for clip in generate.collect(self.root / "content", ["ru"])]
        self.assertEqual(sorted(keys), ["fable/ru/c1-l1-1", "ru/word/zamok"])

    def test_missing_voice_fails(self):
        path = self.root / "content/stories/fable/characters.json"
        write(path, [{"id": "mentor", "voices": {"de": "de-male-1"}}, {"id": "hero", "voices": {}}])
        with self.assertRaisesRegex(ValueError, "hero no tiene voz para de"):
            generate.collect(self.root / "content", ["de"])

    def test_unknown_card_fails(self):
        write(self.root / "content/languages/de/vocab/core.json", [])
        with self.assertRaisesRegex(ValueError, "haus"):
            generate.collect(self.root / "content", ["de"])

    def test_missing_layout_yields_nothing(self):
        self.assertEqual(generate.collect(self.root / "absent", ["ja", "de", "ru"]), [])

    def test_manifest_keeps_other_languages_and_reuses_clips(self):
        output = self.root / "audio"
        output.mkdir()
        write(output / "manifest.json", {"fable/ja/x": "a.wav", "ja/word/y": "b.wav", "fable/de/stale": "c.wav", "word-old": "d.wav"})
        adapters = {"ja": FakeAdapter, "de": FakeAdapter, "ru": FakeAdapter}
        FakeAdapter.calls = []
        manifest = generate.generate(self.root / "content", output, ["de", "ru"], adapters)
        self.assertEqual(manifest["fable/ja/x"], "a.wav")
        self.assertEqual(manifest["ja/word/y"], "b.wav")
        self.assertNotIn("fable/de/stale", manifest)
        self.assertNotIn("word-old", manifest)
        expected = generate.clip_filename("DasHaus!", "de-female-1", {"voice": "de-female-1"})
        self.assertEqual(manifest["fable/de/c1-l1-1"], expected)
        self.assertTrue((output / expected).exists())
        self.assertEqual(json.loads((output / "manifest.json").read_text()), manifest)
        first_run = len(FakeAdapter.calls)
        generate.generate(self.root / "content", output, ["de", "ru"], adapters)
        self.assertEqual(len(FakeAdapter.calls), first_run)

    def test_filename_matches_single_language_formula(self):
        import hashlib
        key = json.dumps(["猫。", "ren", {"a": 1}], ensure_ascii=False, sort_keys=True)
        self.assertEqual(generate.clip_filename("猫。", "ren", {"a": 1}),
                         hashlib.sha256(key.encode()).hexdigest() + ".wav")

    def lore_fixture(self):
        write(self.root / "content/stories/fable/de/lore/01.json", {
            "id": "fable-de-lore01",
            "prep": {"vocab": [], "cards": []},
            "sections": [
                {"lines": [
                    {"id": "lore01-1", "kind": "narration", "speaker": "mentor", "tokens": [token("Held"), token(".")]},
                    {"id": "lore01-2", "kind": "dialogue", "speaker": "hero", "tokens": [token("Ja"), token("!")]},
                ]},
                {"lines": [{"id": "lore01-3", "kind": "narration", "speaker": "mentor", "tokens": [token("Ende")]}]},
            ],
        })

    def test_lore_sections_list_their_line_keys(self):
        self.lore_fixture()
        sections = generate.collect_sections(self.root / "content", ["de", "ru"])
        self.assertEqual([(section.key, section.lines) for section in sections], [
            ("fable/de/fable-de-lore01/s1", ("fable/de/lore01-1", "fable/de/lore01-2")),
            ("fable/de/fable-de-lore01/s2", ("fable/de/lore01-3",)),
        ])
        self.assertEqual(generate.key_language("fable/de/fable-de-lore01/s1"), "de")

    def test_section_clip_and_timings_are_generated_once(self):
        self.lore_fixture()
        output = self.root / "audio"
        adapters = {"ja": FakeAdapter, "de": FakeAdapter, "ru": FakeAdapter}
        FakeAdapter.calls = []
        manifest = generate.generate(self.root / "content", output, ["de"], adapters)
        # Line clips keep their keys and names: the section clip is added beside them.
        self.assertEqual(manifest["fable/de/lore01-1"], generate.clip_filename("Held.", "de-male-1", {"voice": "de-male-1"}))
        lines = [manifest["fable/de/lore01-1"], manifest["fable/de/lore01-2"]]
        self.assertEqual(manifest["fable/de/fable-de-lore01/s1"], generate.section_filename(lines))
        timings = json.loads((output / "timings.json").read_text())
        # Fake clips are 8 frames at 8000 Hz (1 ms); the gap between sentences is added in between.
        gap = round(8000 * generate.SENTENCE_GAP_SECONDS)
        self.assertEqual(timings["fable/de/fable-de-lore01/s1"],
                         [{"start": 0, "end": 0.001}, {"start": round((8 + gap) / 8000, 3), "end": round((16 + gap) / 8000, 3)}])
        with wave.open(str(output / manifest["fable/de/fable-de-lore01/s1"]), "rb") as audio:
            self.assertEqual(audio.getnframes(), 16 + gap)
        clip = output / manifest["fable/de/fable-de-lore01/s1"]
        stamp = clip.stat().st_mtime_ns
        again = generate.generate(self.root / "content", output, ["de"], adapters)
        self.assertEqual(again, manifest)
        self.assertEqual(clip.stat().st_mtime_ns, stamp)
        self.assertEqual(json.loads((output / "timings.json").read_text()), timings)

    def test_timings_keep_other_languages(self):
        self.lore_fixture()
        output = self.root / "audio"
        output.mkdir()
        write(output / "timings.json", {"fable/ja/fable-ja-lore01/s1": [{"start": 0, "end": 1}], "fable/de/old/s1": []})
        adapters = {"ja": FakeAdapter, "de": FakeAdapter, "ru": FakeAdapter}
        generate.generate(self.root / "content", output, ["de"], adapters)
        timings = json.loads((output / "timings.json").read_text())
        self.assertIn("fable/ja/fable-ja-lore01/s1", timings)
        self.assertNotIn("fable/de/old/s1", timings)

    def test_section_filename_follows_its_lines(self):
        self.assertNotEqual(generate.section_filename(["a.wav", "b.wav"]), generate.section_filename(["a.wav", "c.wav"]))
        self.assertTrue(generate.section_filename(["a.wav"]).endswith(".wav"))

    def test_concatenate_resamples_to_the_highest_rate(self):
        loud, quiet = array("h", [1000] * 100), array("h", [2000] * 50)
        samples, rate, spans = generate.concatenate([(loud, 1000), (quiet, 500)], 0.1)
        self.assertEqual(rate, 1000)
        self.assertEqual(len(samples), 100 + 100 + 100)
        self.assertEqual(spans, [{"start": 0, "end": 0.1}, {"start": 0.2, "end": 0.3}])
        self.assertEqual(set(samples[100:200]), {0})
        self.assertEqual(set(samples[200:]), {2000})

    def test_key_language(self):
        self.assertEqual(generate.key_language("fable/ru/c1"), "ru")
        self.assertEqual(generate.key_language("de/word/haus"), "de")


class EspeakTextTest(unittest.TestCase):
    def test_join_tokens(self):
        self.assertEqual(join_tokens(["Das", "Haus", ",", "„", "ja", "“", "!"]), "Das Haus, „ja“!")
        self.assertEqual(join_tokens(["Hallo ", "Welt"]), "Hallo Welt")

    def test_russian_uses_stressed_reading(self):
        adapter = EspeakPiper(Path("."), "ru")
        self.assertEqual(adapter.text([token("Замок", "За́мок")], "surface"), "За́мок.")

    def test_german_uses_requested_field(self):
        adapter = EspeakPiper(Path("."), "de")
        self.assertEqual(adapter.text([token("Haus"), token("?")], "surface"), "Haus?")

    def test_german_noun_word_is_spoken_with_its_article(self):
        adapter = EspeakPiper(Path("."), "de")
        for gender, article in (("m", "der"), ("f", "die"), ("n", "das")):
            word = {"id": "x", "surface": "Rad", "reading": "Rad", "extra": {"gender": gender}}
            self.assertEqual(adapter.text([word], "reading"), f"{article} Rad.")
        self.assertEqual(adapter.text([{"id": "hallo", "surface": "hallo", "reading": "hallo"}], "reading"), "hallo.")

    def test_line_tokens_get_no_article(self):
        adapter = EspeakPiper(Path("."), "de")
        self.assertEqual(adapter.text([token("Der"), token("Freund"), token(".")], "surface"), "Der Freund.")
        russian = EspeakPiper(Path("."), "ru")
        self.assertEqual(russian.text([{"surface": "замок", "reading": "за́мок", "extra": {"gender": "m"}}], "reading"),
                         "за́мок.")

    def test_profile_overrides_base_settings(self):
        with tempfile.TemporaryDirectory() as directory:
            voices = Path(directory)
            for suffix in (".onnx", ".onnx.json"):
                (voices / f"de_DE-kerstin-medium{suffix}").write_bytes(b"model")
            with unittest.mock.patch.dict("os.environ", {"PIPER_VOICE_DIR": directory}):
                parameters = EspeakPiper(Path("."), "de").parameters("de-female-2")
        self.assertEqual(parameters["noise_scale"], 0.333)
        self.assertEqual(parameters["pitch_ratio"], 0.9)

    def test_tanja_profile_is_higher_than_wassilissa(self):
        profiles = VOICE_PROFILES["de"]
        self.assertEqual(profiles["de-female-3"]["model"], profiles["de-female-2"]["model"])
        self.assertGreater(profiles["de-female-3"]["pitch_ratio"], profiles["de-female-2"]["pitch_ratio"])

    def test_mikula_profile_is_another_man(self):
        profiles = VOICE_PROFILES["de"]
        male_models = {profiles[voice]["model"] for voice in ("de-male-1", "de-male-2")}
        self.assertNotIn(profiles["de-male-3"]["model"], male_models)
        self.assertLess(profiles["de-male-3"]["pitch_ratio"], 1)

    def test_pitch_ratio_lowers_playback_rate(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            fake = root / "piper"
            fake.write_text(
                "#!/usr/bin/env python3\n"
                "import sys, wave\n"
                "out = sys.argv[sys.argv.index('--output-file') + 1]\n"
                "with wave.open(out, 'wb') as audio:\n"
                "    audio.setnchannels(1); audio.setsampwidth(2); audio.setframerate(22050)\n"
                "    audio.writeframes(b'\\x10\\x00' * 2205)\n"
            )
            fake.chmod(0o755)
            with unittest.mock.patch.dict("os.environ", {"PIPER_TTS": str(fake), "PIPER_VOICE_DIR": directory}):
                adapter = EspeakPiper(Path("."), "de")
            settings = adapter.base_settings | {"model": "m", "speaker": 0, "length_scale": 1.0}
            for ratio, expected in ((None, 22050), (0.9, 19845)):
                destination = root / f"clip-{ratio}.wav"
                adapter.generate("Hallo.", settings | ({"pitch_ratio": ratio} if ratio else {}), destination)
                with wave.open(str(destination), "rb") as audio:
                    self.assertEqual(audio.getframerate(), expected)
                    lead = round(expected * 0.15) + round(expected * 0.45)
                    self.assertEqual(audio.getnframes(), 2205 + lead)

    def test_unknown_profile_fails(self):
        with self.assertRaisesRegex(ValueError, "ru-male-9"):
            EspeakPiper(Path("."), "ru").parameters("ru-male-9")


class JapaneseShortWordTest(unittest.TestCase):
    RATE = 1000

    def adapter(self, joins_filler):
        """A JapanesePiper whose synthesis joins the filler to `joins_filler` texts (no pause)."""
        adapter = piper_ja.JapanesePiper(Path("."))
        calls = []
        speech, pause = [3000] * 200, [0] * 200

        def synthesize(text, parameters, source, filler=piper_ja.END_FILLER):
            calls.append((text, filler))
            if not filler:
                return array("h", speech + pause), self.RATE
            if text.startswith(joins_filler):
                return array("h", speech + speech), self.RATE
            return array("h", speech + pause + speech[:100]), self.RATE

        adapter.synthesize = synthesize
        return adapter, calls

    def test_one_mora_word_falls_back_to_no_filler(self):
        adapter, calls = self.adapter(joins_filler="わ")
        samples, rate = adapter.synthesize_trimmed("わ。", {}, Path("unused.wav"))
        self.assertEqual(calls[-1], ("わ。", ""))
        self.assertTrue(all(filler for _, filler in calls[:-1]))
        self.assertEqual(rate, self.RATE)
        self.assertGreaterEqual(len(samples), 200)
        self.assertLess(len(samples), 400)  # Trailing silence trimmed.

    def test_ordinary_word_keeps_the_filler_path(self):
        adapter, calls = self.adapter(joins_filler="わ")
        samples, _ = adapter.synthesize_trimmed("なかま。", {}, Path("unused.wav"))
        self.assertEqual(calls, [("なかま。", piper_ja.END_FILLER)])
        self.assertEqual(len(samples), 200)

    def test_three_kana_word_falls_back_to_no_filler(self):
        adapter, calls = self.adapter(joins_filler="じぶん")
        adapter.synthesize_trimmed("じぶん。", {}, Path("unused.wav"))
        self.assertEqual(calls[-1], ("じぶん。", ""))

    def test_long_text_without_pause_still_fails(self):
        adapter, calls = self.adapter(joins_filler="なかまだ")
        with self.assertRaisesRegex(ValueError, "pausa antes del relleno"):
            adapter.synthesize_trimmed("なかまだ。", {}, Path("unused.wav"))
        self.assertTrue(all(filler for _, filler in calls))


if __name__ == "__main__":
    unittest.main()
