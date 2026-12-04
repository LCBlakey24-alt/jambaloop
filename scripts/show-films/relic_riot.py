"""The Moonmoss Arena. Nine illustrated cels timed to its recorded Max/Poppy guide.

The scenery, original Bramble cover and four actors come from the playable game.
The card plates and casting poses are the same SVGs as the real phone and TV.
A cut-out foreground, lantern spores and moving cards are composited independently.
"""

from functools import lru_cache
from io import BytesIO
from math import cos, pi, sin
from subprocess import check_output
from tempfile import NamedTemporaryFile
from xml.etree import ElementTree as ET

from PIL import Image, ImageDraw, ImageOps

from filmkit import ROOT, SIZE, camera, ease, fit_text

PUB = ROOT / "public"
INK, PLUM, PAPER = "#201c2b", "#32283e", "#fff4d8"
GOLD, MINT, ROSE, LILAC = "#edc778", "#90d0ab", "#f3a18e", "#cfaff2"
DISPLAY, BODY = "grandstander", "outfit"
HEROES = {
    "lantern": "Luma Reed",
    "brass": "Bramble-8",
    "cloud": "Nimbus Nell",
    "spore": "Mox Cap",
}
HERO_COLOURS = {
    "lantern": "#a5c8a3",
    "brass": "#edc778",
    "cloud": "#adcffa",
    "spore": "#ecadd4",
}
# The labels, attack, shield, heal and Chain values match relic-riot-game.js.
CARDS = {
    "rattle": ("Relic Rattle", ROSE, "Deal 3 damage"),
    "ward": ("Pocket Ward", "#a2dbc8", "Gain 2 shield"),
    "mend": ("Campfire Snack", "#c6e8a5", "Recover 2 health"),
    "jab": ("Quick Jab", ROSE, "1 damage · Chain"),
    "idea": ("Bright Idea", "#d6bcff", "Draw 1 · Chain"),
}


SIGNATURES = {
    "lantern": "Lantern Lunge",
    "brass": "Hedge Hammer",
    "cloud": "Cloud Cushion",
    "spore": "Parcel Pounce",
}


def go(u, a, b):
    return ease((u - a) / (b - a))


def text(
    d, x, y, words, size, width, colour=PAPER, face=DISPLAY, anchor="lm", stroke=0
):
    fit_text(
        d,
        (round(x), round(y)),
        words,
        face,
        size,
        width,
        colour,
        anchor,
        stroke_width=stroke,
        stroke_fill=INK,
    )


def star(d, x, y, r, fill):
    d.polygon(
        [
            (x, y - r),
            (x + r * 0.23, y - r * 0.23),
            (x + r, y),
            (x + r * 0.23, y + r * 0.23),
            (x, y + r),
            (x - r * 0.23, y + r * 0.23),
            (x - r, y),
            (x - r * 0.23, y - r * 0.23),
        ],
        fill=fill,
    )


def plate(d, box, fill=PLUM, edge=GOLD):
    x, y, r, b = box
    d.rounded_rectangle((x + 2, y + 5, r + 2, b + 5), radius=19, fill=INK)
    d.rounded_rectangle(box, radius=19, fill=fill, outline=edge, width=3)
    d.rounded_rectangle(
        (x + 6, y + 6, r - 6, b - 6), radius=14, outline="#797062", width=1
    )


def label(im, cx, cy, name, width, colour=GOLD, size=26):
    d = ImageDraw.Draw(im)
    plate(d, (cx - width / 2, cy - 23, cx + width / 2, cy + 23))
    text(d, cx, cy, name, size, width - 24, colour, anchor="mm")


def heading(im, u, kicker, lines, detail="", colour=GOLD, size=70):
    d = ImageDraw.Draw(im)
    dx = 48 * (1 - go(u, 0, 0.19))
    x = 73 - dx
    d.line((x, 166, x + 45, 166), fill=colour, width=3)
    star(d, x + 51, 166, 6, colour)
    text(d, x + 70, 166, kicker, 23, 402, colour, BODY)
    top = 269 if len(lines) < 3 else 245
    for i, line in enumerate(lines):
        text(
            d,
            x,
            top + i * size * 1.03,
            line,
            size,
            492,
            colour if i == 0 else PAPER,
            stroke=1,
        )
    if detail:
        text(d, x, top + len(lines) * size * 1.03 + 15, detail, 25, 494, PAPER, BODY)


@lru_cache(maxsize=2)
def set_plate():
    with Image.open(PUB / "live-art/relicriot-set.webp") as arena:
        im = arena.convert("RGB")
    # Keep the real arena's ellipse and striped woodland behind the puppet stage.
    return im


@lru_cache(maxsize=1)
def lighting():
    # Lower the left wall just enough for the dialogue's short display lettering.
    mask = Image.new("RGBA", (256, 1))
    mask.putdata(
        [(24, 19, 34, round(188 * (1 - ease((i - 61) / 112)))) for i in range(256)]
    )
    return mask.resize(SIZE)


@lru_cache(maxsize=1)
def foreground():
    im = Image.new("RGBA", SIZE)
    d = ImageDraw.Draw(im)
    # Fern fronds with paired leaflets grow around the proscenium.
    for mirror in (False, True):
        for stem in range(6):
            x = (44 + stem * 26) if not mirror else 1236 - stem * 26
            direction = (1 if stem % 2 else -1) * (-1 if mirror else 1)
            h = 100 + (stem * 43) % 93
            for n in range(9):
                f = n / 9
                xx = x + direction * 70 * f * f
                yy = 717 - h * f
                tone = ["#354c45", "#4b6556", "#637761"][stem % 3]
                d.line(
                    (
                        xx,
                        yy,
                        x + direction * 70 * ((n + 1) / 9) ** 2,
                        717 - h * (n + 1) / 9,
                    ),
                    fill=tone,
                    width=3,
                )
                for sign in (-1, 1):
                    span = (1 - f) * 24 + 4
                    d.polygon(
                        [
                            (xx, yy),
                            (xx + sign * span, yy - 13),
                            (xx + sign * span * 0.53, yy - 2),
                        ],
                        fill=tone,
                    )
            capx = x + direction * 33
            d.line((capx, 717, capx - 2, 681), fill="#b29f78", width=4)
            d.pieslice((capx - 18, 669, capx + 15, 692), 180, 360, fill="#98685e")
            d.ellipse((capx - 1, 672, capx + 4, 675), fill="#ebcd9e")
    # Dusky hanging leaves and spotted mushroom caps mirror the show's leaf crest.
    for side in (1, -1):

        def px(x):
            return x if side == 1 else 1280 - x

        for k in range(3):
            bx = 17 + k * 49
            d.line(
                [(px(0), -9), (px(bx), 9 + k * 2), (px(bx + 31), 40 + k * 3)],
                fill="#35413b",
                width=5,
            )
            for n in range(3):
                xx = bx + n * 10
                yy = 13 + n * 8
                d.polygon(
                    [
                        (px(xx), yy),
                        (px(xx + 8), yy + 3),
                        (px(xx + 15), yy + 19),
                        (px(xx + 3), yy + 13),
                    ],
                    fill=["#52604d", "#435447", "#6d705c"][k],
                )
        for x, y, rad in [(34, 656, 23), (72, 680, 15), (109, 659, 12), (168, 692, 15)]:
            centre = px(x)
            d.rounded_rectangle(
                (centre - 3, y + 2, centre + 3, y + 29), radius=3, fill="#ac9679"
            )
            d.pieslice(
                (centre - rad, y - rad * 0.58, centre + rad, y + rad * 0.72),
                180,
                360,
                fill="#b5766f",
            )
            for xx, yy in [(-0.40, -0.12), (0.13, -0.32), (0.48, -0.08)]:
                cx = centre + rad * xx
                cy = y + rad * yy
                d.ellipse((cx - 2, cy - 1, cx + 2, cy + 2), fill="#f3d8a8")
    return im


def backdrop(cue, u, s):
    pic = camera(set_plate(), u, 0.035, (12 if cue % 2 else -12, 0))
    pic.paste(lighting(), mask=lighting().getchannel("A"))
    d = ImageDraw.Draw(pic)
    for i in range(24):
        x = 28 + (i * 127 + round(9 * sin(s * 0.49 + i))) % 1222
        y = 69 + (i * 113 + round(15 * cos(s * 0.52 + i * 2))) % 482
        if i % 5 == 0:
            star(d, x, y, 3 + sin(s + i), "#b6ab76")
        else:
            d.ellipse((x, y, x + 2, y + 2), fill="#91886d")
    return pic


def raster_svg(path, width, height):
    png = check_output([
        "ffmpeg", "-v", "error", "-nostdin", "-width", str(width), "-height", str(height),
        "-i", str(path), "-frames:v", "1", "-threads", "1",
        "-f", "image2pipe", "-c:v", "png", "pipe:1",
    ])
    with Image.open(BytesIO(png)) as src:
        return src.convert("RGBA")


@lru_cache(maxsize=8)
def actor(hero, casting=False):
    # Draw the stage puppet without the circular portrait mount or floor shadow.
    ET.register_namespace("", "http://www.w3.org/2000/svg")
    portrait = f"hero-poses/{hero}-cast.svg" if casting else f"{hero}.svg"
    svg = ET.parse(PUB / "card-table" / portrait).getroot()
    for el in list(svg):
        if el.get("r") == "77" or (el.tag.endswith("ellipse") and el.get("cy") == "143"):
            svg.remove(el)
    with NamedTemporaryFile(suffix=".svg") as source:
        source.write(ET.tostring(svg))
        source.flush()
        rgba = raster_svg(source.name, 640, 640)
    return rgba.crop(rgba.getchannel("A").getbbox())


@lru_cache(maxsize=80)
def sized_actor(hero, height, casting=False):
    a = actor(hero, casting)
    return a.resize(
        (round(a.width * height / a.height), height), Image.Resampling.LANCZOS
    )


def puppet(im, hero, x, ground, height, s, offset=0, tilt=0, casting=False):
    cel = sized_actor(hero, height, casting)
    hop = round(offset + 2.5 * sin(2.2 * s + height * 0.09))
    top = ground - height - hop
    d = ImageDraw.Draw(im)
    d.ellipse(
        (x - cel.width * 0.38, ground - 7, x + cel.width * 0.38, ground + 8),
        fill="#292733",
    )
    if tilt:
        cel = cel.rotate(tilt, Image.Resampling.BICUBIC, expand=True)
        top = ground - cel.height - hop
    im.paste(cel, (round(x - cel.width / 2), round(top)), cel)


def emblem(d, kind, cx, cy, radius, colour):
    # The same silhouettes as the public card faces, drawn as flat ink.
    x, y, r = cx, cy, radius

    def points(p):
        return [(x + a * r, y + b * r) for a, b in p]

    if kind == "shield":
        d.polygon(
            points(
                [
                    (0, -1),
                    (0.82, -0.61),
                    (0.69, 0.31),
                    (0.4, 0.67),
                    (0, 0.97),
                    (-0.4, 0.67),
                    (-0.69, 0.31),
                    (-0.82, -0.61),
                ]
            ),
            fill=colour,
        )
        d.line(
            points([(0, -0.68), (0, 0.56)]), fill=INK, width=max(2, round(r * 0.083))
        )
    elif kind == "heart":
        d.ellipse((x - 0.9 * r, y - 0.7 * r, x + 0.1 * r, y + 0.26 * r), fill=colour)
        d.ellipse((x - 0.1 * r, y - 0.7 * r, x + 0.9 * r, y + 0.26 * r), fill=colour)
        d.polygon(points([(-0.84, -0.03), (0, 0.94), (0.84, -0.03)]), fill=colour)
    else:
        star(d, x, y, r, colour)


@lru_cache(maxsize=12)
def move_art(kind, width):
    # Preserve the authored 4:3 composition, including the move's follow-through.
    plate = raster_svg(PUB / "card-table/relic-moves" / f"{kind}.svg", 640, 480)
    return plate.resize((width, width * 3 // 4), Image.Resampling.LANCZOS)


@lru_cache(maxsize=4)
def signature_print(hero):
    proof = Image.new("RGBA", (236, 208))
    draw = ImageDraw.Draw(proof)
    colour = HERO_COLOURS[hero]
    draw.rounded_rectangle((1, 1, 234, 205), radius=13, fill=INK, outline=colour, width=3)
    proof.paste(move_art(hero, 216), (10, 9))
    text(draw, 118, 186, SIGNATURES[hero], 24, 214, PAPER, anchor="mm")
    return proof


@lru_cache(maxsize=40)
def card_face(kind, height):
    base = Image.new("RGBA", (228, 316))
    d = ImageDraw.Draw(base)
    col = CARDS[kind][1] if kind else GOLD
    d.rounded_rectangle(
        (4, 4, 223, 310), radius=22, fill=INK, outline="#ad996e", width=4
    )
    d.rounded_rectangle((10, 10, 217, 304), radius=17, fill=PLUM, outline=col, width=3)
    d.rounded_rectangle((17, 17, 210, 297), radius=13, outline="#63536a", width=2)
    for x, y in [(31, 33), (197, 277)]:
        star(d, x, y, 8, col)
    if kind:
        name, colour, effect = CARDS[kind]
        d.rectangle((16, 44, 211, 191), outline=col, width=2)
        base.paste(move_art(kind, 192), (18, 46))
        text(d, 114, 218, name, 30, 190, PAPER, anchor="mm")
        d.line((44, 241, 184, 241), fill=colour, width=2)
        text(d, 114, 263, effect, 19, 180, colour, BODY, "mm")
    else:
        star(d, 114, 153, 70, col)
        d.ellipse((103, 142, 125, 164), fill=PLUM)
    return base.resize((round(height * 228 / 316), height), Image.Resampling.LANCZOS)


def card(im, kind, x, y, h, angle=0):
    sheet = card_face(kind, h)
    if abs(angle) > 0.2:
        sheet = sheet.rotate(angle, Image.Resampling.BICUBIC, expand=True)
    im.paste(sheet, (round(x - sheet.width / 2), round(y - sheet.height / 2)), sheet)


@lru_cache(maxsize=1)
def cover():
    with Image.open(PUB / "covers/relicriot.webp") as src:
        # The original cover's lower section is deliberately empty for tile lettering.
        pic = ImageOps.fit(
            src.convert("RGB").crop((42, 4, 758, 558)),
            (578, 454),
            method=Image.Resampling.LANCZOS,
        )
    mask = Image.new("L", pic.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 577, 453), radius=45, fill=255)
    pic.putalpha(mask)
    return pic


def opening(im, u, s):
    d = ImageDraw.Draw(im)
    x = 641 + round(49 * (1 - go(u, 0, 0.34)))
    y = 111 + round(3 * sin(s * 1.2))
    plate(d, (x - 7, y - 7, x + 585, y + 461))
    pic = cover()
    im.paste(pic, (x, y), pic)
    for j in range(10):
        a = 2 * pi * j / 10 + 0.14 * s
        star(
            d,
            x + 291 + 228 * cos(a),
            y + 181 + 145 * sin(a),
            3.5 + 2 * sin(s + j),
            "#f6e1a4",
        )
    heading(
        im,
        u,
        "THE MOONMOSS ARENA",
        ["Relic", "Riot"],
        "A card battle for 2–4 players",
        size=118,
    )


def masthead(im, kicker, title, colour=GOLD):
    d = ImageDraw.Draw(im)
    star(d, 85, 80, 8, colour)
    text(d, 109, 80, kicker, 23, 720, colour, BODY)
    text(d, 68, 155, title, 64, 1130, PAPER, stroke=1)


def cast(im, u, s):
    masthead(im, "THE CONTESTANTS", "Your own hero and private hand.")
    for i, h in enumerate(HEROES):
        arrive = go(u, 0.02 + i * 0.045, 0.30 + i * 0.045)
        x = 219 + i * 278 + 52 * (1 - arrive)
        turn = go(u, .36 + i * .04, .58 + i * .04)
        if turn == 0:
            puppet(im, h, x, 429, 196, s + i, 28 * sin(pi * arrive))
        else:
            # Turn each portrait into a card-catalogue proof on its own peg.
            face = sized_actor(h, 196) if turn < .5 else signature_print(h)
            width = max(1, round(face.width * abs(cos(pi * turn))))
            if width != face.width:
                face = face.resize((width, face.height), Image.Resampling.BICUBIC)
            im.paste(face, (round(x - width / 2), 429 - face.height), face)
        label(im, x, 467, HEROES[h], 216, HERO_COLOURS[h], 26)
    d = ImageDraw.Draw(im)
    for i in range(3):
        card(im, None, 390 + i * 30, 552, 61, 12 - i * 12)
    text(
        d,
        500,
        552,
        "12 starting health   ·   Keep your cards on your phone",
        28,
        700,
        PAPER,
        BODY,
    )


def rivals(im, u, s):
    heading(
        im,
        u,
        "THE DUEL",
        ["A shuffled", "starting order."],
        "Second seat begins with one shield.",
        size=65,
    )
    shift = 65 * (1 - go(u, 0, 0.40))
    for i, (h, x) in enumerate([("lantern", 744), ("brass", 1040)]):
        puppet(im, h, x + (-1 if i else 1) * shift, 441, 266, s + i)
        label(
            im,
            x,
            480,
            ("1  ·  " if not i else "2  ·  ") + HEROES[h],
            245,
            HERO_COLOURS[h],
            25,
        )
    if u > 0.35:
        d = ImageDraw.Draw(im)
        emblem(d, "shield", 1041, 541, 22, GOLD)
        text(d, 1075, 542, "1", 35, 55, GOLD)


def turn(im, u, s):
    masthead(im, "A TURN IN THE ARENA", "Draw. Choose a rival. Play.")
    d = ImageDraw.Draw(im)
    plate(d, (104, 228, 535, 539), fill="#242335", edge=MINT)
    text(d, 134, 266, "YOUR PRIVATE HAND", 22, 267, MINT, BODY)
    for i in range(3):
        travel = go(u, 0.03, 0.24) if i == 2 else 1
        card(
            im,
            None,
            193 + i * 84 - 102 * (1 - travel),
            364 - 48 * (1 - travel),
            141,
            10 - i * 10,
        )
    press = go(u, 0.47, 0.64)
    plate(d, (169, 457, 469, 513), fill="#465b48" if press > 0.7 else PLUM, edge=MINT)
    text(d, 319, 483, "Play Relic Rattle", 25, 264, PAPER, anchor="mm")
    puppet(im, "brass", 1043, 468, 239, s, 14 * sin(pi * go(u, 0.67, 0.82)))
    label(im, 1045, 510, "Bramble-8", 196, GOLD)
    target = go(u, 0.27, 0.44)
    if target:
        d.arc((920, 216, 1160, 459), -70, -70 + round(332 * target), fill=GOLD, width=4)
    lift = go(u, 0.24, 0.42)
    deal = go(u, 0.50, 0.73)
    if lift:
        card(
            im,
            "rattle",
            397 + 340 * deal,
            365 - 48 * lift - 50 * sin(pi * deal),
            190,
            10 * (1 - deal),
        )
    if 0.64 < u < 0.84:
        hit = go(u, 0.64, 0.84)
        for k in range(8):
            a = pi * k / 4
            rr = 32 + 65 * hit
            star(d, 975 + rr * cos(a), 340 + rr * sin(a), (1 - hit) * 9, MINT)


def resources(im, u, s):
    heading(
        im,
        u,
        "DEFENCE & RECOVERY",
        ["Shield first.", "Then health."],
        "Up to 5 shield  ·  Up to 12 health",
        size=66,
    )
    for i, k in enumerate(["ward", "mend"]):
        slide = 64 * (1 - go(u, 0.02 + i * 0.16, 0.32 + i * 0.16))
        card(im, k, 741 + i * 264, 348 + slide, 284, 4 if i == 0 else -4)
    d = ImageDraw.Draw(im)
    for i, (symbol, word, c) in enumerate(
        [("shield", "+2 shield", MINT), ("heart", "+2 health", "#c6e8a5")]
    ):
        x = 679 + i * 267
        emblem(d, symbol, x, 530, 18, c)
        text(d, x + 29, 530, word, 27, 160, c, BODY)


def chain(im, u, s):
    masthead(im, "A CHAIN TURN", "Up to three cards in one turn.")
    for i, k in enumerate(["jab", "idea", "rattle"]):
        show = go(u, i * 0.20, 0.25 + i * 0.20)
        if not show:
            continue
        x = 279 + i * 357
        card(
            im,
            k,
            x - 86 * (1 - show),
            362 - 35 * sin(pi * show),
            251,
            (-11 + i * 5) * (1 - show),
        )
        label(im, x, 521, "Play " + str(i + 1), 136, CARDS[k][1], 25)
        if i > 0:
            d = ImageDraw.Draw(im)
            end = x - 114
            start = end - 114 * show
            d.line((start, 365, end, 365), fill=GOLD, width=4)
            d.polygon([(end, 365), (end - 12, 356), (end - 12, 374)], fill=GOLD)
    if u > 0.48:
        text(
            ImageDraw.Draw(im),
            640,
            584,
            "You may end a Chain after the first play.",
            26,
            910,
            PAPER,
            BODY,
            "mm",
        )


def opening_guard(im, u, s):
    heading(
        im,
        u,
        "OPENING LAP",
        ["Two health", "at risk."],
        "Per rival, per turn on the first lap.",
        size=72,
    )
    t = go(u, 0.22, 0.54)
    puppet(im, "lantern", 738 + 55 * sin(pi * t), 458, 220, s, casting=.22 < u < .62)
    hit = go(u, 0.49, 0.64)
    puppet(im, "spore", 1046 + 18 * sin(pi * hit), 458, 215, s + 1, 22 * sin(pi * hit))
    d = ImageDraw.Draw(im)
    if 0.22 < u < 0.54:
        star(d, 817 + 158 * t, 335 - 46 * sin(pi * t), 15 + 13 * sin(pi * t), GOLD)
    label(
        im,
        1048,
        510,
        "12 health" if u < 0.52 else "10 health",
        192,
        MINT if u < 0.52 else ROSE,
        27,
    )
    text(d, 747, 507, "Luma Reed", 26, 174, MINT, anchor="mm")


def storm(im, u, s):
    heading(
        im,
        u,
        "THE GATHERING STORM",
        ["Lap nine.", "Everyone hit."],
        "1 damage now. One more each lap.",
        colour=LILAC,
        size=65,
    )
    d = ImageDraw.Draw(im)
    # Layer the rolling rain clouds behind the actors and their nameplates.
    for i in range(7):
        x = 588 + i * 90 + 20 * sin(s * 0.43 + i)
        y = 133 + 8 * sin(i * 1.9 + s * 0.57)
        d.ellipse((x - 64, y - 21, x + 84, y + 30), fill="#514b62")
        d.ellipse((x - 53, y - 31, x + 69, y + 19), fill="#665d73")
    for i in range(42):
        x = 553 + (i * 67 + int(73 * s)) % 660
        y = 158 + (i * 97 + int(148 * s)) % 254
        d.line((x, y, x - 11, y + 18), fill="#9c90ad", width=2)
    for i, h in enumerate(["brass", "cloud"]):
        x = 749 + i * 283
        puppet(im, h, x, 457, 219, s + i, 15 * sin(pi * go(u, 0.46, 0.65)))
        text(d, x, 498, HEROES[h], 28, 209, HERO_COLOURS[h], anchor="mm")
    for j in range(3):
        ring = go(u, 0.26 + j * 0.10, 0.63 + j * 0.10)
        if 0 < ring < 1:
            d.arc(
                (665 - 70 * ring, 290 - 73 * ring, 1120 + 70 * ring, 498 + 56 * ring),
                14,
                164,
                fill=LILAC,
                width=4,
            )
    if u > 0.57:
        label(im, 893, 551, "Shield cannot block the storm", 430, LILAC, 25)


def finish(im, u, s):
    d = ImageDraw.Draw(im)
    finale = go(u, 0.37, 0.58)
    heading(
        im,
        u,
        "THE FINAL RESULT",
        ["Last hero", "standing wins."],
        "A final storm tie shares first place.",
        size=68,
    )
    first = 898 - 149 * finale
    puppet(im, "brass", first, 453, 232, s, 6 * sin(2 * s))
    label(im, first, 484, "Bramble-8", 197, HERO_COLOURS["brass"])
    text(d, first, 535, "1st", 37, 105, GOLD, anchor="mm")
    if finale:
        x = 1320 - 277 * finale
        puppet(im, "cloud", x, 453, 232, s + 1, 6 * sin(2 * s + 1))
        label(im, x, 484, "Nimbus Nell", 198, HERO_COLOURS["cloud"])
        text(d, x, 535, "1st", 37, 105, GOLD, anchor="mm")
    for k in range(19):
        x = 627 + (k * 131) % 550 + 12 * sin(s + k)
        y = 97 + (k * 47 + 37 * s) % 176
        star(d, x, y, 4 + k % 4, GOLD if k % 2 else MINT)


SHOTS = (opening, cast, rivals, turn, resources, chain, opening_guard, storm, finish)


def render(mode, cue, u, seconds):
    im = backdrop(cue, u, seconds)
    SHOTS[cue](im, u, seconds)
    frame = foreground()
    im.paste(frame, mask=frame.getchannel("A"))
    return im
