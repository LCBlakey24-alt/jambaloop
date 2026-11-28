"""Animated interlocking mechanism and the souvenir ticket for the spared team."""

from functools import lru_cache
from math import cos, sin, pi
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
ART = Path(__file__).with_name("art")
INK = "#17221b"
CREAM = "#ffdf9b"
BRASS = "#e3a737"
GREEN = "#76d690"


def ease(x):
    x = max(0, min(1, x))
    return x * x * (3 - 2 * x)


@lru_cache(maxsize=40)
def font(face, size):
    return ImageFont.truetype(str(ROOT / "public/fonts" / (face + ".woff2")), size)


def text(d, at, line, size, fill=CREAM, face="russoone", anchor="mm"):
    d.text(at, line, font=font(face, size), fill=fill, anchor=anchor)


def circle(d, x, y, r, fill, outline=None, width=1):
    d.ellipse((x - r, y - r, x + r, y + r), fill=fill, outline=outline, width=width)


def rail(d, path):
    # Parallel outlines and sleepers make the schematic legible even before the lamps come on.
    d.line(path, fill="#b5a376", width=17, joint="curve")
    d.line(path, fill="#21372e", width=9, joint="curve")


START = [(474, 352), (685, 352)]
ROUTES = {
    "A": [(685, 352), (806, 232), (981, 232)],
    "B": [(685, 352), (806, 472), (981, 472)],
}


@lru_cache
def cabinet():
    im = Image.open(ART / "switch-cabinet.webp").convert("RGB")
    d = ImageDraw.Draw(im)
    text(d, (222, 144), "PULL THE", 34, INK)
    text(d, (222, 190), "LEVER", 59, INK)
    text(d, (800, 137), "JUNCTION CONTROL", 43)
    d.line((480, 184, 1146, 184), fill="#a48f65", width=2)
    text(
        d,
        (802, 570),
        "THE DRIVER CHOOSES WHICH TRACK GETS HIT",
        24,
        CREAM,
        "barlowcondensed",
    )
    for route, path in ROUTES.items():
        rail(d, path)
        text(d, (1045, path[-1][1] - 5), "TRACK", 22, CREAM, "barlowcondensed")
        text(d, (1130, path[-1][1] - 3), route, 58)
    rail(d, START)
    for x, y in [(475, 352), (981, 232), (981, 472)]:
        circle(d, x, y, 17, INK, "#dac68b", 3)
    # The pedestal and quadrant are fixed while the arm turns on its pin.
    d.rounded_rectangle((99, 483, 342, 577), 14, fill=INK, outline="#dba744", width=5)
    d.arc((62, 365, 385, 660), 214, 326, fill="#111e1a", width=24)
    d.arc((62, 365, 385, 660), 214, 326, fill="#f3c463", width=12)
    for dx in (117, 326):
        for y in (504, 556):
            circle(d, dx, y, 6, "#c9953d")
            d.line((dx - 3, y + 2, dx + 3, y - 2), fill=INK, width=2)
    return im


def moving_arm(d, angle):
    # A die-cast lever with an offset outline, an engraved shaft and a turned wooden grip.
    ax, ay = 221, 515
    for inset, color, width in [
        (8, "#101b17", 38),
        (0, "#251c15", 33),
        (0, "#d6a34d", 24),
        (-4, "#ffe2a1", 6),
    ]:
        d.line(
            (
                ax + inset,
                ay + 3,
                ax + 168 * sin(angle) + inset,
                ay - 168 * cos(angle) + 3,
            ),
            fill=color,
            width=width,
        )
    for along in range(152, 221, 3):
        x = ax + along * sin(angle)
        y = ay - along * cos(angle)
        radius = 15 + 5 * sin(pi * (along - 152) / 69)
        circle(d, x, y, radius, "#211e18")
        circle(d, x - 1, y - 2, radius - 3, "#97471f")
        d.line(
            (
                x - 8 * cos(angle),
                y - 8 * sin(angle),
                x + 7 * cos(angle),
                y + 7 * sin(angle),
            ),
            fill="#b96d32",
            width=2,
        )
    circle(d, ax, ay, 30, INK, BRASS, 4)
    circle(d, ax, ay, 16, "#ce9240", CREAM, 3)
    d.line((ax - 8, ay + 4, ax + 8, ay - 4), fill=INK, width=4)


def travel(path, fraction):
    lengths = [
        ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5
        for (x1, y1), (x2, y2) in zip(path, path[1:])
    ]
    left = max(0, min(1, fraction)) * sum(lengths)
    for index, length in enumerate(lengths):
        if left <= length:
            x, y = path[index]
            u, v = path[index + 1]
            return (x + (u - x) * left / length, y + (v - y) * left / length)
        left -= length
    return path[-1]


def lever(seconds):
    im = cabinet().copy()
    d = ImageDraw.Draw(im)
    # The lever strikes the stop on the recorded clunk at 39.04 s.
    pull = ease((seconds - 2.14) / 0.48)
    angle = -0.53 + 1.06 * pull
    if 2.62 <= seconds < 2.84:
        angle += (
            0.035
            * sin((seconds - 2.62) / 0.22 * pi * 2)
            * (1 - (seconds - 2.62) / 0.22)
        )
    moving_arm(d, angle)
    if pull > 0.88:
        d.line(START + ROUTES["B"][1:], fill=BRASS, width=7, joint="curve")
    trunk_fraction = ease(seconds / 2.55)
    loc = (
        travel(START, trunk_fraction)
        if seconds < 2.62
        else travel(ROUTES["B"], ease((seconds - 2.62) / 1.50))
    )
    circle(d, *loc, 13, CREAM, INK, 3)
    circle(d, *loc, 6, BRASS)
    if seconds > 2.64:
        text(d, (1050, 521), "HIT", 27, BRASS)
        text(d, (1050, 279), "SPARED", 27, GREEN)
    return im


@lru_cache
def ticket_base():
    width, height = 1000, 475
    # A printed rail ticket with paper fibres and real perforations.
    rng = np.random.default_rng(109)
    grain = rng.normal(0, 4.8, (height, width, 1))
    pix = np.clip(np.array([246, 212, 147]) + grain, 0, 255).astype("uint8")
    ticket = Image.fromarray(pix).convert("RGBA")
    d = ImageDraw.Draw(ticket)
    for n in range(12, 985, 22):
        d.ellipse((n, -7, n + 12, 7), fill=(0, 0, 0, 0))
        d.ellipse((n, height - 7, n + 12, height + 7), fill=(0, 0, 0, 0))
    for x in (0, width):
        d.ellipse(
            (x - 30, height // 2 - 30, x + 30, height // 2 + 30), fill=(0, 0, 0, 0)
        )
    d.rounded_rectangle((18, 21, width - 19, height - 21), 10, outline=INK, width=3)
    d.rounded_rectangle(
        (25, 28, width - 26, height - 28), 8, outline="#9d723d", width=2
    )
    # A vignette of the puppies in the ticket stub pays off the earlier card choice.
    puppy = ImageOps.fit(
        Image.open(ART / "ticket-puppy.webp").convert("RGB"), (310, 285)
    )
    ticket.paste(puppy, (58, 78))
    d.rectangle((56, 75, 370, 365), outline=INK, width=4)
    text(d, (213, 400), "TRACK  A", 37, INK)
    for y in range(32, 449, 14):
        d.line((408, y, 408, y + 6), fill="#805f3a", width=2)
    text(d, (695, 97), "TRACK SPARED", 44, INK)
    d.line((468, 143, 923, 143), fill=INK, width=3)
    text(d, (697, 371), "POINTS PER PLAYER", 35, INK)
    return ticket


def score(seconds):
    bg = ticket_backdrop().copy()
    ticket = ticket_base().copy()
    d = ImageDraw.Draw(ticket)
    zoom = 1 + 0.06 * (1 - ease((seconds - 0.82) / 0.20))
    if seconds >= 0.82:
        text(d, (694, 247), "+100", round(132 * zoom), "#195638")
        for x in (451, 936):
            circle(d, x, 245, 9, (0, 0, 0, 0))
    enter = ease(seconds / 0.43)
    tilt = -4 + 2 * enter
    ticket = ticket.rotate(tilt, Image.Resampling.BICUBIC, expand=True)
    x = round((1280 - ticket.width) / 2)
    y = round((720 - ticket.height) / 2 - (1 - enter) * 590)
    bg.paste(ticket, (x + 8, y + 12), ticket.getchannel("A").point(lambda v: v * 0.30))
    bg.paste(ticket, (x, y), ticket)
    return bg


@lru_cache
def ticket_backdrop():
    base = ImageOps.fit(
        Image.open(ART / "ticket-desk.webp").convert("RGB"), (1280, 720)
    )
    return Image.blend(base, Image.new("RGB", base.size, "#1a1b13"), 0.43)
