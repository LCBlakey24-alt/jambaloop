"""Lateral tracking shots for the Junction Box explainer, at 1280 × 720.

The skyline and transparent tram are original two-dimensional production art.
The carriage is in screen coordinates. The bridge, contact wire supports and
railway signals have different velocities relative to the travelling camera.
"""

import math
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw

WIDTH, HEIGHT = 1280, 720
ART = Path(__file__).with_name("art")
TAU = 2 * math.pi
IRON = "#242a25"
DARK_IRON = "#18201e"
COPPER = "#937251"
LIGHT = "#efd197"


@lru_cache(maxsize=2)
def _skyline(shot):
    with Image.open(ART / "mill-town.webp") as source:
        size = (1576, 788) if shot == "open" else (1680, 840)
        return source.convert("RGB").resize(size, Image.Resampling.LANCZOS)


@lru_cache(maxsize=2)
def _tram(width):
    with Image.open(ART / "tram-elevation.webp") as source:
        height = round(source.height * width / source.width)
        # Resize premultiplied to avoid a dark fringe around the collector pole.
        return (
            source.convert("RGBa")
            .resize((width, height), Image.Resampling.LANCZOS)
            .convert("RGBA")
        )


def _bridge(draw, rail, travel):
    """Cast-iron cross bracing and riveted plate below the running rail."""
    draw.rectangle((0, rail + 4, WIDTH, HEIGHT), fill="#30362e")
    draw.rectangle((0, rail + 28, WIDTH, rail + 42), fill="#1b221e")
    draw.rectangle((0, rail + 42, WIDTH, rail + 46), fill="#897351")
    draw.rectangle((0, rail + 49, WIDTH, rail + 52), fill="#555747")
    for x in range(-int(travel) % 178 - 178, WIDTH + 1, 178):
        y = rail + 52
        bottom = rail + 161
        draw.polygon(
            [(x, y), (x + 9, y), (x + 87, bottom), (x + 77, bottom)], fill="#121c19"
        )
        draw.polygon(
            [(x + 168, y), (x + 178, y), (x + 97, bottom), (x + 88, bottom)],
            fill="#121c19",
        )
        draw.line([(x + 9, y), (x + 86, bottom)], fill="#64634b", width=2)
        draw.line([(x + 166, y), (x + 87, bottom)], fill="#565644", width=2)
        draw.polygon(
            [(x - 13, y - 1), (x + 14, y - 1), (x + 9, y + 29), (x - 10, y + 29)],
            fill=IRON,
        )
        draw.line([(x - 10, y + 27), (x + 8, y + 27)], fill="#675c45", width=2)
        for dx in (-5, 5):
            draw.ellipse((x + dx - 2, y + 5, x + dx + 2, y + 9), fill="#a18a63")
    # Sleepers, base plates and short fishplates are on the moving track.
    for x in range(-int(travel) % 55 - 55, WIDTH + 5, 55):
        draw.polygon(
            [
                (x, rail + 8),
                (x + 28, rail + 8),
                (x + 24, rail + 25),
                (x - 6, rail + 25),
            ],
            fill="#554332",
        )
        draw.line((x - 4, rail + 24, x + 19, rail + 24), fill="#8b6d48", width=2)
        draw.rectangle((x + 5, rail + 9, x + 15, rail + 13), fill=DARK_IRON)
    draw.rectangle((0, rail - 1, WIDTH, rail + 2), fill=LIGHT)
    draw.rectangle((0, rail + 2, WIDTH, rail + 6), fill="#423f32")
    draw.rectangle((0, rail + 6, WIDTH, rail + 8), fill="#98815e")
    for x in range(-int(travel) % 244 - 244, WIDTH + 6, 244):
        draw.line((x, rail, x + 3, rail + 8), fill="#313a30", width=2)


def _catenary(draw, wire, travel, rail):
    # The contact wire is continuous. Its fine, sagging messenger wire is above.
    draw.line((0, wire, WIDTH, wire), fill="#66593d", width=2)
    for x in range(-int(travel) % 659 - 659, WIDTH + 1, 659):
        top = wire - 76
        points = []
        for k in range(25):
            u = k / 24
            points.append((x + 659 * u, top + 31 * math.sin(math.pi * u)))
        draw.line(points, fill="#665c46", width=2)
        for k in (1, 2, 3):
            u = k / 4
            px = round(x + 659 * u)
            draw.line(
                (px, top + 31 * math.sin(math.pi * u), px, wire),
                fill="#7f7357",
                width=1,
            )
        # Narrow support rather than a heavy column across the opening title.
        draw.polygon(
            [(x - 9, rail), (x - 5, top - 14), (x + 1, top - 14), (x + 5, rail)],
            fill="#423e2e",
        )
        draw.line((x + 2, wire, x + 4, rail - 2), fill="#898064", width=2)
        draw.line(
            [(x, top + 13), (x + 36, wire - 12), (x + 72, wire - 5)],
            fill="#544a36",
            width=3,
        )
        draw.line([(x, wire + 40), (x + 36, wire - 12)], fill="#60543d", width=2)
        for j in range(3):
            draw.rounded_rectangle(
                (x - 5, top - 13 + j * 4, x + 2, top - 11 + j * 4), 1, fill="#e1cda4"
            )


def _rotating_wheels(draw, x, top, width, angle):
    scale = width / 1503
    # Artwork coordinates identify the two wheel faces behind the fixed axleboxes.
    for cx in (337, 1157):
        ax = x + (cx - 23) * scale
        ay = top + (869 - 76) * scale
        radius = 64 * scale
        draw.ellipse(
            (ax - radius, ay - radius, ax + radius, ay + radius),
            fill="#42372c",
            outline="#8e7455",
            width=2,
        )
        for n in range(8):
            a = angle + n * TAU / 8
            dotx, doty = math.cos(a), math.sin(a)
            draw.line(
                (
                    ax + dotx * radius * 0.24,
                    ay + doty * radius * 0.24,
                    ax + dotx * radius * 0.94,
                    ay + doty * radius * 0.94,
                ),
                fill="#252823",
                width=max(3, round(15 * scale)),
            )
            draw.line(
                (
                    ax + dotx * radius * 0.30,
                    ay + doty * radius * 0.30,
                    ax + dotx * radius * 0.90,
                    ay + doty * radius * 0.90,
                ),
                fill="#7e6549",
                width=max(1, round(4 * scale)),
            )
        # Original fixed upper suspension is repainted in silhouette in the well.
        draw.rectangle(
            (ax - radius, ay - radius - 1, ax + radius, ay - radius * 0.53),
            fill="#2e291f",
        )
        a = radius * 0.29
        draw.rounded_rectangle(
            (ax - a, ay - a, ax + a, ay + a),
            3,
            fill="#66543f",
            outline="#282923",
            width=2,
        )
        draw.ellipse(
            (ax - a * 0.44, ay - a * 0.44, ax + a * 0.44, ay + a * 0.44), fill="#bea370"
        )


def _signal(draw, x, rail, go):
    cy = rail - 279
    draw.rectangle((x - 8, cy + 15, x + 8, rail), fill="#2d332b")
    draw.rectangle((x + 3, cy + 35, x + 6, rail), fill="#82724e")
    draw.polygon(
        [(x - 26, rail), (x - 15, rail - 21), (x + 15, rail - 21), (x + 26, rail)],
        fill=IRON,
    )
    draw.rounded_rectangle(
        (x - 29, cy - 42, x + 29, cy + 71), 24, fill=DARK_IRON, outline=COPPER, width=3
    )
    for idx, glow in enumerate((not go, go)):
        yy = cy - 12 + 46 * idx
        color = ("#ffbb42", "#65d681")[idx] if glow else "#4c4937"
        draw.ellipse(
            (x - 18, yy - 18, x + 18, yy + 18),
            fill="#0e1815",
            outline="#786746",
            width=2,
        )
        draw.ellipse((x - 13, yy - 13, x + 13, yy + 13), fill=color)
        if glow:
            draw.ellipse(
                (x - 8, yy - 8, x + 4, yy + 4), fill=("#ffe1a1", "#cdf4ab")[idx]
            )


def _starlings(draw, p, t):
    for n in range(5):
        x = round(895 - p * 88 + n * 16)
        y = round(132 + abs(n - 2) * 6 - p * 14 + math.sin(t * 2 + n))
        wing = round(math.sin(t * 8.3 + n * 0.8) * 3)
        draw.line(
            [(x - 5, y + wing), (x, y + 1), (x + 4, y + wing - 1)],
            fill="#62563f",
            width=2,
        )


def frame(shot, progress, seconds):
    """Return a completed RGB frame. Shot-local time runs from 0 to 1."""
    if shot not in ("open", "close"):
        raise ValueError("Expected an open or close exterior")
    p = min(1.0, max(0.0, progress))
    opening = shot == "open"
    background = _skyline(shot)
    left = round((20 + 139 * p) if opening else (191 + 117 * p))
    top = 30 if opening else 77
    image = background.crop((left, top, left + WIDTH, top + HEIGHT))
    draw = ImageDraw.Draw(image)
    width = 691 if opening else 828
    trolley = _tram(width)
    rail = 583 if opening else 640
    # Rail contact and the spring-mounted body move only a fraction of a pixel.
    car_top = round(rail - trolley.height * (878 / 885) + 0.6 * math.sin(seconds * 17))
    if opening:
        x = round(439 + 106 * p + 15 * math.sin(math.pi * p))
        travel = 15 + seconds * 233
    else:
        x = round(96 + 887 * p**1.38)
        travel = 135 + seconds * 350
    _starlings(draw, p, seconds)
    _catenary(draw, car_top + round(5 * width / 1503), travel * 0.45, rail)
    _bridge(draw, rail, travel)
    # The signal is on the opposite side of the line; the car occludes it.
    signal_x = round((1245 - 256 * p) if opening else (1010 - 587 * p))
    _signal(draw, signal_x, rail - 5, (p > 0.15) if opening else True)
    image.paste(trolley, (x, car_top), trolley)
    wheel_radius = width * 88 / 1503
    _rotating_wheels(draw, x, car_top, width, (travel + x) / wheel_radius)
    return image
