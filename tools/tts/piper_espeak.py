"""Piper adapter for languages phonemized by espeak-ng (German and Russian).

Uses the `piper` CLI from the piper-tts package (OHF-Voice/piper1-gpl), installed in its own
virtual environment outside the repository (see VOICES.md).
"""

import hashlib
import os
from pathlib import Path
import subprocess
import wave

PIPER_TTS_HOME = Path.home() / ".local/share/piper-tts"

LEAD_SILENCE_SECONDS = 0.15
TAIL_SILENCE_SECONDS = 0.45
FINAL_PUNCTUATION = (".", "!", "?", "…", "»", "“", '"')
# Tokens joined without a space before / after them.
NO_SPACE_BEFORE = set(".,!?;:…)»“%")
NO_SPACE_AFTER = set("(«„")

# Generic voice profiles that stories reference from characters.json (`voices[lang]`).
# length_scale > 1 slows speech for learners.
VOICE_PROFILES = {
    "de": {
        "de-male-1": {"model": "de_DE-thorsten-medium", "speaker": 0, "length_scale": 1.15},
        # pitch_ratio < 1 lowers the voice by slowing playback (> 1 raises and speeds it), so
        # length_scale is adjusted to keep the effective pace (length_scale / pitch_ratio) near 1.15.
        # Thorsten's "amused" speaker sounds like a different, livelier man than de-male-1.
        "de-male-2": {"model": "de_DE-thorsten_emotional-medium", "speaker": 0, "length_scale": 0.98,
                      "pitch_ratio": 0.85},
        "de-female-1": {"model": "de_DE-kerstin-medium", "speaker": 0, "length_scale": 1.15,
                        "noise_scale": 0.333},
        "de-female-2": {"model": "de_DE-kerstin-medium", "speaker": 0, "length_scale": 1.03,
                        "noise_scale": 0.333, "pitch_ratio": 0.9},
        # Kerstin raised and drawled: Tanja sounds higher and lazier than Wassilissa (de-female-2).
        "de-female-3": {"model": "de_DE-kerstin-medium", "speaker": 0, "length_scale": 1.3,
                        "noise_scale": 0.333, "pitch_ratio": 1.1},
        # Karlsson is another man than Thorsten (Aljoscha, Volker); lowered a little so Mikula sounds
        # older and broader. Effective pace length_scale / pitch_ratio ≈ 1.15.
        "de-male-3": {"model": "de_DE-karlsson-low", "speaker": 0, "length_scale": 1.06,
                      "pitch_ratio": 0.92},
        "narrator": {"model": "de_DE-thorsten-medium", "speaker": 0, "length_scale": 1.25},
    },
    "ru": {
        # Ruslan, Irina (CC BY-NC-SA / unknown, lessac-derived) are non-commercial: see VOICES.md.
        "ru-male-1": {"model": "ru_RU-ruslan-medium", "speaker": 0, "length_scale": 1.06,
                      "noise_scale": 0.333, "pitch_ratio": 0.92},
        "ru-male-2": {"model": "ru_RU-denis-medium", "speaker": 0, "length_scale": 1.15,
                      "noise_scale": 0.333},
        "ru-female-1": {"model": "ru_RU-irina-medium", "speaker": 0, "length_scale": 1.15},
        "ru-female-2": {"model": "ru_RU-irina-medium", "speaker": 0, "length_scale": 1.26,
                        "pitch_ratio": 1.1},
        "ru-female-3": {"model": "ru_RU-irina-medium", "speaker": 0, "length_scale": 1.08,
                        "noise_scale": 0.333, "pitch_ratio": 0.94},
        "narrator": {"model": "ru_RU-irina-medium", "speaker": 0, "length_scale": 1.25},
    },
}

# Field spoken for each language. Russian readings carry the stress mark (за́мок), which
# espeak-ng honours, so lines are spoken from the reading instead of the surface.
SPOKEN_FIELD = {"de": None, "ru": "reading"}

# German nouns are spoken with their definite article ("der Freund"), the same cue as the
# gender reading aid (packages/lang-de). Only vocabulary entries carry `extra.gender`; line
# tokens never do, so lines are spoken as written.
GERMAN_ARTICLES = {"m": "der", "f": "die", "n": "das"}


def german_word(token, field):
    article = GERMAN_ARTICLES.get((token.get("extra") or {}).get("gender"))
    return f"{article} {token[field]}" if article else token[field]


SPOKEN_WORD = {"de": german_word, "ru": lambda token, field: token[field]}


def file_hash(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def join_tokens(parts):
    text = ""
    for part in parts:
        if not part:
            continue
        if text and not text[-1].isspace() and not part[0].isspace() \
                and part[0] not in NO_SPACE_BEFORE and text[-1] not in NO_SPACE_AFTER:
            text += " "
        text += part
    return " ".join(text.split())


class EspeakPiper:
    def __init__(self, root, language):
        if language not in VOICE_PROFILES:
            raise ValueError(f"Idioma sin perfiles de voz: {language}")
        self.language = language
        home = Path(os.environ.get("PIPER_TTS_HOME", PIPER_TTS_HOME))
        self.binary = os.environ.get("PIPER_TTS", str(home / "venv/bin/piper"))
        self.voice_dir = Path(os.environ.get("PIPER_VOICE_DIR", home / "voices"))
        self.profiles = VOICE_PROFILES[language]
        self.base_settings = {
            "engine": "piper-tts-1.8.0",
            "language": language,
            "noise_scale": 0.5,
            "noise_w": 0.333,
            "sentence_silence": 0.2,
            "lead_silence": LEAD_SILENCE_SECONDS,
            "tail_silence": TAIL_SILENCE_SECONDS,
        }
        self.model_hashes = {}

    def files(self, model):
        onnx = self.voice_dir / f"{model}.onnx"
        return onnx, onnx.with_name(f"{model}.onnx.json")

    def parameters(self, voice):
        if voice not in self.profiles:
            raise ValueError(f"Perfil de voz desconocido para {self.language}: {voice}")
        profile = self.profiles[voice]
        model = profile["model"]
        if model not in self.model_hashes:
            onnx, config = self.files(model)
            self.model_hashes[model] = {"model_hash": file_hash(onnx), "config_hash": file_hash(config)}
        return self.base_settings | self.model_hashes[model] | profile

    def text(self, tokens, field="surface"):
        field = SPOKEN_FIELD[self.language] or field
        spoken = SPOKEN_WORD[self.language]
        text = join_tokens(spoken(token, field) for token in tokens)
        return text if text.endswith(FINAL_PUNCTUATION) else text + "."

    def generate(self, text, parameters, destination):
        onnx, config = self.files(parameters["model"])
        source = destination.with_name("piper.wav")
        subprocess.run(
            [
                self.binary,
                "--model", str(onnx),
                "--config", str(config),
                "--speaker", str(parameters["speaker"]),
                "--length-scale", str(parameters["length_scale"]),
                "--noise-scale", str(parameters["noise_scale"]),
                "--noise-w-scale", str(parameters["noise_w"]),
                "--sentence-silence", str(parameters["sentence_silence"]),
                "--output-file", str(source),
            ],
            input=text.replace("\n", " ") + "\n",
            text=True,
            encoding="utf-8",
            capture_output=True,
            check=True,
        )
        with wave.open(str(source), "rb") as audio:
            if audio.getsampwidth() != 2 or audio.getnchannels() != 1:
                raise ValueError(f"Piper produjo un formato inesperado para {destination.name}")
            rate = round(audio.getframerate() * parameters.get("pitch_ratio", 1.0))
            frames = audio.readframes(audio.getnframes())
        if not any(frames):
            raise ValueError("Piper produjo audio vacío")
        lead = bytes(round(rate * LEAD_SILENCE_SECONDS) * 2)
        tail = bytes(round(rate * TAIL_SILENCE_SECONDS) * 2)
        with wave.open(str(destination), "wb") as output:
            output.setnchannels(1)
            output.setsampwidth(2)
            output.setframerate(rate)
            output.writeframes(lead + frames + tail)
        source.unlink(missing_ok=True)
