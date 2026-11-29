#!/usr/bin/env python3
"""Export the existing Jambaloop brand as an opaque 16:9 native TV tile.

Run from any directory with Python 3 and Pillow. No generated or redrawn logo:
the symbol, lettering and background come from the current web brand assets.
"""

from pathlib import Path
from PIL import Image


PROJECT = Path(__file__).resolve().parents[1]
BRAND = PROJECT.parent / "public/branding"


def resized_to_width(image, width):
    height = round(image.height * width / image.width)
    return image.resize((width, height), Image.Resampling.LANCZOS)


def build():
    tile = Image.open(BRAND / "fire-tv-home.webp").convert("RGBA")
    assert tile.size == (1280, 720)

    symbol = Image.open(BRAND / "jambaloop-icon.png").convert("RGBA")
    symbol = resized_to_width(symbol.crop(symbol.getbbox()), 296)
    tile.alpha_composite(symbol, ((tile.width - symbol.width) // 2, 140))

    # The current lockup has its emblem on the left. Reuse only its existing
    # Fredoka wordmark below the same emblem, as in the prior TV banner.
    lockup = Image.open(BRAND / "jambaloop-logo-white.webp").convert("RGBA")
    lettering = lockup.crop((350, 0, lockup.width, lockup.height))
    lettering = resized_to_width(lettering.crop(lettering.getbbox()), 800)
    tile.alpha_composite(lettering, ((tile.width - lettering.width) // 2, 420))

    # RGB removes alpha entirely: no transparent margins, pale sidebars,
    # painted borders or rounded corners. Fire TV supplies its own tile mask.
    tile = tile.convert("RGB")
    tile.save(PROJECT / "art/launcher-tile.png", optimize=True)
    native = tile.resize((320, 180), Image.Resampling.LANCZOS)
    for folder, name in (("drawable-xhdpi", "banner"), ("mipmap-television-xhdpi", "ic_launcher")):
        destination = PROJECT / "app/src/main/res" / folder / f"{name}.png"
        destination.parent.mkdir(parents=True, exist_ok=True)
        native.save(destination, optimize=True)
        print(destination.relative_to(PROJECT))


if __name__ == "__main__":
    build()
