import argparse
import hashlib
import json
from pathlib import Path
import tempfile
import wave

from piper_ja import JapanesePiper

ROOT = Path(__file__).resolve().parents[2]
ADAPTERS = {"ja": JapanesePiper}


def records(directory):
    for path in sorted(directory.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        yield from data if isinstance(data, list) else [data]


def has_audio(path):
    try:
        with wave.open(str(path), "rb") as audio:
            return audio.getnframes() > 0
    except (FileNotFoundError, EOFError, wave.Error):
        return False


def generate(language):
    adapter = ADAPTERS[language](ROOT)
    content = ROOT / "content" / language
    output = ROOT / "generated/audio"
    output.mkdir(parents=True, exist_ok=True)

    voices = {
        character["id"]: character["voice"]
        for character in records(content / "characters")
    }
    manifest = {}
    with tempfile.TemporaryDirectory(dir=output) as temporary:
        working = Path(temporary)
        words = {word["id"]: word for word in records(content / "vocab")}
        clips = []
        chapters = sorted(folder for folder in (content / "chapters").iterdir() if folder.is_dir())
        lessons = [lesson for chapter in chapters for lesson in records(chapter)]
        card_ids = dict.fromkeys(
            word_id for lesson in [*lessons, *records(content / "lessons")]
            for word_id in lesson.get("cards", [])
        )
        for lesson in lessons:
            for line in lesson["story"]:
                clips.append((line["id"], voices[line["speaker"]], line["tokens"], "surface"))
        for word_id in card_ids:
            # Isolated kanji are ambiguous (人: ひと/じん/にん), so words are read from kana.
            clips.append((f"word-{word_id}", "narrator", [words[word_id]], "reading"))
        for line_id, voice, tokens, field in clips:
            if line_id in manifest:
                raise ValueError(f"ID de audio duplicado: {line_id}")
            parameters = adapter.parameters(voice)
            text = adapter.text(tokens, field)
            key = json.dumps([text, voice, parameters], ensure_ascii=False, sort_keys=True)
            filename = hashlib.sha256(key.encode()).hexdigest() + ".wav"
            destination = output / filename
            if not has_audio(destination):
                try:
                    adapter.generate(text, parameters, working / filename)
                except (ValueError, RuntimeError) as error:
                    raise ValueError(f"Audio de {line_id}: {error}") from error
                (working / filename).replace(destination)
                print(f"Generado {line_id}: {filename}")
            manifest[line_id] = filename

        if not manifest:
            raise ValueError(f"No hay líneas de audio para {language}")
        manifest_path = working / "manifest.json"
        manifest_path.write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        manifest_path.replace(output / "manifest.json")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Genera los audios estáticos de las lecciones.")
    parser.add_argument("--language", choices=ADAPTERS, default="ja")
    generate(parser.parse_args().language)
