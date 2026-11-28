"""Hand-animated scene direction for five illustrated game films at 1280×720."""

from colorsys import hls_to_rgb
from functools import lru_cache
from math import cos, sin, pi, exp
from PIL import Image, ImageDraw, ImageFilter
from filmkit import SIZE, art, camera, ease, fit_text, font

# display, warm white, accent, dark ink, secondary accent
PALETTE = {
    "bloodmoon": ("cormorantgaramond", "#fff0d8", "#ffa5a8", "#21152e", "#e7b981"),
    "shade": ("fredoka", "#fff3df", "#ff8bb6", "#262629", "#69e7d4"),
    "dontlook": ("paytoneone", "#fff3aa", "#ff8fbd", "#351833", "#83f1df"),
    "brain": ("orbitron", "#d5fdff", "#50ecff", "#052239", "#c7fd56"),
    "spotlight": ("dmserifdisplay", "#fff0cc", "#ffcf71", "#40132b", "#ff96b1"),
}


def txt(d, pos, s, face, size, width, color, anchor="lm", **kwargs):
    fit_text(d, pos, s, face, size, width, color, anchor=anchor, **kwargs)


def dot(d, x, y, r, fill, outline=None, line=1):
    d.ellipse((x - r, y - r, x + r, y + r), fill=fill, outline=outline, width=line)


def line(d, points, fill, width):
    d.line(points, fill=fill, width=width, joint="curve")


def spark(d, x, y, r, color):
    d.polygon(
        [
            (x, y - r),
            (x + r * 0.23, y - r * 0.22),
            (x + r, y),
            (x + r * 0.23, y + r * 0.22),
            (x, y + r),
            (x - r * 0.23, y + r * 0.22),
            (x - r, y),
            (x - r * 0.23, y - r * 0.22),
        ],
        fill=color,
    )


def plaque(d, mode, box, label=None):
    face, cream, edge, ink, extra = PALETTE[mode]
    x, y, r, b = box
    if mode == "brain":
        points = [(x + 21, y), (r, y), (r, b - 19), (r - 19, b), (x, b), (x, y + 21)]
        d.polygon(points, fill=ink)
        line(d, points + [points[0]], edge, 3)
        line(d, [(x + 12, b - 13), (x + 56, b - 13)], extra, 4)
    elif mode == "dontlook":
        d.rounded_rectangle((x + 8, y + 8, r + 8, b + 8), 16, fill="#211124")
        d.rounded_rectangle(box, 16, fill=ink, outline=cream, width=4)
    elif mode == "shade":
        d.rectangle(box, fill=ink, outline="#d8cfb8", width=2)
        for i, c in enumerate([edge, "#ffbf74", "#f6e384", extra]):
            d.rectangle((x + i * 22, y, x + (i + 1) * 22, y + 7), fill=c)
    else:
        bevel = 17
        pts = [
            (x + bevel, y),
            (r - bevel, y),
            (r, y + bevel),
            (r, b - bevel),
            (r - bevel, b),
            (x + bevel, b),
            (x, b - bevel),
            (x, y + bevel),
        ]
        d.polygon(pts, fill=ink)
        line(d, pts + [pts[0]], extra, 3)
        d.rectangle((x + 10, y + 10, r - 10, b - 10), outline=extra, width=1)
        for xx in [x + 19, r - 19]:
            for yy in [y + 19, b - 19]:
                dot(d, xx, yy, 2, edge)
    if label:
        txt(d, (x + 30, y + 41), label, "barlowcondensed", 25, r - x - 60, edge)


def title(d, mode, lines, kicker, u):
    """These letterforms use the same typefaces as each game's real identity."""
    face, cream, edge, ink, extra = PALETTE[mode]
    x = 69 - round(36 * (1 - ease(min(u * 5, 1))))
    y = 240 if len(lines) > 1 else 320
    labelw = int(d.textlength(kicker, font=font("barlowcondensed", 26))) + 36
    d.rectangle((x, y - 80, x + labelw, y - 35), fill=ink, outline=edge, width=2)
    txt(d, (x + 18, y - 57), kicker, "barlowcondensed", 26, labelw - 25, edge)
    for i, word in enumerate(lines):
        txt(
            d,
            (x, y + i * 96),
            word,
            face,
            110 if mode == "bloodmoon" else 96,
            730,
            cream,
            stroke_fill=ink,
            stroke_width=4,
        )


def heading(d, mode, label, titletext, subtitle=None, w=620):
    face, cream, edge, ink, extra = PALETTE[mode]
    txt(d, (98, 147), label, "barlowcondensed", 25, w - 30, edge)
    txt(d, (98, 218), titletext, face, 57, w - 32, cream)
    if subtitle:
        txt(d, (99, 277), subtitle, "dmsans", 26, w - 25, cream)


def handset(d, x, y, w, h, ink, edge):
    d.rounded_rectangle(
        (x, y, x + w, y + h), radius=27, fill=ink, outline=edge, width=5
    )
    d.rounded_rectangle(
        (x + 11, y + 12, x + w - 11, y + h - 14), radius=18, outline=edge, width=1
    )
    d.rounded_rectangle(
        (x + w * 0.37, y + 18, x + w * 0.63, y + 24), radius=3, fill=edge
    )
    d.rounded_rectangle(
        (x + w * 0.35, y + h - 25, x + w * 0.65, y + h - 21), radius=2, fill=edge
    )


def person(d, x, y, scale, coat, scarf, phase=0, gesture=0, back=False):
    """Ink-and-paper articulated player, centred at the feet. Arms move about the shoulder."""

    def pt(a, b):
        return (x + a * scale, y + b * scale)

    def stroke(pts, colour, w):
        line(d, [pt(a, b) for a, b in pts], colour, max(1, round(w * scale)))

    shadow = "#21182a"
    skin = "#e8ac83"
    sway = sin(phase) * 2
    for side in (-1, 1):
        stroke([(side * 9, -26), (side * 12, -3), (side * 18, -3)], shadow, 7)
    d.polygon([pt(-13, -67), pt(13, -67), pt(23, -23), pt(-22, -23)], fill=coat)
    stroke([(-12, -63), (-15, -45), (-18, -29)], scarf, 2)
    dot(d, *pt(0, -81 + sway), 13.2 * scale, skin, shadow, max(1, int(scale)))
    d.pieslice((*pt(-14, -97 + sway), *pt(14, -72 + sway)), 180, 359, fill=shadow)
    if back:
        d.pieslice((*pt(-13, -95 + sway), *pt(13, -70 + sway)), 0, 180, fill=shadow)
    else:
        dot(d, *pt(5, -82 + sway), 1.5 * scale, shadow)
        stroke([(6, -77 + sway), (10, -77 + sway)], shadow, 1)
    stroke([(-6, -68), (7, -66), (2, -48)], scarf, 4)
    for side in (-1, 1):
        lift = gesture * (0.5 + 0.5 * sin(phase + side))
        pts = [
            (side * 12, -62),
            (side * (22 + 5 * lift), -46 - 16 * lift),
            (side * (17 + 23 * lift), -35 - 43 * lift),
        ]
        stroke(pts, shadow, 8)
        stroke(pts, coat, 5)
        dot(d, *pt(*pts[-1]), 3.4 * scale, skin)


def bat(d, x, y, scale, t):
    flap = (0.2 + 0.8 * sin(t)) * 9
    p = [
        (-18, -flap),
        (-11, -flap - 2),
        (-3, -2),
        (0, -7),
        (3, -2),
        (11, -flap - 2),
        (18, -flap),
        (11, 1),
        (8, 7),
        (4, 3),
        (0, 9),
        (-4, 3),
        (-8, 7),
        (-11, 1),
    ]
    d.polygon([(x + a * scale, y + b * scale) for a, b in p], fill="#21152e")


def bloodsig(d, x, y, r, which):
    cream = "#ffe9c2"
    red = "#ff9cac"
    dark = "#27182f"
    dot(d, x, y, r, dark, "#ac7786", 2)
    if which == "Vampire":
        for s in [-1, 1]:
            d.polygon(
                [
                    (x + s * r * 0.65, y - r * 0.19),
                    (x + s * r * 0.12, y - r * 0.11),
                    (x + s * r * 0.42, y + r * 0.54),
                ],
                fill=cream,
            )
        d.arc(
            (x - r * 0.75, y - r * 0.7, x + r * 0.75, y + r * 0.07),
            24,
            155,
            fill=red,
            width=3,
        )
    elif which == "Oracle":
        d.polygon(
            [
                (x - r * 0.8, y),
                (x - r * 0.4, y - r * 0.3),
                (x, y - r * 0.37),
                (x + r * 0.4, y - r * 0.3),
                (x + r * 0.8, y),
                (x + r * 0.4, y + r * 0.3),
                (x, y + r * 0.37),
                (x - r * 0.4, y + r * 0.3),
            ],
            fill=cream,
        )
        dot(d, x, y, r * 0.26, "#c16e88")
        dot(d, x, y, r * 0.14, dark)
    elif which == "Warden":
        d.polygon(
            [
                (x, y - r * 0.7),
                (x + r * 0.55, y - r * 0.43),
                (x + r * 0.47, y + r * 0.22),
                (x, y + r * 0.73),
                (x - r * 0.47, y + r * 0.22),
                (x - r * 0.55, y - r * 0.43),
            ],
            fill=cream,
        )
        line(d, [(x, y - r * 0.49), (x, y + r * 0.39)], "#95415c", 4)
    else:
        d.polygon(
            [
                (x - r * 0.71, y - r * 0.03),
                (x, y - r * 0.65),
                (x + r * 0.71, y - r * 0.03),
            ],
            fill=red,
        )
        d.rectangle(
            (x - r * 0.46, y - r * 0.01, x + r * 0.46, y + r * 0.54), fill=cream
        )
        d.rectangle((x - r * 0.1, y + r * 0.16, x + r * 0.1, y + r * 0.54), fill=dark)


def blood(d, cue, u, t):
    face, cream, red, ink, gold = PALETTE["bloodmoon"]
    for k in range(5):
        x = (1250 - (t * (57 + 7 * k) + k * 171)) % 1450 - 80
        bat(d, x, 79 + k * 22 + sin(t * 1.4 + k) * 12, 0.7 + 0.15 * k, 5 * t + k)
    if cue in (0, 9):
        title(
            d,
            "bloodmoon",
            ["Bloodmoon"],
            "THE VILLAGE AFTER DARK" if cue == 0 else "LOOK AT YOUR PHONE",
            u,
        )
    elif cue == 1:
        title(d, "bloodmoon", ["Count", "Vesper"], "YOUR HOST", u)
    elif cue in (2, 3):
        plaque(
            d,
            "bloodmoon",
            (57, 120, 747, 550),
            "YOUR SECRET ROLE" if cue == 2 else "THE VILLAGE",
        )
        if cue == 2:
            x = 138
            y = 205 - int(16 * ease(u))
            handset(d, x, y, 173, 257, ink, gold)
            bloodsig(d, x + 86, y + 107, 47, "Oracle")
            txt(d, (x + 86, y + 191), "Oracle", face, 35, 141, cream, "mm")
            txt(d, (351, 281), "Only on", face, 54, 340, cream)
            txt(d, (351, 346), "your phone.", face, 57, 340, cream)
        else:
            for i, who in enumerate(["Vampire", "Oracle", "Warden", "Villager"]):
                x = 157 + i * 154
                y = 313 + 20 * (1 - ease(u * 5 - i * 0.2))
                bloodsig(d, x, y, 54, who)
                txt(d, (x, y + 85), who, face, 36, 147, cream, "mm")
    elif cue == 4:
        plaque(d, "bloodmoon", (57, 127, 705, 523))
        heading(
            d,
            "bloodmoon",
            "NIGHTFALL",
            "The vampires choose.",
            "Secretly pick one villager to bite.",
        )
        for i in range(3):
            x = 207 + i * 157
            person(d, x, 472, 1.2, ["#835064", "#65758e", "#835064"][i], gold, t + i)
            if i == 1:
                a = 28 + 8 * ease(u)
                d.arc((x - a, 342, x + a, 426), 0, 360 * ease(u * 2), fill=red, width=4)
    elif cue == 5:
        who = "Oracle" if u < 0.48 else "Warden"
        title(
            d,
            "bloodmoon",
            [who],
            "CHECK FOR A VAMPIRE" if who == "Oracle" else "GUARD ONE VILLAGER",
            u,
        )
        bloodsig(d, 128, 465, 45, who)
    elif cue == 6:
        title(d, "bloodmoon", ["Daybreak"], "THE VILLAGE WAKES", u)
        text_ribbon(d, "bloodmoon", "Talk through who was taken.", 0.78)
    elif cue == 7:
        title(d, "bloodmoon", ["The council"], "VOTE ON YOUR PHONE", u)
        text_ribbon(d, "bloodmoon", "Banish one suspect.", 0.73)
    else:
        plaque(d, "bloodmoon", (57, 139, 752, 535), "TWO WAYS TO WIN")
        for i, (name, goal, role) in enumerate(
            [
                ("Village", "Banish every vampire.", "Villager"),
                ("Vampires", "Match the villagers still alive.", "Vampire"),
            ]
        ):
            y = 273 + i * 159
            bloodsig(d, 148, y, 45, role)
            txt(d, (227, y - 23), name, face, 47, 440, cream)
            txt(d, (227, y + 33), goal, "dmsans", 27, 469, red)


@lru_cache(maxsize=480)
def swatch(c, r):
    h = round(c * 360 / 30) % 360
    l = round(88 - r / 15 * 62)
    s = round(68 + 26 * sin(r / 15 * pi))
    return tuple(round(v * 255) for v in hls_to_rgb(h / 360, l / 100, s / 100))


@lru_cache(maxsize=1)
def gallery_grid():
    im = Image.new("RGB", (633, 354), "#292a2d")
    d = ImageDraw.Draw(im)
    for r in range(16):
        for c in range(30):
            x = 25 + c * 20
            y = 21 + r * 20
            d.rectangle((x + 1, y + 1, x + 19, y + 19), fill=swatch(c, r))
        txt(
            d,
            (14, 31 + 20 * r),
            chr(65 + r),
            "barlowcondensed",
            15,
            19,
            "#faf4db",
            "mm",
        )
    for c in range(30):
        txt(
            d, (35 + c * 20, 10), str(c + 1), "barlowcondensed", 14, 19, "#faf4db", "mm"
        )
    return im


def shade(d, frame, cue, u, t):
    face, cream, pink, ink, teal = PALETTE["shade"]
    if cue in (0, 9):
        title(
            d,
            "shade",
            ["Shade"],
            "THE COLOUR GALLERY" if cue == 0 else "FIND YOUR COLOUR",
            u,
        )
        for k in range(6):
            x = 76 + 56 * k
            y = 425 + int(sin(2 * t + k * 0.55) * 7)
            d.rounded_rectangle(
                (x, y, x + 45, y + 52), 5, fill=swatch(5 * k, 7), outline=cream, width=2
            )
        return
    if cue == 3:
        title(d, "shade", ["Lagoon"], "FIRST CLUE  /  ONE WORD", u)
        # A tiny drop swells, falls and sends ripples through the colour.
        pigment_drop(d, 832, 458, teal, t)
        return
    if cue == 8:
        title(d, "shade", ["Pass the", "palette."], "UP TO EIGHT ROUNDS", u)
        text_ribbon(d, "shade", "Most points wins.", 0.49)
        return
    plaque(d, "shade", (59, 94, 770, 563))
    if cue == 1:
        txt(d, (94, 143), "480 colours", face, 45, 620, cream)
        frame.paste(gallery_grid(), (91, 179))
        xx = 130 + 470 * ease(u)
        d.line((int(xx), 530, int(xx) + 29, 530), fill=pink, width=5)
    elif cue == 2:
        handset(d, 121, 143, 231, 367, ink, teal)
        d.rounded_rectangle((145, 196, 328, 367), 5, fill=swatch(15, 7))
        txt(d, (236, 424), "H16", face, 45, 170, cream, "mm")
        txt(d, (387, 232), "Clue-giver", face, 51, 346, cream)
        txt(d, (388, 298), "Secret square", "dmsans", 30, 320, pink)
        txt(d, (388, 362), "For your eyes only.", "dmsans", 25, 326, cream)
    elif cue == 5:
        words = ["Lagoon", "Tropical", "Glass"]
        count = min(3, 1 + int(u * 3.7))
        txt(d, (94, 151), "Three clues, three guesses", face, 45, 648, cream)
        for i in range(count):
            y = 229 + 96 * i
            dx = int((1 - ease((u * 3.7 - i) * 3)) * 36)
            dot(d, 123 + dx, y, 20, [teal, pink, "#ffd474"][i])
            txt(d, (123 + dx, y), str(i + 1), face, 21, 29, ink, "mm")
            txt(d, (172 + dx, y), words[i], face, 45, 495, cream)
    elif cue == 4:
        txt(d, (95, 147), "Zoom in. Place one guess.", face, 43, 646, cream)
        for r in range(7):
            for c in range(7):
                x = 134 + 48 * c
                y = 191 + 47 * r
                d.rectangle((x, y, x + 45, y + 44), fill=swatch(12 + c, 4 + r))
        p = ease(u * 2)
        x = 442 + (301 - 442) * p
        y = 438 + (356 - 438) * p
        dot(d, x, y, 16, None, cream, 4)
        dot(d, x, y, 5, ink)
        txt(d, (502, 319), "Tap a", face, 41, 195, cream)
        txt(d, (502, 372), "square.", face, 41, 195, cream)
    elif cue == 6:
        txt(d, (93, 149), "How close were you?", face, 44, 647, cream)
        # Five-by-five scoring rings use the server's diagonal-inclusive distance.
        for r in range(-2, 3):
            for c in range(-2, 3):
                x = 118 + 56 * (c + 2)
                y = 212 + 54 * (r + 2)
                val = 3 - max(abs(r), abs(c))
                d.rectangle((x, y, x + 52, y + 50), fill=swatch(15 + c, 7 + r))
                txt(d, (x + 26, y + 25), str(val), "dmsans", 26, 40, ink, "mm")
        for i, lab in enumerate(["Exact   +3", "One away   +2", "Two away   +1"]):
            txt(d, (434, 246 + 88 * i), lab, face, 33, 295, cream)
        d.rectangle(
            (227, 317, 286, 373), outline=cream, width=3 + round(2 * sin(t) ** 2)
        )
    elif cue == 7:
        heading(d, "shade", "CLUE-GIVER BONUS", "Two close guesses.")
        for i, (where, award) in enumerate(
            [("Exact", "+1"), ("One away", "+1"), ("Two away", "+0")]
        ):
            y = 310 + 69 * i
            dot(d, 123, y, 12, [teal, pink, "#deb66f"][i])
            txt(d, (161, y), where, "dmsans", 29, 322, cream)
            if u > 0.08 * i:
                txt(d, (646, y), award, face, 36, 85, teal if i < 2 else cream, "rm")


def dontlook(d, cue, u, t):
    face, cream, pink, ink, aqua = PALETTE["dontlook"]
    if cue in (0, 9):
        title(
            d,
            "dontlook",
            ["Don't", "Look!"],
            "THE BACK-TO-THE-TV GAME" if cue == 0 else "NO PEEKING",
            u,
        )
        for i in range(3):
            x = 550 + i * 24
            y = 232 + 12 * i
            d.line((x, y, x + 17 + (8 * sin(t * 5 + i)), y - 24), fill=cream, width=6)
        return
    if cue in (2, 3):
        # Put the clue directly onto the illustrated television behind the actor.
        if cue == 2:
            txt(d, (148, 252), "BACK TO", face, 44, 252, cream, "mm")
            txt(d, (148, 312), "THE TV", face, 50, 255, aqua, "mm")
        else:
            txt(d, (148, 248), "ROWING", face, 46, 251, cream, "mm")
            txt(d, (148, 312), "A BOAT", face, 46, 251, aqua, "mm")
        text_ribbon(d, "dontlook", "Only the team sees the word.", 0.74)
        return
    if cue in (5, 6):
        title(
            d,
            "dontlook",
            ["Actions", "only."] if cue == 5 else ["Anything", "goes."],
            "ROUND 02  /  MIME" if cue == 5 else "ROUND 03  /  SPEAK AND ACT",
            u,
        )
        text_ribbon(
            d,
            "dontlook",
            "Stay silent." if cue == 5 else "Keep the word itself a secret.",
            0.65,
        )
        return
    plaque(d, "dontlook", (54, 107, 738, 542))
    if cue == 1:
        heading(d, "dontlook", "WHO PLAYS?", "Teams or together.")
        for i in range(4):
            x = 155 + i * 141
            person(d, x, 414, 1.15, aqua if i < 2 else pink, cream, t + i, 0.3)
        txt(d, (96, 482), "4+ players split into two teams.", "dmsans", 30, 600, cream)
    elif cue == 4:
        heading(d, "dontlook", "ROUND 01", "Speaking only.")
        person(d, 197, 480, 1.44, pink, aqua, t, 0)
        d.rounded_rectangle((293, 296, 657, 419), 18, fill=cream)
        d.polygon([(307, 392), (271, 421), (311, 414)], fill=cream)
        txt(d, (475, 357), "You need oars!", face, 35, 325, ink, "mm")
    elif cue == 7:
        heading(d, "dontlook", "ON YOUR PHONE", "Got it or stuck?")
        for i, (label, c) in enumerate([("Correct", aqua), ("Pass", pink)]):
            x = 103 + i * 274
            y = 326 + (6 * ease((u - 0.3) * 4) if i == 0 else 0)
            d.rounded_rectangle(
                (x, y, x + 244, y + 91), 18, fill=c, outline=cream, width=3
            )
            txt(d, (x + 122, y + 43), label, face, 38, 219, ink, "mm")
        txt(d, (100, 479), "Anyone on your team can tap.", "dmsans", 28, 604, cream)
    else:
        heading(d, "dontlook", "EACH TURN", "Beat the clock.")
        dot(d, 214, 385, 96, ink, aqua, 9)
        d.arc(
            (132, 303, 296, 467), 270, 270 + 360 * (1 - 0.42 * u), fill=pink, width=10
        )
        txt(d, (214, 385), str(60 - int(u * 3)), face, 58, 139, cream, "mm")
        txt(d, (362, 349), "60 seconds", face, 45, 305, cream)
        txt(d, (362, 421), "Scores add up over", "dmsans", 26, 303, aqua)
        txt(d, (362, 459), "all three rounds.", "dmsans", 26, 303, aqua)


def life(d, x, y, r, alive):
    color = "#82ffbe" if alive else "#284f61"
    shape = [
        (0, 0.75),
        (-0.9, -0.05),
        (-0.9, -0.43),
        (-0.68, -0.72),
        (-0.3, -0.71),
        (0, -0.4),
        (0.3, -0.71),
        (0.68, -0.72),
        (0.9, -0.43),
        (0.9, -0.05),
    ]
    pts = [(x + px * r, y + py * r) for px, py in shape]
    d.polygon(pts, fill=color)
    line(d, pts + pts[:1], "#62cfda", 2)
    if not alive:
        line(
            d,
            [(x - 10, y - 20), (x + 4, y - 7), (x - 3, y + 1), (x + 11, y + 20)],
            "#122939",
            4,
        )


def brain(d, cue, u, t):
    face, cream, cyan, ink, lime = PALETTE["brain"]
    if cue in (0, 7):
        title(
            d,
            "brain",
            ["BRAIN", "LADDER"],
            "THE LOGIC LAB" if cue == 0 else "START CLIMBING",
            u,
        )
        for i in range(7):
            xx = 76 + i * 31
            d.rectangle(
                (xx, 447, xx + 24, 452),
                fill=lime if i <= int((t * 3) % 7) else "#316f80",
            )
        return
    if cue == 3:
        title(d, "brain", ["Climb the", "ladder."], "CORRECT ANSWER", u)
        lab = ["Level 1   +100", "Level 2   +120", "Level 3   +140"][min(2, int(u * 3))]
        text_ribbon(d, "brain", lab, 0.56)
        return
    plaque(d, "brain", (57, 109, 760, 530))
    if cue in (1, 2):
        heading(d, "brain", "LEVEL 01   /   NUMBER LOGIC", "What comes next?")
        for i, n in enumerate(["2", "4", "6", "8", "?"]):
            x = 107 + i * 127
            yy = 313 + 20 * (1 - ease(t * 3 - i * 0.17))
            d.rectangle(
                (x, yy, x + 99, yy + 81), outline=cyan if i != 4 else lime, width=3
            )
            txt(
                d,
                (x + 50, yy + 40),
                "10" if cue == 2 and i == 4 and u > 0.6 else n,
                face,
                38,
                88,
                cream if i != 4 else lime,
                "mm",
            )
        if cue == 1:
            txt(
                d,
                (103, 458),
                "Shown on the TV and your phone.",
                "dmsans",
                29,
                623,
                cream,
            )
        else:
            labels = ["8", "10", "12", "14"]
            for i, n in enumerate(labels):
                x = 111 + i * 137
                chosen = i == 1 and u > 0.3
                d.rounded_rectangle(
                    (x, 419, x + 114, 484),
                    8,
                    fill=lime if chosen else ink,
                    outline=lime if chosen else cyan,
                    width=2,
                )
                txt(d, (x + 57, 450), n, face, 26, 89, ink if chosen else cream, "mm")
    elif cue in (4, 5):
        heading(
            d,
            "brain",
            "TWO LIVES TO START",
            "Miss or get it wrong." if cue == 4 else "Out of lives.",
        )
        for i in range(2):
            alive = (i == 0 or u < 0.4) if cue == 4 else (i == 0 and u < 0.3)
            life(d, 228 + i * 255, 376, 68, alive)
        txt(
            d,
            (101, 474),
            "Lose one life." if cue == 4 else "Watch the remaining players climb.",
            "dmsans",
            29,
            610,
            cyan,
        )
    else:
        heading(d, "brain", "THE SUMMIT", "Top the leaderboard.")
        for i, (name, score) in enumerate([("ADA", 600), ("JO", 500), ("KIT", 400)]):
            y = 312 + i * 69
            txt(d, (102, y), f"0{i+1}", face, 23, 76, cyan)
            txt(d, (190, y), name, "barlowcondensed", 33, 220, cream)
            end = 371 + int((210 - i * 40) * ease(u * 3 - i * 0.17))
            d.rectangle(
                (371, y - 7, max(371, end), y + 7), fill=lime if i == 0 else cyan
            )
            txt(d, (704, y), str(score), face, 30, 105, lime if i == 0 else cream, "rm")


def spotlight(d, cue, u, t):
    face, cream, gold, ink, pink = PALETTE["spotlight"]
    if cue in (0, 8):
        title(
            d,
            "spotlight",
            ["Spotlight", "Wheel"],
            "TAKE THE HOT SEAT" if cue == 0 else "SPIN THE WHEEL",
            u,
        )
        return
    if cue == 2:
        title(
            d,
            "spotlight",
            ["Science" if u < 0.52 else "Kit"],
            "THE TOPIC" if u < 0.52 else "YOUR EXPERT",
            u,
        )
        return
    if cue in (5, 6):
        who, points = ("Ada", 100) if cue == 5 else ("Kit", 40)
        title(
            d,
            "spotlight",
            [f"+{round(points*ease(u*3))}"],
            (
                "CONTESTANT  /  " + who.upper()
                if cue == 5
                else "EXPERT  /  " + who.upper()
            ),
            u,
        )
        text_ribbon(
            d,
            "spotlight",
            "Correct answer." if cue == 5 else "A correct suggestion earns points.",
            0.73,
        )
        for i in range(7):
            a = i * 2 * pi / 7
            z = (t * 0.3 + i * 0.1) % 1
            spark(
                d,
                629 + (35 + z * 70) * cos(a),
                354 + (35 + z * 70) * sin(a),
                3 + 6 * (1 - z),
                gold,
            )
        return
    plaque(d, "spotlight", (58, 108, 756, 547))
    if cue == 1:
        heading(d, "spotlight", "IN THE HOT SEAT", "Tonight’s contestant")
        d.rounded_rectangle((114, 303, 679, 462), 12, fill=ink, outline=gold, width=3)
        for i in range(18):
            for y in [314, 450]:
                dot(
                    d,
                    134 + i * 31,
                    y,
                    3.8,
                    cream if (i + int(t * 3)) % 4 else "#a56a52",
                )
        txt(d, (395, 380), "Ada", face, 86, 460, cream, "mm")
    elif cue in (3, 4):
        name = "EXPERT  ·  KIT" if cue == 3 else "CONTESTANT  ·  ADA"
        heading(
            d, "spotlight", name, "Which planet is famous", "for its prominent rings?"
        )
        for i, label in enumerate(["Saturn", "Mars", "Mercury", "Venus"]):
            x = 102 + 292 * (i % 2)
            y = 329 + 73 * (i // 2)
            chosen = i == 0 and u > 0.34
            d.rounded_rectangle(
                (x, y, x + 262, y + 57),
                7,
                fill=gold if chosen else ink,
                outline=gold if chosen else pink,
                width=2,
            )
            txt(
                d,
                (x + 131, y + 29),
                label,
                face,
                31,
                234,
                ink if chosen else cream,
                "mm",
            )
        txt(
            d,
            (99, 499),
            "Send a suggestion." if cue == 3 else "Make the final choice.",
            "dmsans",
            26,
            613,
            pink,
        )
    else:
        heading(d, "spotlight", "CURTAIN CALL", "Most points wins.")
        for i, name in enumerate(["Ada", "Kit", "Jo"]):
            x = 208 + 180 * i
            person(d, x, 473, 1.36, [gold, pink, "#bb739a"][i], cream, t + i, 0.65)
            txt(d, (x, 503), name, face, 29, 140, cream, "mm")


def text_ribbon(d, mode, text, width_fraction):
    face, cream, edge, ink, _ = PALETTE[mode]
    w = min(
        round(1280 * width_fraction),
        round(d.textlength(text, font=font("dmsans", 32))) + 58,
    )
    x, y = 70, 501
    d.rectangle((x, y, x + w, y + 65), fill=ink)
    d.rectangle((x, y, x + 6, y + 65), fill=edge)
    txt(d, (x + 24, y + 31), text, "dmsans", 31, w - 37, cream)


def pigment_drop(d, x, y, color, t):
    frac = (t * 0.7) % 1
    if frac < 0.66:
        dot(d, x, y + 80 * (frac / 0.66) ** 2, 3 + 2 * frac, color)
    else:
        r = 4 + 26 * (frac - 0.66) / 0.34
        d.ellipse(
            (x - r, y + 80 - r * 0.22, x + r, y + 80 + r * 0.22), outline=color, width=2
        )


@lru_cache(maxsize=20)
def master(mode, i):
    return art(f"{mode}-set-{i}.webp").resize(SIZE, Image.Resampling.LANCZOS)


@lru_cache(maxsize=1)
def mist():
    m = Image.new("RGBA", (450, 80))
    d = ImageDraw.Draw(m)
    d.ellipse((19, 24, 415, 56), fill=(224, 196, 218, 37))
    d.ellipse((146, 16, 401, 52), fill=(225, 198, 218, 25))
    return m.filter(ImageFilter.GaussianBlur(10))


@lru_cache(maxsize=1)
def roulette():
    # Only the painted wheel face spins. The brass rim, hub and the pin are fixed.
    wheel_art = master("spotlight", 0)
    box = (876, 189, 1198, 511)
    disk = wheel_art.crop(box)
    mask = Image.new("L", disk.size)
    md = ImageDraw.Draw(mask)
    md.ellipse((1, 1, 320, 320), fill=255)
    md.ellipse((138, 138, 184, 184), fill=0)
    return disk, mask, box[:2]


def perform(frame, box, cx, cy, dx, dy):
    """Deform a painted joint on a smooth falloff; border vertices remain fixed."""
    x, y, r, b = box
    w, h = r - x, b - y
    xs = list(range(0, w, 32)) + [w]
    ys = list(range(0, h, 32)) + [h]

    def vertex(x0, y0):
        if x0 in (0, w) or y0 in (0, h):
            return (x0, y0)
        # Softly pin the actor's shoulder while moving the hand or jaw.
        k = exp(
            -(((x + x0 - cx) / (w * 0.22)) ** 2) - ((y + y0 - cy) / (h * 0.28)) ** 2
        )
        return (x0 - dx * k, y0 - dy * k)

    grid = {(a, b): vertex(a, b) for a in xs for b in ys}
    mesh = [
        ((a, b, c, e), (*grid[a, b], *grid[a, e], *grid[c, e], *grid[c, b]))
        for a, c in zip(xs, xs[1:])
        for b, e in zip(ys, ys[1:])
    ]
    patch = frame.crop(box)
    moved = patch.transform(
        (w, h), Image.Transform.MESH, mesh, Image.Resampling.BILINEAR
    )
    frame.paste(moved, (x, y))


def action_plate(mode, i, cue, u, t):
    im = master(mode, i).copy()
    d = ImageDraw.Draw(im)
    phase = sin(4 * t)
    if mode == "bloodmoon":
        if i == 0:
            m = mist()
            for k in range(3):
                px = int(((k * 431 + t * 21) % 1510) - 195)
                py = 480 + int(sin(t * 0.8 + k) * 9) + k * 42
                im.paste(m, (px, py), m)
        elif i == 1:
            perform(
                im, (628, 198, 907, 421), 760, 263, 4 * sin(2 * t), -11 * sin(1.6 * t)
            )
            perform(im, (978, 103, 1157, 243), 1062, 182, 0, 2.8 * abs(sin(t * 8)))
        elif i == 2:
            # Fangs in the Oracle's glass catch the light.
            spark(
                d, 840 + 9 * sin(t), 438 + 5 * sin(2 * t), 5 + 2 * sin(4 * t), "#ffe1d6"
            )
        elif i == 3:
            glow = (239, round(161 + 17 * sin(5 * t)), 118)
            dot(d, 741, 544, 3 + abs(2 * sin(4 * t)), glow)
        elif i == 5:
            perform(
                im, (404, 234, 783, 561), 661, 351, 10 * sin(t * 2), -13 * sin(t * 2)
            )
    elif mode == "spotlight" and i == 0:
        disk, mask, pos = roulette()
        angle = 598 * ease(u) if cue == 2 else 19 * t
        im.paste(disk.rotate(angle, resample=Image.Resampling.BILINEAR), pos, mask)
    elif mode == "spotlight" and i == 1:
        perform(im, (854, 288, 1099, 600), 990, 438, 0, 3.2 * sin(2.5 * t))
    elif mode == "dontlook" and i == 2:
        perform(im, (405, 198, 820, 466), 545, 350, 18 * phase, -7 * phase)
        perform(im, (672, 355, 1150, 644), 821, 515, -13 * phase, 12 * phase)
    elif mode == "dontlook" and i == 0:
        perform(im, (735, 273, 1055, 600), 911, 471, 10 * phase, -13 * phase)
        perform(im, (961, 316, 1278, 575), 1213, 470, -15 * phase, 7 * phase)
    elif mode == "brain" and i == 0:
        # Light travels along the hand-etched lab wiring and up toward the summit.
        route = [(357, 622), (587, 622), (650, 581), (707, 581), (783, 533), (841, 533)]
        progress = (t * 0.43) % 1 * (len(route) - 1)
        j = min(len(route) - 2, int(progress))
        a, b = route[j : j + 2]
        mix = progress - j
        dot(d, a[0] + mix * (b[0] - a[0]), a[1] + mix * (b[1] - a[1]), 3, "#d6ff85")
        perform(im, (966, 250, 1157, 466), 1068, 350, 2 * sin(2 * t), -4 * sin(2 * t))
    elif mode == "shade" and i == 2:
        perform(im, (741, 170, 1071, 570), 867, 391, -7 * sin(2 * t), 6 * sin(2 * t))
    return im


# Each cue is a shot selection; actors, action and marks run against the recorded line.
SETS = {
    "bloodmoon": [0, 1, 1, 0, 0, 2, 4, 5, 0, 0],
    "shade": [0, 0, 1, 2, 0, 1, 0, 1, 2, 0],
    "dontlook": [1, 1, 0, 0, 0, 2, 2, 1, 1, 1],
    "brain": [0, 1, 1, 0, 1, 0, 2, 2],
    "spotlight": [0, 1, 0, 1, 1, 2, 2, 0, 0],
}


def render(mode, cue, u, seconds):
    u = max(0, min(1, u))
    i = SETS[mode][cue]
    if mode == "bloodmoon" and cue == 5 and u >= 0.48:
        i = 3
    plate = action_plate(mode, i, cue, u, seconds)
    frame = (
        plate
        if mode == "dontlook" and cue in (2, 3)
        else camera(plate, u, 0.042, (8 if cue % 2 else -8, -3))
    )
    d = ImageDraw.Draw(frame)
    if mode == "bloodmoon":
        blood(d, cue, u, seconds)
    elif mode == "shade":
        shade(d, frame, cue, u, seconds)
    elif mode == "dontlook":
        dontlook(d, cue, u, seconds)
    elif mode == "brain":
        brain(d, cue, u, seconds)
    else:
        spotlight(d, cue, u, seconds)
    return frame
