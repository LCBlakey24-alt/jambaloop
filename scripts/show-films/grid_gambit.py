"""Grid Gambit's illustrated brass-cabinet film.

All plates, props, lettering and recorded dialogue ship in the repository.
Regrade the studio cels before compositing so their original ink and paper grain
survive. Screen coordinates refer to a full 1280×720 television picture.
"""

from functools import lru_cache
import json
from math import cos, exp, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from filmkit import SIZE, ROOT, art, camera, ease, fit_text

INK = "#092e25"
DARK = "#051e19"
CREAM = "#fff0c8"
GOLD = "#ffcd6c"
BRASS = "#ab813e"
MINT = "#b7e6b3"
DISPLAY = "youngserif"  # Matches --gg-type on the playable board.
SMALL = "barlowcondensed"
EXAMPLE = json.loads(Path(__file__).with_name("grid-gambit-example.json").read_text())
QUESTION = EXAMPLE["question"]
TOPIC = dict(EXAMPLE["topics"])[QUESTION["topic"]]
POINTS = 100 * QUESTION["level"]


def phase(time, start, end):
    return ease((time - start) / (end - start))


def text(
    draw,
    x,
    y,
    words,
    size,
    width,
    colour=CREAM,
    face=DISPLAY,
    anchor="lm",
    engraved=False,
):
    if engraved:
        fit_text(
            draw,
            (x + 3, y + 5),
            words,
            face,
            size,
            width,
            DARK,
            anchor=anchor,
            stroke_width=2,
            stroke_fill=DARK,
        )
    fit_text(draw, (x, y), words, face, size, width, colour, anchor=anchor)


def plaque(draw, box, fill=INK):
    x, y, r, b = box
    for inset, colour, weight in ((0, DARK, 5), (3, GOLD, 2), (8, BRASS, 1)):
        l, t, rr, bb = x + inset, y + inset, r - inset, b - inset
        k = min(13, (bb - t) / 4)
        outline = [
            (l + k, t),
            (rr - k, t),
            (rr, t + k),
            (rr, bb - k),
            (rr - k, bb),
            (l + k, bb),
            (l, bb - k),
            (l, t + k),
        ]
        if inset == 0:
            draw.polygon(outline, fill=fill)
        draw.line(outline + outline[:1], fill=colour, width=weight, joint="curve")


def star(draw, x, y, radius, colour=CREAM):
    points = []
    for n in range(8):
        ang = pi * n / 4
        r = radius if n % 2 == 0 else radius * 0.25
        points.append((x + r * cos(ang), y + r * sin(ang)))
    draw.polygon(points, fill=colour)


def tag(draw, x, y, words):
    # A single brass slug reads at sofa distance and stays clear of native captions.
    width = round(min(440, 48 + len(words) * 15))
    draw.polygon(
        [
            (x, y),
            (x + width - 10, y),
            (x + width, y + 20),
            (x + width - 10, y + 40),
            (x, y + 40),
        ],
        fill=GOLD,
    )
    text(draw, x + 17, y + 18, words, 28, width - 35, DARK, SMALL)


@lru_cache(maxsize=7)
def plate(name):
    if name == "cabinet":
        with Image.open(ROOT / "public/live-art/trivia-gridgambit.webp") as image:
            return image.convert("RGB")
    # Map the house studio's blue-painted wood and suits to Grid's bottle green.
    # Leave skin tones, brass, linen and paper highlights intact.
    original = art(name + ".webp").convert("RGB")
    hsv = np.array(original.convert("HSV"))
    hue = hsv[:, :, 0]
    mask = (hue >= 130) & (hue <= 196)
    hue[mask] = np.clip(109 + (hue[mask].astype(float) - 158) * 0.12, 0, 255)
    hsv[:, :, 1][mask] = np.minimum(232, hsv[:, :, 1][mask].astype(float) * 0.88)
    hsv[:, :, 2][mask] = np.minimum(220, hsv[:, :, 2][mask].astype(float) * 0.94 + 4)
    return (
        Image.frombytes("HSV", original.size, hsv.tobytes())
        .convert("RGB")
        .resize(SIZE, Image.Resampling.LANCZOS)
    )


@lru_cache(maxsize=2)
def fret(reverse):
    # A clear overlay protects fine lettering without hiding the scene's edges.
    a = np.linspace(0, 1, SIZE[0])
    v = np.clip((0.65 - a) / 0.48, 0, 1)
    if reverse:
        v = v[::-1]
    channel = Image.fromarray(np.uint8((v * 138)[None, :])).resize(SIZE)
    veil = Image.new("RGB", SIZE, DARK)
    veil.putalpha(channel)
    return veil


def articulate(name, u):
    """Move the illustrated hand or faces locally; scenery and lettering stay seated."""
    t = pi * u
    if name == "classic-1":
        gestures = [
            (480, 392, 230, 82, -7 * sin(t * 2), 12 * sin(t * 2)),
            (1022, 220, 115, 160, 3 * sin(t), 4 * sin(t * 2)),
        ]
    elif name == "classic-5":
        press = sin(pi * phase(u, 0.04, 0.39))
        gestures = [
            (876, 264, 240, 150, -4 * press, 27 * press),
            (930, 394, 160, 65, 0, 6 * press),
        ]
    elif name == "classic-3":
        gestures = [
            (751, 278, 140, 170, -3 * sin(t * 2), -7 * sin(t)),
            (1080, 193, 140, 160, 4 * sin(t), -8 * sin(t * 1.4)),
        ]
    else:
        return plate(name)

    def displaced(x, y):
        sx, sy = x, y
        for cx, cy, rx, ry, dx, dy in gestures:
            weight = exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2)
            sx -= dx * weight
            sy -= dy * weight
        return (sx, sy)

    mesh = []
    for top in range(0, SIZE[1], 80):
        for left in range(0, SIZE[0], 80):
            right, bottom = left + 80, top + 80
            corners = [
                displaced(x, y)
                for x, y in ((left, top), (left, bottom), (right, bottom), (right, top))
            ]
            mesh.append(
                (
                    (left, top, right, bottom),
                    tuple(v for corner in corners for v in corner),
                )
            )
    return plate(name).transform(
        SIZE, Image.Transform.MESH, mesh, Image.Resampling.BILINEAR
    )


def set_shot(name, u, zoom=0.045, pan=(0, 0), shade=None):
    image = camera(articulate(name, u), u, zoom, pan)
    if shade is not None:
        veil = fret(shade)
        image.paste(veil, (0, 0), veil)
    return image


def title(u, closing):
    im = set_shot("cabinet", u if not closing else 1 - u, 0.055, (20, -12), False)
    d = ImageDraw.Draw(im)
    shift = round(25 * (1 - phase(u, 0, 0.22)))
    tag(d, 62 - shift, 129, "PICK YOUR SPOT" if closing else "THE BRASS EXCHANGE")
    text(d, 55 - shift, 283, "Grid", 139, 470, engraved=True)
    text(d, 55 - shift, 423, "Gambit", 139, 426, engraved=True)
    d.line((69, 524, 477, 524), fill=BRASS, width=2)
    text(
        d,
        70,
        564,
        "LET’S PLAY" if closing else "6 TOPICS   /   36 TILES",
        37,
        455,
        GOLD,
        SMALL,
    )
    for n, (x, y) in enumerate([(1076, 65), (1170, 187), (1148, 467), (511, 82)]):
        shine = sin(u * 7 + n * 1.5)
        if shine > 0:
            star(d, x, y, 3 + 7 * shine)
    return im


def presenter(u):
    # The host gestures across the brass frame; the illustrated hand stays in front
    # of the lower half of the display. The board offer arrives on her spoken cue.
    im = set_shot("classic-1", u, 0.038, (18, -9))
    d = ImageDraw.Draw(im)
    arrived = phase(u, 0.33, 0.5)
    if u < 0.41:
        text(d, 81, 263, "Ada,", 93, 445)
        text(d, 83, 356, "your turn.", 82, 540)
    else:
        y = 246 + round(22 * (1 - arrived))
        text(d, 73, y - 48, "ADA’S PICK", 30, 332, GOLD, SMALL)
        text(d, 70, y + 24, "Maths & Numbers", 58, 610)
        text(d, 74, y + 92, "LEVEL 1     /     100 POINTS", 35, 532, GOLD, SMALL)
    return im


def value_dial(u):
    # This is an insert of a glove holding an enamel value dial, not a countdown.
    # Reprojection of the dial face follows the same camera as the hand and case.
    im = plate("classic-4").copy()
    d = ImageDraw.Draw(im)
    high = phase(u, 0.38, 0.58)
    level = 1 + round(5 * high)
    tag(d, 61, 183, "TILE VALUES")
    text(d, 57, 308, "Pick your", 80, 455, engraved=True)
    text(d, 57, 404, "level.", 88, 475, engraved=True)
    text(d, 63, 506, "Harder questions pay more.", 35, 472, GOLD, SMALL)
    x, y = 956, 367
    text(d, x, y - 81, f"LEVEL {level}", 38, 232, GOLD, SMALL, "mm")
    text(d, x, y + 9, str(level * 100), 118, 355, CREAM, DISPLAY, "mm")
    text(d, x, y + 95, "POINTS", 32, 216, GOLD, SMALL, "mm")
    for n in range(6):
        a = pi * (0.76 + n * 0.096)
        xx, yy = x - 170 * cos(a), y - 159 * sin(a)
        if n + 1 == level:
            star(d, xx, yy, 9)
    return camera(im, u, 0.055, (26, -6))


@lru_cache(maxsize=2)
def handset(locked):
    im = Image.new("RGBA", (345, 460))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((13, 16, 337, 457), 32, fill="#061c16", outline=DARK, width=6)
    d.rounded_rectangle((3, 3, 329, 448), 30, fill=BRASS, outline=DARK, width=5)
    d.rounded_rectangle((10, 9, 321, 439), 24, fill=INK, outline=GOLD, width=3)
    d.rounded_rectangle((126, 26, 205, 35), 4, fill=BRASS)
    text(d, 166, 82, "ADA’S PHONE", 29, 240, GOLD, SMALL, "mm")
    for i, option in enumerate(QUESTION["options"]):
        x = 31 + (i % 2) * 143
        y = 122 + (i // 2) * 122
        picked = locked and option == QUESTION["answer"]
        d.rounded_rectangle(
            (x, y, x + 127, y + 101),
            12,
            fill=GOLD if picked else "#254d39",
            outline=CREAM if picked else BRASS,
            width=3,
        )
        text(
            d, x + 63, y + 48, option, 62, 106, DARK if picked else CREAM, DISPLAY, "mm"
        )
    text(
        d,
        166,
        398,
        "LOCKED" if locked else "TAP YOUR ANSWER",
        27,
        246,
        MINT if locked else CREAM,
        SMALL,
        "mm",
    )
    return im


def composite(im, sprite, x, y):
    im.paste(sprite, (round(x), round(y)), sprite)


def answer_phone(u):
    im = set_shot("classic-2", u, 0.042, (-19, -3))
    d = ImageDraw.Draw(im)
    tag(d, 474, 100, "MATHS & NUMBERS")
    for i, line in enumerate(QUESTION["lines"]):
        text(d, 470, 237 + i * 82, line, 73, 742, engraved=True)
    # Match-cut from the shoulder looking at the TV to a live phone in front.
    f = phase(u, 0.33, 0.54)
    if f > 0:
        x = 745
        y = 706 - 345 * f
        phone = handset(u > 0.72).resize((247, 329), Image.Resampling.BILINEAR)
        composite(im, phone, x, y)
        if 0.58 < u < 0.86:
            t = (u - 0.58) / 0.28
            hand = stylus()
            composite(
                im, hand, 795 + (1 - sin(pi * t)) * 112, 381 + (1 - sin(pi * t)) * 73
            )
    return im


@lru_cache(maxsize=1)
def stylus():
    return art("drafting-hand.webp").resize((331, 203), Image.Resampling.LANCZOS)


def reveal(u):
    im = set_shot("classic-5", u, 0.067, (21, 15), False)
    d = ImageDraw.Draw(im)
    tag(d, 63, 165, "CORRECT ANSWER")
    text(d, 60, 285, f"{QUESTION['answer']} corners", 81, 630, engraved=True)
    text(d, 58, 423, f"+{POINTS}", 146, 610, GOLD, engraved=True)
    if u > 0.40:
        offset = round(20 * (1 - phase(u, 0.40, 0.52)))
        plaque(d, (61, 512 + offset, 565, 584 + offset))
        text(d, 87, 547 + offset, "A miss earns zero.", 41, 445)
    # Brief three-stroke brass impact around the buzzer. The score stays still.
    impact = max(0, sin(pi * (u - 0.16) / 0.21)) if 0.16 < u < 0.37 else 0
    if impact:
        for dx, dy in ((1, -0.35), (0.67, -0.82), (0.2, -1)):
            x, y = 956 + dx * 135, 403 + dy * 97
            d.line(
                (x, y, x + dx * 38 * impact, y + dy * 30 * impact), fill=GOLD, width=4
            )
    return im


@lru_cache(maxsize=1)
def passing_hand():
    # The house cel grips an envelope. Replace its face with a tile ticket;
    # the cuff and pinching fingers retain the original ink outlines.
    original = art("ballot-hand.webp")
    hsv = np.array(original.convert("RGB").convert("HSV"))
    mask = (hsv[:, :, 0] > 80) & (hsv[:, :, 0] < 145)
    hsv[:, :, 0][mask] = 31
    hsv[:, :, 1][mask] = 157
    hsv[:, :, 2][mask] = np.clip(hsv[:, :, 2][mask].astype(float) * 1.04 + 18, 0, 255)
    im = Image.frombytes("HSV", original.size, hsv.tobytes()).convert("RGBA")
    im.putalpha(original.getchannel("A"))
    return im.resize((655, 437), Image.Resampling.LANCZOS)


def pass_turn(u):
    # Return to the original board orientation. The card changes hands in front
    # of the cabinet; the used tile is marked on the left-hand score ledger.
    im = set_shot("cabinet", u, 0.105, (10, -8), False)
    d = ImageDraw.Draw(im)
    tag(d, 65, 114, "NEXT TURN")
    text(d, 62, 240, "Over to", 79, 431, engraved=True)
    text(d, 60, 334, "Sol.", 99, 425, engraved=True)
    hand = passing_hand()
    settle = phase(u, 0.04, 0.57)
    x = 1162 - 640 * settle
    y = 511 - 185 * settle + 4 * sin(pi * u)
    composite(im, hand, x, y)
    # The spent tile sits on its own ledger above the caption-safe region.
    if u > 0.54:
        plaque(d, (71, 474, 506, 553))
        text(d, 97, 511, "×   100 tile used", 43, 375)
    return im


def finish(u):
    im = set_shot("classic-3", u, 0.048, (8, -6), False)
    d = ImageDraw.Draw(im)
    tag(d, 58, 104, "FINAL SCORES")
    text(d, 57, 232, "Tied for", 78, 471, engraved=True)
    text(d, 57, 326, "first.", 86, 437, engraved=True)
    for i, name in enumerate(("Ada", "Sol")):
        progress = phase(u, 0.11 + i * 0.15, 0.28 + i * 0.15)
        if progress:
            x = 63 - round((1 - progress) * 132)
            y = 407 + i * 84
            plaque(d, (x, y, x + 382, y + 69))
            text(d, x + 23, y + 33, name, 38, 144)
            text(d, x + 355, y + 33, "900", 45, 135, GOLD, DISPLAY, "rm")
    if u > 0.53:
        for i in range(8):
            x = 582 + i * 77 + 9 * sin(i + u * 4)
            y = 73 + (i * 57 + (u - 0.53) * 136) % 301
            star(d, x, y, 3 + 2 * sin(i + u * 7), GOLD)
    return im


def render(mode, cue, u, seconds):
    if cue in (0, 7):
        return title(u, closing=cue == 7)
    shots = (presenter, value_dial, answer_phone, reveal, pass_turn, finish)
    return shots[cue - 1](u)


def write_stills(directory):
    """Save the same illustrated story beats for the non-moving narrated guide."""
    directory.mkdir(parents=True, exist_ok=True)
    for cue, time in enumerate((0.82, 0.87, 0.94, 0.72, 0.80, 0.86), 1):
        frame = render("gridgambit", cue, time, 4).resize(
            (960, 540), Image.Resampling.LANCZOS
        )
        frame.save(directory / f"{cue}.webp", quality=85, method=6)
