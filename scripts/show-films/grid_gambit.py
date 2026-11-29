"""Grid Gambit's original two-dimensional enamel scoreboard for the guide film."""

from functools import lru_cache
from math import sin, pi
from pathlib import Path
import json

from PIL import Image, ImageDraw

from filmkit import SIZE, ease, fit_text


PAPER = "#f7ebcd"
AMBER = "#ffc768"
INK = "#082c28"
FELT = "#103d34"
MID = "#245749"
RULE = "#698471"
SERIF = "dmserifdisplay"
SANS = "spacegrotesk"
CONDENSED = "barlowcondensed"
EXAMPLE = json.loads(Path(__file__).with_name("grid-gambit-example.json").read_text())
TOPICS = [name for _, name in EXAMPLE["topics"]]
QUESTION = EXAMPLE["question"]


def label(d, xy, words, size=24, colour=PAPER, face=SANS, anchor="lm", width=900):
    fit_text(d, xy, str(words), face, size, width, colour, anchor=anchor)


def lozenge(d, x, y, size, colour):
    d.polygon([(x, y - size), (x + size, y), (x, y + size), (x - size, y)], fill=colour)


def cartouche(d, box, fill, edge=RULE):
    x, y, r, b = box
    d.polygon(
        [
            (x + 12, y),
            (r - 12, y),
            (r, y + 12),
            (r, b - 12),
            (r - 12, b),
            (x + 12, b),
            (x, b - 12),
            (x, y + 12),
        ],
        fill=fill,
        outline=edge,
        width=2,
    )


def selection(d, box, fraction=1):
    x, y, r, b = box
    length = round(10 + 14 * fraction)
    for px, py, dx, dy in [(x, y, 1, 1), (r, y, -1, 1), (x, b, 1, -1), (r, b, -1, -1)]:
        d.line(
            [(px + dx * length, py), (px, py), (px, py + dy * length)],
            fill=PAPER,
            width=5,
        )


@lru_cache(maxsize=1)
def set_wall():
    im = Image.new("RGB", SIZE, INK)
    d = ImageDraw.Draw(im)
    # A sunburst and parallel ruled border suggest a screen-printed games cabinet.
    for x in range(-1600, 3000, 92):
        d.line((640, 235, x, 720), fill="#12392f", width=2)
    for n, stroke in ((20, RULE), (25, "#31584e"), (32, AMBER)):
        d.rounded_rectangle((n, n, 1280 - n, 720 - n), 20, outline=stroke, width=1)
    for x, direction in ((46, 1), (1234, -1)):
        for y, vertical in ((46, 1), (674, -1)):
            for i in range(3):
                d.line(
                    [
                        (x + direction * (18 + i * 7), y),
                        (x, y + vertical * (18 + i * 7)),
                    ],
                    fill=AMBER,
                    width=2,
                )
    return im


@lru_cache(maxsize=12)
def scoregrid(x, y, w, h, spent=()):
    plate = Image.new("RGBA", SIZE)
    d = ImageDraw.Draw(plate)
    header = 42
    cw = w / 6
    rh = (h - header) / 6
    for col, topic in enumerate(TOPICS):
        left = x + col * cw
        d.rectangle((left + 2, y, left + cw - 2, y + header - 5), fill=PAPER)
        if topic == "Maths & Numbers":
            label(
                d, (left + cw / 2, y + 10), "Maths &", 16, INK, CONDENSED, "mm", cw - 12
            )
            label(
                d, (left + cw / 2, y + 27), "Numbers", 16, INK, CONDENSED, "mm", cw - 12
            )
        else:
            label(d, (left + cw / 2, y + 18), topic, 22, INK, CONDENSED, "mm", cw - 12)
        for row in range(6):
            top = y + header + rh * row
            d.rectangle(
                (left + 2, top, left + cw - 2, top + rh - 4),
                fill=FELT if (col, row) not in spent else INK,
                outline=RULE,
            )
            cleared = (col, row) in spent
            label(
                d,
                (left + cw / 2, top + rh / 2 - 3),
                "×" if cleared else (row + 1) * 100,
                24 if cw < 110 else 34,
                RULE if cleared else AMBER,
                CONDENSED,
                "mm",
                cw - 12,
            )
    return plate


def board(im, box, spent=()):
    x, y, w, h = box
    layer = scoregrid(x, y, w, h, spent)
    im.paste(layer, (0, 0), layer)


def square(box, col, row):
    x, y, w, h = box
    cw = w / 6
    rh = (h - 42) / 6
    return (
        x + cw * col + 3,
        y + 42 + rh * row + 1,
        x + cw * (col + 1) - 3,
        y + 42 + rh * (row + 1) - 5,
    )


def stage_title(d, small, title):
    lozenge(d, 86, 88, 8, AMBER)
    label(d, (107, 88), small.upper(), 22, AMBER, CONDENSED)
    label(d, (79, 165), title, 65, PAPER, SERIF, width=1125)


def title_card(im, d, u):
    panel = (620, 87, 554, 503)
    board(im, panel)
    col = min(5, int(6 * u))
    selection(d, square(panel, col, min(5, (col + 2) % 6)), u)
    d.line((90, 157, 495, 157), fill=RULE, width=2)
    label(d, (90, 127), "JAMBALOOP", 25, AMBER, CONDENSED)
    drift = round(13 * sin(u * pi))
    label(d, (82 + drift, 285), "Grid", 157, PAPER, SERIF, width=494)
    label(d, (82 + drift, 428), "Gambit", 145, PAPER, SERIF, width=509)
    d.line((91, 539, 517, 539), fill=AMBER, width=2)
    label(d, (91, 577), "SIX TOPICS  /  36 TILES", 27, AMBER, CONDENSED)


def pick_scene(im, d, u, returned=False):
    stage_title(
        d,
        "THE BOARD" if not returned else "NEXT TURN",
        "Choose a tile" if not returned else "The board changes hands",
    )
    box = (91, 235, 827, 344)
    spent = ((0, 0),) if returned else ()
    board(im, box, spent)
    if returned:
        col = 1 + int(u * 4.9)
        row = 3
    else:
        col = 3 - int(ease(min(1, u * 1.5)) * 3)
        row = 0
    selection(d, square(box, col, row), u)
    cartouche(d, (952, 233, 1185, 577), FELT)
    lozenge(d, 1068, 291, 19, AMBER)
    label(d, (1069, 351), "SOL" if returned else "ADA", 45, PAPER, SERIF, "mm", 201)
    label(d, (1069, 410), "YOUR TURN", 24, AMBER, CONDENSED, "mm", 200)
    label(d, (1069, 506), TOPICS[col], 30, PAPER, SERIF, "mm", 190)
    label(d, (1069, 543), f"Level {row+1}", 22, PAPER, SANS, "mm", 190)


def levels(d, u):
    stage_title(d, "RISK & REWARD", "One level, one price")
    for n in range(6):
        phase = ease(max(0, min(1, u * 3 - n * 0.24)))
        x = 92 + n * 183
        baseline = 566
        top = baseline - 94 - (n + 1) * 30 * phase
        d.rectangle((x, top, x + 164, baseline), fill=FELT, outline=RULE, width=2)
        d.rectangle((x, top, x + 164, top + 6), fill=AMBER)
        label(d, (x + 82, top + 41), f"{(n+1)*100}", 47, AMBER, CONDENSED, "mm", 148)
        label(d, (x + 82, baseline - 27), f"Level {n+1}", 22, PAPER, SANS, "mm", 145)


def question(d, u, answer=False):
    stage_title(
        d,
        f"{TOPICS[0].upper()}  /  LEVEL {QUESTION['level']}",
        "Ada’s question" if not answer else "Reveal the answer",
    )
    cartouche(d, (94, 232, 826, 562), PAPER)
    label(d, (139, 314), f"{100*QUESTION['level']} POINTS", 24, INK, CONDENSED)
    for row, line in enumerate(QUESTION["lines"]):
        label(d, (139, 400 + row * 66), line, 53, INK, SERIF, width=641)
    cartouche(d, (866, 221, 1185, 574), FELT)
    label(d, (1025, 253), "ADA’S PHONE", 21, AMBER, CONDENSED, "mm", 240)
    for i, opt in enumerate(QUESTION["options"]):
        top = 286 + i * 60
        chosen = opt == QUESTION["answer"] and (answer or u > 0.49)
        d.rectangle(
            (903, top, 1148, top + 48), fill=AMBER if chosen else INK, outline=RULE
        )
        label(
            d, (1025, top + 22), opt, 32, INK if chosen else PAPER, CONDENSED, "mm", 200
        )
    if answer:
        x = 86 + ease(u) * 78
        cartouche(d, (x, 535, x + 235, 594), AMBER, INK)
        label(d, (x + 117, 565), "+100", 39, INK, CONDENSED, "mm", 188)
    else:
        position = min(QUESTION["options"].index(QUESTION["answer"]), int(u * 4))
        selection(d, (903, 286 + position * 60, 1148, 334 + position * 60), u)


def results(d, u):
    stage_title(d, "THE FINAL TABLE", "Share the win")
    for i, (name, points) in enumerate([("Ada", 900), ("Sol", 900), ("Bo", 600)]):
        top = 246 + i * 98
        growth = ease(min(1, max(0, u * 1.8 - i * 0.11)))
        d.rectangle((95, top, 1180, top + 74), fill=FELT, outline=RULE)
        d.rectangle(
            (97, top + 66, 97 + max(1, 1079 * (points / 900) * growth), top + 72),
            fill=AMBER if i < 2 else RULE,
        )
        label(d, (126, top + 34), name, 42, PAPER, SERIF)
        label(
            d,
            (1127, top + 36),
            str(round(points * growth)),
            43,
            AMBER,
            CONDENSED,
            "rm",
            200,
        )
        if i < 2:
            lozenge(d, 1041, top + 35, 9, AMBER)


def render(mode, cue, u, seconds):
    im = set_wall().copy()
    d = ImageDraw.Draw(im)
    if cue in (0, 7):
        title_card(im, d, u)
    elif cue in (1, 5):
        pick_scene(im, d, u, cue == 5)
    elif cue == 2:
        levels(d, u)
    elif cue in (3, 4):
        question(d, u, cue == 4)
    else:
        results(d, u)
    # Amber bulbs advance along the cabinet's lower rail as the speaker finishes.
    for n in range(28):
        lozenge(d, 139 + n * 37, 640, 4, AMBER if n <= round(27 * u) else RULE)
    return im


def write_stills(directory):
    """The still guide uses the same questions and diagrams as the film."""
    directory.mkdir(parents=True, exist_ok=True)
    for cue in range(1, 7):
        still = render("gridgambit", cue, 0.92, 4).resize(
            (960, 540), Image.Resampling.LANCZOS
        )
        still.save(directory / f"{cue}.webp", quality=85, method=6)
