"""Five original, illustrated trivia films. Every example is animation in the offline master."""

from functools import lru_cache
from math import cos, exp, pi, radians, sin
from PIL import Image, ImageDraw
from filmkit import art, ease, fit_text

W, H = 1280, 720
CREAM = "#fff4d7"
INK = "#171921"
MODES = {
    "classic": ("outfit", "#0d2158", "#ffd269", ("CLASSIC", "QUIZ")),
    "wheel": ("bungee", "#360c47", "#ffe082", ("SPIN THE", "WHEEL")),
    "dice": ("limelight", "#46121d", "#ffce70", ("DICE", "RALLY")),
    "knockout": ("anton", "#18171c", "#ff513f", ("KNOCK", "OUT")),
    "board": ("cinzel", "#123c2b", "#ffda88", ("BOARD", "RACE")),
}


def mix(a, b, p):
    return a + (b - a) * p


def phase(u, start, end):
    return ease((u - start) / (end - start))


def text(
    d,
    mode,
    x,
    y,
    s,
    size,
    width,
    fill=CREAM,
    face=None,
    anchor="mm",
    stroke=0,
    stroke_fill=INK,
):
    fit_text(
        d,
        (round(x), round(y)),
        s,
        face or MODES[mode][0],
        size,
        width,
        fill,
        anchor=anchor,
        stroke_width=stroke,
        stroke_fill=stroke_fill,
    )


@lru_cache(maxsize=20)
def plate(mode, idx):
    return art(f"{mode}-{idx}.webp").resize((W, H), Image.Resampling.LANCZOS)


@lru_cache(maxsize=3)
def scrim(w, h, rgb=(8, 12, 22)):
    a = Image.new("L", (w, 1))
    a.putdata([round(225 * (1 - ease(i / (w - 1)))) for i in range(w)])
    out = Image.new("RGBA", (w, h), rgb + (0,))
    out.putalpha(a.resize((w, h)))
    return out


def base(mode, idx, u, t, acting=False):
    im = plate(mode, idx)
    if acting:
        # Local performance cage: eyebrows/head and presenting arm travel independently
        # of the proscenium. Coordinates identify the speaker or glove on each plate.
        poses = {
            ("classic", 1): (0.84, 0.28, 0.44, 0.56),
            ("dice", 2): (0.83, 0.27, 0.66, 0.63),
            ("wheel", 2): (0.83, 0.39, 0.48, 0.52),
            ("board", 2): (0.78, 0.27, 0.43, 0.48),
            ("knockout", 1): (0.35, 0.3, 0.27, 0.71),
        }
        hx, hy, px, py = poses.get((mode, idx), (0.78, 0.35, 0.60, 0.63))
        xs = range(0, W + 1, 80)
        ys = range(0, H + 1, 60)
        xs = list(xs)
        ys = list(ys)
        wave = sin(t * 2.9) * 4 + sin(t * 5.1) * 2.5
        gesture = sin(t * 2.1) * 8 - 8 * sin(pi * u)

        def source(x, y):
            a = exp(-(((x / W - hx) / 0.11) ** 2 + ((y / H - hy) / 0.23) ** 2))
            b = exp(-(((x / W - px) / 0.18) ** 2 + ((y / H - py) / 0.14) ** 2))
            return x + a * wave - b * gesture * 0.7, y - a * wave * 0.85 + b * gesture

        nodes = {(x, y): source(x, y) for x in xs for y in ys}
        mesh = [
            ((x, y, r, b), (*nodes[x, y], *nodes[x, b], *nodes[r, b], *nodes[r, y]))
            for x, r in zip(xs, xs[1:])
            for y, b in zip(ys, ys[1:])
        ]
        im = im.transform((W, H), Image.Transform.MESH, mesh, Image.Resampling.BILINEAR)
    zoom = 1 + 0.028 * ease(u)
    cw, ch = W / zoom, H / zoom
    x = (W - cw) * 0.56
    y = (H - ch) * 0.4
    return im.resize((W, H), Image.Resampling.BILINEAR, box=(x, y, x + cw, y + ch))


def spark(d, x, y, r, col):
    d.polygon(
        [
            (x, y - r),
            (x + r * 0.19, y - r * 0.17),
            (x + r, y),
            (x + r * 0.19, y + r * 0.16),
            (x, y + r),
            (x - r * 0.2, y + r * 0.16),
            (x - r, y),
            (x - r * 0.2, y - r * 0.17),
        ],
        fill=col,
    )


def title(mode, u, t, end=False):
    im = base(mode, 0, u, t)
    sh = scrim(855, H)
    im.paste(sh, (0, 0), sh)
    d = ImageDraw.Draw(im)
    face, bg, accent, lines = MODES[mode]
    for i, line in enumerate(lines):
        v = phase(u, i * 0.08, i * 0.08 + 0.24)
        x = round(69 - 166 * (1 - v))
        y = round(186 + i * 116 + (1 - v) * 43)
        text(
            d,
            mode,
            x + 5,
            y + 6,
            line,
            124,
            701,
            bg,
            anchor="lm",
            stroke=5,
            stroke_fill=bg,
        )
        text(
            d,
            mode,
            x,
            y,
            line,
            124,
            701,
            accent if i else CREAM,
            anchor="lm",
            stroke=1,
            stroke_fill=bg,
        )
    x = int(70 + 485 * phase(u, 0.13, 0.57))
    if x > 72:
        d.line((70, 468, x, 468), fill=accent, width=5)
        spark(d, x, 468, 9, accent)
    cue = (
        {
            "classic": "First question.",
            "wheel": "Give it a spin.",
            "board": "Ready to roll?",
            "dice": "Let them roll.",
            "knockout": "Round one.",
        }[mode]
        if end
        else "How to play"
    )
    text(d, mode, 72, 517, cue, 37, 520, CREAM, face="barlowcondensed", anchor="lm")
    # Glints travel between actual stage lights, brass and lacquer; never flash full-frame.
    for j in range(4):
        k = (t * 0.47 + j * 0.27) % 1
        r = 13 * (sin(pi * k) ** 8)
        spark(d, 925 + j * 72, 180 + (j % 3) * 74, r, CREAM)
    return im


def print_lines(im, mode, lines, u, xy=(65, 180), width=680, size=72, note=None):
    d = ImageDraw.Draw(im)
    x, y = xy
    for j, line in enumerate(lines):
        p = phase(u, j * 0.035, j * 0.035 + 0.14)
        text(
            d,
            mode,
            x - (1 - p) * 29,
            y + j * (size + 10),
            line,
            size,
            width,
            MODES[mode][2] if j == len(lines) - 1 else CREAM,
            anchor="lm",
            stroke=2,
            stroke_fill=MODES[mode][1],
        )
    if note:
        text(
            d,
            mode,
            x,
            y + len(lines) * (size + 10) + 8,
            note,
            34,
            width,
            face="barlowcondensed",
            anchor="lm",
            stroke=1,
            stroke_fill=INK,
        )
    return im


def plaque(d, mode, xy, label, sz=30, light=False):
    x, y, w, h = xy
    bg = MODES[mode][1]
    accent = MODES[mode][2]
    d.rounded_rectangle(
        (x, y, x + w, y + h),
        radius=8,
        fill=accent if light else bg,
        outline=accent,
        width=3,
    )
    text(
        d,
        mode,
        x + w / 2,
        y + h / 2,
        label,
        sz,
        w - 18,
        bg if light else CREAM,
        face="barlowcondensed",
    )


def phone(im, mode, x, y, options, select, u, width=422, height=498):
    """A locked choice remains in its slot. The thumb contacts that exact row."""
    dy = round(41 * (1 - phase(u, 0, 0.19)))
    y += dy
    bg = MODES[mode][1]
    accent = MODES[mode][2]
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((x + 7, y + 9, x + width + 7, y + height + 9), 31, fill=INK)
    d.rounded_rectangle(
        (x, y, x + width, y + height), 32, fill=bg, outline=accent, width=6
    )
    d.rounded_rectangle(
        (x + width * 0.38, y + 14, x + width * 0.62, y + 20), 3, fill=accent
    )
    active = u >= 0.55
    text(
        d,
        mode,
        x + width / 2,
        y + 65,
        "LOCKED IN" if active else "YOUR ANSWER",
        32,
        width - 40,
        accent,
        face="barlowcondensed",
    )
    top = y + 111
    step = (height - 149) / len(options)
    for i, name in enumerate(options):
        selected = i == select and active
        left = x + 27
        right = x + width - 27
        row = top + i * step
        d.rounded_rectangle(
            (left, row, right, row + step - 11),
            radius=10,
            fill=accent if selected else "#f4e6c9",
            outline="#94876c",
            width=2,
        )
        text(
            d,
            mode,
            x + width / 2,
            row + (step - 11) / 2,
            name,
            39,
            width - 83,
            bg,
            face="outfit",
        )
    tx = x + width - 46
    ty = top + (select + 0.5) * step - 5
    if 0.34 < u < 0.84:
        k = phase(u, 0.35, 0.54)
        release = phase(u, 0.6, 0.82)
        tx += round(100 * (1 - k + release))
        ty += round(62 * (1 - k + release))
        # A physical indicated tap followed by its expanding contact ring.
        d.polygon(
            [
                (tx, ty),
                (tx + 17, ty - 8),
                (tx + 62, ty + 29),
                (tx + 85, ty + 25),
                (tx + 118, ty + 52),
                (tx + 91, ty + 91),
                (tx + 45, ty + 68),
            ],
            fill="#ffc997",
            outline=INK,
            width=4,
        )
        if 0.54 < u < 0.7:
            r = round(11 + 32 * phase(u, 0.54, 0.7))
            d.arc((tx - r, ty - r, tx + r, ty + r), 124, 320, fill=accent, width=4)
    return im


def scores(im, mode, u, entries, heading="Leaderboard"):
    d = ImageDraw.Draw(im)
    accent = MODES[mode][2]
    bg = MODES[mode][1]
    text(
        d,
        mode,
        72,
        154,
        heading,
        58,
        620,
        accent,
        anchor="lm",
        stroke=2,
        stroke_fill=bg,
    )
    for i, (name, score) in enumerate(entries):
        a = phase(u, 0.07 + i * 0.08, 0.32 + i * 0.08)
        x = round(77 - 85 * (1 - a))
        y = 230 + i * 100
        d.rounded_rectangle(
            (x, y, x + 512, y + 78), 8, fill=bg, outline=accent, width=3
        )
        text(d, mode, x + 29, y + 39, str(i + 1), 40, 45, accent, anchor="lm")
        text(d, mode, x + 100, y + 39, name, 38, 230, anchor="lm", face="outfit")
        text(
            d,
            mode,
            x + 476,
            y + 39,
            str(round(score * a)),
            43,
            140,
            accent,
            anchor="rm",
        )
    return im


def confetti(im, mode, t):
    d = ImageDraw.Draw(im)
    for i in range(29):
        x = (i * 173 + 30 * sin(t * 2.2 + i)) % W
        y = (i * 101 + t * (58 + i % 7 * 10)) % 744 - 15
        d.polygon(
            [(x, y), (x + 10, y - 4), (x + 13, y + 2), (x + 3, y + 7)],
            fill=[MODES[mode][2], CREAM, "#de795a"][i % 3],
        )
    return im


# A circular mechanical carnival wheel. Sectors are drawn and labelled on the
# same spinning disc, so the physical pointer and the example category agree.
KINDS = ["SPACE", "MUSIC", "SPORTS", "FOOD", "BOOKS", "ART", "HISTORY", "ANIMALS"]
WCOL = [
    "#c72c78",
    "#ffc044",
    "#7b36a5",
    "#f07447",
    "#6c245e",
    "#e6ab41",
    "#ae4677",
    "#513571",
]


@lru_cache(maxsize=1)
def wheel_disc():
    R = 246
    disc = Image.new("RGBA", (R * 2 + 2, R * 2 + 2))
    d = ImageDraw.Draw(disc)
    c = R + 1
    for i, kind in enumerate(KINDS):
        theta = -90 + i * 45
        d.pieslice(
            (2, 2, 2 * R, 2 * R),
            theta - 22.5,
            theta + 22.5,
            fill=WCOL[i],
            outline="#472043",
            width=3,
        )
        a = radians(theta)
        txt = Image.new("RGBA", (159, 46))
        dt = ImageDraw.Draw(txt)
        text(
            dt,
            "wheel",
            79,
            23,
            kind,
            25,
            150,
            "#291934" if i in (1, 3, 5) else CREAM,
            face="barlowcondensed",
        )
        txt = txt.rotate(-45 * i, Image.Resampling.BICUBIC, expand=True)
        disc.alpha_composite(
            txt,
            (
                round(c + cos(a) * 157 - txt.width / 2),
                round(c + sin(a) * 157 - txt.height / 2),
            ),
        )
        k = radians(theta + 22.5)
        x = c + cos(k) * (R - 10)
        y = c + sin(k) * (R - 10)
        d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=CREAM)
    d.ellipse(
        (c - 39, c - 39, c + 39, c + 39), fill="#773823", outline="#281329", width=6
    )
    d.ellipse(
        (c - 27, c - 27, c + 27, c + 27), fill="#f8c85e", outline="#fff0a6", width=5
    )
    return disc


def spinning(u, t, turns, target, start=0, label=True):
    # Positive Pillow rotation moves clockwise-indexed categories toward twelve o'clock.
    im = plate("wheel", 1).copy()
    k = 1 - (1 - min(u / 0.82, 1)) ** 3
    angle = start * 45 + (360 * turns + (target - start) * 45) * k
    disc = wheel_disc().rotate(angle % 360, Image.Resampling.BILINEAR)
    im.paste(disc, (640 - disc.width // 2, 331 - disc.height // 2), disc)
    d = ImageDraw.Draw(im)
    tick = sin(radians(angle * 8)) * max(0, 1 - u / 0.83)
    tx = 640 + round(9 * tick)
    d.polygon(
        [(614, 73), (667, 73), (tx, 133)], fill="#ffe28a", outline="#532137", width=6
    )
    if label and u > 0.65:
        plaque(d, "wheel", (489, 609, 302, 63), KINDS[target], 40, True)
    return im


@lru_cache(maxsize=1)
def category_ticket():
    ticket = Image.new("RGBA", (526, 171))
    d = ImageDraw.Draw(ticket)
    d.rounded_rectangle(
        (4, 4, 521, 166), 16, fill="#f7daa2", outline="#572342", width=6
    )
    d.rounded_rectangle((18, 18, 508, 152), 10, outline="#9e3a63", width=3)
    for x in (-1, 526):
        for y in (47, 87, 127):
            d.ellipse((x - 13, y - 10, x + 13, y + 10), fill=(0, 0, 0, 0))
    for x in range(31, 492, 14):
        d.line((x, 63, x + 7, 63), fill="#aa5671", width=2)
    text(
        d, "wheel", 260, 39, "NEXT CATEGORY", 26, 445, "#6b2e4c", face="barlowcondensed"
    )
    text(d, "wheel", 260, 110, "SPACE", 67, 444, "#502340")
    return ticket


def spin_wheel(c, u, t):
    if c == 0:
        return title("wheel", u, t)
    if c == 7:
        im = base("wheel", 5, u, t)
        return print_lines(im, "wheel", ["GIVE IT", "A SPIN"], u, (67, 199), 566, 85)
    if c in (1, 5):
        return spinning(u, t, 3, 1 if c == 5 else 0)
    if c == 2:
        # The selected category leaves the wheel as a printed fairground ticket.
        im = base("wheel", 2, u, t, True)
        ticket = category_ticket().rotate(
            8 * (1 - phase(u, 0.09, 0.55)) - 3, Image.Resampling.BICUBIC, expand=True
        )
        k = phase(u, 0, 0.52)
        x = round(mix(-ticket.width, 54, k))
        y = round(142 - 71 * sin(pi * k) + 4 * sin(2.3 * t))
        im.paste(ticket, (x, y), ticket)
        return im
    if c == 3:
        im = base("wheel", 2, u, t, True)
        print_lines(
            im,
            "wheel",
            ["The Great", "Red Spot?"],
            u,
            (70, 168),
            418,
            59,
            "Name the planet.",
        )
        return phone(
            im, "wheel", 62, 319, ["Mars", "Jupiter", "Saturn"], 1, u, 370, 335
        )
    if c == 4:
        im = plate("wheel", 4).copy()
        d = ImageDraw.Draw(im)
        # A practical telescope reticle settles directly over the illustrated Red Spot.
        gx = mix(1079, 914, phase(u, 0, 0.45))
        gy = mix(349, 507, phase(u, 0, 0.45))
        for a, b in ((12, 72), (102, 162), (192, 252), (282, 342)):
            d.arc((gx - 99, gy - 76, gx + 99, gy + 76), a, b, fill="#fff0a0", width=4)
        print_lines(im, "wheel", ["JUPITER"], u, (69, 193), 500, 79, "Correct answer")
        if u > 0.5:
            plaque(d, "wheel", (70, 332, 444, 75), "Speed bonus: optional", 36)
        return im
    return confetti(
        scores(
            base("wheel", 3, u, t),
            "wheel",
            u,
            [("Maya", 820), ("Kit", 710), ("Noor", 640)],
        ),
        "wheel",
        t,
    )


def quiz(c, u, t):
    m = "classic"
    if c == 0:
        return title(m, u, t)
    if c == 7:
        im = base(m, 5, u, t)
        print_lines(im, m, ["FIRST", "QUESTION"], u, (64, 216), 550, 79)
        d = ImageDraw.Draw(im)
        q = phase(u, 0.35, 0.62)
        for i in range(3):
            if q and u < 0.86:
                x = 874 + i * 35
                y = 327 - i * 18
                d.line(
                    (x, y, x + 7 + int(8 * q), y - 18 - int(13 * q)),
                    fill=MODES[m][2],
                    width=4,
                )
        return im
    if c == 1:
        im = base(m, 1, u, t, True)
        d = ImageDraw.Draw(im)
        for j, s in enumerate(["10 QUESTIONS", "MIXED FORMATS", "TIMED BONUS"]):
            a = phase(u, j * 0.14, j * 0.14 + 0.2)
            if a > 0:
                plaque(d, m, (85 - 24 * (1 - a), 160 + j * 85, 410, 62), s, 32)
        return im
    if c == 2:
        im = base(m, 2, u, t)
        return classic_boolean(im, u)
    if c == 3:
        im = base(m, 2, u, t)
        d = ImageDraw.Draw(im)
        if u < 0.56:
            text(d, m, 857, 138, "Shortest to longest", 53, 624, MODES[m][2])
            k = phase(u, 0.1, 0.4)
            for name, slot, nextslot in [
                ("Hour", 0, 2),
                ("Second", 1, 0),
                ("Minute", 2, 1),
            ]:
                pos = mix(slot, nextslot, k)
                plaque(
                    d,
                    m,
                    (
                        581 + (42 * sin(pi * k) if name == "Hour" else 0),
                        229 + pos * 93,
                        480,
                        74,
                    ),
                    name,
                    37,
                )
        else:
            text(d, m, 851, 140, "Seconds in a minute?", 51, 616, MODES[m][2])
            text(
                d,
                m,
                858,
                346,
                str(round(mix(45, 60, phase(u, 0.58, 0.85)))),
                154,
                575,
                CREAM,
            )
            plaque(d, m, (656, 496, 411, 60), "Estimate", 34)
        return im
    if c == 4:
        im = plate(m, 4).copy()
        d = ImageDraw.Draw(im)
        print_lines(
            im,
            m,
            ["SPEED", "BONUS"],
            u,
            (63, 190),
            490,
            81,
            "When timed scoring is enabled",
        )
        theta = radians(-90 + 340 * phase(u, 0, 0.78))
        cx, cy, r = 963, 382, 178
        d.line(
            (cx, cy, cx + cos(theta) * r, cy + sin(theta) * r), fill="#d34e36", width=9
        )
        d.line(
            (cx, cy, cx - cos(theta) * 35, cy - sin(theta) * 35),
            fill=MODES[m][2],
            width=8,
        )
        d.ellipse(
            (cx - 12, cy - 12, cx + 12, cy + 12), fill=MODES[m][2], outline=INK, width=3
        )
        return im
    if c == 5:
        im = base(m, 3, u, t)
        return scores(im, m, u, [("Maya", 840), ("Kit", 760), ("Ari", 710)])
    im = base(m, 3, u, t)
    if u < 0.42:
        print_lines(im, m, ["DOUBLE", "POINTS"], u, (64, 207), 462, 80, "When enabled")
    else:
        print_lines(im, m, ["HIGHEST", "SCORE WINS"], u, (58, 190), 460, 74)
    return confetti(im, m, t)


def classic_boolean(im, u):
    d = ImageDraw.Draw(im)
    m = "classic"
    text(
        d,
        m,
        873,
        98,
        "A minute has 100 seconds.",
        44,
        643,
        MODES[m][2],
        stroke=2,
        stroke_fill=MODES[m][1],
    )
    return phone(im, m, 672, 175, ["True", "False"], 1, u, 405, 428)


def render(mode, cue, u, seconds):
    if mode == "classic":
        return quiz(cue, u, seconds)
    if mode == "wheel":
        return spin_wheel(cue, u, seconds)
    if mode == "dice":
        return rally(cue, u, seconds)
    if mode == "board":
        return board_race(cue, u, seconds)
    if mode == "knockout":
        return knockout(cue, u, seconds)
    raise ValueError(mode)


PIPS = {
    1: [(0, 0)],
    2: [(-1, -1), (1, 1)],
    3: [(-1, -1), (0, 0), (1, 1)],
    4: [(-1, -1), (-1, 1), (1, -1), (1, 1)],
    5: [(-1, -1), (-1, 1), (0, 0), (1, -1), (1, 1)],
    6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)],
}
FACES = [
    ((0, 0, 1), (1, 0, 0), (0, 1, 0)),
    ((0, 0, -1), (-1, 0, 0), (0, 1, 0)),
    ((0, -1, 0), (1, 0, 0), (0, 0, 1)),
    ((0, 1, 0), (1, 0, 0), (0, 0, -1)),
    ((1, 0, 0), (0, 0, -1), (0, 1, 0)),
    ((-1, 0, 0), (0, 0, 1), (0, 1, 0)),
]


def cube(d, cx, cy, half, roll, front=3, ink=INK):
    # Six printed faces moving as one prop; opposite faces always add to seven.
    rx, ry, rz = -0.26 + roll * 1.7, 0.30 + roll, -0.12 + roll * 0.67
    ax, bx = cos(rx), sin(rx)
    ay, by = cos(ry), sin(ry)
    az, bz = cos(rz), sin(rz)

    def rot(p):
        x, y, z = p
        y, z = y * ax - z * bx, y * bx + z * ax
        x, z = x * ay + z * by, -x * by + z * ay
        return x * az - y * bz, x * bz + y * az, z

    adjacent = [n for n in (1, 2, 3) if n not in (front, 7 - front)]
    a, b = adjacent
    vals = [front, 7 - front, a, 7 - a, b, 7 - b]
    faces = sorted(
        [(rot(n)[2], n, ac, down, val) for (n, ac, down), val in zip(FACES, vals)],
        key=lambda item: item[0],
    )
    for toward, n, ac, down, val in faces:
        if toward <= 0.005:
            continue

        def at(x, y):
            px, py, _ = rot(tuple(n[i] + x * ac[i] + y * down[i] for i in range(3)))
            return round(cx + half * px), round(cy + half * py)

        # Slightly nipped corners reproduce the die-cut silhouette of the posters.
        outline = [
            (-0.9, -1),
            (0.9, -1),
            (1, -0.9),
            (1, 0.9),
            (0.9, 1),
            (-0.9, 1),
            (-1, 0.9),
            (-1, -0.9),
        ]
        col = "#ffedbb" if toward > 0.7 else "#d8b57b" if toward > 0.25 else "#b29064"
        d.polygon(
            [at(x, y) for x, y in outline],
            fill=col,
            outline=ink,
            width=max(2, round(half / 21)),
        )
        d.line(
            [at(-0.83, -0.88), at(0.84, -0.88), at(0.88, -0.81)],
            fill="#fff6d9",
            width=max(1, round(half / 43)),
        )
        for px, py in PIPS[val]:
            d.polygon(
                [
                    at(
                        0.55 * px + 0.163 * cos(a * pi / 9),
                        0.55 * py + 0.163 * sin(a * pi / 9),
                    )
                    for a in range(18)
                ],
                fill="#201d20",
            )


def dice_throw(im, u, target=(3, 5), start=(-150, 1375), end=(452, 803)):
    d = ImageDraw.Draw(im)
    k = phase(u, 0, 0.75)
    for i, (n, source, dest) in enumerate(zip(target, start, end)):
        p = min(1, max(0, (u - i * 0.037) / 0.70))
        smooth = 1 - (1 - p) ** 3
        x = mix(source, dest, smooth)
        height = abs(sin(pi * p * 3.25)) * (1 - p) * 205
        y = mix(249 + i * 22, 412 + i * 12, smooth)
        r = 67 + 10 * smooth
        d.ellipse(
            (x - r * 1.22, y + r * 0.72, x + r * 1.22, y + r * 1.26), fill="#62252b"
        )
        cube(d, x, y - height, r, (1 - smooth) * (17 if i else -14), n)
    return im


def rally(c, u, t):
    m = "dice"
    if c in (0, 7):
        return title(m, u, t, c == 7)
    if c in (1, 2, 5):
        im = base(m, 1, u, t)
        high = c == 5
        target = (5, 6) if high else (3, 5)
        dice_throw(im, u if c != 2 else 1, target)
        if c == 2 or ((high or c == 1) and u > 0.63):
            label = "5 + 6 = 11" if high else "3 + 5 = 8"
            plaque(ImageDraw.Draw(im), m, (387, 544, 510, 80), label, 55)
        if c == 2 or (high and u > 0.65):
            mult = "TRIPLE POINTS" if high else "DOUBLE POINTS"
            plaque(ImageDraw.Draw(im), m, (425, 180, 434, 69), mult, 41, True)
        return im
    if c == 3:
        im = base(m, 2, u, t, True)
        d = ImageDraw.Draw(im)
        text(d, m, 363, 234, "The planet with", 47, 511)
        text(d, m, 363, 294, "prominent rings?", 47, 511)
        if u > 0.35:
            for j, n in enumerate(["Mars", "Saturn", "Venus"]):
                plaque(d, m, (97 + 171 * j, 365, 153, 62), n, 31, j == 1 and u > 0.64)
        return im
    if c == 4:
        im = base(m, 4, u, t)
        print_lines(
            im,
            m,
            ["SATURN", "× 2"],
            u,
            (94, 222),
            500,
            73,
            "Correct answer · double points",
        )
        return im
    return confetti(
        scores(
            base(m, 3, u, t),
            m,
            u,
            [("Noor", 920), ("Maya", 800), ("Kit", 740)],
            "Final scores",
        ),
        m,
        t,
    )


def heart(d, cx, cy, r, live=True, angle=0):
    points = []
    for j in range(64):
        q = 2 * pi * j / 63
        xx = 16 * sin(q) ** 3 * r / 16
        yy = -(13 * cos(q) - 5 * cos(2 * q) - 2 * cos(3 * q) - cos(4 * q)) * r / 16
        points.append(
            (
                cx + xx * cos(angle) - yy * sin(angle),
                cy + xx * sin(angle) + yy * cos(angle),
            )
        )
    d.polygon(
        points,
        fill="#e73b32" if live else "#2c282a",
        outline=CREAM if live else "#776c65",
        width=4,
    )
    if live:
        d.arc(
            (cx - r * 0.74, cy - r * 0.57, cx - r * 0.12, cy + r * 0.02),
            183,
            282,
            fill="#ffb87a",
            width=max(2, int(r * 0.08)),
        )


def arena_hearts(u, t, losses):
    m = "knockout"
    im = base(m, 2, u, t)
    d = ImageDraw.Draw(im)
    title_line = ["THREE HEARTS", "ONE HEART LOST", "SPECTATOR"][losses]
    cut = phase(u, 0.31, 0.65)
    text(
        d,
        m,
        600,
        160,
        title_line if (not losses or cut > 0.55) else "STILL IN",
        84,
        825,
        CREAM,
        stroke=3,
    )
    for j in range(3):
        x = 351 + 230 * j
        y = 335
        if not losses:
            k = phase(u, 0.04 + j * 0.095, 0.3 + j * 0.095)
            if k:
                heart(d, x, y - 120 * (1 - k), 70 * k)
        else:
            before = 3 if losses == 1 else 1
            after = 2 if losses == 1 else 0
            heart(d, x, y, 66, j < after)
            if after <= j < before and u < 0.78:
                fall = phase(u, 0.3, 0.8)
                heart(
                    d,
                    x + 120 * fall,
                    y - 72 * sin(pi * fall) + 325 * fall,
                    66 * (1 - fall * 0.8),
                    True,
                    0.7 * fall,
                )
    if losses:
        label = "Watch from ringside" if losses == 2 else "Wrong or out of time"
        plaque(d, m, (385, 495, 430, 63), label, 35)
    return im


def knockout(c, u, t):
    m = "knockout"
    if c == 0:
        return title(m, u, t)
    if c == 1:
        im = base(m, 1, u, t, True)
        d = ImageDraw.Draw(im)
        for j, (name, x) in enumerate([("BAZ", 184), ("CLIVE", 853)]):
            k = phase(u, 0.08 + j * 0.22, 0.27 + j * 0.22)
            if k:
                plaque(d, m, (x, 550 + (1 - k) * 46, 232, 71), name, 47, not j)
        return im
    if c in (2, 4):
        return arena_hearts(u, t, 0 if c == 2 else 2)
    if c == 3:
        if u > 0.52:
            return arena_hearts((u - 0.52) / 0.48, t, 1)
        im = base(m, 2, u, t)
        print_lines(im, m, ["2 + 2?"], u, (123, 199), 450, 92)
        return phone(im, m, 602, 128, ["3", "4", "5"], 0, u / 0.52, 370, 433)
    if c == 5:
        im = base(m, 2, u, t)
        d = ImageDraw.Draw(im)
        text(d, m, 615, 162, "SIX LEVELS", 75, 807, CREAM, stroke=3)
        for j in range(6):
            x = 172 + 145 * j
            h = 70 + j * 32
            v = phase(u, j * 0.07, 0.29 + j * 0.07)
            d.rectangle(
                (x, 508 - h * v, x + 106, 512),
                fill="#ae4036" if j < 5 else "#d6ad57",
                outline="#fff0c2",
                width=2,
            )
            text(d, m, x + 53, 557, str(j + 1), 41, 100)
        text(
            d,
            m,
            603,
            635,
            "Ten questions in each level",
            43,
            769,
            CREAM,
            face="barlowcondensed",
        )
        return im
    if c == 6:
        im = base(m, 3, u, t)
        print_lines(im, m, ["LAST ONE", "STANDING"], u, (69, 199), 528, 81)
        return confetti(im, m, t)
    if c == 7:
        im = base(m, 2, u, t)
        d = ImageDraw.Draw(im)
        text(d, m, 583, 153, "Centimetres in a metre?", 59, 904, CREAM, stroke=2)
        d.line((246, 387, 940, 387), fill=CREAM, width=6)

        def tick(v):
            return 246 + (v - 90) * 694 / 30

        for n in range(90, 121):
            x = tick(n)
            d.line((x, 387, x, 387 + (18 if n % 5 == 0 else 9)), fill=CREAM, width=2)
        for val, name, col, top in [
            (96, "Ari · 96", "#ffc24d", 276),
            (118, "Kit · 118", "#ff8676", 276),
            (100, "Answer · 100", "#55d695", 440),
        ]:
            if (val != 100 and u > 0.1) or (val == 100 and u > 0.46):
                x = tick(val)
                d.line((x, top + (43 if top < 387 else 0), x, 387), fill=col, width=4)
                text(
                    d,
                    m,
                    x,
                    top + 11,
                    name,
                    35,
                    240,
                    col,
                    face="barlowcondensed",
                    stroke=2,
                )
        return im
    im = base(m, 4, u, t)
    print_lines(im, m, ["SECONDS", "OUT!"], u, (65, 172), 593, 92)
    # Rings radiate from the brass bell in the ringside close-up.
    d = ImageDraw.Draw(im)
    for j in range(3):
        k = (t * 1.5 + j / 3) % 1
        r = 45 + int(102 * k)
        d.arc((830 - r, 412 - r, 830 + r, 412 + r), 184, 265, fill="#ffcf74", width=4)
    return im


def pawn(d, x, y, sz=1, body="#c44538"):
    def oval(a, b, c, e, fill, outline=None, w=1):
        d.ellipse(
            (x + a * sz, y + b * sz, x + c * sz, y + e * sz),
            fill=fill,
            outline=outline,
            width=max(1, round(w * sz)),
        )

    oval(-43, -8, 43, 12, "#766343")
    shape = [
        (-37, -1),
        (-35, -13),
        (-23, -18),
        (-15, -36),
        (-12, -56),
        (-18, -63),
        (19, -62),
        (12, -56),
        (15, -35),
        (23, -18),
        (35, -12),
        (37, -1),
    ]
    d.polygon(
        [(x + a * sz, y + b * sz) for a, b in shape],
        fill=body,
        outline="#432b20",
        width=max(1, round(3 * sz)),
    )
    oval(-20, -93, 20, -55, body, "#432b20", 3)
    oval(-12, -86, -3, -77, "#ffd2a1")
    d.line(
        [
            (x - 26 * sz, y - 13 * sz),
            (x - 20 * sz, y - 18 * sz),
            (x - 13 * sz, y - 31 * sz),
        ],
        fill="#ffb181",
        width=max(1, round(3 * sz)),
    )
    d.arc(
        (x - 34 * sz, y - 22 * sz, x + 34 * sz, y + 1 * sz),
        0,
        177,
        fill="#693325",
        width=max(1, round(3 * sz)),
    )


def tower(u, t, again=False):
    m = "board"
    im = plate(m, 4).copy()
    d = ImageDraw.Draw(im)
    # Bounce right, left and right along the three illustrated baffles, then out
    # into the felt tray. The face visible when the die settles is six.
    route = [
        (0, 902, -48),
        (0.12, 896, 183),
        (0.2, 945, 222),
        (0.28, 1007, 261),
        (0.37, 977, 289),
        (0.48, 840, 344),
        (0.56, 846, 398),
        (0.65, 972, 456),
        (0.76, 930, 514),
        (0.87, 815, 581),
        (1, 758, 593),
    ]
    v = phase(u, 0.02, 0.82)
    for (ta, xa, ya), (tb, xb, yb) in zip(route, route[1:]):
        if v <= tb:
            q = (v - ta) / (tb - ta)
            x = mix(xa, xb, q)
            y = mix(ya, yb, q) - abs(sin(q * pi)) * (5 if v < 0.68 else 12)
            break
    cube(d, x, y, 26 + 12 * v, (1 - v) * 10.8, 6)
    print_lines(
        im, m, ["YOUR", "TURN"] if again else ["ROLL", "THE DIE"], u, (70, 190), 496, 76
    )
    if u > 0.78 and not again:
        plaque(d, m, (71, 427, 279, 63), "Rolled a six", 36)
    return im


def race_strip(u, t):
    m = "board"
    im = base(m, 1, u, t)
    d = ImageDraw.Draw(im)
    text(d, m, 640, 146, "Six on the die", 67, 785, MODES[m][2], stroke=2)
    p = 6 * phase(u, 0.08, 0.7)
    idx = min(int(p), 6)
    dx = 156
    tones = [
        "#e9d6a7",
        "#d0a889",
        "#d6b977",
        "#9fbb9e",
        "#cfbea0",
        "#a7c8a6",
        "#dcc6a0",
    ]
    for j, col in enumerate(tones):
        x = 139 + dx * j
        d.rounded_rectangle(
            (x - 63, 319, x + 63, 445), radius=7, fill=col, outline="#583d26", width=5
        )
        d.rounded_rectangle(
            (x - 54, 328, x + 54, 436), radius=4, outline="#987542", width=2
        )
        text(d, m, x, 408, "Start" if j == 0 else str(j), 35, 112, "#3a3222")
    x = 139 + dx * p
    y = 369 - 80 * abs(sin(pi * (p - idx)))
    pawn(d, x, y, 1.0)
    if p > 5.9:
        plaque(d, m, (384, 506, 512, 71), "Level 6 · 6 base points", 42)
    return im


def fork_map(u, t):
    m = "board"
    im = base(m, 1, u, t)
    d = ImageDraw.Draw(im)
    text(d, m, 640, 136, "Choose a route", 60, 712, MODES[m][2], stroke=2)
    nodes1 = [(168, 350), (353, 278), (534, 277), (721, 277), (904, 278), (1111, 350)]
    nodes2 = [
        (168, 350),
        (286, 430),
        (380, 472),
        (485, 475),
        (585, 475),
        (685, 475),
        (785, 475),
        (890, 472),
        (997, 430),
        (1111, 350),
    ]
    for route, col in [(nodes1, "#f8cc7b"), (nodes2, "#9bcebc")]:
        d.line(route, fill=col, width=14, joint="curve")
        for x, y in route[1:-1]:
            d.rounded_rectangle(
                (x - 23, y - 22, x + 23, y + 22),
                5,
                fill=col,
                outline="#363526",
                width=3,
            )
    for x, y in [nodes1[0], nodes1[-1]]:
        d.ellipse(
            (x - 31, y - 31, x + 31, y + 31), fill=CREAM, outline="#443d22", width=4
        )
    k = phase(u, 0.23, 0.7)
    pawn(d, 168 + 182 * k, 349 - 72 * k - 37 * sin(pi * k), 0.74)
    text(d, m, 650, 214, "Power Lane", 40, 420, CREAM)
    text(d, m, 640, 545, "Question Trail  ·  +4 spaces", 42, 788, CREAM)
    return im


def board_race(c, u, t):
    m = "board"
    if c == 0:
        return title(m, u, t)
    if c in (1, 8):
        return tower(u, t, c == 8)
    if c == 2:
        return race_strip(u, t)
    if c in (3, 6):
        im = base(m, 2, u, t, True)
        d = ImageDraw.Draw(im)
        if c == 3:
            print_lines(
                im,
                m,
                ["First film to win", "the big five Oscars?"],
                u,
                (63, 157),
                615,
                53,
                "Entertainment",
            )
        else:
            print_lines(
                im, m, ["Use 50/50"], u, (63, 156), 615, 58, "Before you answer"
            )
        opts = ["Casablanca", "It Happened One Night", "Rebecca", "Gone with the Wind"]
        for j, n in enumerate(opts):
            if c == 6 and u > 0.47 and j in (0, 3):
                continue
            selected = j == 1 and u > 0.76
            plaque(d, m, (59, 321 + j * 62, 510, 52), n, 31, selected)
        return im
    if c == 4:
        return fork_map(u, t)
    if c == 5:
        im = base(m, 5, u, t)
        print_lines(
            im,
            m,
            ["LAND ON", "A CORNER"],
            u,
            (62, 168),
            529,
            63,
            "Collect its power-up",
        )
        d = ImageDraw.Draw(im)
        for j in range(3):
            r = sin(pi * ((t * 0.6 + j * 0.31) % 1)) ** 9 * 19
            spark(d, 841 + j * 82, 273 + j % 2 * 113, r, CREAM)
        return im
    im = base(m, 3, u, t)
    print_lines(
        im,
        m,
        ["FIRST TO", "FINISH"],
        u,
        (63, 191),
        542,
        80,
        "Turn limit? Furthest progress wins.",
    )
    return confetti(im, m, t)
