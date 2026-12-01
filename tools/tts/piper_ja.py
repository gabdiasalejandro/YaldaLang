from array import array
import hashlib
import os
import re
from pathlib import Path
import subprocess
import wave

# Default Piper Plus install (see VOICES.md). Override with PIPER_PLUS and PIPER_MODEL_DIR.
PIPER_HOME = Path.home() / ".local/share/piper-plus"

# Each model lives in its own folder under PIPER_MODEL_DIR (see VOICES.md).
MODELS = {
    "css10": "css10-ja-6lang-fp16.onnx",
    "tsukuyomi": "tsukuyomi-chan-6lang-fp16.onnx",
}

# length_scale slows synthesis; pitch_ratio changes pitch by resampling, which also
# changes playback speed. Effective pace = length_scale / pitch_ratio (1.25 = 25 % slower).
VOICE_PROFILES = {
    "ren": {"model": "tsukuyomi", "length_scale": 0.98, "pitch_ratio": 0.78},
    "sui": {"model": "tsukuyomi", "length_scale": 1.25, "pitch_ratio": 1.0},
    # Kai: lower than Ren, brisker and with more variation (rough rival).
    "kai": {"model": "tsukuyomi", "length_scale": 0.85, "pitch_ratio": 0.70, "noise_scale": 0.6},
    # Hayato: the lowest voice, calm, flat and a bit slower than the others.
    "hayato": {"model": "tsukuyomi", "length_scale": 0.84, "pitch_ratio": 0.60, "noise_scale": 0.3},
    # Fumi: older neighbour, a little lower than Sui, slow and steady.
    "fumi": {"model": "tsukuyomi", "length_scale": 1.12, "pitch_ratio": 0.88, "noise_scale": 0.5},
    # Yū: a boy of about nine, higher than Sui and lively (more variation).
    "yuu": {"model": "tsukuyomi", "length_scale": 1.4, "pitch_ratio": 1.12, "noise_scale": 0.7},
    # Hiruko: oily, unctuous adult man; between Kai and Hayato in pitch, unhurried, very uneven.
    "hiruko": {"model": "tsukuyomi", "length_scale": 0.9, "pitch_ratio": 0.66, "noise_scale": 0.8},
    # Radio: the voices of Sen'na that imitate people the team knows; flat and noisy.
    "radio": {"model": "tsukuyomi", "length_scale": 1.0, "pitch_ratio": 0.84, "noise_scale": 0.9},
    # Boy: the young man with the face of Ren's brother; soft, a little higher than Ren and unhurried.
    "boy": {"model": "tsukuyomi", "length_scale": 1.05, "pitch_ratio": 0.82, "noise_scale": 0.5},
    # Worker: tired, polite laundromat employee of about thirty; between Kai and Ren in pitch, measured.
    "worker": {"model": "tsukuyomi", "length_scale": 0.92, "pitch_ratio": 0.72, "noise_scale": 0.4},
    # Mother: Yuki's mother, a tired woman in her fifties; between Fumi and Sui in pitch, soft and slow.
    "mother": {"model": "tsukuyomi", "length_scale": 1.15, "pitch_ratio": 0.92, "noise_scale": 0.4},
    # Nazukeoya: a former tomori who names nanashi; low like Hayato, very flat and measured, old-fashioned.
    "nazukeoya": {"model": "tsukuyomi", "length_scale": 0.9, "pitch_ratio": 0.64, "noise_scale": 0.15},
    # Mio: Kai's former senpai, a bossy young woman of about twenty; a little below Sui, brisk and lively.
    "mio": {"model": "tsukuyomi", "length_scale": 1.08, "pitch_ratio": 0.95, "noise_scale": 0.65},
    # Nao: Ren's older brother, a man of about thirty just back from losing his name; below the boy, slow and faint.
    "nao": {"model": "tsukuyomi", "length_scale": 1.1, "pitch_ratio": 0.76, "noise_scale": 0.35},
    "narrator": {"model": "tsukuyomi", "length_scale": 1.3, "pitch_ratio": 1.0},
}

# Silence added before each clip so the first syllable is not lost while playback starts.
LEAD_SILENCE_SECONDS = 0.15
# Silence added after each clip: Piper ends right on the last phoneme, and players that stop
# at the final sample swallow the end of the last syllable.
TAIL_SILENCE_SECONDS = 0.45
# The model clips the final vowel of an utterance. A throwaway filler sentence is synthesized
# after the real text, so the real last vowel is not final, and the clip is cut in the pause
# before the filler.
END_FILLER = "ね。"
# OpenJTalk sometimes joins the filler to short vocabulary clips through a period.
FILLER_SEPARATORS = ("", "……")
SILENCE_LEVEL = 400
MIN_PAUSE_SECONDS = 0.06
MAX_FILLER_SECONDS = 0.6
FADE_SECONDS = 0.015
SYNTHESIS_ATTEMPTS = 4
# One-mora words (particles: わ。, が。) and some three-kana words (じぶん。) run into the filler. Texts this short, without
# their final punctuation, are synthesized without the filler as a last resort and only lose
# their trailing silence.
MAX_UNFILLED_CHARACTERS = 3
# Tokens OpenJTalk misreads, spoken from their stored kana reading instead. Kana is not used
# everywhere because OpenJTalk reads kana は as the particle わ (はいって → わいって).
KANA_READINGS = {
    ("灯", "あかり"),  # read as ひ
    ("皆", "みんな"),  # read as みな
    ("奴", "やつ"),  # read as やっこ
    ("何", "なん"),  # 何だ is read as なにだ
}
# The multilingual model takes lines without kana (大丈夫。, 誰？) for Chinese.
KANA = re.compile(r"[\u3041-\u30ff]")


def cut_before_filler(samples, sample_rate):
    """Index where the filler starts after the last pause, or None if no clean pause is found."""
    window = sample_rate // 100
    levels = [max(map(abs, samples[i:i + window])) for i in range(0, len(samples) - window + 1, window)]
    speech = [i for i, level in enumerate(levels) if level >= SILENCE_LEVEL]
    if not speech:
        return None
    end = speech[-1]
    silent = 0
    for i in range(end, -1, -1):
        if levels[i] < SILENCE_LEVEL:
            silent += 1
            continue
        pause_start = i + 1
        if silent * 0.01 >= MIN_PAUSE_SECONDS and (end - pause_start - silent) * 0.01 <= MAX_FILLER_SECONDS:
            return pause_start * window
        silent = 0
    return None


def trim_trailing_silence(samples, sample_rate):
    """Samples up to the end of the last window with speech; None if there is no speech."""
    window = sample_rate // 100
    for end in range(len(samples), 0, -window):
        if max(map(abs, samples[max(end - window, 0):end])) >= SILENCE_LEVEL:
            return samples[:end]
    return None


def fade_out(samples, length):
    for offset in range(1, min(length, len(samples)) + 1):
        samples[-offset] = round(samples[-offset] * (offset - 1) / length)


def file_hash(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


class JapanesePiper:
    def __init__(self, root):
        self.model_dir = Path(os.environ.get("PIPER_MODEL_DIR", root / "generated/tts-models"))
        explicit_binary = os.environ.get("PIPER_PLUS")
        self.binary = explicit_binary or str(PIPER_HOME / "bin/piper-plus")
        # The default install ships its own ONNX Runtime next to the binary; an explicit
        # PIPER_PLUS keeps the caller's environment untouched.
        self.env = None
        if not explicit_binary:
            library = str(PIPER_HOME / "lib")
            previous = os.environ.get("LD_LIBRARY_PATH")
            self.env = {**os.environ, "LD_LIBRARY_PATH": f"{library}:{previous}" if previous else library}
        self.base_settings = {
            "engine": "piper-plus-2.1.0",
            "language": "ja",
            "speaker": 0,
            "noise_scale": 0.4,
            "noise_w": 0.5,
            "sentence_silence": 0.2,
            "lead_silence": LEAD_SILENCE_SECONDS,
            "tail_silence": TAIL_SILENCE_SECONDS,
            "end_filler": END_FILLER,
        }
        self.model_hashes = {}

    def files(self, model):
        folder = self.model_dir / model
        return folder / MODELS[model], folder / "config.json"

    def parameters(self, voice):
        profile = VOICE_PROFILES[voice]
        model = profile["model"]
        if model not in self.model_hashes:
            onnx, config = self.files(model)
            self.model_hashes[model] = {"model_hash": file_hash(onnx), "config_hash": file_hash(config)}
        return self.base_settings | self.model_hashes[model] | profile

    def text(self, tokens, field="surface"):
        if field == "surface" and not KANA.search("".join(token["surface"] for token in tokens)):
            field = "reading"
        text = "".join(
            token["reading"] if field == "surface" and (token["surface"], token["reading"]) in KANA_READINGS
            else token[field]
            for token in tokens
        )
        return text if text.endswith(("。", "？", "！", "?", "!")) else text + "。"

    def synthesize(self, text, parameters, source, filler=END_FILLER):
        subprocess.run(
            [
                self.binary, "--quiet",
                "--model", str(self.files(parameters["model"])[0]),
                "--config", str(self.files(parameters["model"])[1]),
                "--language", parameters["language"],
                "--speaker", str(parameters["speaker"]),
                "--length_scale", str(parameters["length_scale"]),
                "--noise_scale", str(parameters["noise_scale"]),
                "--noise_w", str(parameters["noise_w"]),
                "--sentence_silence", str(parameters["sentence_silence"]),
                "--output_file", str(source),
            ],
            input=text + filler + "\n",
            text=True,
            encoding="utf-8",
            env=self.env,
            check=True,
        )

        with wave.open(str(source), "rb") as audio:
            if audio.getsampwidth() != 2 or audio.getnchannels() != 1:
                raise ValueError(f"Piper produjo un formato inesperado para {source.name}")
            return array("h", audio.readframes(audio.getnframes())), audio.getframerate()

    def synthesize_trimmed(self, text, parameters, source):
        # Synthesis is random (noise_scale). Retry before strengthening the sentence break.
        # Some short words (まえ。) always run into the filler after a period; an exclamation
        # mark ends them with a clean pause, so it is the last resort for a final period.
        texts = [text + separator for separator in FILLER_SEPARATORS]
        if text.endswith("。"):
            texts.append(text[:-1] + "！")
        for candidate in texts:
            for _ in range(SYNTHESIS_ATTEMPTS):
                samples, model_rate = self.synthesize(candidate, parameters, source)
                if not any(samples):
                    raise ValueError("Piper produjo audio vacío")
                cut = cut_before_filler(samples, model_rate)
                if cut is not None:
                    return samples[:cut], model_rate
        if len(text.rstrip("。？！?!…")) <= MAX_UNFILLED_CHARACTERS:
            for _ in range(SYNTHESIS_ATTEMPTS):
                samples, model_rate = self.synthesize(text, parameters, source, filler="")
                trimmed = trim_trailing_silence(samples, model_rate)
                if trimmed is not None:
                    return trimmed, model_rate
        raise ValueError("No se encontró la pausa antes del relleno")

    def generate(self, text, parameters, destination):
        samples, model_rate = self.synthesize_trimmed(text, parameters, destination.with_name("piper.wav"))
        fade_out(samples, round(model_rate * FADE_SECONDS))
        sample_rate = round(model_rate * parameters["pitch_ratio"])
        lead = bytes(round(sample_rate * LEAD_SILENCE_SECONDS) * 2)
        tail = bytes(round(sample_rate * TAIL_SILENCE_SECONDS) * 2)
        with wave.open(str(destination), "wb") as output:
            output.setnchannels(1)
            output.setsampwidth(2)
            output.setframerate(sample_rate)
            output.writeframes(lead + samples.tobytes() + tail)
