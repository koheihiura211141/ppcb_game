"""Build the lightweight PWA and stage its assets for build-apk.ps1 -Light.

Requires Python 3.10+ and Pillow with WebP support.
"""
import hashlib
import json
import re
import shutil
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
STAGE = ROOT / ".apk-tools/light"
ZIP = ROOT / "ppcb-pwa-light.zip"
characters = json.loads((ROOT / "data/character-assets.json").read_text("utf-8-sig"))
sheets = {sheet["image"] for c in characters["characters"].values()
          for sheet in c["sheets"].values()}


def include(name):
    if name.startswith("assets/characters/"):
        return name in sheets or name.startswith("assets/characters/expressions/")
    return not name.endswith((".md", ".gitkeep", "-edit.json")) and name not in {
        "assets/menu/tsukiko.png", "assets/ui/header-logo.png", "assets/ui/title-screen.png"
    }


def prepare(name):
    src = ROOT / name
    convert = name.startswith("assets/") and name.endswith(".png")
    output = name[:-4] + ".webp" if convert else name
    dest = STAGE / output
    dest.parent.mkdir(parents=True, exist_ok=True)
    if convert:
        with Image.open(src) as original:
            assert original.n_frames == 1, name
            lossless = name.startswith(("assets/story/portraits/", "assets/startup/",
                                        "assets/ui/rounds/")) or name in {
                "assets/menu/logo.png", "assets/menu/free-battle-crayon.png",
                "assets/ui/health-hearts.png", "assets/ui/vs_retro.png"
            }
            original.save(dest, "WEBP", lossless=lossless, exact=lossless,
                          quality=80 if lossless else 96, method=5, alpha_quality=100)
            with Image.open(dest) as image:
                image.load()
                assert image.size == original.size, name
                if lossless:
                    assert image.convert("RGBA").tobytes() == original.convert("RGBA").tobytes(), name
                elif "A" in original.getbands():
                    assert image.convert("RGBA").getchannel("A").tobytes() == original.getchannel("A").tobytes(), name
    elif src.suffix in {".html", ".js", ".css", ".json"}:
        # Includes dynamically constructed portrait, cut-in and round filenames.
        text = src.read_text("utf-8-sig")
        text = re.sub(r'icons/[\w-]+\.png|\.png\b',
                      lambda m: '.webp' if m[0] == '.png' else m[0], text)
        dest.write_text(text, encoding="utf-8", newline="")
    else:
        shutil.copyfile(src, dest)
    return output


def main():
    names = ["index.html", "developer.html", "app.webmanifest"]
    for folder in ["assets", "css", "data", "icons", "js"]:
        names.extend(p.relative_to(ROOT).as_posix() for p in (ROOT / folder).rglob("*") if p.is_file())
    assert sheets.issubset(names), sheets.difference(names)
    with ThreadPoolExecutor(3) as pool:
        files = sorted(pool.map(prepare, filter(include, names)))
    assert len(files) == len(set(files))
    worker = (ROOT / "scripts/worker-template.js").read_bytes()
    digest = hashlib.sha256(worker)
    for name in files:
        digest.update(name.encode())
        digest.update(hashlib.sha256((STAGE / name).read_bytes()).digest())
    header = f"const version = '{digest.hexdigest()}', files = {json.dumps(files)};\n"
    (STAGE / "sw.js").write_bytes(header.encode() + worker)
    with ZipFile(ZIP, "w", ZIP_DEFLATED) as archive:
        for name in files + ["sw.js"]:
            archive.write(STAGE / name, name)
    print(ZIP, ZIP.stat().st_size, "bytes", len(files), "assets")
    print("Unpacked", sum((STAGE / n).stat().st_size for n in files + ["sw.js"]))
    if ZIP.stat().st_size > 100_000_000:
        raise ValueError("Package exceeds 100 MB")


if __name__ == "__main__":
    main()
