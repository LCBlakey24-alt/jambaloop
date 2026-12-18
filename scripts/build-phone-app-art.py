#!/usr/bin/env python3
"""Build the installed phone app's launch screens and small browser-tab icons from the current brand.

Run from any directory with Python 3 and Pillow (see scripts/marble-brand-requirements.txt):

    python3 scripts/build-phone-app-art.py

Nothing is redrawn or generated: the emblem is public/branding/jambaloop-icon.png and the lettering is the
right-hand part of public/branding/jambaloop-logo-white.webp (its own emblem is left out, so the emblem
appears once). Both are the project's own marks (PR #230, 10 December 2026).

Writes:
- public/app-icons/launch/iphone-<width>x<height>.png: iPhone home-screen launch screens (navy #101226, the
  emblem centred, the white wordmark beneath). iOS shows a blank screen while a home-screen web app opens
  unless an `apple-touch-startup-image` matches the phone's exact screen size, so public/index.html links one
  per size below. iOS needs PNG or JPEG here, not WebP.
- public/favicon.ico (16, 32 and 48 px) and public/app-icons/favicon-32.png: the emblem at browser-tab sizes.

It also checks that the maskable app icon keeps the emblem inside the central 80% circle that Android may
crop to (public/app-icons/maskable-512.png is not rebuilt here).
"""

import math
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
BRAND = PUBLIC / "branding"
LAUNCH = PUBLIC / "app-icons/launch"
NAVY = (16, 18, 38)  # #101226, the manifest's background_color and theme_color

# Portrait iPhone screens: CSS width, CSS height, device pixel ratio. Phones that share a screen size share
# a launch image. Keep this list and the apple-touch-startup-image links in public/index.html in step
# (test/phone-app-brand.test.js checks every link against the file it names).
IPHONES = (
    (375, 667, 2),   # iPhone SE (2nd and 3rd generation), 8, 7, 6s
    (414, 736, 3),   # iPhone 8 Plus, 7 Plus, 6s Plus
    (375, 812, 3),   # iPhone X, XS, 11 Pro, 12 mini, 13 mini
    (414, 896, 2),   # iPhone XR, 11
    (414, 896, 3),   # iPhone XS Max, 11 Pro Max
    (390, 844, 3),   # iPhone 12, 12 Pro, 13, 13 Pro, 14, 16e
    (428, 926, 3),   # iPhone 12 Pro Max, 13 Pro Max, 14 Plus
    (393, 852, 3),   # iPhone 14 Pro, 15, 15 Pro, 16
    (430, 932, 3),   # iPhone 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
    (402, 874, 3),   # iPhone 16 Pro, 17, 17 Pro
    (420, 912, 3),   # iPhone Air
    (440, 956, 3),   # iPhone 16 Pro Max, 17 Pro Max
)


def emblem():
    with Image.open(BRAND / "jambaloop-icon.png") as source:
        image = source.convert("RGBA")
    return image.crop(image.getbbox())


def lettering():
    with Image.open(BRAND / "jambaloop-logo-white.webp") as source:
        lockup = source.convert("RGBA")
    # The lockup is the emblem (columns 0-195) and then the lettering (from column 198); at alpha > 128 they are
    # two separate shapes. Keep only the lettering.
    words = lockup.crop((197, 0, lockup.width, lockup.height))
    return words.crop(words.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox())


def to_width(image, width):
    return image.resize((width, round(image.height * width / image.width)), Image.Resampling.LANCZOS)


def launch_screen(width, height, mark, words):
    screen = Image.new("RGBA", (width, height), NAVY + (255,))
    mark = to_width(mark, round(width * 0.36))
    words = to_width(words, round(width * 0.58))
    gap = round(width * 0.07)
    top = (height - (mark.height + gap + words.height)) // 2 - round(height * 0.02)
    screen.alpha_composite(mark, ((width - mark.width) // 2, top))
    screen.alpha_composite(words, ((width - words.width) // 2, top + mark.height + gap))
    # Flat navy and a few brand colours: a 64-colour palette keeps each file near 80 KB with no visible change.
    return screen.convert("RGB").quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)


def square(image):
    side = max(image.size)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.alpha_composite(image, ((side - image.width) // 2, (side - image.height) // 2))
    return canvas


def check_maskable():
    with Image.open(PUBLIC / "app-icons/maskable-512.png") as source:
        icon = source.convert("RGB")
    background = icon.getpixel((2, 2))
    centre = icon.width / 2
    furthest = 0
    for y in range(icon.height):
        for x in range(icon.width):
            if sum(abs(a - b) for a, b in zip(icon.getpixel((x, y)), background)) > 30:
                furthest = max(furthest, math.hypot(x + 0.5 - centre, y + 0.5 - centre))
    safe = icon.width * 0.4
    if furthest > safe:
        raise SystemExit(f"maskable-512.png: the emblem reaches {furthest:.0f}px from the centre; the safe circle is {safe:.0f}px")
    print(f"maskable-512.png: emblem within {furthest:.0f}px of the centre (safe circle {safe:.0f}px)")


def build():
    mark, words = emblem(), lettering()
    LAUNCH.mkdir(parents=True, exist_ok=True)
    for css_width, css_height, ratio in IPHONES:
        width, height = css_width * ratio, css_height * ratio
        path = LAUNCH / f"iphone-{width}x{height}.png"
        launch_screen(width, height, mark, words).save(path, optimize=True)
        print(f"{path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")

    tab = square(mark)
    tab.resize((32, 32), Image.Resampling.LANCZOS).save(PUBLIC / "app-icons/favicon-32.png", optimize=True)
    tab.save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    print("public/app-icons/favicon-32.png, public/favicon.ico")
    check_maskable()


if __name__ == "__main__":
    build()
