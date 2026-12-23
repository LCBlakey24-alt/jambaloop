#!/usr/bin/env python3
"""Amazon Appstore listing art from existing Jambaloop artwork (docs/appstore/SUBMISSION_PACK_2026-12-13.md).

Writes to docs/appstore/images/:
- fire-tv-app-icon-1280x720.png: the existing native TV tile (fire-tv-app/art/launcher-tile.png), opaque RGB.
- icon-512.png and icon-114.png: the app icon, flattened to opaque RGB.
The Fire TV background and the screenshots come from scripts/capture-appstore-images.mjs.
Needs Python 3 and Pillow. Nothing is redrawn or generated: every picture is an existing project file.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/appstore/images"
OUT.mkdir(parents=True, exist_ok=True)
NAVY = (18, 25, 51)


def flat(image, size=None):
    image = image.convert("RGBA")
    if size:
        image = image.resize(size, Image.Resampling.LANCZOS)
    base = Image.new("RGBA", image.size, NAVY + (255,))
    base.alpha_composite(image)
    return base.convert("RGB")


def icons():
    icon = Image.open(ROOT / "public/app-icons/icon-512.png")
    flat(icon).save(OUT / "icon-512.png", optimize=True)
    flat(icon, (114, 114)).save(OUT / "icon-114.png", optimize=True)
    tile = Image.open(ROOT / "fire-tv-app/art/launcher-tile.png").convert("RGB")
    assert tile.size == (1280, 720)
    tile.save(OUT / "fire-tv-app-icon-1280x720.png", optimize=True)


if __name__ == "__main__":
    icons()
    for path in sorted(OUT.iterdir()):
        if not path.name.startswith("screenshot"):
            print(path.relative_to(ROOT), Image.open(path).size, Image.open(path).mode)
