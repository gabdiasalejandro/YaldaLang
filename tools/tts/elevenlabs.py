"""ElevenLabs REST adapter. Network access is explicit; ordinary generation reads cache only."""

import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time
from urllib import error, parse, request
import wave

from piper_espeak import join_tokens, german_word

API = "https://api.elevenlabs.io"
# Audition choices for fantasy; other speakers keep their existing Piper profiles.
VOICE_PROFILES = {
    "de-study-el": {"language": "de", "voice_id": "K75lPKuh15SyVhQC1LrE",
                    "voice_settings": {"stability": 0.75, "similarity_boost": 0.75, "style": 0, "speed": 0.9}},
    "ja-study-el": {"language": "ja", "voice_id": "oRjJxMXs2RKFFbRt3qwK",
                    "voice_settings": {"stability": 0.75, "similarity_boost": 0.75, "style": 0, "speed": 0.9}},
    "de-tanya-el": {"language": "de", "voice_id": "dCnu06FiOZma2KVNUoPZ",
                    "voice_settings": {"stability": 0.45, "similarity_boost": 0.75, "style": 0.25, "speed": 0.9}},
    "de-tsuru-el": {"language": "de", "voice_id": "KXxZd16DiBqt82nbarJx",
                    "voice_settings": {"stability": 0.45, "similarity_boost": 0.75, "style": 0.25, "speed": 0.9}},
    "de-vasilisa-el": {"language": "de", "voice_id": "2aL479c8D3QMIPExj0tw",
                       "voice_settings": {"stability": 0.45, "similarity_boost": 0.75, "style": 0.25, "speed": 0.9}},
}
VOICE_PROFILES.update(json.loads(Path(__file__).with_name("fantasy-voices.json").read_text(encoding="utf-8")))


# Study clips are independent from story narrators and character profiles.
STUDY_VOICES = {"de": "de-fantasy-study-v4", "ja": "ja-fantasy-study-v4"}


def load_environment(root):
    """Read only this optional secret from .env; the process environment takes precedence."""
    if "ELEVEN_LABS_API" in os.environ:
        return
    path = Path(root) / ".env"
    if path.is_file():
        for line in path.read_text(encoding="utf-8").splitlines():
            name, separator, value = line.strip().partition("=")
            if separator and name == "ELEVEN_LABS_API":
                os.environ.setdefault(name, value.strip().strip("\"'"))
                return


def api_request(path, payload=None):
    key = os.environ.get("ELEVEN_LABS_API")
    if not key:
        raise RuntimeError("Falta ELEVEN_LABS_API en el entorno o en .env local.")
    req = request.Request(API + path, data=json.dumps(payload).encode() if payload is not None else None,
                          headers={"xi-api-key": key, "Content-Type": "application/json"})
    for attempt in range(4):
        try:
            with request.urlopen(req, timeout=90) as response:
                return response.read()
        except error.HTTPError as exc:
            status = exc.code
            exc.close()
            if (status == 429 or 500 <= status <= 599) and attempt < 3:
                time.sleep(2 ** attempt)
                continue
            # Never expose response bodies, headers, or exception strings (they may echo secrets).
            raise RuntimeError(f"ElevenLabs: HTTP {status}; petición fallida tras {attempt + 1} intento(s).") from None
        except (error.URLError, TimeoutError, OSError):
            raise RuntimeError("ElevenLabs: error de conexión; no se guardó el clip.") from None


def valid_wav(path):
    try:
        with wave.open(str(path), "rb") as audio:
            return audio.getnchannels() == 1 and audio.getsampwidth() == 2 and audio.getnframes() > 0
    except (OSError, EOFError, wave.Error):
        return False


class ElevenLabs:
    def __init__(self, root, language, cache=None):
        self.language = language
        self.cache = cache if cache is not None else Path(root) / "tools/tts/cache/elevenlabs"

    def parameters(self, voice):
        profile = VOICE_PROFILES[voice]
        if profile["language"] != self.language:
            raise ValueError(f"Perfil {voice} incompatible con {self.language}")
        return {"engine": "elevenlabs", "model_id": "eleven_multilingual_v2",
                "output_format": "pcm_22050", **profile}

    def text(self, tokens, field="surface"):
        if self.language == "de" and field == "reading":
            # Keep the gender cue used by German study cards; dialogue gets no added article.
            return join_tokens(german_word(token, field) for token in tokens)
        parts = [token[field] for token in tokens]
        return "".join(parts) if self.language == "ja" else join_tokens(parts)

    def generate(self, text, params, dest):
        source = self.cache / dest.name
        if not valid_wav(source):
            raise RuntimeError(f"Falta clip ElevenLabs {dest.name}; ejecuta pnpm audio:elevenlabs y versiona la caché.")
        shutil.copyfile(source, dest)

    def fetch(self, text, params, dest):
        """Explicit, paid generation; write atomically so interrupted requests never become hits."""
        if valid_wav(dest):
            return False
        if params["output_format"] != "pcm_22050":
            raise ValueError("ElevenLabs requiere pcm_22050 para escribir WAV mono de 16 bits")
        tempo = params.get("tempo", 1.0)
        if not 0.5 <= tempo <= 2:
            raise ValueError("El tempo debe estar entre 0.5 y 2")
        if tempo != 1 and not shutil.which("ffmpeg"):
            raise RuntimeError("Falta ffmpeg para ajustar el ritmo conservando el tono; instálalo antes de descargar.")
        voice_id = parse.quote(params["voice_id"], safe="")
        pcm = api_request(f"/v1/text-to-speech/{voice_id}?output_format=pcm_22050", {
            "text": text, "model_id": params["model_id"], "language_code": params["language"],
            "voice_settings": params["voice_settings"],
        })
        if not pcm or len(pcm) % 2:
            raise RuntimeError("ElevenLabs devolvió PCM vacío o inválido")
        dest.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=dest.parent) as directory:
            staged = Path(directory) / "clip.wav"
            with wave.open(str(staged), "wb") as output:
                output.setnchannels(1)
                output.setsampwidth(2)
                output.setframerate(22050)
                output.writeframes(pcm)
            if tempo != 1:
                adjusted = Path(directory) / "adjusted.wav"
                result = subprocess.run([
                    "ffmpeg", "-nostdin", "-v", "error", "-i", str(staged),
                    "-af", f"atempo={tempo}", "-ar", "22050", "-ac", "1", "-c:a", "pcm_s16le", str(adjusted),
                ], capture_output=True)
                if result.returncode or not valid_wav(adjusted):
                    raise RuntimeError("ffmpeg no pudo ajustar el ritmo; no se guardó el clip.")
                adjusted.replace(staged)
            staged.replace(dest)
        return True
