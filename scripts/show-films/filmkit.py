"""Small, shared offline drawing primitives for 720p game films."""

from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SIZE = (1280, 720)


@lru_cache(maxsize=256)
def font(file_basename, size):
    face = file_basename.removesuffix(".woff2")
    return ImageFont.truetype(
        str(ROOT / "public/fonts" / (face + ".woff2")), max(1, round(size))
    )


@lru_cache(maxsize=48)
def art(filename):
    with Image.open(HERE / "art" / filename) as image:
        return image.convert("RGBA" if "A" in image.getbands() else "RGB")


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def fit_text(draw, xy, text, face, size, width, fill, anchor="mm", **kwargs):
    font_obj = font(face, size)
    actual = max(1, draw.textlength(text, font=font_obj))
    if actual > width:
        font_obj = font(face, int(size * width / actual))
    draw.text(xy, text, font=font_obj, fill=fill, anchor=anchor, **kwargs)


def camera(image, u, zoom=0.06, pan=(0, 0)):
    """Cover a 16:9 frame. Pan offsets are pixels in the original picture."""
    t = ease(u)
    scale = min(image.width / SIZE[0], image.height / SIZE[1]) / (1 + zoom * t)
    w, h = SIZE[0] * scale, SIZE[1] * scale
    x = max(0, min(image.width - w, (image.width - w) / 2 + pan[0] * t))
    y = max(0, min(image.height - h, (image.height - h) / 2 + pan[1] * t))
    return image.resize(
        SIZE,
        Image.Resampling.BILINEAR,
        box=(x, y, min(image.width, x + w), min(image.height, y + h)),
    )
