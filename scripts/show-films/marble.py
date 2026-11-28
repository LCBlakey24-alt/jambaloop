"""Eight illustrated Marble Race lessons, animated offline at 720p.

The real race remains authoritative. These worked examples show the two actual
phone actions, painted boost markings, spent charges, recovery and finish order.
"""

from functools import lru_cache
import math

import numpy as np
from PIL import Image, ImageDraw

from filmkit import art, camera, ease, fit_text, font

W, H = 1280, 720
INK = "#082F35"
CREAM = "#FFF2D8"
MINT = "#6FE4C0"
ORANGE = "#FF7547"
GOLD = "#FFD060"
ROAD = "#20515B"
FACE = "grandstander"

# Colours and finishes follow public/marble-preview/layout.js, in picker order.
MARBLES = [
    ("Lagoon", "#54ecd2", "wave"), ("Apricot", "#ffad66", "stripe"),
    ("Iris", "#b9a0ff", "star"), ("Cherry", "#ff829a", "dots"),
    ("Volt", "#e5fa75", "bolt"), ("Tide", "#73bfff", "rings"),
    ("Magma", "#fb785b", "flame"), ("Frost", "#c2f5ff", "snow"),
    ("Onyx", "#97a8bb", "diamond"), ("Solar", "#ffd060", "sun"),
    ("Petal", "#fc90d7", "blossom"), ("Clover", "#88e98b", "clover"),
]
HEADINGS = [
    "", "Pick a marble. Join the grid.", "It rolls. You time the action.",
    "Boost on gold.", "Jump just before.", "Every charge counts.",
    "Still in the race.", "First across wins.",
]


def clamp(value):
    return max(0.0, min(1.0, value))


def tween(u, start, end):
    return ease(clamp((u - start) / (end - start)))


def rgb(hex_colour):
    return tuple(int(hex_colour[i:i + 2], 16) for i in (1, 3, 5))


def text(draw, xy, value, size=40, colour=INK, width=1100, anchor="lt", body=False):
    fit_text(draw, xy, value, "dmsans" if body else FACE, size, width, colour, anchor)


def badge(draw, xy, value, fill=INK, colour=CREAM, size=24, width=None):
    x, y = xy
    measured = draw.textlength(value, font=font(FACE, size))
    width = width or measured + 34
    draw.rounded_rectangle((x, y, x + width, y + size + 25), 14, fill=fill)
    text(draw, (x + width / 2, y + (size + 25) / 2), value, size, colour, width - 22, "mm")


def backdrop(index, u):
    filename = "marble-circuit.webp" if index == 0 else "marble-workbench.webp"
    image = camera(art(filename), u, zoom=.035, pan=(12, -5)).convert("RGBA")
    if index:
        draw = ImageDraw.Draw(image)
        text(draw, (66, 36), "MARBLE RACE", 22, INK, 450)
        text(draw, (64, 82), HEADINGS[index], 61, INK, 1138)
    return image


@lru_cache(maxsize=80)
def ball_base(index, radius):
    """A shaded glass body and recognisable livery; reflections stay still as it rolls."""
    size = radius * 4
    r = size / 2 - 2
    yy, xx = np.mgrid[:size, :size]
    nx, ny = (xx - size / 2) / r, (yy - size / 2) / r
    rr = nx * nx + ny * ny
    z = np.sqrt(np.maximum(0, 1 - rr))
    light = np.clip(.27 + .58 * z - .24 * nx - .27 * ny, .12, 1)
    colour = np.array(rgb(MARBLES[index][1]))
    image = np.zeros((size, size, 4), dtype=np.uint8)
    image[:, :, :3] = np.clip(colour[None, None, :] * light[:, :, None] + 24 * z[:, :, None], 0, 255)
    image[:, :, 3] = np.where(rr <= 1, 255, 0)
    base = Image.fromarray(image, "RGBA")
    pattern = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(pattern)
    c, q = size / 2, r
    paint = (*rgb(CREAM), 215)
    line = max(5, round(q * .16))
    kind = MARBLES[index][2]
    if kind == "wave":
        for offset in (-.48, .12, .69):
            points = [(x, c + q * offset + q * .16 * math.sin(x / q * 2.5)) for x in range(size)]
            d.line(points, fill=paint, width=line)
    elif kind == "stripe":
        for offset in (-1.0, -.35, .3, .95):
            d.line((0, c + q * offset + q, size, c + q * offset - q), fill=paint, width=line)
    elif kind == "star":
        points = []
        for i in range(8):
            a = i * math.pi / 4
            length = q * (.79 if i % 2 == 0 else .22)
            points.append((c + math.sin(a) * length, c + math.cos(a) * length))
        d.polygon(points, fill=paint)
    elif kind == "dots":
        for x, y in [(-.48, -.42), (.36, -.5), (0, .07), (-.5, .49), (.48, .45)]:
            p = q * .17
            d.ellipse((c + q * x - p, c + q * y - p, c + q * x + p, c + q * y + p), fill=paint)
    elif kind == "bolt":
        d.polygon([(c + q * .2, c - q * .86), (c - q * .5, c + q * .12), (c - q * .04, c + q * .12), (c - q * .18, c + q * .85), (c + q * .53, c - q * .17), (c + q * .07, c - q * .17)], fill=paint)
    elif kind == "rings":
        for factor in (.29, .63, .95):
            p = q * factor
            d.ellipse((c - p, c - p, c + p, c + p), outline=paint, width=max(3, line // 2))
    elif kind == "flame":
        d.polygon([(c, c - q * .9), (c + q * .2, c - q * .25), (c + q * .5, c - q * .45), (c + q * .6, c + q * .28), (c + q * .2, c + q * .74), (c - q * .4, c + q * .58), (c - q * .6, c + q * .1), (c - q * .25, c - q * .5), (c - q * .21, c + q * .05)], fill=paint)
    elif kind == "snow":
        for i in range(6):
            angle = i * math.pi / 3
            dx, dy = math.cos(angle), math.sin(angle)
            d.line((c, c, c + q * .83 * dx, c + q * .83 * dy), fill=paint, width=max(3, line // 2))
            for sign in (-1, 1):
                branch = angle + sign * .8
                d.line((c + q * .48 * dx, c + q * .48 * dy, c + q * .48 * dx + q * .25 * math.cos(branch), c + q * .48 * dy + q * .25 * math.sin(branch)), fill=paint, width=max(3, line // 3))
    elif kind == "diamond":
        d.polygon((c, c - q * .8, c + q * .65, c, c, c + q * .8, c - q * .65, c), fill=paint)
    elif kind == "sun":
        d.ellipse((c - q * .3, c - q * .3, c + q * .3, c + q * .3), fill=paint)
        for i in range(10):
            a = i * math.tau / 10
            d.line((c + q * .45 * math.cos(a), c + q * .45 * math.sin(a), c + q * .78 * math.cos(a), c + q * .78 * math.sin(a)), fill=paint, width=max(4, line // 2))
    else:
        for i in range(5 if kind == "blossom" else 3):
            a = i * math.tau / (5 if kind == "blossom" else 3) - math.pi / 2
            dx, dy = c + q * .37 * math.cos(a), c + q * .37 * math.sin(a)
            p = q * .34
            d.ellipse((dx - p, dy - p, dx + p, dy + p), fill=paint)
        if kind == "clover":
            d.line((c, c, c - q * .1, c + q * .82), fill=paint, width=max(5, line // 2))
    alpha = np.asarray(pattern.getchannel("A")).copy()
    alpha[rr > 1] = 0
    pattern.putalpha(Image.fromarray(alpha))
    coloured = Image.alpha_composite(base, pattern)
    # Printed ink edges and quiet halftone shading tie moving props to the cover art.
    ink = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(ink)
    d.ellipse((2, 2, size - 3, size - 3), outline=(*rgb(INK), 255), width=max(3, round(q * .045)))
    for yy in range(6, size - 5, 8):
        for xx in range(6, size - 5, 8):
            shade = nx[yy, xx] * .45 + ny[yy, xx] * .65
            if rr[yy, xx] < .90 and shade > .12:
                dot = .65 + shade * 1.1
                d.ellipse((xx - dot, yy - dot, xx + dot, yy + dot), fill=(*rgb(INK), 120))
    return Image.alpha_composite(coloured, ink).resize((radius * 2, radius * 2), Image.Resampling.LANCZOS)


def marble(image, x, y, radius=40, index=0, roll=0, hop=0, shadow=True):
    if shadow:
        shade = Image.new("RGBA", image.size)
        d = ImageDraw.Draw(shade)
        spread = 1 + hop / 170
        for extra, alpha in [(9, 10), (5, 18), (0, 34)]:
            rx = radius * .82 * spread + extra
            d.ellipse((x - rx, y + radius * .76, x + rx, y + radius + 8), fill=(*rgb(INK), alpha))
        image.alpha_composite(shade)
    sprite = ball_base(index, round(radius)).rotate(-roll, resample=Image.Resampling.BICUBIC)
    image.alpha_composite(sprite, (round(x - radius), round(y - radius - hop)))
    d = ImageDraw.Draw(image, "RGBA")
    d.arc((x - radius + 3, y - radius - hop + 3, x + radius - 3, y + radius - hop - 3), 200, 305, fill=(255, 255, 247, 200), width=max(2, round(radius * .055)))
    d.ellipse((x - radius * .51, y - hop - radius * .59, x - radius * .13, y - hop - radius * .38), fill=(255, 255, 255, 150))


def floor_at(x, x0=80, x1=888, y=400, drop=110):
    """Every worked race travels from a visibly high left start to a low right finish."""
    return y + drop * clamp((x - x0) / (x1 - x0))


def road(image, x0=80, x1=888, y=400, gold=None, drop=110):
    d = ImageDraw.Draw(image)
    ground = lambda x: floor_at(x, x0, x1, y, drop)
    d.polygon([(x0 + 22, ground(x0 + 22) - 51), (x1 - 20, ground(x1 - 20) - 51), (x1, ground(x1) + 24), (x0, ground(x0) + 24)], fill=ROAD)
    d.polygon([(x0, ground(x0) + 24), (x1, ground(x1) + 24), (x1, ground(x1) + 47), (x0, ground(x0) + 47)], fill=INK)
    d.line((x0 + 22, ground(x0 + 22) - 51, x1 - 20, ground(x1 - 20) - 51), fill=MINT, width=7)
    d.line((x0, ground(x0) + 25, x1, ground(x1) + 25), fill=MINT, width=7)
    for i in range(7):
        x = x0 + (i * 153) % (x1 - x0)
        end = min(x + 38, x1)
        d.line((x, ground(x) + 36, end, ground(end) + 36), fill=ORANGE, width=7)
    if gold is not None:
        # Painted chevrons on the road surface: a manual boost gets stronger here.
        for offset in (-29, 0, 29):
            x = gold + offset
            d.line([(x - 14, ground(x - 14) - 37), (x + 7, ground(x + 7) - 12), (x - 14, ground(x - 14) + 12)], fill=GOLD, width=10)


def motion_lines(image, x, y, u, colour=MINT):
    d = ImageDraw.Draw(image)
    for i in range(3):
        length = 29 + 18 * (1 + math.sin(u * 14 + i))
        yy = y + (i - 1) * 17
        d.line((x - length - 39, yy, x - 39, yy), fill=colour, width=5)


def phone(image, u, counts=(3, 3), active=None, waiting=False, status="Ready", choosing=False):
    d = ImageDraw.Draw(image)
    x, y, w, h = 944, 174, 264, 423
    d.rounded_rectangle((x + 8, y + 11, x + w + 8, y + h + 11), 35, fill="#CCC8AC")
    d.rounded_rectangle((x, y, x + w, y + h), 35, fill=INK, outline=MINT, width=4)
    d.rounded_rectangle((x + w / 2 - 27, y + 14, x + w / 2 + 27, y + 19), 3, fill=MINT)
    text(d, (x + 22, y + 41), "LAGOON", 24, CREAM, w - 44)
    if choosing:
        marble(image, x + w / 2, y + 157, 57, 0, u * 45, shadow=False)
        d = ImageDraw.Draw(image)
        badge(d, (x + 28, y + 253), "YOUR MARBLE" if u >= .52 else "CHOOSE", MINT, INK, 20, w - 56)
        text(d, (x + w / 2, y + 339), "On the grid" if u >= .52 else "One each", 23, CREAM, w - 36, "mm")
        return
    # A driver's view, with the road coming towards the viewer. No steering control.
    box = (x + 18, y + 86, x + w - 18, y + 218)
    d.rounded_rectangle(box, 12, fill="#BFE9CE")
    horizon = (x + w / 2 + 22 * math.sin(u * 2.8), y + 112)
    d.polygon((horizon[0] - 22, horizon[1], horizon[0] + 22, horizon[1], x + w - 23, y + 213, x + 23, y + 213), fill=ROAD)
    d.line((horizon[0] - 22, horizon[1], x + 23, y + 213), fill=MINT, width=5)
    d.line((horizon[0] + 22, horizon[1], x + w - 23, y + 213), fill=ORANGE, width=5)
    for i in range(3):
        p = (i / 3 + u * .82) % 1
        yy = horizon[1] + 100 * p * p
        span = 9 + 54 * p
        d.line((horizon[0] - span, yy, horizon[0] + span, yy), fill=GOLD, width=2 + round(p * 3))
    marble(image, x + w / 2, y + 212, 24, 0, u * 260, shadow=False)
    d = ImageDraw.Draw(image)
    for i, name in enumerate(("Boost", "Jump")):
        bx = x + 17 + i * 118
        disabled = (waiting[i] if isinstance(waiting, tuple) else waiting) or counts[i] == 0
        selected = active == name.lower()
        fill = "#49615C" if disabled else GOLD if selected else MINT
        d.rounded_rectangle((bx, y + 255, bx + 111, y + 354), 16, fill=fill)
        if selected:
            d.rounded_rectangle((bx - 4, y + 251, bx + 115, y + 358), 19, outline=ORANGE, width=4)
        text(d, (bx + 55.5, y + 283), name, 24, CREAM if disabled else INK, 100, "mm")
        text(d, (bx + 55.5, y + 324), str(counts[i]), 37, CREAM if disabled else INK, 100, "mm")
    text(d, (x + w / 2, y + 385), status, 19, CREAM, w - 34, "mm")


def tap(image, x, y, amount):
    if not 0 < amount < 1:
        return
    overlay = Image.new("RGBA", image.size)
    d = ImageDraw.Draw(overlay)
    radius = 12 + 32 * amount
    d.ellipse((x - radius, y - radius, x + radius, y + radius), outline=(*rgb(ORANGE), round(230 * (1 - amount))), width=5)
    image.alpha_composite(overlay)


def opening(image, u, local):
    d = ImageDraw.Draw(image)
    shift = 25 * (1 - tween(u, 0, .16))
    text(d, (65 - shift, 130), "MARBLE", 106, CREAM, 490)
    text(d, (65 - shift, 244), "RACE", 143, MINT, 460)
    badge(d, (72, 415), "SWITCHBACK CIRCUIT", ORANGE, INK, 24)
    # The plate camera travels into the actual illustrated track, with crisp type.
    return image


def choosing(image, u, local):
    d = ImageDraw.Draw(image)
    badge(d, (68, 169), "2–12 RACERS", INK, CREAM, 23)
    for index, (name, _, _) in enumerate(MARBLES):
        x = 151 + (index % 4) * 191
        y = 278 + (index // 4) * 111
        if index == 0 and u >= .52:
            d.rounded_rectangle((x - 76, y - 46, x + 76, y + 64), 22, fill=MINT)
        marble(image, x, y, 34, index, local * (13 if index == 0 else 2), shadow=True)
        d = ImageDraw.Draw(image)
        text(d, (x, y + 53), name, 21, INK, 150, "mm")
    phone(image, u, choosing=True)
    tap(image, 151, 278, (u - .51) / .17)
    return image


def automatic(image, u, local):
    d = ImageDraw.Draw(image)
    badge(d, (68, 172), "TV · FOLLOW THE LEADERS", INK, CREAM, 22)
    d.rounded_rectangle((68, 240, 890, 565), 24, fill=INK)
    d.rounded_rectangle((83, 254, 875, 539), 16, fill=CREAM)
    # A smooth banked descent. Filled ribbons avoid gaps between wide line segments.
    points = [(115 + i * 7.4, 322 + 1.55 * i + 17 * math.sin(i / 98 * math.tau)) for i in range(99)]
    for half_width, colour in [(47, MINT), (37, ROAD)]:
        upper = [(x, y - half_width) for x, y in points]
        lower = [(x, y + half_width) for x, y in reversed(points)]
        d.polygon(upper + lower, fill=colour)
    for index, offset in [(2, -.16), (1, -.08), (0, 0)]:
        p = .22 + .52 * u + offset
        x = 115 + p * 98 * 7.4
        y = 307 + 1.55 * p * 98 + 17 * math.sin(p * math.tau)
        marble(image, x, y, 31, index, local * 115)
    phone(image, u)
    d = ImageDraw.Draw(image)
    text(d, (480, 591), "Your marble rolls automatically", 29, INK, 800, "mm")
    return image


def boosting(image, u, local):
    d = ImageDraw.Draw(image)
    badge(d, (68, 175), "3 BOOSTS FOR THE WHOLE RACE", INK, CREAM, 23)
    road(image, gold=505)
    progress = .08 + .41 * min(u / .42, 1) + .42 * tween(u, .42, .90)
    x = 128 + 730 * progress
    boosted = .42 <= u < .76
    y = floor_at(x) - 37
    marble(image, x, y, 37, 0, local * (220 if boosted else 100))
    if boosted:
        motion_lines(image, x, y, local, ORANGE)
    phone(image, u, counts=(3 if u < .42 else 2, 3), active="boost" if boosted else None,
          waiting=(boosted, False),
          status="Boosting on gold" if boosted else "Ready")
    tap(image, 1016, 481, (u - .42) / .14)
    d = ImageDraw.Draw(image)
    text(d, (480, 596), "Tap as you reach the gold markings", 30, INK, 810, "mm")
    return image


def jumping(image, u, local):
    d = ImageDraw.Draw(image)
    badge(d, (68, 175), "3 JUMPS FOR THE WHOLE RACE", INK, CREAM, 23)
    road(image)
    x = 170 + 660 * u
    obstacle_x = 530
    obstacle_y = floor_at(obstacle_x)
    # A low hurdle. A jump is a modest hop, not flight over a large chasm.
    d.rounded_rectangle((obstacle_x - 16, obstacle_y - 32, obstacle_x + 17, obstacle_y), 5, fill=ORANGE)
    d.line((obstacle_x - 16, obstacle_y - 32, obstacle_x + 17, obstacle_y - 32), fill=CREAM, width=5)
    jump_progress = clamp((u - .42) / .25)
    height = 65 * math.sin(math.pi * jump_progress)
    marble(image, x, floor_at(x) - 37, 37, 0, local * 120, hop=height)
    phone(image, u, counts=(2, 3 if u < .42 else 2), active="jump" if .42 <= u < .67 else None,
          waiting=(False, .42 <= u < .67), status="Jumping" if .42 <= u < .67 else "Ready")
    tap(image, 1135, 481, (u - .42) / .14)
    d = ImageDraw.Draw(image)
    text(d, (480, 596), "Hurdles · bumps · gaps", 31, INK, 810, "mm")
    return image


def charges(image, u, local):
    d = ImageDraw.Draw(image)
    later = u >= .55
    badge(d, (68, 175), "LATER IN THE RACE" if later else "WAIT FOR THE CONTROL", INK, CREAM, 23)
    road(image)
    for index, offset in [(1, -85), (0, 0), (2, 105)]:
        x = 210 + u * 510 + offset
        marble(image, x, floor_at(x) - 35, 35, index, local * 125)
    phone(image, u, counts=(0, 0) if later else (2, 2), waiting=(u < .28, False),
          status="Keep rolling!" if later else "Ready" if u >= .28 else "Wait until ready")
    d = ImageDraw.Draw(image)
    text(d, (480, 596), "No charges left? Keep rolling." if later else "Ready again before your next tap", 30, INK, 810, "mm")
    return image


def recovery(image, u, local):
    d = ImageDraw.Draw(image)
    bump_scene = u < .48
    badge(d, (68, 175), "COLLISIONS CHANGE YOUR LINE" if bump_scene else "FALLEN? BACK ON COURSE", INK, CREAM, 23)
    road(image, x1=1200)
    if bump_scene:
        p = u / .48
        # Two solid spheres meet and separate; neither disappears or loses a life.
        x = 310 + 400 * p
        separation = abs(p - .60) * 190 + 73
        y = floor_at(x, x1=1200) - 37
        marble(image, x, y - 9 * tween(p, .60, 1), 37, 0, local * 110)
        marble(image, x + separation, floor_at(x + separation, x1=1200) - 34 + 9 * tween(p, .60, 1), 34, 1, local * 120)
        if .54 < p < .70:
            for i in range(3):
                angle = -1.9 + i * .55
                d.line((x + 39 + math.cos(angle) * 14, y + math.sin(angle) * 14, x + 39 + math.cos(angle) * 31, y + math.sin(angle) * 31), fill=ORANGE, width=4)
        text(d, (640, 604), "Keep watching the track ahead", 30, INK, 1090, "mm")
    else:
        p = (u - .48) / .52
        # Brief lateral fall into the visible catch net, then restoration to the road.
        for i in range(10):
            xx = 490 + i * 36
            ground = floor_at(xx, x1=1200)
            d.line((xx, ground + 44, xx + 25, ground + 100), fill="#628A7A", width=2)
        for offset in (56, 73, 90):
            d.line((490, floor_at(490, x1=1200) + offset, 840, floor_at(840, x1=1200) + offset), fill="#628A7A", width=2)
        if p < .52:
            x = 515 + p * 285
            y = floor_at(x, x1=1200) - 36 + 104 * tween(p, .14, .48)
        else:
            x = 663 + (p - .52) * 540
            y = floor_at(x, x1=1200) - 36
        marble(image, x, y, 36, 0, local * 120)
        text(d, (640, 601), "Returned to the course. Still racing.", 30, INK, 1090, "mm")
    return image


def finishing(image, u, local):
    d = ImageDraw.Draw(image)
    road(image, x1=840)
    # The first three are a worked example, not the full capacity or a scoring table.
    for row in range(5):
        for col in range(2):
            xx = 624 + col * 14
            yy = floor_at(xx, x1=840) - 51 + row * 15
            d.polygon((xx, yy, xx + 14, yy + 2, xx + 14, yy + 17, xx, yy + 15), fill=CREAM if (row + col) % 2 else INK)
    finished = []
    for index, cross in [(2, .71), (1, .54), (0, .34)]:
        x = min(772 - index * 59, 637 + (u - cross) * 670)
        y = floor_at(x, x1=840) - 28
        marble(image, x, y, 28, index, x / 28 * 180 / math.pi)
        if u >= cross:
            finished.append(index)
    finished.sort()
    text(d, (68, 189), "Everyone gets to finish", 34, INK, 760)
    d.rounded_rectangle((890, 199, 1206, 555), 24, fill=INK)
    text(d, (1048, 238), "FINISH ORDER", 27, CREAM, 280, "mm")
    for place, index in enumerate(finished):
        yy = 297 + place * 80
        colour = GOLD if place == 0 else CREAM
        text(d, (918, yy), str(place + 1), 38, colour, 48, "lm")
        marble(image, 978, yy - 2, 23, index, 0, shadow=False)
        text(d, (1018, yy), MARBLES[index][0], 25, colour, 172, "lm")
    if u >= .82:
        badge(d, (205, 566), "RACE AGAIN", INK, CREAM, 28, 390)
    else:
        text(d, (460, 604), "The heat continues until all finish", 28, INK, 750, "mm")
    return image


SHOTS = [opening, choosing, automatic, boosting, jumping, charges, recovery, finishing]


def render(mode, cue_index, u, local_seconds):
    if mode != "marble" or not 0 <= cue_index < len(SHOTS):
        raise ValueError("Marble Race renderer requires one of its eight narration cues")
    u = clamp(u)
    image = backdrop(cue_index, u)
    return SHOTS[cue_index](image, u, local_seconds).convert("RGB")
