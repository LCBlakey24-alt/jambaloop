"""Five game-specific illustrated action sequences. All motion is rendered offline."""

import math
from functools import lru_cache

from PIL import Image, ImageDraw, ImageOps

from filmkit import art, ease, fit_text, font

W, H = 1280, 720
CYAN, PINK = "#58f5ed", "#ff45bd"
GOLD, CREAM = "#ffcf51", "#fff2cf"
BLUE, INK, LIME = "#1946bd", "#112250", "#d9ff46"
FACES = {
    "quizrace": "barlowcondensed",
    "showdown": "unbounded",
    "catchup": "chakrapetch",
    "potato": "lilitaone",
    "sketch": "caveat",
}


@lru_cache(maxsize=32)
def plate(mode, shot):
    """Different lenses on a full-size painted environment; movement uses a crop."""
    image = art("action-" + mode + ".webp")
    if mode == "sketch-second":
        # The TV receives the artist's live strokes. Replace its stock pencil test
        # with paper sampled from the same painting before moving the camera.
        image = image.copy()
        blank = image.crop((615, 39, 647, 96)).resize(
            (330, 229), Image.Resampling.BILINEAR
        )
        image.paste(blank, (646, 35))
    # Restrict image size variation to a small, precalculated set of camera setups.
    factor = [1.035, 1.14, 1.075, 1.19][shot % 4]
    return image.resize(
        (round(W * factor), round(H * factor)), Image.Resampling.LANCZOS
    )


def scene(mode, shot, u):
    bg = plate(mode, shot)
    x = round((bg.width - W) * (0.1 + 0.8 * (u if shot % 2 == 0 else 1 - u)))
    y = round((bg.height - H) * (0.34 + 0.19 * u))
    return bg.crop((x, y, x + W, y + H))


def type_at(d, pos, s, face, size, width, color, anchor="lm", outline=None):
    fit_text(
        d,
        pos,
        str(s),
        face,
        size,
        width,
        color,
        anchor=anchor,
        stroke_width=2 if outline else 0,
        stroke_fill=outline,
    )


def title(d, mode, lines, u, x=80, y=154, color="white", edge="#151630", spacing=99):
    for i, line in enumerate(lines):
        slide = round(50 * (1 - ease((u - i * 0.035) * 5)))
        at = (x - slide, y + i * spacing)
        type_at(
            d, (at[0] + 5, at[1] + 6), line, FACES[mode], 109, 840, edge, outline=edge
        )
        type_at(d, at, line, FACES[mode], 109, 840, color, outline=edge)


def label(d, x, y, s, mode, fg, bg, sz=42, span=390):
    f = font(FACES[mode], sz)
    w = min(int(d.textlength(s, font=f)) + 44, span)
    d.rounded_rectangle((x, y, x + w, y + sz + 21), radius=9, fill=bg)
    type_at(d, (x + w / 2, y + (sz + 21) / 2 - 1), s, FACES[mode], sz, w - 22, fg, "mm")


def dial(d, cx, cy, r, p, color, bg, number):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=bg, outline=color, width=6)
    for i in range(30):
        a = math.pi * 2 * i / 30 - math.pi / 2
        length = 16 if i % 5 == 0 else 8
        d.line(
            (
                cx + (r - 10) * math.cos(a),
                cy + (r - 10) * math.sin(a),
                cx + (r - 10 - length) * math.cos(a),
                cy + (r - 10 - length) * math.sin(a),
            ),
            fill=color,
            width=3,
        )
    d.arc(
        (cx - r + 29, cy - r + 29, cx + r - 29, cy + r - 29),
        -90,
        -90 + max(0.1, 360 * p),
        fill=color,
        width=7,
    )
    type_at(d, (cx, cy), number, "chakrapetch", int(r * 0.62), r * 1.5, "white", "mm")


@lru_cache(maxsize=48)
def sprite(name, w, tint=False):
    im = art("action-" + name + ".webp")
    if tint:
        alpha = im.getchannel("A")
        rgb = im.convert("RGB")
        r, g, b = rgb.split()
        im = Image.merge("RGBA", (g, b, r, alpha))
    return im.resize((w, round(w * im.height / im.width)), Image.Resampling.LANCZOS)


def paste(im, s, x, y):
    im.paste(s, (round(x), round(y)), s)


def kart(im, x, road, w, t, cyan=False, boost=False):
    s = sprite("kart", w, cyan)
    y = road - s.height + math.sin(t * 20) * 1.3
    d = ImageDraw.Draw(im)
    if boost:
        for j in range(4):
            l = w * (0.24 + 0.09 * math.sin(t * 15 + j))
            yy = y + s.height * (0.5 + j * 0.075)
            d.polygon(
                [(x + 20, yy - 5), (x - l, yy + 2), (x + 20, yy + 5)],
                fill=[CYAN, "#f5ffca", PINK, "#735dcb"][j],
            )
    paste(im, s, x, y)


def flag(d, x, y, t, scale=1, colour=None):
    """Waving silk: each rectangular patch follows the same travelling wave."""
    cols, rows = 8, 5

    def point(i, j):
        bend = math.sin(t * 5 - i * 0.48) * i / cols * 10 * scale
        return (
            round(x + i * 16 * scale),
            round(y + j * 14 * scale + bend + i * 1.1 * scale),
        )

    d.line(
        (x, y - 4, x, y + 155 * scale), fill="#dde4e1", width=max(3, round(5 * scale))
    )
    for i in range(cols):
        for j in range(rows):
            fill = (colour or "#f7ecea") if colour or (i + j) % 2 == 0 else "#240f32"
            if colour and i in (4, 5):
                fill = {
                    "#ff833a": "#c7502d",
                    "#49dfee": "#29a2c4",
                    "#df68aa": "#b9458a",
                    "#d6eb6b": "#9eb93d",
                }.get(colour, colour)
            d.polygon(
                [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)],
                fill=fill,
            )


def race(mode, i, u, t):
    viewpoint = {
        1: "quizrace-booth",
        3: "quizrace-second",
        5: "quizrace-second",
        7: "quizrace-second",
        8: "quizrace-finish",
    }
    im = scene(viewpoint.get(i, mode), i, u)
    d = ImageDraw.Draw(im)
    if i in (0, 9):
        title(d, mode, ["QUIZ", "RACE"], u, 76, 118, PINK, "#220526", 95)
        for j in range(5):
            x = 760 + j * 65
            d.ellipse(
                (x, 80, x + 40, 120),
                fill=CYAN if u > (j + 1) * 0.13 else "#492544",
                outline="#102233",
                width=4,
            )
        kart(im, 270 + 390 * ease(u), 650, 550, t, boost=i == 9)
    elif i == 1:
        # Vince and his desk share the booth. The illuminated meter follows his commentary.
        label(d, 73, 65, "VINCE  /  ON AIR", mode, "#12132e", CYAN, 47, 512)
        for j in range(24):
            h = (
                11
                + abs(math.sin(t * 5.2 + j * 0.35) * math.cos(t * 1.7 + j * 0.21)) * 49
            )
            x = 82 + j * 11
            d.rounded_rectangle(
                (x, 569 - h, x + 7, 569), 2, fill=PINK if h > 37 else CYAN
            )
    elif i == 3:
        # Split view of one actual quiz input and one symbol-match input.
        for j, (x, caption) in enumerate([(120, "QUIZ"), (680, "SYMBOL")]):
            d.rounded_rectangle(
                (x, 65, x + 455, 414),
                26,
                fill="#160929",
                outline=PINK if j == 0 else CYAN,
                width=5,
            )
            type_at(
                d, (x + 32, 116), caption, FACES[mode], 48, 290, CYAN if j else PINK
            )
        type_at(d, (346, 201), "6 × 7", FACES[mode], 76, 310, "white", "mm")
        for j, val in enumerate(["36", "42", "49"]):
            x = 145 + 137 * j
            d.rounded_rectangle(
                (x, 286, x + 116, 361),
                8,
                fill=CYAN if j == 1 and u > 0.24 else "#41315e",
            )
            type_at(
                d,
                (x + 58, 323),
                val,
                FACES[mode],
                50,
                95,
                "#100e2b" if j == 1 and u > 0.24 else "white",
                "mm",
            )

        def diamond(cx, cy, s, col):
            d.polygon(
                [(cx, cy - s), (cx + s, cy), (cx, cy + s), (cx - s, cy)], fill=col
            )

        diamond(907, 195, 45, GOLD)
        for j in range(3):
            cx = 773 + 132 * j
            d.rounded_rectangle(
                (cx - 49, 286, cx + 49, 364),
                8,
                fill=CYAN if j == 1 and u > 0.68 else "#41315e",
            )
            if j == 0:
                d.ellipse((cx - 18, 306, cx + 18, 342), fill=GOLD)
            elif j == 1:
                diamond(cx, 324, 23, GOLD)
            else:
                d.polygon([(cx, 299), (cx + 24, 344), (cx - 24, 344)], fill=GOLD)
    elif i in (5, 7):
        if i == 5:
            txt = "BOOST ARMED" if u < 0.52 else "CORRECT   ×2"
            val = "×1" if u < 0.52 else "×2"
            power = 0.30 + ease((u - 0.43) * 3) * 0.68
        else:
            streak = min(5, 1 + int(u * 5))
            txt = "STREAK   " + str(streak)
            val = "FIRE" if streak == 5 else ("BOOST" if streak >= 3 else str(streak))
            power = streak / 5
        label(d, 748, 80, txt, mode, "#12132e", CYAN if i == 5 else PINK, 40, 470)
        dial(d, 1081, 465, 86, power, CYAN, "#150e28", val)
        # Light streaks below the horizon travel outward as the kart accelerates.
        for j in range(5):
            v = (t * 0.82 + j * 0.23) % 1
            x = 815 + 330 * v
            y = 315 + 143 * v
            d.line(
                (x, y, x + 10 + 38 * power * v, y + 7 + 17 * v),
                fill=CYAN if j % 2 else PINK,
                width=2,
            )
    elif i == 8:
        label(d, 75, 66, "FINAL SPRINT", mode, "#180929", PINK, 48, 500)
        # The track is viewed vertically. Draw both wheel sets, rear wings and cockpits.
        for j, (px, py, col) in enumerate(
            [(95 + 1000 * ease(u), 315, PINK), (278 + 655 * ease(u), 451, CYAN)]
        ):
            x = round(px)
            y = py
            for dx in (-53, 37):
                for dy in (-36, 23):
                    d.rounded_rectangle(
                        (x + dx, y + dy, x + dx + 29, y + dy + 16),
                        5,
                        fill="#0e0b1b",
                        outline="#ab9fba",
                        width=2,
                    )
            d.polygon(
                [
                    (x - 55, y - 16),
                    (x - 27, y - 24),
                    (x + 2, y - 21),
                    (x + 53, y - 9),
                    (x + 81, y),
                    (x + 53, y + 9),
                    (x + 2, y + 21),
                    (x - 27, y + 24),
                    (x - 55, y + 16),
                ],
                fill=col,
                outline="#27182b",
                width=3,
            )
            d.rounded_rectangle(
                (x - 67, y - 29, x - 54, y + 29),
                3,
                fill=col,
                outline="#200e2c",
                width=2,
            )
            d.rounded_rectangle(
                (x + 53, y - 29, x + 62, y + 29),
                3,
                fill=col,
                outline="#200e2c",
                width=2,
            )
            d.ellipse(
                (x - 12, y - 14, x + 14, y + 14),
                fill="#230f35",
                outline="#ece6ff",
                width=2,
            )
            d.arc((x - 10, y - 10, x + 12, y + 10), 250, 100, fill="#9dffff", width=4)
    else:
        if i == 2:
            lbl = "ON THE GRID"
            a = 220 + 330 * ease(u)
            b = 410 + 155 * ease(u)
        elif i == 4:
            lbl = "QUICK ANSWER" if u < 0.57 else "BRAKES"
            a = 40 + 660 * ease(min(1, u * 1.7))
            b = 285 + 400 * u
        elif i == 5:
            lbl = "BOOST ARMED" if u < 0.45 else "CORRECT   ×2"
            a = 160 + 655 * ease((u - 0.35) / 0.65)
            b = 400 + 175 * u
        elif i == 6:
            lbl = "NUDGE" if u < 0.56 else "SHIELD"
            a = 120 + 430 * u
            b = 320 + 240 * u
        elif i == 7:
            lbl = "STREAK   " + str(min(5, 1 + int(u * 5)))
            a = 140 + 605 * ease(u)
            b = 360 + 180 * u
        else:
            lbl = "FINAL SPRINT"
            a = 175 + 690 * ease(u)
            b = 300 + 457 * ease(u)
        label(d, 78, 70, lbl, mode, "#130b2a", CYAN if i in (5, 6) else PINK, 55, 560)
        if i == 8:
            flag(d, 1050, 91, t, 1.3)
        kart(im, b, 506, 290, t, True)
        kart(im, a, 635, 400, t, False, i in (5, 7, 8) and u > 0.45)
        if i == 6 and u > 0.5:
            cx = b + 145
            cy = 443
            d.arc((cx - 165, cy - 66, cx + 165, cy + 70), 12, 344, fill=CYAN, width=7)
    return im


def render(mode, cue, u, seconds):
    u = min(1.0, max(0.0, u))
    if mode == "quizrace":
        return race(mode, cue, u, seconds)
    if mode == "showdown":
        return showdown(mode, cue, u, seconds)
    if mode == "catchup":
        return catch(mode, cue, u, seconds)
    if mode == "sketch":
        return sketch(mode, cue, u, seconds)
    if mode == "potato":
        return potato(mode, cue, u, seconds)
    raise ValueError(mode)


def phone(d, x, y, w, h, edge, fill="#09183c"):
    d.rounded_rectangle((x + 6, y + 8, x + w + 6, y + h + 8), 25, fill="#0c1232")
    d.rounded_rectangle((x, y, x + w, y + h), 25, fill=fill, outline=edge, width=6)
    d.rounded_rectangle((x + w * 0.36, y + 12, x + w * 0.64, y + 18), 3, fill=edge)
    d.rounded_rectangle(
        (x + w * 0.39, y + h - 16, x + w * 0.61, y + h - 12), 2, fill=edge
    )


def showdown(mode, i, u, t):
    im = scene("showdown-second" if i in (0, 1, 6) else mode, i, u)
    d = ImageDraw.Draw(im)
    face = FACES[mode]
    palette = ["#ff91ae", "#96bcff", "#83edc0", "#ffd381"]
    captains = ["MAX", "POPPY", "BAZ", "CLIVE"]
    if i in (0, 6):
        title(d, mode, ["TEAM", "SHOWDOWN"], u, 76, 147, "#fff2cf", INK, 107)
        for j in range(2 if i == 0 else 5):
            x = 40 + j * (350 if i == 0 else 192)
            flag(
                d,
                x,
                438 + math.sin(j * 2) * 35 + 16 * (1 - ease(u * 3)),
                t + j,
                1.25,
                palette[j % 2],
            )
        if i == 6:
            label(d, 86, 330, "TEAM VICTORY", mode, INK, CYAN, 34, 530)
    elif i == 1:
        n = 2 + int(u > 0.30) + int(u > 0.62)
        label(d, 74, 64, "PICK YOUR SIDES", mode, INK, "#fff5de", 36, 670)
        for j in range(n):
            x = 76 + j * 239
            flag(d, x, 250 + 18 * math.sin(t + j), t + j, 1.4, palette[j])
            type_at(d, (x + 52, 460), captains[j], face, 42, 190, "white", "mm", INK)
        type_at(d, (80, 555), str(n) + " TEAMS", face, 57, 690, "white", outline=INK)
    elif i in (2, 3):
        w = 296
        y = 124
        for j, (x, prompt, options) in enumerate(
            [(95, "5 + 7", ["11", "12"]), (465, "3 × 8", ["24", "28"])]
        ):
            phone(d, x, y, w, 403, CYAN)
            type_at(d, (x + w / 2, y + 64), "TEAM RUBY", face, 25, w - 38, palette[0], "mm")
            type_at(
                d,
                (x + w / 2, y + 150),
                prompt if i == 2 else ["MIA", "JO"][j],
                face,
                64,
                w - 45,
                "white",
                "mm",
            )
            for k in range(2):
                picked = (k == (1 if j == 0 else 0)) and u > 0.36 + j * 0.12
                col = CYAN if picked else "#21336c"
                d.rounded_rectangle(
                    (x + 31, y + 211 + 66 * k, x + w - 31, y + 264 + 66 * k),
                    8,
                    fill=col,
                )
                txt = (
                    options[k]
                    if i == 2
                    else (["LOCKED", "—"][k] if j == 0 else ["—", "LOCKED"][k])
                )
                if i == 3:
                    col = CYAN if txt == "LOCKED" and u > 0.4 else "#21336c"
                    d.rounded_rectangle(
                        (x + 31, y + 211 + 66 * k, x + w - 31, y + 264 + 66 * k),
                        8,
                        fill=col,
                    )
                type_at(
                    d,
                    (x + w / 2, y + 237 + 66 * k),
                    txt,
                    face,
                    30,
                    w - 80,
                    INK if col == CYAN else "white",
                    "mm",
                )
        if i == 2 and u > 0.63:
            label(
                d,
                113,
                552,
                "SHARED PLAY  ·  SAME TV QUESTION",
                mode,
                INK,
                "#fff2cf",
                27,
                737,
            )
        if i == 3 and u > 0.52:
            label(
                d, 113, 552, "SPEED BONUS  ·  IF ENABLED", mode, INK, "#fff2cf", 29, 719
            )
    elif i == 4:
        d.rounded_rectangle(
            (76, 97, 910, 522), 22, fill="#0b2158", outline=CYAN, width=4
        )
        type_at(d, (118, 162), "ROUND AVERAGES", face, 47, 740, "white")
        for j, (who, points) in enumerate([("RUBY", 50), ("SAPPHIRE", 0)]):
            x = 130 + j * 218
            type_at(d, (x, 265), who, face, 32, 176, palette[j])
            type_at(
                d, (x, 354), str(round(points * ease(u * 3))), face, 81, 200, "white"
            )
        d.line((551, 227, 551, 433), fill="#586d93", width=3)
        type_at(d, (696, 261), "RUBY WINS", face, 31, 214, palette[0], "mm")
        type_at(
            d,
            (696, 359),
            "+1" if u >= 0.40 else "…",
            face,
            95,
            240,
            GOLD,
            "mm",
        )
        label(d, 119, 546, "RUBY: (100 + 0) ÷ 2 = 50" if u < 0.60 else "TIED AVERAGES? NO ROUND POINT.", mode, INK, "#fff2cf", 31, 752)
    else:
        d.polygon([(63, 83), (924, 83), (849, 512), (63, 512)], fill="#0b2158")
        type_at(d, (110, 155), "ROUND WINS", face, 46, 670, "white")
        for j, (name, pts) in enumerate([("RUBY", 3), ("SAPPHIRE", 2)]):
            y = 253 + j * 120
            k = ease((u - j * 0.1) * 2.1)
            type_at(d, (111, y), name, face, 28, 205, palette[j])
            d.rounded_rectangle(
                (115, y + 30, 119 + round(520 * pts / 3 * k), y + 60),
                8,
                fill=palette[j],
            )
            type_at(d, (752, y + 38), str(round(pts * k)), face, 42, 145, "white", "mm")
    return im


@lru_cache(maxsize=48)
def relay_cel(step, height, chaser):
    atlas = art("action-relay-cels.webp")
    cw, ch = atlas.width // 2, atlas.height // 2
    x = (step % 2) * cw
    y = (step // 2) * ch
    cel = atlas.crop((x, y, x + cw, y + ch))
    cel = cel.crop(cel.getchannel("A").getbbox())
    if chaser:
        # Re-ink only the lime singlet/shoe highlights, retaining skin and ink tones.
        pixels = []
        for r, g, b, a in cel.getdata():
            if g > 90 and g > 1.12 * r and g > 1.5 * b:
                pixels.append((round(r * 0.50), g, min(255, round(g * 1.16)), a))
            else:
                pixels.append((r, g, b, a))
        cel.putdata(pixels)
    w = round(cel.width * height / cel.height)
    scaled = cel.resize((w, height), Image.Resampling.LANCZOS)
    # Align head/torso across cels while allowing the stride silhouette to change.
    top = scaled.getchannel("A").crop((0, 0, w, max(1, int(height * 0.17))))
    l, _, r, _ = top.getbbox()
    return scaled, round((l + r) / 2)


def runner(im, px, base, scale, cycle, vest):
    phase = (cycle / (2 * math.pi)) % 1
    index = min(3, int(phase * 4))
    cel, anchor = relay_cel(index, round(172 * scale), vest != LIME)
    bob = round(3 * (1 - math.cos(phase * 4 * math.pi)) * scale)
    paste(im, cel, px - anchor, base - cel.height - bob)


def catch(mode, i, u, t):
    colors = [LIME, "#63e6fb"]
    face = FACES[mode]
    relay = i in (1, 6)
    im = scene("catchup-second" if relay else mode, i, u)
    d = ImageDraw.Draw(im)
    if i in (0, 8):
        title(d, mode, ["CATCH", "UP"], u, 82, 146, LIME, "#102454", 99)
        runner(im, 470 + 410 * ease(u), 588, 1.48, t * 10, colors[0])
        runner(im, 315 + 275 * ease(u), 647, 1.6, t * 10 + 0.9, colors[1])
    elif relay:
        label(
            d,
            73,
            66,
            "SIDE A  •  SET THE TARGET" if i == 1 else "SWAP SIDES",
            mode,
            INK,
            LIME,
            37,
            679,
        )
        label(
            d,
            67,
            530,
            "A  →  B" if i == 6 else "A  /  B",
            mode,
            CYAN,
            "#091747",
            47,
            360,
        )
        # Travelling handover ticks follow the baton across the relay cutaway.
        for j in range(3):
            x = 407 + int((u * 325 + j * 22) % 305)
            d.line([(x, 528), (x + 9, 518), (x, 508)], fill=LIME, width=3)
    elif i == 2:
        dial(
            d,
            283,
            260,
            130,
            max(0.0, 1 - t / 60),
            "#b8ff4b",
            "#101747",
            str(max(0, 60 - int(t))),
        )
        label(d, 507, 122, "60-SECOND HEAT", mode, INK, LIME, 39, 650)
        label(d, 507, 203, "ANY TEAMMATE CAN ANSWER", mode, "white", INK, 29, 695)
        runner(im, 250 + 505 * u, 633, 1.53, t * 10, colors[0])
    elif i in (3, 4):
        frozen = i == 4 and 0.23 < u < 0.77
        points = 4 + int(i == 4 or u > 0.47)
        label(d, 80, 72, "SIDE A   /   TARGET", mode, INK, LIME, 38, 635)
        d.rounded_rectangle((78, 159, 387, 390), 12, fill=INK, outline=LIME, width=4)
        type_at(d, (230, 265), str(points), face, 145, 220, "white", "mm")
        k = 0.23 if frozen else (u - 0.54 if i == 4 and u >= 0.77 else u)
        runner(im, 356 + 470 * k, 622, 1.57, 2.3 if frozen else k * 58, colors[0])
        if frozen:
            label(d, 532, 175, "SIDE FROZEN", mode, INK, "#b0f2ff", 44, 470)
        elif i == 3 and u > 0.45:
            label(d, 468, 178, "CORRECT   +1", mode, INK, LIME, 43, 510)
    else:
        target = 5
        advances = u * 7 if i == 7 else 1 + u * 4
        chase = min(6 if i == 7 else 4, int(advances))
        distance = max(0.0, chase - 1 + ease(min(1.0, (advances - chase) * 4)))
        label(d, 77, 63, "TARGET  " + str(target), mode, INK, LIME, 45, 380)
        label(d, 510, 63, "CHASE  " + str(chase), mode, INK, "#62dcfa", 45, 385)
        line = 234 + target * 109
        d.line((line, 282, line, 624), fill=LIME, width=6)
        for j in range(7):
            d.ellipse((line - 6, 282 + j * 48, line + 6, 294 + j * 48), fill="white")
        runner(im, 234 + distance * 109, 616, 1.62, t * 10, colors[1])
        if i == 7 and chase >= 5:
            label(
                d,
                718,
                194,
                "TARGET BEATEN" if chase > 5 else "LEVEL",
                mode,
                INK,
                "#fbf2ce",
                33,
                486,
            )
    return im


def pencil(d, x, y, size=1):
    """The pencil tip remains attached to the actual growing ink path."""

    def pts(coords):
        return [(x + dx * size, y + dy * size) for dx, dy in coords]

    for shape, col in [
        ([(0, 0), (10, -34), (39, -18)], "#deaf73"),
        ([(10, -34), (102, -138), (133, -113), (39, -18)], "#205aa9"),
        ([(14, -30), (108, -134), (115, -128), (21, -23)], "#69b6dd"),
        ([(103, -139), (115, -152), (148, -129), (133, -113)], "#c73b59"),
        ([(0, 0), (3, -11), (13, -6)], "#293958"),
    ]:
        d.polygon(pts(shape), fill=col)


def oval(cx, cy, rx, ry, n=46):
    return [
        (
            cx + rx * math.cos(j * 2 * math.pi / n),
            cy + ry * math.sin(j * 2 * math.pi / n),
        )
        for j in range(n + 1)
    ]


def octopus(d, p, x=594, y=316, size=1, with_pen=True):
    # The actual prompt is in the family pack. Eight individually inked tentacles.
    paths = []

    def curve(p0, p1, p2, p3, n=22):
        def at(t, k):
            return (
                (1 - t) ** 3 * p0[k]
                + 3 * (1 - t) ** 2 * t * p1[k]
                + 3 * (1 - t) * t * t * p2[k]
                + t**3 * p3[k]
            )

        return [(at(j / n, 0), at(j / n, 1)) for j in range(n + 1)]

    # The bulbous head narrows at the mantle; eight curling arms spread below.
    paths.append(
        curve((-47, -4), (-98, -42), (-82, -126), (-6, -125))
        + curve((-6, -125), (76, -130), (92, -49), (45, -6))[1:]
    )
    for j in range(8):
        side = -1 if j < 4 else 1
        order = j if side == -1 else 7 - j
        start = (side * (48 - order * 12), -4 + order * 2)
        tip = (side * (124 - order * 32), 9 + order * 14)
        bend = (tip[0] + side * 13, tip[1] - 13)
        paths.append(
            curve(
                start,
                (start[0] + side * 11, 36 + order * 10),
                (tip[0] + side * 17, tip[1] + 22),
                tip,
            )
            + curve(
                tip, (tip[0], tip[1] - 9), bend, (tip[0] + side * 15, tip[1] - 4), 7
            )[1:]
        )
    paths.extend(
        [
            oval(-28, -61, 8, 11),
            oval(28, -61, 8, 11),
            [
                (-13 + 26 * k / 18, -42 + 7 * math.sin(math.pi * k / 18))
                for k in range(19)
            ],
        ]
    )
    lengths = [len(path) for path in paths]
    remaining = sum(lengths) * min(1.0, max(0.0, p))
    tip = None
    for path in paths:
        count = min(len(path), math.ceil(remaining))
        remaining -= len(path)
        if count <= 0:
            break
        coords = [(x + xx * size, y + yy * size) for xx, yy in path[:count]]
        if len(coords) > 1:
            d.line(coords, fill="#17468e", width=round(size * 5.2), joint="curve")
        tip = coords[-1]
    if tip and with_pen:
        pencil(d, *tip, 1.02)


def sketch(mode, i, u, t):
    group = i in (1, 4, 6, 7)
    im = scene("sketch-second" if group else mode, i, u)
    d = ImageDraw.Draw(im)
    if group and i != 1:
        # Transform the drawing surface into this shot's camera coordinates.
        bg = plate("sketch-second", i)
        sc = bg.width / 1312
        ox = round((bg.width - W) * (0.1 + 0.8 * (u if i % 2 == 0 else 1 - u)))
        oy = round((bg.height - H) * (0.34 + 0.19 * u))
        tv_progress = ease(0.36 + 0.64 * u) if i == 4 else 1.0
        octopus(d, tv_progress, 805 * sc - ox, 180 * sc - oy, 0.94 * sc, False)
    if i == 0:
        title(d, mode, ["Sketch Sprint"], u, 193, 236, "#143b82", "#ffedc5", 100)
        octopus(d, ease((u - 0.08) * 1.5), 650, 442, 0.98)
    elif i == 1:
        phone(d, 78, 72, 383, 495, "#253c70", "#fcf1d7")
        type_at(d, (268, 198), "Artist only", FACES[mode], 60, 316, "#b6294d", "mm")
        type_at(d, (267, 322), "Octopus", FACES[mode], 81, 335, "#173d80", "mm")
        # A diagonal paper seal slides away to reveal the private word.
        if u < 0.48:
            x = 99 - round(620 * ease(u / 0.48))
            d.rounded_rectangle((x, 260, x + 340, 391), 12, fill="#2e5c9f")
            type_at(
                d, (x + 170, 325), "Secret word", FACES[mode], 53, 314, "white", "mm"
            )
    elif i in (2, 3):
        octopus(
            d,
            0.02 + 0.98 * ease(u * 0.98) if i == 2 else 0.25 + 0.75 * ease(u),
            650,
            378,
            1.58,
        )
        if i == 3:
            for j, txt in enumerate(["No letters", "No numbers", "No talking"]):
                if u >= j * 0.24:
                    type_at(
                        d,
                        (299 + j * 262, 535),
                        txt,
                        FACES[mode],
                        45,
                        231,
                        "#ad3652",
                        "mm",
                    )
    elif i == 4:
        phone(d, 65, 72, 383, 509, "#163b80", "#fcf1dc")
        type_at(d, (255, 192), "Your guess", FACES[mode], 55, 311, "#163b80", "mm")
        word = "Octopus"
        typed = word[: min(len(word), int(max(0.0, u - 0.1) * 11))]
        d.rounded_rectangle(
            (99, 255, 414, 347), 9, fill="#e0e9eb", outline="#5984a5", width=3
        )
        type_at(d, (124, 298), typed or "…", FACES[mode], 52, 277, "#1a4474")
        type_at(d, (251, 437), "5 guesses each", FACES[mode], 43, 304, "#ae334d", "mm")
    elif i == 5:
        for j, (place, pts) in enumerate(
            [("First", 150), ("Second", 100), ("Next", 75)]
        ):
            x = 266 + j * 259
            y = 227 + (j % 2) * 41
            if u > j * 0.18:
                type_at(d, (x, y), place, FACES[mode], 57, 218, "#9a3453", "mm")
                type_at(
                    d,
                    (x, y + 85),
                    "+" + str(round(pts * ease((u - j * 0.18) * 3.1))),
                    FACES[mode],
                    83,
                    216,
                    "#143e82",
                    "mm",
                )
                d.line((x - 66, y + 133, x + 68, y + 122), fill="#2365a7", width=4)
    elif i == 6:
        d.rounded_rectangle(
            (60, 85, 515, 339), 26, fill="#fff0ce", outline="#142e69", width=5
        )
        type_at(d, (288, 157), "Artist bonus", FACES[mode], 66, 400, "#1c4988", "mm")
        type_at(
            d,
            (284, 263),
            "+" + str(round(50 * ease(u * 2))),
            FACES[mode],
            94,
            320,
            "#bd3c54",
            "mm",
        )
    elif i == 7:
        label(d, 78, 78, "Next artist", mode, "#fff4d9", "#244a85", 52, 415)
        pencil(d, 390 + 492 * ease(u), 407 - 94 * math.sin(math.pi * u), 1.25)
    else:
        type_at(d, (649, 212), "Artists, ready?", FACES[mode], 96, 720, "#19488d", "mm")
        octopus(d, ease(u * 1.3), 634, 415, 1.19)
    return im


@lru_cache(maxsize=140)
def flying_spud(width, angle, burned=False):
    raw = sprite("spud", width)
    if burned:
        alpha = raw.getchannel("A")
        raw = ImageOps.colorize(ImageOps.grayscale(raw), "#2c202b", "#996643").convert(
            "RGBA"
        )
        raw.putalpha(alpha)
    return raw.rotate(angle, Image.Resampling.BICUBIC, expand=True)


def toss(im, x, y, w, angle, burned=False):
    s = flying_spud(w, round(angle / 3) * 3, burned)
    paste(im, s, x - s.width / 2, y - s.height / 2)


def chef_badge(d, x, y, name, index, active):
    r = 50
    colors = ["#578b88", "#b83f43", "#93546b", "#455680"]
    skin = ["#b67e54", "#ebc399", "#ab6e4f", "#db9976"]
    d.ellipse(
        (x - r - 5, y - r - 5, x + r + 5, y + r + 5),
        fill=GOLD if active else "#4b2933",
        outline="#682735",
        width=3,
    )
    d.ellipse((x - r, y - r, x + r, y + r), fill=colors[index])
    d.pieslice((x - 41, y + 13, x + 41, y + 77), 185, 355, fill="#eee1b6")
    d.ellipse(
        (x - 20, y - 19, x + 20, y + 25), fill=skin[index], outline="#592b32", width=2
    )
    d.rounded_rectangle((x - 20, y - 31, x + 20, y - 12), 5, fill="#fff0c8")
    for hx, hy in [(-14, -31), (0, -37), (14, -30)]:
        d.ellipse((x + hx - 11, y + hy - 10, x + hx + 11, y + hy + 11), fill="#fff0c8")
    for e in (-7, 7):
        d.ellipse((x + e - 2, y - 3, x + e + 2, y + 1), fill="#43242a")
    d.arc((x - 9, y + 3, x + 9, y + 16), 4, 176, fill="#713739", width=3)
    type_at(d, (x, y + 72), name, "lilitaone", 34, 124, CREAM, "mm", "#5e2730")


def potato(mode, i, u, t):
    close = i in (0, 3, 5, 7)
    im = scene("potato-second" if close else mode, i, u)
    d = ImageDraw.Draw(im)
    if i in (0, 7):
        if i == 0:
            title(d, mode, ["Hot", "Potato!"], u, 76, 153, GOLD, "#6c2130", 100)
        else:
            label(d, 88, 74, "Go!", mode, GOLD, "#672b2b", 76, 342)
        toss(
            im, 353 + 496 * ease(u), 440 - 176 * math.sin(math.pi * u), 383, 26 - 44 * u
        )
    elif i in (1, 6):
        # The potato traverses the circle along an airborne arc between holders.
        cx, cy = 682, 320
        pos = [(315, 301), (571, 146), (969, 243), (854, 487)]
        d.ellipse((259, 108, 1039, 518), fill="#672d28", outline="#d78b50", width=6)
        pairs = [(0, 2), (2, 1), (1, 3)]
        j = min(2, int(u * 3)) if i == 6 else 0
        v = u * 3 - j if i == 6 else min(1.0, u * 1.3)
        a, b = pairs[j]
        for k, ((x, y), n) in enumerate(zip(pos, ["Mia", "Jo", "Sol", "Ali"])):
            chef_badge(d, x, y, n, k, k == (a if v < 0.6 else b))
        sx, sy = pos[a]
        tx, ty = pos[b]
        f = ease(v)
        toss(
            im,
            sx + (tx - sx) * f,
            sy + (ty - sy) * f - 28 - 93 * math.sin(math.pi * f),
            189,
            17 * math.sin(math.pi * f),
        )
    elif i == 2:
        phone(d, 89, 98, 405, 472, GOLD, "#652b2d")
        type_at(d, (292, 185), "Your question", FACES[mode], 46, 330, CREAM, "mm")
        type_at(d, (292, 268), "8 + 5 = ?", FACES[mode], 65, 334, GOLD, "mm")
        for k, txt in enumerate(["12", "13", "14"]):
            xx = 132 + k * 112
            d.rounded_rectangle(
                (xx, 367, xx + 97, 447),
                12,
                fill=GOLD if k == 1 and u > 0.52 else "#973c30",
            )
            type_at(
                d,
                (xx + 48, 404),
                txt,
                FACES[mode],
                42,
                85,
                "#462a32" if k == 1 and u > 0.52 else "white",
                "mm",
            )
        toss(im, 826, 352 + 12 * math.sin(t * 3), 331, math.sin(t * 2) * 8)
    elif i == 3:
        label(
            d,
            68,
            60,
            "Correct! Pass it." if u < 0.55 else "Wrong? Try again.",
            mode,
            CREAM,
            "#78242c",
            45,
            650,
        )
        f = ease(min(1, u / 0.52))
        x = 281 + 588 * f
        toss(
            im,
            x,
            398 - 179 * math.sin(math.pi * f) + 5 * math.sin(t * 4),
            326,
            28 * (0.5 - f),
        )
    elif i == 4:
        dial(
            d,
            650,
            325,
            188,
            1 - t / 120,
            GOLD,
            "#742f2c",
            f"{int(120-t)//60}:{int(120-t)%60:02}",
        )
        label(d, 385, 544, "One shared countdown", mode, CREAM, "#672b2b", 46, 655)
    else:
        label(d, 75, 71, "Time’s up!", mode, GOLD, "#61282b", 59, 550)
        toss(im, 656, 382 + 8 * math.sin(t * 4), 388, 8 * math.sin(t * 3), u > 0.46)
        if u > 0.46:
            for j in range(3):
                points = [
                    (620 + 49 * j + math.sin(t * 1.6 + n * 0.25 + j) * 15, 265 - n * 5)
                    for n in range(16)
                ]
                d.line(points, fill=CREAM, width=5, joint="curve")
    return im
