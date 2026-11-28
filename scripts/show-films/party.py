"""Worked party-game rounds photographed as five different illustrated shows.

The prompt, private action, anonymous ballot and score are separate beats.
All examples use the family rules in the server implementation. Same Page's
fruit is the practice prompt spoken by the recorded hosts.
"""

from functools import lru_cache
from math import cos, exp, pi, sin
from PIL import Image, ImageDraw
from filmkit import art, camera, ease, fit_text, font

W, H = 1280, 720
SETS = {
    "punchline": ("bangers", "#ffda45", "#17171b", "#fff3d8", "#d03730"),
    "cards": ("fraunces", "#ffe6a4", "#28172c", "#fff0ce", "#792747"),
    "bluff": ("courierprime", "#cbea42", "#0a1215", "#eeeacb", "#af3833"),
    "samepage": ("baloo2", "#ffe463", "#053d42", "#fff2d6", "#fc9cb9"),
    "debate": ("bricolagegrotesque", "#ffbc96", "#132d2a", "#fff2d9", "#95ddcb"),
}


def label(
    im, mode, pos, phrase, size, fill=None, width=610, anchor="lm", face=None, stroke=0
):
    face0, accent, ink, paper, _ = SETS[mode]
    fit_text(
        ImageDraw.Draw(im),
        pos,
        phrase,
        face or face0,
        size,
        width,
        fill or paper,
        anchor=anchor,
        stroke_width=stroke,
        stroke_fill=ink,
    )


@lru_cache(maxsize=24)
def panel(mode, index):
    master = art(mode + "-party.webp")
    w, h = master.size
    x = (index % 2) * w // 2
    y = (index // 2) * h // 2
    return master.crop((x + 2, y + 2, x + w // 2 - 2, y + h // 2 - 2)).convert("RGB")


@lru_cache(maxsize=4)
def shade(color):
    # A printer's graduated overprint gives the lettering contrast on the left.
    ink = Image.new("RGBA", (256, 1), color)
    ink.putalpha(
        Image.frombytes(
            "L",
            (256, 1),
            bytes(round(178 * (1 - ease((x - 50) / 135))) for x in range(256)),
        )
    )
    return ink.resize((W, H))


def live_set(mode, idx, u, s):
    src = panel(mode, idx)
    w, h = src.size
    # Regional cel displacement preserves set edges. Breathing and gestures are
    # registered to the performers on the right, independent of the camera.
    fields = {
        "punchline": [(0.75, 0.48, 0.19, 0.22, 4, 4), (0.91, 0.63, 0.10, 0.26, 3, 7)],
        "cards": [(0.71, 0.43, 0.15, 0.25, 5, 3), (0.79, 0.67, 0.22, 0.15, -3, 4)],
        "bluff": [(0.76, 0.43, 0.19, 0.22, 2, 2)],
        "samepage": [(0.70, 0.48, 0.22, 0.17, 6, 4), (0.89, 0.56, 0.12, 0.25, -5, 5)],
        "debate": [(0.77, 0.40, 0.14, 0.23, 4, 3), (0.59, 0.55, 0.13, 0.16, 3, 6)],
    }[mode]
    if mode == "cards" and idx == 1:
        # A high step through the curtains: two feet on opposite phases, head
        # and wing counterbalancing the neck. Keep the proscenium fixed.
        fields = [
            (0.75, 0.30, 0.13, 0.19, 7, 9),
            (0.71, 0.54, 0.17, 0.20, 6, 5),
            (0.62, 0.82, 0.11, 0.15, -7, 11),
            (0.83, 0.77, 0.12, 0.14, 8, -9),
        ]
    if idx != 0 or mode == "samepage":
        mesh = []
        cols, rows = 14, 10
        points = []
        for j in range(rows + 1):
            line = []
            for i in range(cols + 1):
                xx, yy = i / cols, j / rows
                dx = dy = 0
                for k, (cx, cy, rx, ry, mx, my) in enumerate(fields):
                    strength = exp(-(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2))
                    dx += mx * strength * sin(s * 2 + k)
                    dy += my * strength * cos(s * 2.4 + k)
                line.append((round(xx * w) + dx, round(yy * h) + dy))
            points.append(line)
        for j in range(rows):
            for i in range(cols):
                dest = (
                    round(i * w / cols),
                    round(j * h / rows),
                    round((i + 1) * w / cols),
                    round((j + 1) * h / rows),
                )
                mesh.append(
                    (
                        dest,
                        points[j][i]
                        + points[j + 1][i]
                        + points[j + 1][i + 1]
                        + points[j][i + 1],
                    )
                )
        src = src.transform(
            src.size, Image.Transform.MESH, mesh, Image.Resampling.BILINEAR
        )
    im = camera(src, u, 0.07, (-9 if idx % 2 else 9, 8))
    mask = shade(SETS[mode][2])
    im.paste(mask, mask=mask)
    return im


def headline(im, mode, lines, u, top=240, size=94):
    _, accent, ink, paper, _ = SETS[mode]
    for i, line in enumerate(lines):
        x = 77 - 52 * (1 - ease((u - i * 0.055) / 0.20))
        label(
            im,
            mode,
            (x, top + i * (size * 0.98)),
            line,
            size,
            accent if i == 0 else paper,
            625,
            stroke=2 if mode == "punchline" else 0,
        )


def burst(d, cx, cy, r, n, fill, outline, phase=0):
    pts = []
    for i in range(n * 2):
        a = phase + i * pi / n
        rad = r if i % 2 == 0 else r * 0.76
        pts.append((cx + rad * cos(a), cy + rad * sin(a)))
    d.polygon(pts, fill=fill, outline=outline, width=3)


def speech(im, mode, x, y, w, h, words, colour, ink, size=38, point=True):
    d = ImageDraw.Draw(im)
    r = 8 if mode == "punchline" else 27
    if point:
        d.polygon(
            [
                (x + w * 0.75, y + h - 3),
                (x + w * 0.94, y + h + 23),
                (x + w * 0.86, y + h - 3),
            ],
            fill=colour,
            outline=ink,
            width=3,
        )
    d.rounded_rectangle(
        (x, y, x + w, y + h), radius=r, fill=colour, outline=ink, width=3
    )
    label(im, mode, (x + w / 2, y + h / 2), words, size, ink, w - 35, "mm")


def strip(im, mode, x, y, phrase, u, colour=None):
    _, accent, ink, paper, _ = SETS[mode]
    bg = colour or accent
    w = max(205, min(570, round(font("ibmplexmono", 22).getlength(phrase)) + 46))
    x -= 60 * (1 - ease(u / 0.18))
    d = ImageDraw.Draw(im)
    d.polygon([(x + 7, y), (x + w, y), (x + w - 7, y + 47), (x, y + 47)], fill=bg)
    label(im, mode, (x + w / 2, y + 23), phrase, 22, ink, w - 22, "mm", "ibmplexmono")


def response_phone(im, mode, heading, answer, u, secret=True):
    face, accent, ink, paper, second = SETS[mode]
    x = 82
    y = 106 + 45 * (1 - ease(u / 0.16))
    w = 455
    h = 503
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((x + 7, y + 7, x + w + 7, y + h + 7), radius=38, fill=ink)
    d.rounded_rectangle(
        (x, y, x + w, y + h), radius=37, fill=ink, outline=accent, width=4
    )
    d.rounded_rectangle((x + 15, y + 21, x + w - 15, y + h - 21), radius=23, fill=paper)
    d.rounded_rectangle((x + 186, y + 28, x + 264, y + 34), radius=3, fill=ink)
    label(im, mode, (x + 37, y + 95), heading, 38, ink, w - 72)
    d.line((x + 36, y + 137, x + w - 37, y + 137), fill=ink, width=2)
    if secret:
        label(
            im,
            mode,
            (x + 37, y + 169),
            "PRIVATE REPLY",
            19,
            ink,
            w - 70,
            face="ibmplexmono",
        )
    d.rounded_rectangle(
        (x + 32, y + 215, x + w - 32, y + 314), radius=12, outline=ink, width=2
    )
    letters = int(len(answer) * ease((u - 0.19) / 0.39))
    typed = answer[:letters]
    label(
        im, mode, (x + 50, y + 265), typed + ("|" if u < 0.6 else ""), 35, ink, w - 98
    )
    selected = u > 0.72
    d.rounded_rectangle((x + 32, y + 348, x + w - 32, y + 429), radius=13, fill=ink)
    label(
        im,
        mode,
        (x + w / 2, y + 386),
        "Locked in" if selected else "Send",
        36,
        accent,
        w - 88,
        "mm",
    )
    if selected:
        a = ease((u - 0.72) / 0.25)
        r = 10 + 26 * a
        if a < 0.97:
            d.ellipse(
                (x + w - 64 - r, y + 387 - r, x + w - 64 + r, y + 387 + r),
                outline=accent,
                width=2,
            )


def punchline(cue, u, s):
    mode = "punchline"
    face, accent, ink, paper, red = SETS[mode]
    idx = (0, 1, 1, 2, 3, 2, 3, 0)[cue]
    im = live_set(mode, idx, u, s)
    d = ImageDraw.Draw(im)
    if cue in (0, 7):
        headline(
            im,
            mode,
            ["PUNCHLINE", "PARTY"] if cue == 0 else ["TAKE THE", "MIC!"],
            u,
            210,
            120,
        )
        for i in range(7):
            k = (s * 0.35 + i / 7) % 1
            x = 880 + 195 * cos(i * 0.66)
            y = 245 + 155 * sin(i * 0.74)
            d.line(
                (
                    x,
                    y,
                    x + (13 + 26 * k) * cos(i * 0.66),
                    y + (13 + 26 * k) * sin(i * 0.74),
                ),
                fill=accent,
                width=3,
            )
    elif cue == 1:
        strip(im, mode, 70, 129, "THE PROMPT", u)
        headline(im, mode, ["What would a cat", "put on its résumé?"], u, 265, 78)
        # A paw-print seal lands directly on the résumé the cat is holding.
        if u > 0.40:
            k = ease((u - 0.40) / 0.15)
            x, y = 766 + 3 * sin(s), 492 + 2 * cos(s)
            r = round(6 + 11 * k)
            mark = "#8f4435"
            d.ellipse((x - r, y - r * 0.56, x + r, y + r * 0.75), fill=mark)
            for j in range(3):
                dx = (j - 1) * r * 0.88
                dy = -(1.36 - abs(j - 1) * 0.26) * r
                d.ellipse((x + dx - 3, y + dy - 6, x + dx + 4, y + dy + 3), fill=mark)
    elif cue == 2:
        response_phone(im, mode, "Write a punchline", "Head of naps.", u)
    elif cue in (3, 4):
        strip(
            im,
            mode,
            75,
            117,
            "ANONYMOUS REPLIES" if cue == 3 else "PICK A FAVOURITE",
            u,
        )
        for i, response in enumerate(
            ["Head of naps.", "Expert in purr-suasion.", "Owns the keyboard."]
        ):
            t = ease((u - 0.08 * i) / 0.23)
            x = 74 - 660 * (1 - t)
            y = 203 + i * 116
            chosen = cue == 4 and i == 0 and u > 0.45
            speech(
                im, mode, x, y, 552, 78, response, accent if chosen else paper, ink, 40
            )
            if chosen:
                burst(d, x + 548, y + 25, 39 + 4 * sin(s * 5), 9, red, ink)
                label(im, mode, (x + 548, y + 25), "1", 34, paper, 52, "mm")
        if cue == 4 and u > 0.6:
            label(
                im,
                mode,
                (84, 600),
                "Your own reply is off the ballot.",
                29,
                paper,
                552,
                face="dmsans",
            )
    elif cue == 5:
        strip(im, mode, 73, 138, "AUTHOR REVEAL", u)
        speech(im, mode, 76, 220, 523, 85, "Head of naps.", paper, ink, 50)
        k = ease((u - 0.21) / 0.24)
        label(im, mode, (81 - 110 * (1 - k), 385), "BY   KIT", 57, accent)
        if u > 0.42:
            votes = 1 if u < 0.65 else 2
            label(
                im,
                mode,
                (80, 475),
                f"{votes} vote" + ("" if votes == 1 else "s") + f"  ·  +{votes*100}",
                55,
                paper,
            )
    else:
        strip(im, mode, 76, 155, "AFTER THE FINAL ROUND", u)
        headline(im, mode, ["Highest score", "takes the mic."], u, 286, 82)
    return im


def render(mode, cue, u, seconds):
    return {
        "punchline": punchline,
        "cards": cards,
        "bluff": bluff,
        "samepage": samepage,
        "debate": debate,
    }[mode](cue, u, seconds)


@lru_cache(maxsize=16)
def phrase_card(words):
    """Double-rule engraved stock in the game's Card Parlour palette."""
    im = Image.new("RGBA", (270, 335))
    d = ImageDraw.Draw(im)
    ink = "#462236"
    gold = "#ab8853"
    d.rounded_rectangle((4, 5, 268, 332), 19, fill="#291e22")
    d.rounded_rectangle((1, 1, 261, 325), 18, fill="#f7e9cf", outline=gold, width=3)
    for pad in [10, 15]:
        d.rounded_rectangle((pad, pad, 261 - pad, 325 - pad), 10, outline=gold, width=1)
    for x, y in [(35, 34), (227, 34), (35, 290), (227, 290)]:
        d.polygon([(x, y - 8), (x + 7, y), (x, y + 8), (x - 7, y)], fill="#88536a")
    for y in (80, 246):
        d.line((45, y, 217, y), fill=gold, width=2)
        d.ellipse((126, y - 5, 136, y + 5), fill=gold)
    lines = words.split("|")
    cy = 163 - (len(lines) - 1) * 20
    for i, line in enumerate(lines):
        label(im, "cards", (131, cy + i * 39), line, 32, ink, 217, "mm")
    return im


def deal(im, words, x, y, angle):
    card = phrase_card(words).rotate(angle, Image.Resampling.BICUBIC, expand=True)
    im.paste(card, (round(x - card.width / 2), round(y - card.height / 2)), card)


def cards(cue, u, s):
    mode = "cards"
    face, gold, ink, paper, berry = SETS[mode]
    idx = [0, 0, 1, 2 if u > 0.53 else 1, 2, 3, 3, 0][cue]
    im = live_set(mode, idx, u, s)
    d = ImageDraw.Draw(im)
    if cue == 0:
        headline(im, mode, ["Fill the", "Blank"], u, 233, 105)
    elif cue == 1:
        strip(im, mode, 64, 80, "YOUR PRIVATE HAND", u)
        phrases = [
            "a tiny|disco ball",
            "a very|polite ghost",
            "two left|slippers",
            "a lopsided|trophy",
            "a tap-dancing|cactus",
            "a goose in|sunglasses",
        ]
        for i, words in enumerate(phrases):
            k = ease((u - i * 0.045) / 0.30)
            x = 257 + i * 86
            y = 432 + abs(2.5 - i) * 7
            deal(
                im,
                words,
                x + 1160 * (1 - k),
                y - 250 * (1 - k),
                20 - i * 8 + (1 - k) * 45,
            )
    elif cue == 2:
        strip(im, mode, 74, 111, "THE SENTENCE", u)
        headline(im, mode, ["The school talent", "show ended with …"], u, 244, 59)
        k = ease((u - 0.26) / 0.37)
        deal(im, "a goose in|sunglasses", 305, 785 - 283 * k, 8 - 13 * k)
    elif cue == 3:
        # The two possible endings actually take turns on the illustrated stage.
        label(im, mode, (73, 176), "The school talent show", 48, paper, 570)
        label(im, mode, (73, 243), "ended with", 50, paper, 570)
        lines = (
            ["a tap-dancing", "cactus."] if u > 0.53 else ["a goose in", "sunglasses."]
        )
        headline(im, mode, lines, (u - 0.53) / 0.47 if u > 0.53 else u / 0.53, 354, 73)
    elif cue == 4:
        strip(im, mode, 73, 126, "ANONYMOUS BALLOT", u)
        for i, words in enumerate(["a goose in|sunglasses", "a tap-dancing|cactus"]):
            k = ease((u - 0.06 * i) / 0.22)
            chosen = i == 0 and u > 0.46
            deal(
                im,
                words,
                212 + i * 229,
                408 + 70 * (1 - k) - 31 * ease((u - 0.45) / 0.23) * (i == 0),
                -5 if i == 0 else 6,
            )
            if chosen:
                d.ellipse((269, 231, 323, 285), fill="#1d6b5f", outline=gold, width=3)
                d.line((283, 258, 292, 268, 310, 246), fill=paper, width=4)
    elif cue == 5:
        strip(im, mode, 73, 133, "GOOSE TAKES A BOW", u)
        k = ease((u - 0.15) / 0.38)
        headline(
            im, mode, [f"{round(2*k)} votes", f"+{round(2*k)*100} points"], u, 267, 79
        )
        if u > 0.69:
            label(im, mode, (79, 488), "Fresh hand next round", 34, paper, 525)
    elif cue == 6:
        strip(im, mode, 75, 167, "FINAL CURTAIN", u)
        headline(im, mode, ["Highest total", "wins."], u, 292, 83)
    else:
        headline(im, mode, ["Check your", "hand."], u, 244, 91)
    return im


def evidence(im, x, y, number, who, answer, selected=False):
    d = ImageDraw.Draw(im)
    ink = "#152020"
    paper = "#d6d3bd"
    d.polygon(
        [(x + 2, y + 5), (x + 525, y), (x + 527, y + 77), (x, y + 83)],
        fill="#cbea42" if selected else paper,
        outline=ink,
        width=3,
    )
    label(im, "bluff", (x + 17, y + 42), number, 25, ink, 58, face="ibmplexmono")
    d.line((x + 70, y + 13, x + 70, y + 69), fill=ink, width=2)
    label(im, "bluff", (x + 82, y + 42), who, 26, ink, 98)
    label(im, "bluff", (x + 194, y + 42), answer, 30, ink, 310)


def bluff(cue, u, s):
    mode = "bluff"
    face, lime, ink, paper, red = SETS[mode]
    idx = [0, 1, 3, 1, 2, 2, 3, 2, 0][cue]
    im = live_set(mode, idx, u, s)
    d = ImageDraw.Draw(im)
    if cue == 0 or cue == 8:
        headline(
            im,
            mode,
            ["Spot the", "Bluff"] if cue == 0 else ["Trust", "nobody."],
            u,
            236,
            98,
        )
        # A moving inspection light sweeps the surface of the real fingerprint.
        cy = 291 + 58 * sin(s * 1.2)
        d.line((791, cy, 1038, cy + 4), fill="#ccdf95", width=2)
    elif cue == 1:
        strip(im, mode, 72, 138, "ON MOST PHONES", u)
        headline(
            im, mode, ["Name something", "you might find", "under a sofa."], u, 258, 56
        )
    elif cue == 2:
        strip(im, mode, 72, 128, "BLUFFER’S PHONE", u)
        headline(
            im,
            mode,
            ["Only the hint:", "An object you", "could pick up", "or point at."],
            u,
            228,
            50,
        )
    elif cue == 3:
        response_phone(im, mode, "Your answer", "A canoe.", u)
        boat = art("bluff-canoe.webp")
        k = ease((u - 0.31) / 0.40)
        x = round(1280 - 702 * k)
        y = round(467 + 5 * sin(s * 2))
        im.paste(boat, (x, y), boat)
    elif cue in (4, 5):
        strip(
            im,
            mode,
            70,
            103,
            "READ THE REPLIES" if cue == 4 else "VOTE FOR THE BLUFFER",
            u,
        )
        for i, (who, ans) in enumerate(
            [("Lou", "A lost sock."), ("Kit", "A canoe."), ("Bea", "A coin.")]
        ):
            k = ease((u - i * 0.06) / 0.22)
            evidence(
                im,
                73 - 700 * (1 - k),
                202 + i * 110,
                str(i + 1).zfill(2),
                who,
                ans,
                cue == 5 and i == 1 and u > 0.57,
            )
    elif cue == 6:
        # Award each correctly cast vote. Show the separate bluffer rule so the
        # catch example never awards a fictional escape bonus.
        if u < 0.48:
            strip(im, mode, 75, 149, "UNMASKED", u)
            headline(im, mode, ["Kit was", "bluffing."], u, 273, 81)
            label(im, mode, (78, 514), "Correct guess   +100", 37, lime, 590)
        else:
            strip(im, mode, 75, 156, "BLUFFER’S SCORE", u)
            headline(
                im,
                mode,
                ["+50 per player fooled", "+100 if you escape"],
                (u - 0.48) / 0.52,
                293,
                46,
            )
    else:
        strip(im, mode, 70, 138, "NEXT CASE", u)
        headline(im, mode, ["A new bluffer.", "Highest total", "wins."], u, 260, 55)
    return im


def apple(d, x, y, r, dragon=False):
    if dragon:
        d.ellipse(
            (x - r, y - r, x + r, y + r), fill="#f88bb4", outline="#763e67", width=3
        )
        for j in range(5):
            a = j * 2 * pi / 5 + 0.3
            dx, dy = cos(a) * r, sin(a) * r
            d.polygon(
                [
                    (x + 0.74 * dx - 5, y + 0.74 * dy),
                    (x + 1.33 * dx, y + 1.33 * dy),
                    (x + 0.78 * dx + 6, y + 0.78 * dy + 7),
                ],
                fill="#78ad57",
            )
    else:
        d.ellipse(
            (x - r, y - r * 0.65, x + r * 0.34, y + r * 0.8),
            fill="#f36648",
            outline="#8a3634",
            width=2,
        )
        d.ellipse((x - r * 0.29, y - r * 0.66, x + r, y + r * 0.8), fill="#e75041")
        d.line((x, y - r * 0.48, x + r * 0.16, y - r * 0.98), fill="#643b31", width=4)
        d.ellipse((x + r * 0.12, y - r, x + r * 0.68, y - r * 0.69), fill="#91ca72")


def lagoon_bubbles(im, s):
    d = ImageDraw.Draw(im)
    sea = "#8fe2cf"
    for i in range(11):
        k = (s * 0.19 + i * 0.079) % 1
        x = 700 + (i * 147) % 560 + 10 * sin(k * 5 + i)
        y = 680 - 640 * k
        r = 2 + (i % 4)
        d.ellipse((x - r, y - r, x + r, y + r), outline=sea, width=1)


def samepage(cue, u, s):
    mode = "samepage"
    face, yellow, ink, paper, pink = SETS[mode]
    idx = [0, 1, 1, 0, 2, 2, 2, 3][cue]
    im = live_set(mode, idx, u, s)
    d = ImageDraw.Draw(im)
    lagoon_bubbles(im, s)
    if cue in (0, 7):
        headline(
            im, mode, ["Same", "Page"] if cue == 0 else ["Think", "alike!"], u, 219, 117
        )
    elif cue == 1:
        strip(im, mode, 73, 170, "THE PROMPT", u)
        headline(im, mode, ["Name a fruit."], u, 329, 88)
    elif cue == 2:
        response_phone(im, mode, "Your fruit", "Apple", u)
    elif cue == 3:
        strip(im, mode, 74, 120, "FOUR PRIVATE REPLIES", u)
        for i, word in enumerate(["Apple", "Apple", "Dragon fruit", "Apple"]):
            k = ease((u - i * 0.12) / 0.22)
            x = 73 + (i % 2) * 238
            y = 246 + (i // 2) * 132 + 70 * (1 - k)
            if k > 0:
                speech(
                    im,
                    mode,
                    x,
                    y,
                    216,
                    84,
                    word,
                    yellow if i % 2 == 0 else pink,
                    ink,
                    34,
                )
    elif cue in (4, 5):
        strip(im, mode, 74, 122, "TV REVEAL", u)
        if cue == 4:
            label(im, mode, (78, 231), "Matching answers", 49, paper, 540)
            for i, (fromx, fromy) in enumerate(
                [(128, 297), (510, 460), (302, 512), (580, 279)]
            ):
                k = ease((u - 0.1 * i) / 0.52)
                tx = 166 + 71 * i if i < 3 else 164
                ty = 355 if i < 3 else 509
                apple(d, fromx + (tx - fromx) * k, fromy + (ty - fromy) * k, 32, i == 3)
            if u > 0.66:
                label(im, mode, (375, 353), "Apple ×3", 41, yellow, 221)
                label(im, mode, (234, 510), "Dragon fruit ×1", 37, pink, 334)
        else:
            for i in range(3):
                apple(d, 128 + i * 101, 269, 38)
            headline(im, mode, ["Three apples.", "+200 each."], u, 386, 64)
            label(
                im,
                mode,
                (78, 558),
                "Two other players matched you.",
                28,
                paper,
                570,
                face="dmsans",
            )
    elif cue == 6:
        apple(d, 143, 268, 61, True)
        headline(im, mode, ["One dragon fruit.", "0 points."], u, 406, 60)
    return im


@lru_cache(maxsize=2)
def holiday(index):
    sheet = art("debate-holidays.webp")
    w, h = sheet.size
    return sheet.crop((0, index * h // 2 + 2, w, (index + 1) * h // 2 - 2))


def countdown(im, s, side):
    d = ImageDraw.Draw(im)
    x, y = 147, 521
    radius = 58
    col = SETS["debate"][1 if side == 0 else 4]
    d.ellipse(
        (x - radius, y - radius, x + radius, y + radius),
        fill="#132d2a",
        outline=col,
        width=2,
    )
    d.arc(
        (x - radius + 5, y - radius + 5, x + radius - 5, y + radius - 5),
        -90,
        -89 + 360 * (60 - int(s)) / 60,
        fill=col,
        width=5,
    )
    label(im, "debate", (x, y), str(60 - int(s)), 43, col, 82, "mm")
    label(im, "debate", (228, y), "seconds", 31, "#fff1d8", 230)


def debate(cue, u, s):
    mode = "debate"
    face, peach, ink, paper, mint = SETS[mode]
    idx = (0, 0, 1, 2, 3, 3, 0)[cue]
    im = live_set(mode, idx, u, s)
    d = ImageDraw.Draw(im)
    if cue == 0 or cue == 6:
        headline(
            im,
            mode,
            ["Floor", "Time"] if cue == 0 else ["The floor", "is yours."],
            u,
            220,
            112,
        )
        if cue == 6:
            label(
                im,
                mode,
                (81, 497),
                "Two turns each. Highest total wins.",
                30,
                paper,
                630,
            )
    elif cue == 1:
        label(im, mode, (73, 143), "The best family holiday", 45, paper, 652)
        headline(im, mode, ["A theme park", "or a beach house?"], u, 276, 69)
    elif cue in (2, 3):
        side = cue - 2
        colour = mint if side else peach
        if u < 0.55:
            strip(
                im,
                mode,
                74,
                115,
                "SECOND SPEAKER" if side else "FIRST SPEAKER",
                u,
                colour,
            )
            headline(
                im,
                mode,
                ["A beach", "house."] if side else ["A theme", "park."],
                u,
                246,
                91,
            )
            countdown(im, s, side)
            # The meters are in the copper/mint microphone circuits, responding
            # to the illustrative pitch, rather than a general UI pulse.
            for i in range(9):
                h = 8 + 27 * abs(sin(s * 5 + i * 0.83))
                d.line((719 + i * 8, 645, 719 + i * 8, 645 - h), fill=colour, width=4)
        else:
            k = (u - 0.55) / 0.45
            im = camera(holiday(side), k, 0.12, ((-23 if side else 23), -4))
            d = ImageDraw.Draw(im)
            if side:
                for i in range(4):
                    x = 410 + i * 62 + k * 85
                    y = 173 + i % 2 * 18 + 7 * sin(s * 3 + i)
                    d.line((x - 8, y - 4, x, y + 1, x + 8, y - 4), fill=ink, width=2)
            else:
                for i in range(4):
                    x = 655 + i * 70 + k * 85
                    y = 138 + i % 2 * 14 + 7 * sin(s * 3 + i)
                    d.line((x - 8, y - 4, x, y + 1, x + 8, y - 4), fill=ink, width=2)
    elif cue == 4:
        strip(im, mode, 72, 105, "AUDIENCE VOTE", u)
        for i, word in enumerate(["A theme park", "A beach house"]):
            x = 76 - 580 * (1 - ease((u - i * 0.07) / 0.23))
            y = 218 + i * 112
            speech(
                im,
                mode,
                x,
                y,
                507,
                83,
                word,
                peach if i == 0 and u > 0.57 else paper,
                ink,
                40,
                False,
            )
        label(im, mode, (78, 516), "The two speakers sit this one out.", 27, paper, 570)
    elif cue == 5:
        strip(im, mode, 74, 106, "THE VERDICT", u)
        k = ease(u / 0.41)
        a, b = round(8 * k), round(2 * k)
        for i, (val, title, colour) in enumerate(
            [(a, "Theme park", peach), (b, "Beach house", mint)]
        ):
            y = 205 + i * 123
            label(im, mode, (78, y), title, 33, paper, 475)
            for j in range(val):
                d.ellipse((80 + j * 37, y + 31, 107 + j * 37, y + 58), fill=colour)
        if u > 0.40:
            label(im, mode, (77, 484), "8 − 2 = 6 points", 65, peach, 630)
            if u > 0.68:
                label(im, mode, (80, 574), "A tie earns zero.", 32, paper, 565)
    return im
