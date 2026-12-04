"""Five individually art-directed, animated demonstrations for the Show Guide player.

The worked examples use the shipped Rare Find, Top Answers, So Close and More or
Less banks. Way Off plays on the same numerical bank as So Close. The Top Answers
numbers are an illustrated five-player ballot, not public poll data.
"""

from functools import lru_cache
import math
from PIL import Image, ImageDraw, ImageOps
from filmkit import SIZE, art, ease, font

FACE = dict(
    rare="marcellussc",
    topanswers="righteous",
    soclose="ibmplexmono",
    wayoff="titanone",
    moreless="sora",
)
INK = dict(
    rare="#271a13",
    topanswers="#421a14",
    soclose="#063437",
    wayoff="#202909",
    moreless="#142440",
)
CREAM, GOLD, JADE = "#fff2d7", "#ffce70", "#78e5d4"


def clamp(v):
    return max(0, min(1, v))


@lru_cache(maxsize=512)
def fitted_font(words, face, size, width):
    candidate = font(face, size)
    while candidate.getlength(words) > width and size > 14:
        size -= 1
        candidate = font(face, size)
    return candidate


def letter(
    d,
    x,
    y,
    words,
    size=34,
    fill=CREAM,
    face="dmsans",
    anchor="mm",
    width=1170,
    stroke=0,
    ink="#17232a",
):
    words = str(words)
    d.text(
        (x, y),
        words,
        fill=fill,
        font=fitted_font(words, face, size, width),
        anchor=anchor,
        stroke_width=stroke,
        stroke_fill=ink,
    )


@lru_cache(maxsize=6)
def plate(mode):
    return ImageOps.fit(art(f"{mode}-set.webp"), SIZE, method=Image.Resampling.LANCZOS)


def backdrop(mode, u):
    # The push is slow and stays on the same optical axis at each cut.
    return plate(mode).resize(
        SIZE,
        resample=Image.Resampling.BILINEAR,
        box=(7 + 3 * u, 4 + 2 * u, 1273 - 3 * u, 716 - 2 * u),
    )


def plaque(d, rect, fill, rim, radius=14, line=2):
    d.rounded_rectangle(
        tuple(round(x) for x in rect), radius, fill=fill, outline=rim, width=line
    )


def rivet(d, x, y, r=5, metal=GOLD):
    d.ellipse((x - r, y - r, x + r, y + r), fill=metal, outline="#563d25", width=2)
    d.line(
        (x - r * 0.45, y + r * 0.45, x + r * 0.45, y - r * 0.45),
        fill="#5b4a31",
        width=1,
    )


def labelbar(d, mode, text, y=630, w=760):
    plaque(
        d,
        (640 - w / 2, y - 30, 640 + w / 2, y + 30),
        INK[mode],
        {
            "rare": "#a98248",
            "soclose": "#54a69d",
            "wayoff": "#8f9e3e",
            "moreless": "#b78750",
            "topanswers": "#ba6940",
        }[mode],
        22,
    )
    letter(d, 640, y, text, 30, CREAM, width=w - 42)


def title(d, mode, words, x=640, y=108, size=68, width=1050):
    letter(
        d,
        x + 1,
        y + 3,
        words,
        size,
        INK[mode],
        FACE[mode],
        width=width,
        stroke=5,
        ink=INK[mode],
    )
    letter(
        d, x, y, words, size, CREAM, FACE[mode], width=width, stroke=1, ink=INK[mode]
    )


def star(d, x, y, r, color):
    d.polygon(
        [
            (x, y - r),
            (x + r * 0.15, y - r * 0.18),
            (x + r * 0.62, y),
            (x + r * 0.14, y + r * 0.14),
            (x, y + r),
            (x - r * 0.15, y + r * 0.18),
            (x - r * 0.65, y),
            (x - r * 0.14, y - r * 0.15),
        ],
        fill=color,
    )


def gem(d, x, y, s, t):
    pts = [(-0.91, -0.20), (-0.55, -0.60), (0.53, -0.60), (0.93, -0.20), (0, 0.82)]
    p = lambda a, b: (x + a * s, y + b * s)
    d.polygon([p(*v) for v in pts], fill="#20879e", outline="#baf9fc", width=3)
    verts = [
        ((-0.9, -0.2), (-0.55, -0.6), (-0.33, -0.2), "#c4ffff"),
        ((-0.55, -0.6), (0, -0.57), (-0.33, -0.2), "#55b9cc"),
        ((0, -0.57), (0.36, -0.2), (-0.33, -0.2), "#acf8fb"),
        ((0, -0.57), (0.53, -0.6), (0.36, -0.2), "#eefdf9"),
        ((0.53, -0.6), (0.93, -0.2), (0.36, -0.2), "#79dce1"),
        ((-0.9, -0.2), (-0.33, -0.2), (0, 0.82), "#1c6e8c"),
        ((-0.33, -0.2), (0.36, -0.2), (0, 0.82), "#5ad1da"),
        ((0.36, -0.2), (0.93, -0.2), (0, 0.82), "#0c5e80"),
    ]
    for a, b, c, color in verts:
        d.polygon([p(*a), p(*b), p(*c)], fill=color, outline="#b9ebea", width=1)
    star(d, x - 0.44 * s, y - 0.53 * s, 5 + 8 * (0.5 + 0.5 * math.sin(t * 3)), CREAM)


def dial(d, x, y, r, angle):
    for scale, col in [
        (1, "#20180f"),
        (0.986, "#ce9851"),
        (0.955, "#755132"),
        (0.92, "#c49a5e"),
        (0.88, "#33261a"),
        (0.80, "#4f351e"),
        (0.75, "#16242a"),
    ]:
        q = r * scale
        d.ellipse((x - q, y - q, x + q, y + q), fill=col)
    for j in range(72):
        a = j * math.tau / 72 + angle
        c, h = math.cos(a), math.sin(a)
        inner = r * (0.77 if j % 6 else 0.72)
        d.line(
            (x + c * inner, y + h * inner, x + c * r * 0.844, y + h * r * 0.844),
            fill="#efd391" if j % 6 == 0 else "#ba9158",
            width=3 if j % 6 == 0 else 2,
        )
    for i in range(8):
        a = i * math.pi / 4 + 0.18
        rivet(
            d,
            x + r * 0.933 * math.cos(a),
            y + r * 0.933 * math.sin(a),
            max(3, r * 0.024),
        )


def rare(d, u, t, c):
    x = 376 if c not in (0, 7) else 640
    y = 365
    r = 176 if c not in (0, 7) else 170
    dial(d, x, y, r, 0.17 * t + ease(u) * 0.34)
    if c in (0, 7):
        gem(d, x, y - 2 + 9 * math.sin(t * 1.9), 100, t)
        for j in range(7):
            a = j * math.tau / 7 + 0.13 * t
            star(
                d,
                x + 204 * math.cos(a),
                y + 145 * math.sin(a),
                max(0, 7 * math.sin(3 * u + j)),
                GOLD,
            )
        title(
            d, "rare", "Rare Find" if c == 0 else "Highest score wins", y=108, size=69
        )
        labelbar(
            d,
            "rare",
            (
                "Room rarity  •  UK panel rarity"
                if c == 0
                else "Find the answer nobody expected"
            ),
            610,
            720,
        )
        return
    if c == 3:
        title(d, "rare", "When answers match")
        gem(d, x, y - 8, 74, t)
        plaque(d, (x - 120, y + 69, x + 120, y + 113), "#362719", "#b18b53", 6)
        letter(d, x, y + 90, "ROOM", 23, GOLD, "marcellussc")
        for i, (name, count, pts) in enumerate(
            [("Mars", "2 players", "100 each"), ("Earth", "3 or more", "50 each")]
        ):
            yy = 281 + i * 121
            plaque(d, (600, yy - 45, 1120, yy + 47), "#2e2118", "#9c7746", 9)
            letter(d, 633, yy - 10, name, 41, CREAM, "marcellussc", anchor="lm")
            letter(d, 635, yy + 23, count, 23, "#dec8a4", anchor="lm")
            letter(d, 1080, yy, pts, 36, GOLD, "marcellussc", anchor="rm")
        labelbar(d, "rare", "A correct answer can earn fewer points when shared")
    else:
        title(d, "rare", "At the review desk")
        gem(d, x, y, 70, t)
        for i, (name, points) in enumerate(
            [("Accepted, unrated", "20 base"), ("Rejected", "0")]
        ):
            yy = 279 + i * 112
            plaque(d, (585, yy - 41, 1115, yy + 41), "#2d2118", "#a88955")
            letter(d, 610, yy, name, 33, CREAM, "marcellussc", anchor="lm")
            letter(
                d,
                1085,
                yy,
                points,
                36,
                JADE if i == 0 else "#eaa28b",
                "marcellussc",
                anchor="rm",
            )
        labelbar(d, "rare", "The host reviews unfamiliar answers")


def snack(d, x, y, kind, s=1):
    def pt(a, b):
        return (x + s * a, y + s * b)

    def polygon(coords, color):
        d.polygon(
            [pt(*xy) for xy in coords],
            fill=color,
            outline="#513321",
            width=max(1, round(2 * s)),
        )

    def oval(a, b, c, e, color, line="#77532f"):
        d.ellipse(
            (*pt(a, b), *pt(c, e)), fill=color, outline=line, width=max(1, round(2 * s))
        )

    if kind == 0:
        for a, b in [
            (-13, -15),
            (12, -16),
            (-3, -25),
            (6, -10),
            (-18, -8),
            (20, -7),
            (0, -7),
        ]:
            oval(a - 9, b - 7, a + 8, b + 8, "#ffe19d")
        polygon([(-28, -9), (28, -9), (20, 32), (-20, 32)], "#fff1b5")
        for a in [-17, 0, 17]:
            polygon(
                [(a - 4, -8), (a + 4, -8), (a * 0.72 + 4, 30), (a * 0.72 - 3, 30)],
                "#dc653f",
            )
    elif kind == 1:
        polygon(
            [
                (-24, -29),
                (22, -29),
                (19, -18),
                (25, 18),
                (21, 30),
                (-26, 29),
                (-22, 17),
                (-20, -17),
            ],
            "#eaa648",
        )
        oval(-12, -11, 14, 11, "#f7d879")
        d.arc((*pt(-8, -6), *pt(11, 9)), 0, 155, "#9f763a", width=2)
    elif kind == 2:
        polygon([(-24, -30), (20, -30), (25, 28), (-23, 31)], "#7e3d2d")
        for yy in [-24, -8, 8]:
            for xx in [-17, 0]:
                d.rectangle(
                    (*pt(xx, yy), *pt(xx + 11, yy + 11)),
                    fill="#986148",
                    outline="#593421",
                )
        polygon([(-24, 7), (0, 12), (24, 4), (25, 29), (-23, 31)], "#bde7d3")
    else:
        oval(-27, -23, 26, 26, "#d59955")
        for a, b in [(-14, -7), (8, -13), (12, 10), (-7, 14), (0, 1)]:
            oval(a - 2, b - 2, a + 2, b + 2, "#965f36")


def marquee(d, sec):
    for box, fill, r in [
        ((219, 157, 1061, 563), "#653221", 60),
        ((224, 149, 1056, 554), "#ee9849", 54),
        ((237, 163, 1043, 541), "#bc5430", 46),
        ((255, 180, 1025, 524), "#4b221c", 29),
        ((263, 188, 1017, 516), "#1b4543", 23),
    ]:
        plaque(d, box, fill, "#45291e", r, 3)
    bulbs = (
        [(x, y) for x in range(276, 1020, 38) for y in (167, 533)]
        + [(240, y) for y in range(218, 508, 38)]
        + [(1040, y) for y in range(218, 508, 38)]
    )
    for k, (x, y) in enumerate(bulbs):
        lit = (k + int(sec * 5)) % 5 < 3
        d.ellipse(
            (x - 6, y - 6, x + 6, y + 6),
            fill="#fff0a0" if lit else "#df913f",
            outline="#975024",
            width=1,
        )


def topanswers(d, u, t, c):
    marquee(d, t)
    names = ["Popcorn", "Crisps", "Chocolate", "Biscuits"]
    counts = [3, 1, 1, 0]
    if c in (0, 8):
        for j in range(4):
            snack(d, 429 + 142 * j, 329 + 8 * math.sin(t * 2 + j), j, 1.32)
        title(d, "topanswers", "Top Answers", y=250, size=60, width=700)
        letter(
            d,
            640,
            444,
            "The room is the survey" if c == 0 else "Let’s play!",
            43,
            GOLD,
            "righteous",
            width=640,
        )
        return
    title(
        d,
        "topanswers",
        "The room voted" if c == 4 else "You predicted Popcorn",
        y=104,
        size=50,
    )
    for j, (name, n) in enumerate(zip(names, counts)):
        y = 242 + j * 68
        p = ease(u * 5 - j) if c == 4 else 1
        letter(d, 305, y, name, 30, CREAM, "righteous", anchor="lm", width=185)
        track = (503, y - 13, 904, y + 13)
        plaque(d, track, "#143333", "#41675a", 10)
        if n and p > 0:
            plaque(
                d,
                (503, y - 13, 503 + max(3, n * 123 * p), y + 13),
                ["#59d7c4", "#f4bd5c", "#f28d56", "#b4c982"][j],
                None,
                9,
                0,
            )
        letter(d, 956, y, round(n * p), 32, GOLD, "righteous")
    labelbar(
        d,
        "topanswers",
        {
            4: "Example room  •  Five ballots",
            5: "3 votes × 20 points = 60",
            6: "Top prediction bonus  +100    •    Total 160",
        }[c],
        w=805,
    )


def instrument(d, x, y, angle):
    # Hinged drawing compass, on top of (and separate from) the illustrated workbench.
    length = 164
    for sign in [-1, 1]:
        a = 0.31 * sign + angle
        end = (x + length * math.sin(a), y + length * math.cos(a))
        near = (x + 118 * math.sin(a), y + 118 * math.cos(a))
        d.line((x + 2, y + 3, *end), fill="#062a2d", width=16)
        d.line((x, y, *near), fill="#dfb876", width=12)
        d.line((*near, *end), fill="#b6d4c4", width=5)
    for radius, col in [(17, "#4c7168"), (13, "#e7c387"), (6, "#385f59")]:
        d.ellipse((x - radius, y - radius, x + radius, y + radius), fill=col)


def soclose(d, u, t, c):
    if c == 7:
        instrument(d, 373, 325, -0.12 + 0.09 * math.sin(t))
        title(d, "soclose", "So Close", x=375, y=184, size=76, width=550)
        labelbar(d, "soclose", "Most points wins", w=590)
        return
    plaque(d, (91, 114, 752, 539), "#06383b", "#639b91", 13, 2)
    for j in range(15):
        x = 112 + 44 * j
        d.line((x, 136, x, 517), fill="#19484a", width=1)
    for j in range(8):
        y = 151 + 49 * j
        d.line((110, y, 732, y), fill="#19484a", width=1)
    for x, y in [(106, 129), (737, 129), (106, 524), (737, 524)]:
        rivet(d, x, y, 4, "#a3bf9b")
    letter(d, 420, 163, "ELIZABETH TOWER", 32, JADE, "ibmplexmono")
    values = (85, 94, 105)
    left, right = 144, 682
    px = lambda value: left + (value - 80) / 30 * (right - left)
    d.rectangle((left, 303, right, 350), fill="#e1b866", outline="#815d33", width=2)
    for i in range(31):
        x = px(i + 80)
        d.line((x, 306, x, 331 if i % 5 == 0 else 317), fill="#493b29", width=2)
        if i % 5 == 0:
            letter(d, x, 371, i + 80, 18, CREAM, "ibmplexmono")
    for j, val in enumerate(values):
        x = px(val)
        yy = 250 - 8 * math.sin(u * math.pi)
        d.polygon(
            [(x - 7, yy + 24), (x + 7, yy + 24), (x, 301)],
            fill=("#efad7e", JADE, "#b9b4db")[j],
        )
        letter(d, x, yy, val, 29, CREAM, "ibmplexmono")
    vx = px(96)
    lift = (1 - ease(u * 2.2)) * 45 if c == 4 else 0
    d.line((vx, 343 + lift, vx, 400 + lift), fill=GOLD, width=3)
    letter(d, vx, 428 + lift, "96 m", 38, GOLD, "ibmplexmono")
    labelbar(
        d,
        "soclose",
        {
            4: "Actual height  •  96 metres",
            5: "94 m is closest  •  +100 points",
            6: "An exact 96 m would earn +200",
        }[c],
        w=790,
    )


def target(d, x, y, r, t):
    for j, col in enumerate(
        [
            "#232b11",
            "#b39c45",
            "#59632b",
            "#d4ba55",
            "#6c782e",
            "#f1cf5d",
            "#849543",
            "#e9c764",
            "#a18c36",
        ]
    ):
        rr = r * (1 - j * 0.109)
        d.ellipse(
            (x - rr, y - rr, x + rr, y + rr), fill=col, outline="#49491f", width=2
        )
    for j in range(60):
        a = j * math.tau / 60
        h = 0.93 if j % 5 == 0 else 0.963
        d.line(
            (
                x + h * r * math.cos(a),
                y + h * r * math.sin(a),
                x + 0.99 * r * math.cos(a),
                y + 0.99 * r * math.sin(a),
            ),
            fill="#e3c75c",
            width=2,
        )


def dart(d, x, y, angle, colour, scale=1):
    theta = math.radians(angle)

    def pts(coords):
        return [
            (
                x + scale * (a * math.cos(theta) - b * math.sin(theta)),
                y + scale * (a * math.sin(theta) + b * math.cos(theta)),
            )
            for a, b in coords
        ]

    for coords, tone in [
        ([(0, 0), (22, -5), (23, 4)], "#eae2bc"),
        ([(17, -5), (65, -7), (74, 0), (65, 7), (17, 5)], "#c49344"),
        ([(61, -3), (97, -3), (97, 3), (61, 3)], "#e4d39b"),
        ([(76, 0), (96, -18), (121, -25), (115, -6), (95, 3)], colour),
        ([(78, 0), (103, 4), (121, 19), (98, 18)], colour),
    ]:
        d.polygon(pts(coords), fill=tone, outline="#29371f", width=2)
    for a in range(24, 58, 6):
        d.line(pts([(a, -4), (a + 2, 4)]), fill="#654828", width=2)


def wayoff(d, u, t, c):
    is_title = c in (0, 7)
    xx = 646 if is_title else 688
    yy = 351
    r = 168 if is_title else 179
    target(d, xx, yy, r, t)
    if is_title:
        v = ease((u - 0.08) / 0.5)
        dart(d, xx + 420 * (1 - v), yy - 140 * (1 - v), -24, JADE, 1.32)
        title(d, "wayoff", "Way Off", y=116, size=80)
        labelbar(
            d,
            "wayoff",
            (
                "Stay closer than the furthest guess"
                if c == 0
                else "Last player standing wins"
            ),
            y=615,
            w=795,
        )
        return
    title(
        d,
        "wayoff",
        "The live TV board" if c == 2 else "A new round",
        y=109,
        size=50,
        width=945,
    )
    if c == 2:
        vals = [20, 24, 38]
        names = ["Jo", "Ivy", "Kai"]
        colors = [JADE, "#efb2bd", GOLD]
        for i, (name, val, col) in enumerate(zip(names, vals, colors)):
            y = 252 + i * 80
            display = round(val + (1 - ease(u)) * [3, -5, -7][i])
            plaque(d, (213, y - 27, 452, y + 30), "#34411b", "#a59848", 20)
            letter(d, 237, y, name, 26, CREAM, "titanone", anchor="lm")
            letter(d, 429, y, str(display) + " yd", 26, col, "titanone", anchor="rm")
            land = [(-22, -17), (20, 27), (119, 55)][i]
            tx = xx + land[0]
            ty = yy + land[1]
            dart(d, tx, ty, [-33, -23, -13][i], col, 0.70)
        labelbar(d, "wayoff", "Everyone’s guesses move on the TV", w=845)
    else:
        for j, (v, col) in enumerate([("Jo", JADE), ("Ivy", "#f1a9b7")]):
            x = 547 + j * 278
            a = 0.4 * j + 0.2 * t
            dart(d, x + 9 * math.sin(a), yy + 26 * j, -25, col, 0.82)
            letter(
                d,
                x - 10,
                yy - 54,
                v,
                35,
                CREAM,
                "titanone",
                stroke=2,
                ink=INK["wayoff"],
            )
        labelbar(d, "wayoff", "Two players face a fresh number question", w=850)


def planet(d, x, y, r, mars, t):
    c = "#ba6248" if mars else "#478e9c"
    rim = "#f2b479" if mars else "#8de1d7"
    d.ellipse((x - r, y - r, x + r, y + r), fill=c, outline=rim, width=3)
    if mars:
        for fx, fy, rx, ry in [
            (-0.38, -0.23, 0.21, 0.11),
            (0.26, 0.28, 0.22, 0.12),
            (0.17, -0.48, 0.11, 0.08),
            (-0.50, 0.18, 0.07, 0.06),
            (0.4, -0.13, 0.1, 0.06),
        ]:
            xx = x + fx * r
            yy = y + fy * r
            d.ellipse(
                (xx - rx * r, yy - ry * r, xx + rx * r, yy + ry * r),
                fill="#a64f3d",
                outline="#cd8460",
                width=2,
            )
        d.arc(
            (x - r + 6, y - r + 5, x + r - 6, y + r - 5),
            230,
            300,
            fill="#f2cd9a",
            width=4,
        )
    else:
        for coords in [
            [
                (-0.72, -0.41),
                (-0.40, -0.69),
                (-0.05, -0.69),
                (0.12, -0.48),
                (-0.09, -0.18),
                (-0.24, -0.22),
                (-0.35, 0.03),
                (-0.61, -0.08),
            ],
            [(-0.27, 0.03), (0.01, 0.10), (0.16, 0.31), (-0.11, 0.73), (-0.22, 0.47)],
            [
                (0.32, -0.40),
                (0.66, -0.43),
                (0.70, -0.06),
                (0.51, -0.14),
                (0.40, 0.15),
                (0.25, 0.05),
                (0.20, -0.19),
            ],
        ]:
            d.polygon([(x + a * r, y + b * r) for a, b in coords], fill="#9ebd82")
        d.arc(
            (x - r + 7, y - r + 8, x + r - 7, y + r - 8),
            51,
            117,
            fill="#d4e3c9",
            width=4,
        )
    d.arc(
        (x - r + 2, y - r + 2, x + r - 2, y + r - 2),
        307,
        95,
        fill="#5f5c53" if mars else "#2a666a",
        width=4,
    )


def scale(d, y, angle, t, reveal=False):
    x = 640
    center = y
    arm = 252
    ax = arm * math.cos(angle)
    ay = arm * math.sin(angle)
    # The central pivot is fixed. Both chains stay vertical while the beam rotates.
    for points, shade in [
        ([(572, 572), (708, 572), (737, 594), (543, 594)], "#967249"),
        ([(603, 559), (677, 559), (703, 574), (577, 574)], "#e0b575"),
        ([(630, center), (650, center), (664, 553), (618, 553)], "#b7864d"),
    ]:
        d.polygon(points, fill=shade, outline="#583e30", width=3)
    for x1, y1 in [(x - ax, center - ay), (x + ax, center + ay)]:
        d.line((x, center, x1, y1), fill="#573c31", width=16)
        d.line((x, center - 3, x1, y1 - 3), fill="#e6b36b", width=9)
    for j, (cx, cy) in enumerate([(x - ax, center - ay), (x + ax, center + ay)]):
        bottom = cy + 186
        for side in (-1, 1):
            tx = cx + side * 91
            d.line((cx, cy + 7, tx, bottom), fill="#7f604a", width=4)
            for n in range(1, 14):
                q = n / 14
                rx = cx + (tx - cx) * q
                ry = cy + 7 + (bottom - cy - 7) * q
                d.ellipse(
                    (rx - 1.5, ry - 3.3, rx + 1.5, ry + 3.3), outline="#f1c886", width=1
                )
        planet(d, cx, bottom - 63, 49, j == 1, t)
        d.chord(
            (cx - 94, bottom - 19, cx + 94, bottom + 27),
            0,
            180,
            fill="#ac7a46",
            outline="#efc382",
            width=3,
        )
        d.line((cx - 99, bottom, cx + 99, bottom), fill="#f2c483", width=5)
        letter(
            d,
            cx,
            bottom + 58,
            "Earth" if j == 0 else "Mars",
            30,
            CREAM,
            "sora",
            stroke=3,
            ink=INK["moreless"],
        )
        if reveal:
            letter(
                d,
                cx,
                bottom + 94,
                "24 h" if j == 0 else "24.7 h",
                32,
                JADE if j == 0 else GOLD,
                "sora",
                stroke=3,
                ink=INK["moreless"],
            )
    for rad, col in [(20, "#765239"), (16, "#f5ce8e"), (10, "#ad7e52"), (4, "#efd18e")]:
        d.ellipse((x - rad, center - rad, x + rad, center + rad), fill=col)


def elimination_reveal(d, u):
    # Three enamel counters stay on the board for an all-miss round. The
    # return stroke runs as Max explains why everybody gets another pick.
    rim, brass, enamel = "#c3935c", "#f0c585", "#192c43"
    title(d, "moreless", "Elimination", y=114)
    plaque(d, (175, 205, 1105, 520), enamel, rim, 28, 3)
    next_round = u >= .38
    finish = u >= .78
    heading = "At the round limit" if finish else "Everyone missed" if next_round else "A wrong or missed pick"
    letter(d, 640, 263, heading, 42, CREAM, "sora")
    for i, x in enumerate((424, 640, 856)):
        progress = ease((u - .36 - i * .035) / .20)
        y = 380 - 13 * math.sin(progress * math.pi)
        d.ellipse((x-47, y-42, x+47, y+52), fill="#0c192c")
        d.ellipse((x-47, y-47, x+47, y+47), fill="#20535c" if progress else "#3d4149", outline=brass, width=3)
        letter(d, x, y, str(i + 1), 40, CREAM, "sora")
        if 0 < progress < 1:
            d.arc((x-57,y-57,x+57,y+57), -90, -90+360*progress, fill=JADE, width=5)
    message = "Survivors share the win" if finish else "All stay for the next question" if next_round else "Usually ends your run"
    letter(d, 640, 470, message, 36, JADE if next_round else CREAM, "sora", width=835)


def moreless(d, u, t, c):
    if c == 6:
        elimination_reveal(d, u)
        return
    heading = {
        0: "More or Less",
        4: "The shorter day",
        7: "More or Less",
    }[c]
    title(d, "moreless", heading, y=106, size=66 if c in (0, 7) else 55, width=935)
    angle = (
        0.061 * math.sin(t * 1.7)
        if c < 4
        else 0.089 * ease(u * 2.1) if c == 4 else 0.089
    )
    scale(d, 235, angle, t, c in (4, 5))
    notes = {
        0: "Two choices  •  One comparison",
        4: "Earth’s solar day is shorter",
        7: "3, 5, 7 or 10 rounds",
    }
    labelbar(d, "moreless", notes[c], y=630, w=760)


DIRECTORS = {
    "rare": rare,
    "topanswers": topanswers,
    "soclose": soclose,
    "wayoff": wayoff,
    "moreless": moreless,
}


def travel(mode, shot, u, reverse=False, zoom=0.10):
    source = art(f"{mode}-shot-{shot}.webp")
    v = ease(1 - u if reverse else u)
    w, h = source.size
    cut = 1 / (1 + zoom * v)
    dx = w * (1 - cut) * (0.42 if shot == 1 else 0.59)
    dy = h * (1 - cut) * 0.42
    return source.resize(
        SIZE, Image.Resampling.BILINEAR, box=(dx, dy, dx + w * cut, dy + h * cut)
    )


@lru_cache(maxsize=32)
def cel(name, width, flip=False):
    im = art(f"{name}.webp")
    if flip:
        im = ImageOps.mirror(im)
    return im.resize(
        (width, round(width * im.height / im.width)), Image.Resampling.LANCZOS
    )


def paste(im, name, x, y, width, rotate=0, flip=False):
    sprite = cel(name, width, flip)
    if rotate:
        sprite = sprite.rotate(rotate, resample=Image.Resampling.BILINEAR, expand=True)
    im.paste(
        sprite, (round(x - sprite.width / 2), round(y - sprite.height / 2)), sprite
    )


def caption(d, mode, text, y=597, sub=None):
    # A compact physical nameplate leaves the illustrated action free of copy.
    w = min(
        1040,
        max(
            350,
            font(FACE[mode], 39).getlength(text) + 84,
            font("dmsans", 27).getlength(sub) + 92 if sub else 0,
        ),
    )
    left = (1280 - w) / 2
    plaque(d, (left, y - 34, left + w, y + (59 if sub else 38)), INK[mode], GOLD, 11, 2)
    letter(d, 640, y, text, 39, CREAM, FACE[mode], width=w - 48)
    if sub:
        letter(d, 640, y + 40, sub, 27, GOLD, width=w - 50)


def vault_action(im, u, t):
    d = ImageDraw.Draw(im)
    open_ = ease((u - 0.40) / 0.36)
    x = 640
    y = 365
    r = 126
    if open_ < 1:
        # The visible front of the circular door compresses as it swings on its hinge.
        right = x + r - 2 * r * open_
        left = x - r
        cx = (left + right) / 2
        rw = (right - left) / 2
        if rw > 1:
            d.ellipse(
                (left, y - r, right, y + r), fill="#674a2b", outline="#e0b773", width=4
            )
            d.ellipse(
                (cx - rw * 0.85, y - r * 0.85, cx + rw * 0.85, y + r * 0.85),
                fill="#423122",
                outline="#b48954",
                width=3,
            )
            for j in range(8):
                a = j * math.pi / 4 + open_ * 1.8
                d.line(
                    (cx, y, cx + rw * 0.66 * math.cos(a), y + r * 0.66 * math.sin(a)),
                    fill="#a77b45",
                    width=6,
                )
            d.ellipse(
                (cx - rw * 0.18, y - 20, cx + rw * 0.18, y + 20),
                fill="#1e2523",
                outline="#cea15c",
                width=3,
            )
    if u < 0.76:
        k = ease(u / 0.31)
        drift = ease((u - 0.40) / 0.32)
        paste(
            im,
            "vault-key",
            -150 + 650 * k - 610 * drift,
            423 - 59 * k + 180 * drift,
            294,
            rotate=-10 + 17 * k + 23 * drift,
        )


def space_or_lab(c, u, t):
    if c <= 2:
        im = travel("rare", 1, u, reverse=c == 2, zoom=0.13)
        d = ImageDraw.Draw(im)
        x, y, r = (
            905 - int(35 * ease(u)),
            237 + int(8 * math.sin(t * 0.4)),
            90 if c == 1 else 117,
        )
        paste(im, "rare-neptune", x, y, 2 * r, 2.5 * math.sin(u * math.pi))
        star(d, x + r * 0.8, y - r * 0.64, 5 + 7 * (1 + math.sin(t * 2)) / 2, CREAM)
        if c == 1:
            value = "Neptune"[: max(1, min(7, int(13 * u)))]
            caption(d, "rare", "Name a planet", sub="Private entry   " + value)
        else:
            caption(
                d,
                "rare",
                "Neptune",
                sub="One room entry    +" + str(round(200 * ease(u * 2))) + " points",
            )
        return im
    im = travel("rare", 2, u, reverse=c == 5)
    d = ImageDraw.Draw(im)
    # The gas tube carries a moving discharge inside its glass housing.
    scale_ = 1 + 0.10 * ease(1 - u if c == 5 else u)
    px = lambda x: (x - 1280 * 0.59) * scale_ + 1280 * 0.59
    py = lambda y: (y - 720 * 0.42) * scale_ + 720 * 0.42
    points = [
        (
            px(
                1163
                + 6 * math.sin(j * 0.49 + t * 3.3)
                + 3 * math.sin(j * 0.9 - t * 1.9)
            ),
            py(118 + j * 6),
        )
        for j in range(39)
    ]
    d.line(points, fill="#edacff", width=3)
    if c == 4:
        plaque(d, (76, 180, 594, 474), "#261f1c", "#b88e5b", 12)
        letter(d, 334, 232, "Argon", 62, JADE, "marcellussc")
        letter(d, 334, 296, "UK research panel", 31, CREAM, "marcellussc")
        for j in range(20):
            x = 135 + 44 * (j % 10)
            y = 360 + 43 * (j // 10)
            lit = j < 2 and u > (j + 1) * 0.11
            d.ellipse(
                (x - 13, y - 13, x + 13, y + 13),
                fill=JADE if lit else "#614d3d",
                outline="#f3cd89" if lit else "#91715a",
                width=2,
            )
        caption(d, "rare", "2 of 20 named Argon", sub="182 base points")
    else:
        for j, name in enumerate(["Maya", "Eli"]):
            x = 111 + (1 - ease(u * 2.8 - j * 0.22)) * -435
            y = 206 + j * 112
            plaque(d, (x, y, x + 450, y + 85), "#f0deb7", "#775539", 6)
            letter(d, x + 30, y + 40, name, 34, "#492c23", "marcellussc", anchor="lm")
            letter(
                d, x + 418, y + 42, "182 − 5", 38, "#553925", "marcellussc", anchor="rm"
            )
        caption(
            d,
            "rare",
            "Matching answers",
            sub=f"Each player earns {182-round(5*ease(u*2))} points",
        )
    return im


def popping(d, x, y, k):
    r = 7.8 * k
    for a, b in [
        (-0.65, -0.1),
        (0.02, -0.58),
        (0.68, -0.05),
        (0.46, 0.53),
        (-0.45, 0.55),
    ]:
        d.ellipse(
            (
                x + r * (a - 0.69),
                y + r * (b - 0.6),
                x + r * (a + 0.69),
                y + r * (b + 0.6),
            ),
            fill="#ffe7a6",
            outline="#d29c50",
            width=1,
        )
    d.ellipse((x - r * 0.24, y - r * 0.13, x + r * 0.25, y + r * 0.3), fill="#c08843")


def concession(c, u, t):
    im = travel("topanswers", 1 if c in (1, 7) else 2, u, reverse=c in (3, 7))
    d = ImageDraw.Draw(im)
    if c in (1, 7):
        # Staggered ballistic arcs from the mouth of the popcorn machine.
        for j in range(18):
            p = (t * 0.56 + j * 0.137) % 1
            vx = math.sin(j * 4.81) * 180
            xx = 660 + vx * p
            yy = 420 - 240 * (4 * p * (1 - p)) + 24 * math.sin(j) * p
            if 0.07 < p < 0.94:
                popping(d, xx, yy, 0.51 + (j % 4) * 0.17)
        caption(
            d,
            "topanswers",
            "Which snack goes first?" if c == 1 else "Most points wins",
            sub=(
                "Popcorn  ·  Crisps  ·  Chocolate  ·  Biscuits"
                if c == 1
                else "Know your friends"
            ),
        )
    else:
        px = 1550 - 490 * ease(u * 2.2) + 490 * ease((u - 0.65) / 0.35)
        py = 486 + 65 * ease(u * 2.2) - 60 * ease((u - 0.65) / 0.35)
        paste(im, "ballot-hand", px, py, 568, -5 + 9 * ease(u))
        plaque(d, (84, 124, 591, 255), "#47231a", "#e5a464", 18, 3)
        letter(
            d,
            338,
            166,
            "A secret ballot" if c == 2 else "Predict the room",
            40,
            CREAM,
            "righteous",
        )
        letter(
            d,
            338,
            219,
            (
                "Your favourite stays private"
                if c == 2
                else "This player predicts Popcorn"
            ),
            28,
            GOLD,
        )
    return im


def london(c, u, t):
    im = travel("soclose", 1 if c in (0, 1) else 2, u, reverse=c in (1, 3), zoom=0.11)
    d = ImageDraw.Draw(im)
    if c in (0, 1):
        if c == 0:
            title(d, "soclose", "So Close", x=650, y=129, size=78)
        else:
            # A brass dimension line runs up the elevation. No height is disclosed yet.
            x = 978
            top = 484 - 335 * ease(u * 1.55)
            d.line((x, 484, x, top), fill="#f8ca76", width=4)
            for yy in (top, 484):
                d.line((x - 11, yy, x + 11, yy), fill="#fff0c7", width=3)
            letter(
                d,
                x + 38,
                (top + 484) / 2,
                "?",
                35,
                GOLD,
                "ibmplexmono",
                stroke=2,
                ink=INK["soclose"],
            )
        caption(
            d,
            "soclose",
            "How tall is Elizabeth Tower?",
            sub="Estimate to the nearest metre",
        )
    else:
        panel = (149, 169, 592, 463)
        plaque(d, panel, "#103d40", "#d0aa67", 10, 3)
        letter(d, 370, 214, "METRES", 30, JADE, "ibmplexmono")
        value = round(83 + 11 * ease(u * 1.7)) if c == 2 else 94
        for i in (-1, 0, 1):
            yy = 324 + i * 65
            letter(
                d,
                345,
                yy,
                value + i,
                53 if i == 0 else 29,
                GOLD if i == 0 else "#9ab5a8",
                "ibmplexmono",
            )
        d.line((266, 284, 454, 284), fill=JADE, width=2)
        d.line((266, 363, 454, 363), fill=JADE, width=2)
        letter(d, 478, 324, "m", 38, CREAM, "ibmplexmono")
        handx = 1004 + 31 * math.sin(2.7 * u)
        handy = 331 - 22 * math.sin(math.pi * u)
        paste(im, "drafting-hand", handx, handy, 785, -5 * ease(u))
        caption(
            d,
            "soclose",
            "Scroll to your estimate" if c == 2 else "94 metres locked in",
            sub="Check the unit" if c == 2 else "Look at the TV",
        )
    return im


def midway(c, u, t):
    im = travel("wayoff", 1 if c in (1, 3) else 2, u, reverse=c == 6, zoom=0.12)
    d = ImageDraw.Draw(im)
    if c in (1, 3):
        k = ease((u - 0.38) / 0.39)
        x = 1005 + 533 * k
        y = 223 - 43 * math.sin(math.pi * k)
        paste(im, "arcade-dart", x, y, 209, -4 + 6 * k, True)
        caption(
            d,
            "wayoff",
            "How long is a cricket pitch?" if c == 1 else "Time to lock in",
            sub="Estimate in yards" if c == 1 else "A missing guess goes out",
        )
    else:
        k = ease((u - 0.08) / 0.38)
        paste(
            im,
            "arcade-dart",
            1304 - (882 if c == 4 else 856) * k,
            198 + (116 if c == 4 else 224) * k - 34 * math.sin(math.pi * k),
            282,
            5 + 4 * k,
        )
        if c == 4:
            plaque(d, (773, 197, 1111, 367), "#37431e", "#dfc565", 18)
            letter(d, 942, 246, "ACTUAL LENGTH", 25, CREAM, "dmsans")
            letter(d, 942, 315, "22 yd", 60, GOLD, "titanone")
            caption(d, "wayoff", "38 yards is furthest", sub="Kai is out")
        else:
            caption(d, "wayoff", "Jo wins", sub="Last player standing")
    return im


def daybreak(c, u, t):
    shot = 2 if c == 2 else 1
    im = travel("moreless", shot, u, reverse=c == 5, zoom=0.07)
    d = ImageDraw.Draw(im)
    mars = shot == 2
    # A separate sun cel clears the horizon. Its size is illustrative rather than
    # a comparison of the planets. Only the measured hours are used for scoring.
    x = int((922 if mars else 873) + 80 * ease(u))
    y = int((272 if mars else 299) - 108 * ease(u))
    r = 36 if mars else 43
    for rr, col in [
        (r + 4, "#d59a6e" if mars else "#e5b579"),
        (r, "#eab98c" if mars else "#ffdda0"),
        (r - 4, "#f7d7bc" if mars else "#ffecc4"),
    ]:
        d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=col)
    if mars:
        # Fine dust crosses the lit canyon. Keep particles off the instructional plate.
        for j in range(14):
            xx = 55 + (j * 91 + t * (12 + j % 3 * 3)) % 1170
            yy = 481 + 8 * math.sin(j + u * 2) + j % 4 * 11
            d.line((xx, yy, xx + 5 + j % 6, yy - 1), fill="#c98f6a", width=1)
    else:
        for j in range(13):
            xx = 747 + (j * 107) % 485
            yy = 526 + ((j * 43) % 113)
            width = 2 + 8 * (0.5 + 0.5 * math.sin(t * 2.4 + j))
            d.line((xx, yy, xx + width, yy), fill="#bcaa92", width=1)
    if c == 1:
        caption(d, "moreless", "Earth or Mars?", sub="Which has the shorter solar day?")
    elif c == 2:
        caption(d, "moreless", "Watch the wording", sub="Shorter day or longer day?")
    else:
        caption(d, "moreless", "Earth  •  24 hours", sub="Correct choice   +100 points")
    return im


def private_compare(u, t):
    im = travel("moreless", 1, u, zoom=0.06)
    other = travel("moreless", 2, u, reverse=True, zoom=0.06)
    # A split-screen match cut keeps both horizons on screen while the private
    # controller enters the foreground. Labels and the lock survive the tap.
    split = 650 + round(28 * math.sin(u * math.pi))
    im.paste(other.crop((split, 0, 1280, 720)), (split, 0))
    d = ImageDraw.Draw(im)
    d.line((split, 0, split, 720), fill="#e3b473", width=3)
    yy = 136 + round(535 * (1 - ease(u * 2.9)))
    xx = 640
    plaque(d, (xx - 139, yy, xx + 139, yy + 430), "#181b31", "#e7bd82", 34, 4)
    plaque(d, (xx - 123, yy + 17, xx + 123, yy + 412), "#24243d", "#51536b", 22, 2)
    d.rounded_rectangle((xx - 25, yy + 24, xx + 25, yy + 31), 4, fill="#e2c9a3")
    letter(d, xx, yy + 78, "Shorter day?", 32, CREAM, "sora")
    locked = u > 0.57
    for j, name in enumerate(("Earth", "Mars")):
        y = yy + 125 + j * 92
        chosen = locked and j == 0
        plaque(
            d,
            (xx - 98, y, xx + 98, y + 70),
            "#285757" if chosen else "#38334a",
            JADE if chosen else "#af936f",
            15,
            3,
        )
        letter(d, xx, y + 35, name, 32, JADE if chosen else CREAM, "sora")
    letter(
        d,
        xx,
        yy + 354,
        "Locked in" if locked else "Choose one",
        26,
        JADE if locked else CREAM,
    )
    return im


def render(mode, cue, u, seconds):
    """Return a full-resolution animation cel for a line of host dialogue."""
    u = clamp(u)
    if mode == "rare" and cue in (1, 2, 4, 5):
        return space_or_lab(cue, u, seconds)
    if mode == "topanswers" and cue in (1, 2, 3, 7):
        return concession(cue, u, seconds)
    if mode == "soclose" and cue in (0, 1, 2, 3):
        return london(cue, u, seconds)
    if mode == "wayoff" and cue in (1, 3, 4, 6):
        return midway(cue, u, seconds)
    if mode == "moreless" and cue == 3:
        return private_compare(u, seconds)
    if mode == "moreless" and cue in (1, 2, 5):
        return daybreak(cue, u, seconds)
    im = backdrop(mode, u)
    d = ImageDraw.Draw(im)
    DIRECTORS[mode](d, u, seconds, cue)
    if mode == "rare" and cue == 0:
        vault_action(im, u, seconds)
    return im
