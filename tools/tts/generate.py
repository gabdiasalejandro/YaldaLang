"""Generate the static audio clips of every story and every card word.

Layout (docs/arquitectura-remake.md §2):
  content/stories/<story>/characters.json        voices[lang] -> voice profile id
  content/stories/<story>/<lang>/chapters/*.json  recap, scene lines, closing prose
  content/stories/<story>/<lang>/lore/*.json      lore section lines and lore cards
  content/languages/<lang>/vocab/*.json           words; a clip per prep word (`prep.vocab`)

Manifest keys: `<story>/<lang>/<lineId>` and `<lang>/word/<slug>`.
Legacy content (content/languages/<lang>/legacy/) gets no audio.
"""

import argparse
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import wave

sys.path.insert(0, str(Path(__file__).resolve().parent))

from piper_espeak import EspeakPiper  # noqa: E402
from piper_ja import JapanesePiper  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]

# Every adapter exposes parameters(voice), text(tokens, field) and generate(text, params, dest).
ADAPTERS = {
    "ja": JapanesePiper,
    "de": lambda root: EspeakPiper(root, "de"),
    "ru": lambda root: EspeakPiper(root, "ru"),
}
NARRATOR = "narrator"


@dataclass(frozen=True)
class Clip:
    key: str
    language: str
    voice: str
    tokens: list
    field: str


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def records(directory):
    for path in sorted(directory.glob("*.json")):
        data = read_json(path)
        yield from data if isinstance(data, list) else [data]


def characters(story_dir):
    data = read_json(story_dir / "characters.json")
    items = data.get("characters", []) if isinstance(data, dict) else data
    return {character["id"]: character for character in items}


def prose_sentences(paragraph):
    """A paragraph is a sentence, a list of sentences or an object with `sentences`/`lines`."""
    if isinstance(paragraph, list):
        for item in paragraph:
            yield from prose_sentences(item)
    elif "tokens" in paragraph:
        yield paragraph
    else:
        for item in paragraph.get("sentences", paragraph.get("lines", [])):
            yield from prose_sentences(item)


def chapter_lines(chapter):
    yield from chapter.get("recap") or []
    for lesson in chapter.get("lessons", []):
        yield from (lesson.get("scene") or {}).get("lines", [])
    for paragraph in (chapter.get("closing") or {}).get("prose", []):
        # Prose sentences have no ids in the chapter schema, so only ided ones get audio.
        yield from (sentence for sentence in prose_sentences(paragraph) if "id" in sentence)


def lore_lines(lore):
    for section in lore.get("sections", []):
        yield from section.get("lines", [])


# Each kind of story file and how its lines are found.
STORY_FILES = (("chapters", chapter_lines), ("lore", lore_lines))


def voice_for(cast, speaker, language, where):
    if speaker is None:
        return NARRATOR
    if speaker not in cast:
        raise ValueError(f"{where}: personaje desconocido {speaker}")
    voice = cast[speaker].get("voices", {}).get(language)
    if not voice:
        raise ValueError(f"{where}: {speaker} no tiene voz para {language}")
    return voice


def story_clips(content_root, languages):
    stories = content_root / "stories"
    if not stories.is_dir():
        return
    for story_dir in sorted(path for path in stories.iterdir() if path.is_dir()):
        cast = characters(story_dir)
        for language in languages:
            for folder, lines in STORY_FILES:
                files = story_dir / language / folder
                if not files.is_dir():
                    continue
                for path in sorted(files.glob("*.json")):
                    for line in lines(read_json(path)):
                        where = f"{story_dir.name}/{language}/{path.name}"
                        if "id" not in line:
                            raise ValueError(f"{where}: línea sin id")
                        if "tokens" not in line:
                            continue  # Narration in the interface language: no studied-language audio.
                        voice = voice_for(cast, line.get("speaker"), language, where)
                        yield Clip(f"{story_dir.name}/{language}/{line['id']}", language, voice,
                                   line["tokens"], "surface")


def prep_slugs(content_root, language):
    """Every word a chapter lesson or lore prep shows (`prep.vocab`, which includes its cards)."""
    slugs = {}
    stories = content_root / "stories"
    if not stories.is_dir():
        return slugs
    preps = [(path, lesson.get("prep")) for path in sorted(stories.glob(f"*/{language}/chapters/*.json"))
             for lesson in read_json(path).get("lessons", [])]
    preps += [(path, read_json(path).get("prep")) for path in sorted(stories.glob(f"*/{language}/lore/*.json"))]
    for path, prep in preps:
        prep = prep or {}
        for slug in [*prep.get("vocab", []), *prep.get("cards", [])]:
            slugs.setdefault(slug, path)
    return slugs


def word_clips(content_root, languages):
    for language in languages:
        vocab = content_root / "languages" / language / "vocab"
        words = {word["id"]: word for word in records(vocab)} if vocab.is_dir() else {}
        for slug, path in prep_slugs(content_root, language).items():
            if slug not in words:
                raise ValueError(f"{path}: la palabra {slug} no está en el vocabulario de {language}")
            # Isolated kanji are ambiguous (人: ひと/じん/にん), so words are read from the reading.
            # The whole entry is passed, so an adapter can add what its reading aid shows (de: article).
            yield Clip(f"{language}/word/{slug}", language, NARRATOR, [words[slug]], "reading")


def collect(content_root, languages):
    clips = {}
    for clip in [*story_clips(content_root, languages), *word_clips(content_root, languages)]:
        if clip.key in clips:
            raise ValueError(f"ID de audio duplicado: {clip.key}")
        clips[clip.key] = clip
    return list(clips.values())


def key_language(key):
    first, second = (key.split("/") + [None])[:2]
    return first if second == "word" else second


def clip_filename(text, voice, parameters):
    # Unchanged from the single-language pipeline, so existing clips keep their names.
    key = json.dumps([text, voice, parameters], ensure_ascii=False, sort_keys=True)
    return hashlib.sha256(key.encode()).hexdigest() + ".wav"


def has_audio(path):
    try:
        with wave.open(str(path), "rb") as audio:
            return audio.getnframes() > 0
    except (FileNotFoundError, EOFError, wave.Error):
        return False


def generate(content_root, output, languages, adapters=ADAPTERS):
    clips = collect(content_root, languages)
    if not clips:
        raise ValueError(f"No hay líneas de audio para {', '.join(languages)} en {content_root}")
    output.mkdir(parents=True, exist_ok=True)
    instances = {}
    manifest_path = output / "manifest.json"
    previous = read_json(manifest_path) if manifest_path.exists() else {}
    # Keys of other languages are kept; keys without a language prefix (pre-remake) are dropped.
    manifest = {key: name for key, name in previous.items()
                if key_language(key) in adapters and key_language(key) not in languages}
    with tempfile.TemporaryDirectory(dir=output) as temporary:
        working = Path(temporary)
        for clip in clips:
            if clip.language not in instances:
                instances[clip.language] = adapters[clip.language](ROOT)
            adapter = instances[clip.language]
            try:
                parameters = adapter.parameters(clip.voice)
                text = adapter.text(clip.tokens, clip.field)
                filename = clip_filename(text, clip.voice, parameters)
                destination = output / filename
                if not has_audio(destination):
                    adapter.generate(text, parameters, working / filename)
                    (working / filename).replace(destination)
                    print(f"Generado {clip.key}: {filename}")
            except (ValueError, RuntimeError, OSError) as error:
                raise ValueError(f"Audio de {clip.key}: {error}") from error
            manifest[clip.key] = filename
        staged = working / "manifest.json"
        staged.write_text(json.dumps(dict(sorted(manifest.items())), ensure_ascii=False, indent=2) + "\n",
                          encoding="utf-8")
        staged.replace(manifest_path)
    return manifest


def main(argv=None):
    parser = argparse.ArgumentParser(description="Genera los audios estáticos de las historias y las palabras.")
    parser.add_argument("--language", action="append", choices=ADAPTERS,
                        help="Idioma a generar; se puede repetir (por defecto, todos).")
    parser.add_argument("--content-root", type=Path, default=ROOT / "content",
                        help="Carpeta con stories/ y languages/ (por defecto, content/).")
    parser.add_argument("--output", type=Path, default=ROOT / "generated/audio",
                        help="Carpeta de salida de los WAV y del manifiesto.")
    parser.add_argument("--list", action="store_true",
                        help="Muestra cada clave con su perfil de voz, sin sintetizar.")
    args = parser.parse_args(argv)
    languages = args.language or list(ADAPTERS)
    if args.list:
        for clip in collect(args.content_root, languages):
            print(f"{clip.key}\t{clip.voice}")
        return
    generate(args.content_root, args.output, languages)


if __name__ == "__main__":
    main()
