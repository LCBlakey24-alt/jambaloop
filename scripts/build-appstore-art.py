#!/usr/bin/env python3
"""Amazon Appstore listing art from existing Jambaloop artwork (docs/appstore/SUBMISSION_PACK_2026-12-13.md).

Writes to docs/appstore/images/:
- fire-tv-app-icon-1280x720.png: the existing native TV tile (fire-tv-app/art/launcher-tile.png), opaque RGB.
- fire-tv-background-1920x1080.jpg: the Fire TV home arcs with the twelve Relic Riot portraits on the right,
  wholly inside Amazon's 1214x830 centred safe area. No logo or title, as Amazon asks.
- icon-512.png and icon-114.png: the app icon, flattened to opaque RGB.
Needs Python 3 and Pillow. Nothing is redrawn or generated: every picture is an existing project file.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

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


def background():
    canvas = Image.open(ROOT / "public/branding/fire-tv-home.webp").convert("RGBA").resize((1920, 1080), Image.Resampling.LANCZOS)
    cast = ["wizard", "goblin", "lantern", "slime", "brass", "troll", "cloud", "moth", "spore", "golem", "kite", "ghost"]
    rings = [(23, 199, 174), (255, 176, 32), (151, 71, 255), (255, 106, 85)]
    size, gap = 220, 26
    cols, rows = 4, 3
    width = cols * size + (cols - 1) * gap
    height = rows * size + (rows - 1) * gap
    # Amazon's centred safe area is x=353..1567 and y=125..955. Keep every portrait and ring inside it.
    safe_left, safe_right = 353, 1567
    safe_top, safe_bottom = 125, 955
    stagger = (size + gap) // 4
    # 20 px shadow canvas margin plus 10 px for the blur radius.
    shadow_pad = 30
    left = safe_left + (safe_right - safe_left - width - stagger) // 2
    top = safe_top + shadow_pad + (safe_bottom - safe_top - height - 2 * shadow_pad) // 2
    for index, name in enumerate(cast):
        row, col = divmod(index, cols)
        x = left + col * (size + gap) + (stagger if row % 2 else -stagger)
        y = top + row * (size + gap)
        # The shadow canvas extends 20 px beyond the portrait; allow 10 px more for blur.
        if x - shadow_pad < safe_left or x + size + shadow_pad > safe_right or y - shadow_pad < safe_top or y + size + shadow_pad > safe_bottom:
            raise ValueError(f"Portrait {name} falls outside Amazon's safe area")
        portrait = Image.open(ROOT / f"public/card-table/{name}.webp").convert("RGBA").resize((size, size), Image.Resampling.LANCZOS)
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
        shadow = Image.new("RGBA", (size + 40, size + 40), (0, 0, 0, 0))
        ImageDraw.Draw(shadow).ellipse((20, 26, size + 20, size + 26), fill=(0, 0, 0, 150))
        canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(10)), (x - 20, y - 20))
        ring = Image.new("RGBA", (size + 16, size + 16), (0, 0, 0, 0))
        ImageDraw.Draw(ring).ellipse((0, 0, size + 15, size + 15), fill=rings[index % len(rings)] + (255,))
        canvas.alpha_composite(ring, (x - 8, y - 8))
        disc = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        disc.paste(portrait, (0, 0), mask)
        canvas.alpha_composite(disc, (x, y))
    canvas.convert("RGB").save(OUT / "fire-tv-background-1920x1080.jpg", quality=90, optimize=True)


def icons():
    icon = Image.open(ROOT / "public/app-icons/icon-512.png")
    flat(icon).save(OUT / "icon-512.png", optimize=True)
    flat(icon, (114, 114)).save(OUT / "icon-114.png", optimize=True)
    tile = Image.open(ROOT / "fire-tv-app/art/launcher-tile.png").convert("RGB")
    assert tile.size == (1280, 720)
    tile.save(OUT / "fire-tv-app-icon-1280x720.png", optimize=True)


if __name__ == "__main__":
    background()
    icons()
    for path in sorted(OUT.iterdir()):
        if not path.name.startswith("screenshot"):
            print(path.relative_to(ROOT), Image.open(path).size, Image.open(path).mode)
}
