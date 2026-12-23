"""The Afterglow Printworks, an illustrated eight-shot Colour Circuit guide.

The title uses the shelf poster and the rules play out on the actual table
illustration. The original layered dealer hand and cards can move separately
to teach the same number, suit and action marks players see on their phones. Rebuild via JAMBALOOP_VIDEOS=colourcircuit and the usual
build-explainer-videos.py (FFmpeg with the librsvg decoder).
"""

import subprocess
import tempfile
import xml.etree.ElementTree as ET
from copy import deepcopy
from functools import lru_cache
from io import BytesIO
from math import cos, pi, sin
from pathlib import Path

from filmkit import ROOT, SIZE, ease, fit_text
from PIL import Image, ImageDraw, ImageOps

INK = "#102c37"
DARK = "#0c202c"
PAPER = "#fff0c8"
FOIL = "#d8c593"
MINT = "#a8f0ce"
RUST = "#ff998e"
COLOURS = {"coral": RUST, "amber": "#ffd477", "teal": "#79e4ce", "violet": "#c9adff"}
NAMES = ("coral", "amber", "teal", "violet")
DISPLAY = "rethinksans"
LABEL = "barlowcondensed"


def step(t, a, b):
    return ease((t - a) / (b - a))


def type_on(draw, x, y, words, size, width, ink=PAPER, face=DISPLAY, anchor="lm"):
    fit_text(draw, (x, y), words, face, size, width, ink, anchor=anchor)


@lru_cache(maxsize=1)
def printing():
    return ET.parse(ROOT / "public/card-table/colourcircuit-cover.svg").getroot()


@lru_cache(maxsize=6)
def cel(name):
    """Export a transparent, upright cel from the layered original SVG."""
    source = printing()
    ns = "{http://www.w3.org/2000/svg}"
    if name == "hand":
        fragment = next(g for g in source.findall(ns + "g") if g.get("stroke") == "#162e3c")
        view, size = "-29 286 341 266", (512, 399)
    else:
        fragment = next(
            g
            for g in source.findall(ns + "g")
            if any(rect.get("fill") == f"url(#{name})" for rect in g.findall(ns + "rect"))
        )
        view, size = "-96 -155 192 304", (288, 456)
    root = ET.Element(
        ns + "svg", {"viewBox": view, "width": str(size[0]), "height": str(size[1])}
    )
    # librsvg recognizes paint references and pattern fills through these exact definitions.
    root.append(deepcopy(source.find(ns + "defs")))
    layer = deepcopy(fragment)
    layer.attrib.pop("transform", None)
    root.append(layer)
    with tempfile.TemporaryDirectory() as temp:
        filename = Path(temp) / "cel.svg"
        ET.ElementTree(root).write(filename, encoding="utf-8", xml_declaration=True)
        png = subprocess.check_output(
            [
                "ffmpeg",
                "-nostdin",
                "-v",
                "error",
                "-i",
                filename,
                "-frames:v",
                "1",
                "-threads",
                "1",
                "-c:v",
                "png",
                "-pix_fmt",
                "rgba",
                "-f",
                "image2pipe",
                "-",
            ]
        )
    return Image.open(BytesIO(png)).convert("RGBA")


def shape(draw, x, y, radius, colour, ink=None):
    ink = ink or COLOURS[colour]
    if colour == "coral":
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=ink)
    elif colour == "amber":
        draw.polygon(
            [(x, y - radius), (x + radius, y), (x, y + radius), (x - radius, y)], fill=ink
        )
    elif colour == "teal":
        draw.polygon(
            [(x, y - radius), (x + radius, y + radius * 0.85), (x - radius, y + radius * 0.85)],
            fill=ink,
        )
    else:
        draw.rounded_rectangle(
            (x - radius * 0.83, y - radius * 0.83, x + radius * 0.83, y + radius * 0.83),
            radius=2,
            fill=ink,
        )


def capsule(draw, x, y, w, words, selected=False):
    fill, edge, ink = (MINT, PAPER, DARK) if selected else ("#13363d", "#769f91", PAPER)
    draw.rounded_rectangle((x, y, x + w, y + 43), radius=12, fill=fill, outline=edge, width=2)
    type_on(draw, x + w / 2, y + 20, words, 27, w - 18, ink, LABEL, "mm")


@lru_cache(maxsize=40)
def face(colour, value=""):
    if colour in COLOURS:
        face = cel(colour).copy()
    else:
        face = Image.new("RGBA", (288, 456))
        d = ImageDraw.Draw(face)
        for i, fill in [(4, "#e4c28f"), (10, "#fff1c9"), (16, "#193947")]:
            d.rounded_rectangle(
                (i, i, 288 - i, 451 - i), radius=20, fill=fill, outline=INK, width=3
            )
        for j, c in enumerate(NAMES):
            d.line((26, 145 + j * 13, 260, 70 + j * 13), fill=COLOURS[c], width=4)
            d.line((28, 369 + j * 6, 259, 300 + j * 6), fill=COLOURS[c], width=2)
            shape(d, 82 + 41 * j, 159, 13, c)
        if colour == "back":
            for j, p in enumerate(((98, 226), (144, 185), (190, 226), (144, 267))):
                shape(d, *p, 18, NAMES[j])
            return face
    if not value:
        return face
    draw = ImageDraw.Draw(face)
    tone = COLOURS.get(colour, PAPER)
    # A central printed value and bottom caption keep names and numbers readable
    # without covering the top suit index or the original engraved card edges.
    draw.rounded_rectangle((43, 234, 245, 307), radius=12, fill=INK, outline=FOIL, width=3)
    # Match the handset's slashed circle, reversing arrows and four-point Prism.
    # Draw their strokes explicitly so system font fallback cannot change the deck.
    if value == "Jump":
        draw.ellipse((119, 245, 169, 295), outline=PAPER, width=6)
        draw.line((126, 286, 163, 251), fill=PAPER, width=6)
    elif value == "Turnaround":
        draw.line((111, 260, 178, 260, 164, 247), fill=PAPER, width=6)
        draw.line((177, 280, 110, 280, 124, 293), fill=PAPER, width=6)
    elif value == "Prism":
        draw.polygon(
            [
                (144, 241),
                (150, 263),
                (175, 270),
                (150, 277),
                (144, 298),
                (137, 277),
                (113, 270),
                (137, 263),
            ],
            fill=PAPER,
        )
    else:
        mark = {"Charge +2": "+2", "Surge +4": "+4"}.get(value, value)
        type_on(draw, 144, 268, mark, 58, 166, PAPER, DISPLAY, "mm")
        draw.rounded_rectangle((187, 32, 242, 79), radius=9, fill=INK)
        type_on(draw, 214, 54, mark, 35, 47, PAPER, DISPLAY, "mm")
    label = colour.upper() if value.isdigit() else value.upper()
    draw.rounded_rectangle((34, 331, 254, 379), radius=9, fill="#0d3338", outline=tone, width=2)
    type_on(draw, 144, 353, label, 35, 193, PAPER, LABEL, "mm")
    return face


def place(im, cel, x, y, height, angle=0):
    h = max(1, round(height))
    layer = cel.resize(
        (max(1, round(cel.width * h / cel.height)), h), Image.Resampling.BILINEAR
    )
    if abs(angle) > 0.1:
        layer = layer.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
    im.paste(layer, (round(x - layer.width / 2), round(y - layer.height / 2)), layer)


def card(im, x, y, height, colour, mark="", angle=0):
    place(im, face(colour, mark), x, y, height, angle)


@lru_cache(maxsize=1)
def mat():
    with Image.open(ROOT / "public/live-art/colourcircuit-set.webp") as source:
        image = source.convert("RGB").resize(SIZE, Image.Resampling.LANCZOS)
    # Use the baked set directly. Its etched contours and material texture
    # stay stable behind animated card faces and readable foreground lettering.
    shade = Image.new("RGB", SIZE, DARK)
    mask = Image.new("L", (1280, 1))
    mask.putdata([round(219 * max(0, 1 - x / 880)) for x in range(1280)])
    image.paste(shade, (0, 0), mask.resize(SIZE))
    return image


def stage(u, tag):
    # A small rostrum move follows the paper props without moving the type.
    drift = round(8 * ease(u))
    im = mat().resize(
        SIZE, Image.Resampling.BILINEAR, box=(drift, drift / 2, 1280 - drift, 720 - drift / 2)
    )
    d = ImageDraw.Draw(im)
    d.line((62, 75, 84, 53, 500, 53), fill="#66948b", width=2)
    for i, name in enumerate(NAMES):
        shape(d, 80 + i * 20, 85, 5, name)
    type_on(d, 165, 85, tag, 29, 450, MINT, LABEL)
    return im


def heading(im, lines, foot="", start=0):
    d = ImageDraw.Draw(im)
    x = 62 + round(start)
    top = 239 if len(lines) > 1 else 294
    for i, (line, tone) in enumerate(lines):
        type_on(d, x + 3, top + 94 * i + 4, line, 94, 505, DARK)
        type_on(d, x, top + 94 * i, line, 94, 505, tone)
    if foot:
        d.line((x + 2, 423, x + 116, 423), fill=FOIL, width=3)
        for i, line in enumerate(foot.split("\n")):
            type_on(d, x + 2, 465 + i * 43, line, 36, 507, PAPER)
    return d


def fan(im, u, x=925, y=327, h=350):
    for i, colour in enumerate(("violet", "amber", "coral", "teal")):
        f = step(u, 0.015 + i * 0.062, 0.43 + i * 0.05)
        off = (i - 1.5) * 65
        card(
            im,
            x + off * f + (1 - f) * 122 + 6 * u,
            y + abs(i - 1.5) * 19 + 110 * (1 - f) - 8 * u,
            h + 11 * u,
            colour,
            angle=(20 - i * 12) * f,
        )
    f = step(u, 0, 0.5)
    place(im, cel("hand"), x - 89 + 100 * (1 - f), y + 203 + 94 * (1 - f), 226, -3 + 4 * f)


@lru_cache(maxsize=1)
def shelf_print():
    with Image.open(ROOT / "scripts/film-covers/colourcircuit.webp") as source:
        art = ImageOps.fit(source.convert("RGB"), (438, 364), Image.Resampling.LANCZOS, centering=(.5, 0))
    print_card = Image.new("RGBA", (462, 391))
    draw = ImageDraw.Draw(print_card)
    draw.rounded_rectangle((6, 8, 461, 390), 20, fill=INK)
    draw.rounded_rectangle((1, 1, 455, 381), 19, fill="#192e37", outline=FOIL, width=4)
    mask = Image.new("L", art.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 437, 363), 12, fill=255)
    print_card.paste(art, (9, 9), mask)
    return print_card


def opening(u):
    im = stage(u, "THE AFTERGLOW PRINTWORKS")
    heading(
        im,
        [("Colour", PAPER), ("Circuit", MINT)],
        "Private hands. Shared table.",
        (1 - step(u, 0, 0.22)) * -28,
    )
    # Turn the cover out before dealing the example cards so the viewer sees
    # one dealer at a time. The original moving hand returns for the final fan.
    if u < .82:
        turn = step(u, .66, .82)
        cover = shelf_print()
        width = max(1, round(cover.width * cos(pi * turn / 2)))
        if width != cover.width:
            cover = cover.resize((width, cover.height), Image.Resampling.BICUBIC)
        place(im, cover, 928 + 12 * step(u, 0, .5), 339, 405 + 12 * step(u, 0, .63), -3 + 3 * step(u, 0, .4))
    else:
        fan(im, step(u, .82, 1))
    return im


def matching(u):
    im = stage(u, "THE MATCH")
    if u < 0.32:
        heading(im, [("Seven", PAPER), ("cards each.", MINT)], "Each colour has its own shape.")
        for i in range(7):
            f = step(u, 0.008 * i, 0.13 + 0.022 * i)
            card(
                im,
                718 + i * 58 + 100 * (1 - f),
                348 + abs(i - 3) * 12 + 63 * (1 - f),
                254,
                NAMES[i % 4],
                str((i + 2) % 9 + 1),
                angle=(3 - i) * 7 * f,
            )
    else:
        by_colour = u >= 0.68
        t = step(u, 0.70 if by_colour else 0.34, 0.88 if by_colour else 0.58)
        a, b = (("teal", "7"), ("teal", "3")) if by_colour else (("coral", "7"), ("teal", "7"))
        heading(
            im,
            [("Match by", PAPER), ("colour." if by_colour else "number.", MINT)],
            "Teal follows teal." if by_colour else "The seven matches.",
        )
        card(im, 782, 348, 313, *a, -5)
        card(
            im,
            1062 + 110 * (1 - t),
            344 - 65 * sin(pi * t) + 20 * (1 - t),
            316,
            *b,
            10 * (1 - t) + 4,
        )
        capsule(ImageDraw.Draw(im), 712, 534, 140, "CENTRE")
        capsule(ImageDraw.Draw(im), 989, 534, 148, "YOUR PLAY", True)
    return im


def draw_or_play(u):
    im = stage(u, "YOUR PHONE")
    inspect = u < 0.43
    d = heading(
        im,
        [("Inspect,", PAPER), ("then play.", MINT)]
        if inspect
        else [("Or draw", PAPER), ("one card.", MINT)],
        "Tap a card to see its details." if inspect else "Only the new card can be played.",
    )
    x = 723
    d.rounded_rectangle(
        (x, 117, x + 412, 588), radius=36, fill="#0b1f2b", outline="#99bda9", width=4
    )
    d.rounded_rectangle(
        (x + 10, 127, x + 402, 578), radius=26, fill="#1d4749", outline="#588d7e", width=2
    )
    d.rounded_rectangle((x + 170, 133, x + 244, 139), radius=3, fill="#84988b")
    type_on(
        d, x + 206, 167, "YOUR HAND" if inspect else "DRAWN CARD", 32, 280, MINT, LABEL, "mm"
    )
    v = step(u, 0, 0.25) if inspect else step(u, 0.45, 0.66)
    card(
        im,
        x + 206 + 90 * (1 - v),
        345 + (1 - v) * 27 - 14 * sin(pi * v),
        283,
        "teal" if inspect else "amber",
        "4",
        angle=9 * (1 - v),
    )
    capsule(d, x + 38, 508, 159, "PLAY", inspect and u > 0.26)
    if not inspect:
        capsule(d, x + 216, 508, 159, "KEEP", u > 0.83)
    return im


def turn(u):
    im = stage(u, "ACTION CARDS")
    reverse = u > 0.39
    duel = u > 0.73
    d = heading(
        im,
        [("Turn", PAPER), ("around.", MINT)]
        if reverse
        else [("Jump the", PAPER), ("next seat.", MINT)],
        "With two players, go again."
        if duel
        else "Reverse the direction."
        if reverse
        else "One player misses a turn.",
    )
    seats = [(733, 255), (1108, 255), (927, 515)] if not duel else [(749, 335), (1096, 335)]
    if duel:
        for x, y in seats:
            d.ellipse((x - 45, y - 45, x + 45, y + 45), fill=INK, outline=FOIL, width=3)
        # The returning pointer begins at A and ends there after crossing the rival.
        a = pi + 2 * pi * step(u, 0.73, 0.98)
        px, py = 922 + 172 * cos(a), 339 + 95 * sin(a)
        d.ellipse((px - 12, py - 12, px + 12, py + 12), fill=MINT)
    else:
        d.line(seats + [seats[0]], fill="#779e90", width=4)
        for x, y in seats:
            d.ellipse((x - 44, y - 44, x + 44, y + 44), fill=INK, outline=FOIL, width=3)
        a = step(u, 0.41, 0.68) if reverse else step(u, 0.02, 0.36)
        if not reverse and a < 0.5:
            p, q = seats[0], seats[1]
            a *= 2
        elif not reverse:
            p, q = seats[1], seats[2]
            a = a * 2 - 1
        else:
            p, q = seats[0], seats[2]
        px, py = p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a
        d.ellipse((px - 12, py - 12, px + 12, py + 12), fill=MINT)
    for label, (x, y) in zip(("A", "B", "C"), seats):
        type_on(d, x, y, label, 37, 58, PAPER, DISPLAY, "mm")
    card(
        im,
        925,
        337 if duel else 332,
        191,
        "violet",
        "Turnaround" if reverse else "Jump",
        angle=-4,
    )
    return im


def penalty(u):
    im = stage(u, "DRAW PENALTIES")
    surge = u > 0.46
    cards = 4 if surge else 2
    t = (u - 0.46) / 0.54 if surge else u / 0.46
    d = heading(
        im,
        [("Surge", PAPER), ("+4", MINT)] if surge else [("Charge", PAPER), ("+2", MINT)],
        "Next player draws and misses a turn.\nPenalties never stack.",
    )
    card(
        im,
        775,
        308,
        292,
        "wild" if surge else "amber",
        "Surge +4" if surge else "Charge +2",
        -6,
    )
    capsule(d, 682, 492, 186, "ACTION CARD")
    for i in range(cards):
        f = step(t, 0.04 + i * 0.13, 0.38 + i * 0.12)
        if f > 0:
            card(
                im,
                831 + (1004 + i * 26 - 831) * f,
                307 + 78 * f - 74 * sin(pi * f),
                179,
                "back",
                angle=-4 + i * 5,
            )
    capsule(d, 929, 492, 218, "NEXT PLAYER")
    return im


def prism(u):
    im = stage(u, "THE COLOUR CHOICE")
    surge = u > 0.43
    d = heading(
        im,
        [("Surge", PAPER), ("check.", MINT)]
        if surge
        else [("Pick a", PAPER), ("colour.", MINT)],
        "Active colour: coral.\nNo coral in this hand."
        if surge
        else "Prism may choose any suit.",
    )
    if not surge:
        card(im, 921, 283, 256, "wild", "Prism", -4)
        for i, c in enumerate(NAMES):
            x = 679 + i * 136
            d.rounded_rectangle(
                (x, 464, x + 120, 554),
                radius=12,
                fill=INK,
                outline=COLOURS[c],
                width=4 if c == "teal" and u > 0.26 else 1,
            )
            shape(d, x + 60, 491, 12, c)
            type_on(d, x + 60, 529, c.upper(), 26, 101, PAPER, LABEL, "mm")
    else:
        for i, (c, v) in enumerate((("teal", "3"), ("amber", "7"), ("wild", "Surge +4"))):
            f = step(u, 0.46 + i * 0.035, 0.73 + i * 0.045)
            card(
                im, 727 + i * 170 + 24 * (1 - f), 338 + 34 * (1 - f), 245, c, v, angle=6 - i * 6
            )
        capsule(d, 737, 509, 318, "PRIVATE HAND CHECK", u > 0.78)
    return im


def finish(u):
    im = stage(u, "LAST CARD")
    done = u > 0.55
    d = heading(
        im,
        [("Empty your", PAPER), ("hand.", MINT)]
        if done
        else [("One card", PAPER), ("left.", MINT)],
        "Final draw penalties still apply." if done else "The table announces it for you.",
    )
    v = step(u, 0.28, 0.66)
    card(
        im,
        1045 - 147 * v,
        316 + 19 * v - 101 * sin(pi * v),
        321,
        "coral",
        "Charge +2",
        angle=-13 + 16 * v,
    )
    capsule(d, 796, 533, 249, "0 CARDS   /   WIN" if done else "1 CARD LEFT", done)
    if done:
        for i in range(2):
            t = step(u, 0.55 + i * 0.08, 0.83 + i * 0.08)
            if t > 0:
                card(
                    im,
                    900 + 210 * t + i * 20,
                    345 + 8 * t - 72 * sin(pi * t),
                    132,
                    "back",
                    angle=8 + i * 5,
                )
    return im


def recycling(u):
    im = stage(u, "END OF THE ROUND")
    if u < 0.4:
        d = heading(
            im, [("Shuffle", PAPER), ("again.", MINT)], "Keep the top discard in place."
        )
        card(im, 795, 342, 275, "teal", "3", -3)
        for i in range(4):
            t = step(u, 0.02 + i * 0.024, 0.22 + i * 0.03)
            card(
                im,
                835 + (1045 - 835) * t + i * 3,
                347 - 82 * sin(pi * t) + i * 3,
                238,
                "back",
                angle=(1 - t) * 12 + i * 2,
            )
        capsule(d, 701, 526, 186, "TOP DISCARD")
        capsule(d, 953, 526, 186, "DRAW PILE")
    elif u < 0.78:
        d = heading(
            im,
            [("Fewest", PAPER), ("cards wins.", MINT)],
            "After 400 turns or if nobody can draw.",
        )
        for i, (name, count) in enumerate((("ADA", 2), ("SOL", 2), ("BEA", 4))):
            v = step(u, 0.4 + i * 0.035, 0.48 + i * 0.04)
            x = 703 + round(49 * (1 - v))
            y = 222 + 97 * i
            d.rounded_rectangle(
                (x, y, x + 439, y + 75),
                15,
                fill=INK,
                outline=MINT if i < 2 else "#719a92",
                width=2,
            )
            type_on(d, x + 20, y + 36, name, 36, 150, PAPER, DISPLAY)
            type_on(d, x + 410, y + 36, f"{count} CARDS", 35, 148, FOIL, LABEL, "rm")
        type_on(d, 925, 561, "EQUAL COUNTS SHARE A PLACE", 30, 424, FOIL, LABEL, "mm")
    else:
        im = stage(u, "THE AFTERGLOW PRINTWORKS")
        heading(im, [("Let’s", PAPER), ("play.", MINT)])
        fan(im, step(u, 0.77, 1), h=310)
    return im


SHOTS = (opening, matching, draw_or_play, turn, penalty, prism, finish, recycling)


def render(mode, cue, u, seconds):
    return SHOTS[cue](u)
