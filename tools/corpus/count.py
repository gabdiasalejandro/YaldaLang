"""Cuenta lemas de UniDic en subtítulos con furigana de los PDF locales."""
from collections import Counter
from pathlib import Path
import csv
import re
import subprocess
import unicodedata
from xml.etree import ElementTree

from fugashi import Tagger
import unidic_lite

ROOT = Path(__file__).resolve().parents[2]
JAPANESE = re.compile(r"[ぁ-ヿ一-鿿々]")
PUNCTUATION = re.compile(r"^[（）()「」『』“”、。！？…―～]+$")
STAGE_DIRECTION = re.compile(r"\([^()]*\)|（[^（）]*）")


def subtitles(pdf):
    # stdout sólo vive en memoria. No se usa el modo de salida a archivo.
    xml = subprocess.check_output(["pdftotext", "-bbox", str(pdf), "-"])
    pages = ElementTree.fromstring(xml).findall(".//{*}page")
    total = 0
    for page in pages:
        boxes = []
        sizes = Counter()
        for word in page.findall(".//{*}word"):
            text = word.text or ""
            top = float(word.attrib["yMin"])
            height = float(word.attrib["yMax"]) - top
            if JAPANESE.search(text):
                sizes[round(height, 1)] += 1
            elif not PUNCTUATION.fullmatch(text):
                continue
            boxes.append((top, float(word.attrib["xMin"]), height, text))
        if not sizes:
            continue
        # En estas exportaciones el texto principal es el tamaño japonés
        # predominante y las lecturas interlineales miden el 75 %.
        main_size = sizes.most_common(1)[0][0]
        if main_size < 28:
            # Algunas páginas finales contienen muy pocas palabras: se usa
            # el tamaño del cuerpo documentado para este formato.
            main_size = 31.2
        boxes = sorted(b for b in boxes if abs(b[2] - main_size) < 1.5)
        rows = []
        for top, left, _, text in boxes:
            if not rows or abs(top - rows[-1][0]) > 2:
                rows.append((top, []))
            rows[-1][1].append((left, text))
        for _, row in rows:
            line = "".join(text for _, text in sorted(row))
            clean = STAGE_DIRECTION.sub(" ", unicodedata.normalize("NFKC", line))
            if JAPANESE.search(clean):
                total += 1
                yield clean
    if total == 0:
        raise ValueError(f"PDF sin subtítulos japoneses reconocibles: {pdf.name}")


def main():
    paths = sorted((ROOT / "references").rglob("*.pdf"))
    if not paths:
        raise SystemExit("Faltan los PDF locales en references/")
    tagger = Tagger(f'-d "{unidic_lite.DICDIR}"')
    counts = Counter()
    for pdf in paths:
        for line in subtitles(pdf):
            for word in tagger(line):
                lemma = word.feature.lemma
                if lemma and JAPANESE.search(lemma) and word.feature.pos1 not in {"補助記号", "記号", "空白"}:
                    counts[lemma] += 1
    with Path(__file__).with_name("frequency.csv").open("w", encoding="utf-8", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(["lemma", "count"])
        writer.writerows(sorted(counts.items(), key=lambda row: (-row[1], row[0])))
    print(f"{len(paths)} PDF · {len(counts)} lemas · {counts.total()} apariciones")


if __name__ == "__main__":
    main()
