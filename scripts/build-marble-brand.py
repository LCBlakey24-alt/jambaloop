#!/usr/bin/env python3
"""Export the Marble cover, background and outlined/transparent wordmarks.

The two interface illustration masters live in scripts/marble-art.
The independently approved film plates live in scripts/show-films/art. This exporter resizes them; it never stretches the
square tile from the landscape film plate. Requirements: Pillow, fonttools,
and brotli (only for outlining the bundled WOFF2 into the optional SVGs).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "scripts/marble-art"
FONT = ROOT / "public/fonts/grandstander.woff2"
LOGOS = ROOT / "public/marble-preview/logo"
SIZE = (760, 420)
FONTSIZE = 210
LINES = (("MARBLE", 195), ("RACE", 390))


def export_art():
    with Image.open(ART / "cover.webp") as source:
        if source.width != source.height:
            raise ValueError("The Marble game tile needs its own square master")
        cover = source.convert("RGB")
    for name, side in (("marble.webp", 410), ("marble-small.webp", 192)):
        cover.resize((side, side), Image.Resampling.LANCZOS).save(
            ROOT / "public/covers" / name, quality=85, method=6
        )
    with Image.open(ART / "hero.webp") as source:
        # Generated landscape masters are within one pixel of 16:9. Cover-fit
        # that rounding difference rather than distorting the circles.
        ImageOps.fit(source.convert("RGB"), (1440, 810), method=Image.Resampling.LANCZOS).save(
            ROOT / "public/marble-preview/marble-hero.webp", quality=82, method=6
        )
        ImageOps.fit(source.convert("RGB"), (640, 420), method=Image.Resampling.LANCZOS,
                     centering=(0.72, 0.5)).save(
            ROOT / "public/marble-preview/marble-hero-phone.webp", quality=79, method=6
        )


def outline(word, baseline, face):
    glyphs = face.getGlyphSet()
    cmap = face.getBestCmap()
    scale = FONTSIZE / face["head"].unitsPerEm
    width = sum(face["hmtx"][cmap[ord(c)]][0] for c in word) * scale
    x = (SIZE[0] - width) / 2
    pen = SVGPathPen(glyphs)
    for character in word:
        name = cmap[ord(character)]
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, baseline)))
        x += face["hmtx"][name][0] * scale
    return pen.getCommands()


def export_wordmarks():
    LOGOS.mkdir(parents=True, exist_ok=True)
    face = TTFont(FONT)
    paths = [outline(word, baseline, face) for word, baseline in LINES]
    variants = {
        "marble-race": ("#FFF2D8", "#6FE4C0"),
        "marble-race-dark": ("#082F35", "#082F35"),
    }
    for name, colours in variants.items():
        svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 420" role="img" aria-labelledby="title">\n'
        svg += '<title id="title">Marble Race</title>\n'
        svg += '<!-- Grandstander ExtraBold, SIL OFL; all lettering is outlined. -->\n'
        svg += "\n".join(f'<path fill="{colour}" d="{path}"/>' for path, colour in zip(paths, colours))
        svg += "\n</svg>\n"
        (LOGOS / f"{name}.svg").write_text(svg)
        image = Image.new("RGBA", (SIZE[0] * 2, SIZE[1] * 2))
        draw = ImageDraw.Draw(image)
        font = ImageFont.truetype(str(FONT), FONTSIZE * 2)
        for (word, baseline), colour in zip(LINES, colours):
            draw.text((SIZE[0], baseline * 2), word, font=font, fill=colour, anchor="ms", features=["-kern"])
        image.save(LOGOS / f"{name}.png", optimize=True)


if __name__ == "__main__":
    export_art()
    export_wordmarks()
    print("Exported square410/192 covers, TV/phone hero plates and transparent wordmarks")
