"""Generate the static audio clips of every story and every card word.

Layout (docs/arquitectura-remake.md §2):
  content/stories/<story>/characters.json        voices[lang] -> voice profile id
  content/stories/<story>/tts.json               optional directions, tempo and voice overrides
  content/stories/<story>/<lang>/chapters/*.json  recap, scene lines, closing prose
  content/stories/<story>/<lang>/lore/*.json      lore section lines and lore cards
  content/languages/<lang>/vocab/*.json           words; a clip per prep word (`prep.vocab`)

Manifest keys: `<story>/<lang>/<lineId>`, `<lang>/word/<slug>` and, per lore section, one clip
`<story>/<lang>/<loreId>/s<N>` (1-based) that joins the section's line clips for continuous
playback. `timings.json`, beside the manifest, gives each section clip's sentence start/end in
seconds, one entry per tokenized line in order.
Legacy content (content/languages/<lang>/legacy/) gets no audio.
"""

import argparse
from array import array
from dataclasses import dataclass
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import wave

sys.path.insert(0, str(Path(__file__).resolve().parent))

from piper_espeak import EspeakPiper  # noqa: E402
from piper_ja import JapanesePiper  # noqa: E402
from elevenlabs import ElevenLabs, VOICE_PROFILES as ELEVENLABS_PROFILES, load_environment, valid_wav, STUDY_VOICES  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]

# Every adapter exposes parameters(voice), text(tokens, field) and generate(text, params, dest).
ADAPTERS = {
    "ja": JapanesePiper,
    "de": lambda root: EspeakPiper(root, "de"),
    "ru": lambda root: EspeakPiper(root, "ru"),
}
NARRATOR = "narrator"
# Silence added between two sentences of a section clip, on top of each line clip's own lead
# (0.15 s) and tail (0.45 s): a short, natural pause when the story plays continuously.
SENTENCE_GAP_SECONDS = 0.1


@dataclass(frozen=True)
class Clip:
    key: str
    language: str
    voice: str
    tokens: list
    field: str
    direction: tuple = ()
    tempo: float = 1.0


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


@dataclass(frozen=True)
class Section:
    key: str
    language: str
    lines: tuple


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


def story_audio_config(story_dir):
    """Optional editorial TTS directions; they never alter the text shown by the app."""
    path = story_dir / "tts.json"
    if not path.exists():
        return {}
    config = read_json(path)
    if not isinstance(config, dict):
        raise ValueError(f"{path}: se esperaba un objeto de configuración")
    if set(config) - {"narratorVoices", "directions", "tempos", "voiceOverrides"}:
        raise ValueError(f"{path}: claves de audio desconocidas")
    for name, values in config.items():
        if not isinstance(values, dict):
            raise ValueError(f"{path}: {name} debe ser un objeto")
    for name in ("narratorVoices", "voiceOverrides"):
        if any(not isinstance(value, str) or not value for value in config.get(name, {}).values()):
            raise ValueError(f"{path}: perfiles inválidos en {name}")
    for key, tags in config.get("directions", {}).items():
        if not isinstance(tags, list) or not tags or any(
                not isinstance(tag, str) or not tag or not all(c.isalpha() or c == " " for c in tag)
                for tag in tags):
            raise ValueError(f"{path}: dirección inválida en {key}")
    for key, tempo in config.get("tempos", {}).items():
        if not isinstance(tempo, (int, float)) or isinstance(tempo, bool) or not 0.5 <= tempo <= 2:
            raise ValueError(f"{path}: tempo inválido en {key}")
    return config


def story_clips(content_root, languages):
    stories = content_root / "stories"
    if not stories.is_dir():
        return
    for story_dir in sorted(path for path in stories.iterdir() if path.is_dir()):
        cast = characters(story_dir)
        config = story_audio_config(story_dir)
        seen = set()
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
                        key = f"{language}/{line['id']}"
                        seen.add(key)
                        if line.get("speaker") is None:
                            voice = config.get("narratorVoices", {}).get(language, voice)
                        voice = config.get("voiceOverrides", {}).get(key, voice)
                        yield Clip(f"{story_dir.name}/{language}/{line['id']}", language, voice,
                                   line["tokens"], "surface", tuple(config.get("directions", {}).get(key, [])),
                                   config.get("tempos", {}).get(key, 1.0))
        configured = set(config.get("directions", {})) | set(config.get("tempos", {})) | set(config.get("voiceOverrides", {}))
        unknown = {key for key in configured if key.split("/")[0] in languages and key not in seen}
        if unknown:
            raise ValueError(f"{story_dir}/tts.json: líneas desconocidas: {', '.join(sorted(unknown))}")


def section_key(story, language, lore_id, number):
    """Same as `sectionAudioKey` in packages/shared/src/ids.ts."""
    return f"{story}/{language}/{lore_id}/s{number}"


def collect_sections(content_root, languages):
    """Each lore section with its tokenized lines' clip keys, in reading order."""
    stories = content_root / "stories"
    if not stories.is_dir():
        return []
    sections = []
    for story_dir in sorted(path for path in stories.iterdir() if path.is_dir()):
        for language in languages:
            for path in sorted((story_dir / language / "lore").glob("*.json")):
                lore = read_json(path)
                if "id" not in lore:
                    raise ValueError(f"{story_dir.name}/{language}/{path.name}: lore sin id")
                for number, section in enumerate(lore.get("sections", []), 1):
                    lines = tuple(f"{story_dir.name}/{language}/{line['id']}"
                                  for line in section.get("lines", []) if "tokens" in line)
                    if lines:
                        sections.append(Section(section_key(story_dir.name, language, lore["id"], number),
                                                language, lines))
    return sections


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
            yield Clip(f"{language}/word/{slug}", language, STUDY_VOICES.get(language, NARRATOR), [words[slug]], "reading")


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


def section_filename(line_filenames, gap=SENTENCE_GAP_SECONDS):
    """Named after its line clips (already content hashes), so it changes only when one of them does."""
    return clip_filename(list(line_filenames), "section", {"gap": gap})


def resample(samples, rate, target):
    """Linear resampling of 16-bit mono samples; voices with a pitch ratio have their own rate."""
    if rate == target:
        return samples
    length = round(len(samples) * target / rate)
    step = rate / target
    out = array("h", bytes(2 * length))
    last = len(samples) - 1
    for i in range(length):
        x = i * step
        j = min(int(x), last)
        a = samples[j]
        b = samples[min(j + 1, last)]
        out[i] = round(a + (b - a) * (x - j))
    return out


def section_layout(clips, gap):
    """Rate (the highest) and each clip's (offset, length) in frames once resampled and joined."""
    rate = max(clip_rate for _, clip_rate in clips)
    pause = round(rate * gap)
    layout, offset = [], 0
    for index, (length, clip_rate) in enumerate(clips):
        if index:
            offset += pause
        frames = length if clip_rate == rate else round(length * rate / clip_rate)
        layout.append((offset, frames))
        offset += frames
    return rate, pause, layout


def spans(rate, layout):
    return [{"start": round(offset / rate, 3), "end": round((offset + length) / rate, 3)}
            for offset, length in layout]


def concatenate(clips, gap=SENTENCE_GAP_SECONDS):
    """Joins (samples, rate) clips with `gap` seconds of silence; returns samples, rate and spans."""
    rate, pause, layout = section_layout([(len(samples), clip_rate) for samples, clip_rate in clips], gap)
    out = array("h")
    for index, (samples, clip_rate) in enumerate(clips):
        if index:
            out.extend(array("h", bytes(2 * pause)))
        out.extend(resample(samples, clip_rate, rate))
    return out, rate, spans(rate, layout)


def wav_info(path):
    with wave.open(str(path), "rb") as audio:
        if audio.getsampwidth() != 2 or audio.getnchannels() != 1:
            raise ValueError(f"{path.name}: se esperaba audio mono de 16 bits")
        return audio.getnframes(), audio.getframerate()


def read_samples(path):
    with wave.open(str(path), "rb") as audio:
        return array("h", audio.readframes(audio.getnframes())), audio.getframerate()


def write_samples(path, samples, rate):
    with wave.open(str(path), "wb") as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(rate)
        output.writeframes(samples.tobytes())


def has_audio(path):
    try:
        with wave.open(str(path), "rb") as audio:
            return audio.getnframes() > 0
    except (FileNotFoundError, EOFError, wave.Error):
        return False


def adapter_for(clip, instances, adapters, root=ROOT):
    # Existing Piper profiles keep the exact adapter, text and parameters (and therefore hash).
    external = clip.voice in ELEVENLABS_PROFILES
    key = (clip.language, "elevenlabs" if external else "piper")
    if key not in instances:
        instances[key] = ElevenLabs(root, clip.language) if external else adapters[clip.language](root)
    return instances[key]


def clip_spec(clip, adapter):
    params = adapter.parameters(clip.voice)
    text = adapter.text(clip.tokens, params.get("spoken_field", clip.field))
    if clip.direction or clip.tempo != 1:
        if params.get("model_id") != "eleven_v4":
            raise ValueError(f"{clip.key}: dirección/tempo requiere un perfil Eleven v4")
        if clip.direction:
            text = " ".join(f"[{tag}]" for tag in clip.direction) + " " + text
        if clip.tempo != 1:
            params = params | {"tempo": clip.tempo, "tempo_engine": "ffmpeg-atempo-v1"}
    return text, params, clip_filename(text, clip.voice, params)


def fetch_elevenlabs(content_root, languages, dry_run=False):
    pending = {}
    instances = {}
    for clip in collect(content_root, languages):
        if clip.voice not in ELEVENLABS_PROFILES:
            continue
        adapter = adapter_for(clip, instances, ADAPTERS)
        text, params, name = clip_spec(clip, adapter)
        if not valid_wav(adapter.cache / name):
            pending.setdefault(name, (clip, adapter, text, params))
    total = sum(len(text) for _, _, text, _ in pending.values())
    for name, (clip, _, text, _) in pending.items():
        print(f"{clip.key}: {name} · {len(text)} caracteres · {text}")
    print(f"ElevenLabs: {len(pending)} clips pendientes; total: {total} caracteres", flush=True)
    if not dry_run:
        load_environment(ROOT)
        def fetch(item):
            name, (_, adapter, text, params) = item
            adapter.fetch(text, params, adapter.cache / name)
            print(f"Descargado {name}", flush=True)
        # Short word clips dominate this batch; bound concurrency to avoid API bursts.
        with ThreadPoolExecutor(max_workers=3) as executor:
            list(executor.map(fetch, pending.items()))
    return total


def generate(content_root, output, languages, adapters=ADAPTERS):
    clips = collect(content_root, languages)
    if not clips:
        raise ValueError(f"No hay líneas de audio para {', '.join(languages)} en {content_root}")
    output.mkdir(parents=True, exist_ok=True)
    instances = {}
    manifest_path = output / "manifest.json"
    previous = read_json(manifest_path) if manifest_path.exists() else {}
    # Keys of other languages are kept; keys without a language prefix (pre-remake) are dropped.
    keep = lambda key: key_language(key) in adapters and key_language(key) not in languages  # noqa: E731
    manifest = {key: name for key, name in previous.items() if keep(key)}
    timings_path = output / "timings.json"
    timings = {key: value for key, value in (read_json(timings_path) if timings_path.exists() else {}).items()
               if keep(key)}
    with tempfile.TemporaryDirectory(dir=output) as temporary:
        working = Path(temporary)
        for clip in clips:
            adapter = adapter_for(clip, instances, adapters)
            try:
                text, parameters, filename = clip_spec(clip, adapter)
                destination = output / filename
                if clip.voice in ELEVENLABS_PROFILES and not valid_wav(adapter.cache / filename):
                    raise RuntimeError(f"Falta clip ElevenLabs {filename}; ejecuta pnpm audio:elevenlabs y versiona la caché.")
                if not has_audio(destination):
                    adapter.generate(text, parameters, working / filename)
                    (working / filename).replace(destination)
                    print(f"Generado {clip.key}: {filename}")
            except (ValueError, RuntimeError, OSError) as error:
                raise ValueError(f"Audio de {clip.key}: {error}") from error
            manifest[clip.key] = filename
        for section in collect_sections(content_root, languages):
            files = [manifest[key] for key in section.lines]
            filename = section_filename(files)
            destination = output / filename
            rate, _, layout = section_layout([wav_info(output / name) for name in files], SENTENCE_GAP_SECONDS)
            if not has_audio(destination):
                samples, rate, _ = concatenate([read_samples(output / name) for name in files])
                write_samples(working / filename, samples, rate)
                (working / filename).replace(destination)
                print(f"Generado {section.key}: {filename}")
            manifest[section.key] = filename
            timings[section.key] = spans(rate, layout)
        for name, data in (("timings.json", timings), ("manifest.json", manifest)):
            staged = working / name
            staged.write_text(json.dumps(dict(sorted(data.items())), ensure_ascii=False, indent=2) + "\n",
                              encoding="utf-8")
            staged.replace(output / name)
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
    parser.add_argument("--fetch-elevenlabs", action="store_true",
                        help="Descarga explícitamente los clips ElevenLabs que faltan en la caché versionada.")
    parser.add_argument("--dry-run", action="store_true", help="Solo muestra clips y caracteres; no llama a la API.")
    args = parser.parse_args(argv)
    if args.dry_run and not args.fetch_elevenlabs:
        parser.error("--dry-run requiere --fetch-elevenlabs")
    languages = args.language or list(ADAPTERS)
    if args.fetch_elevenlabs:
        fetch_elevenlabs(args.content_root, languages, args.dry_run)
        return
    if args.list:
        for clip in collect(args.content_root, languages):
            print(f"{clip.key}\t{clip.voice}")
        for section in collect_sections(args.content_root, languages):
            print(f"{section.key}\tsection")
        return
    generate(args.content_root, args.output, languages)


if __name__ == "__main__":
    main()
