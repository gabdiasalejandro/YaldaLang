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


if __name__ == "__main__":
    unittest.main()
