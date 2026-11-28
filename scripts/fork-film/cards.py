"""The dispatch desk, parcel office and bakehouse in the Fork film.

frame(shot, progress, seconds) returns a 1280x720 RGB frame. All camera,
character and prop animation is calculated from the local shot clock.
"""

from functools import lru_cache
from math import cos, exp, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ART = HERE / "art"
FONTS = HERE.parents[1] / "public/fonts"
W, H = 1280, 720
INK, CREAM, AMBER, MINT, RED = "#17201d", "#ffe6b4", "#f4b049", "#83c6a3", "#ce573e"


@lru_cache(maxsize=None)
def art(name):
    with Image.open(ART / f"ticket-{name}.webp") as image:
        return image.convert("RGB")


@lru_cache(maxsize=None)
def font(size, face="russoone"):
    return ImageFont.truetype(str(FONTS / f"{face}.woff2"), size)


def ease(value):
    value = min(1, max(0, value))
    return value * value * (3 - 2 * value)


def text(d, pos, words, size, fill, face="russoone", **kwargs):
    d.text(pos, words, font=font(size, face), fill=fill, **kwargs)


def cover(image, size, zoom=1, cx=0.5, cy=0.5):
    w, h = size
    ratio = min(image.width / w, image.height / h) / zoom
    sw, sh = w * ratio, h * ratio
    x, y = (image.width - sw) * cx, (image.height - sh) * cy
    return image.resize(size, Image.Resampling.BILINEAR, box=(x, y, x + sw, y + sh))


@lru_cache(maxsize=None)
def desk():
    bg = cover(art("desk"), (W, H), 1.05)
    return Image.blend(bg, Image.new("RGB", bg.size, "#142a25"), 0.66)


@lru_cache(maxsize=6)
def ticket(width, height, fill=CREAM):
    # Perforated stock with transparent edge punches, inset keyline and grain.
    im = Image.new("RGBA", (width, height))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((1, 1, width - 2, height - 2), radius=11, fill=fill)
    d.rounded_rectangle(
        (12, 12, width - 13, height - 13), radius=7, outline=INK, width=2
    )
    for y in range(27, height - 10, 22):
        for x in [0, width - 1]:
            d.ellipse((x - 5, y - 4, x + 5, y + 4), fill=(0, 0, 0, 0))
    for n in range(width * height // 340):
        x, y = (n * 397 + 19) % (width - 36) + 18, (n * 271 + 5) % (height - 32) + 16
        d.line((x, y, x + n % 3, y), fill="#c6a776")
    return im


def paste(im, layer, x, y):
    im.paste(layer, (round(x), round(y)), layer)


@lru_cache(maxsize=None)
def instructions(phase):
    words = {
        "defend": ("FIRST PLACEMENT", "Defend", "your track.", "ONE GOOD CARD"),
        "sabotage": ("SECOND PLACEMENT", "Sabotage", "their track.", "ONE BAD CARD"),
        "reinforce": (
            "THIRD PLACEMENT",
            "Back to",
            "your track.",
            "ONE FINAL GOOD CARD",
        ),
    }
    step, top, bottom, note = words[phase]
    im = ticket(505, 365).copy()
    d = ImageDraw.Draw(im)
    text(d, (40, 37), step, 22, INK, "ibmplexmono")
    d.line((40, 82, 465, 82), fill=INK, width=3)
    text(d, (35, 94), top, 76, INK, "anton")
    text(d, (35, 179), bottom, 76, INK, "anton")
    d.line((40, 286, 465, 286), fill=INK, width=2)
    text(d, (39, 305), note, 23, INK, "russoone")
    return im.rotate(-3, Image.Resampling.BICUBIC, expand=True)


@lru_cache(maxsize=None)
def handset():
    im = Image.new("RGBA", (414, 615))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((10, 8, 409, 609), radius=38, fill="#0f1715")
    d.rounded_rectangle(
        (0, 0, 400, 596), radius=38, fill="#d2a450", outline="#111a18", width=6
    )
    d.rounded_rectangle(
        (8, 7, 391, 586), radius=32, fill="#23322d", outline="#f7d098", width=2
    )
    d.rounded_rectangle(
        (25, 39, 374, 558), radius=17, fill="#efe0b8", outline="#18241f", width=3
    )
    d.rounded_rectangle((166, 17, 232, 24), radius=4, fill="#101712")
    d.rounded_rectangle((164, 571, 236, 576), radius=3, fill="#a4885e")
    text(d, (44, 69), "TRACK  A", 50, INK, "anton")
    text(d, (45, 149), "Pick one of three", 26, INK)
    d.line((45, 125, 352, 125), fill=INK, width=2)
    return im


@lru_cache(maxsize=1)
def glove():
    with Image.open(ART / "ticket-glove.webp") as image:
        return image.convert("RGBA")


def phone_scene(s):
    im = desk().copy()
    paste(im, instructions("defend"), 65 - 160 * (1 - ease(s / 0.5)), 183)
    x, y = 716, 43 + 65 * (1 - ease(s / 0.6))
    phone = handset().copy()
    d = ImageDraw.Draw(phone)
    choices = [
        ("01", "Sleepy puppies"),
        ("02", "Hot chocolate"),
        ("03", "Free ice cream"),
    ]
    for i, (num, words) in enumerate(choices):
        k = ease((s - 0.4 - i * 0.15) / 0.45)
        if k <= 0:
            continue
        py = 213 + i * 97 + int(23 * (1 - k))
        selected = i == 0 and s >= 4.2
        fill = "#20684d" if selected else "#30453b"
        d.rounded_rectangle(
            (45, py, 351, py + 77), radius=7, fill=fill, outline=INK, width=2
        )
        d.line((91, py + 13, 91, py + 64), fill=MINT, width=1)
        text(d, (52, py + 24), num, 19, CREAM, "ibmplexmono")
        text(d, (104, py + 20), words, 26, CREAM, "barlowcondensed")
        if selected:
            d.line((314, py + 37, 320, py + 43, 333, py + 27), fill="#c4ffbd", width=4)
    paste(im, phone, x, y)
    # Touch halo on the actual choice as it locks in.
    if 3.78 < s < 4.58:
        d = ImageDraw.Draw(im)
        r = 7 + int(30 * ease((s - 3.78) / 0.8))
        d.ellipse(
            (x + 306 - r, y + 251 - r, x + 306 + r, y + 251 + r), outline=AMBER, width=3
        )
    if s > 1.25:
        arrive = ease((s - 1.25) / 1.18)
        choose = ease((s - 2.71) / 1.48)
        recoil = ease((s - 4.26) / 0.33)
        tip_x = x + 306 + 315 * (1 - arrive) - 18 + 15 * recoil
        tip_y = y + 251 + 180 * (1 - arrive) + 103 * (1 - choose) - 5 + 18 * recoil
        paste(im, glove(), tip_x, tip_y)
    return im


def dispatch(s, phase):
    # Film a signalman's route board. The coloured marker physically travels to
    # the opposite siding on sabotage and back to the home siding on reinforce.
    im = desk().copy()
    d = ImageDraw.Draw(im)
    paste(im, instructions(phase), 42, 173)
    d.rounded_rectangle(
        (639, 91, 1218, 612), radius=16, fill="#22372f", outline="#ba9b67", width=5
    )
    for x in [655, 1200]:
        for y in [108, 594]:
            d.ellipse((x - 5, y - 5, x + 5, y + 5), fill="#bda77c", outline=INK)
    text(d, (682, 128), "JUNCTION  /  ROUTING", 23, CREAM, "ibmplexmono")
    d.line((682, 176, 1171, 176), fill="#9c9875", width=2)
    ax, bx, top, bottom, mid, fork = 828, 1049, 244, 523, 939, 412
    for end, letter, clr in [(ax, "A", MINT), (bx, "B", AMBER)]:
        for dx in [-8, 8]:
            d.line(
                (mid + dx, bottom, mid + dx, fork, end + dx, 327, end + dx, top + 38),
                fill="#bcbd9d",
                width=4,
            )
        d.ellipse(
            (end - 32, top - 32, end + 32, top + 32), fill=INK, outline=clr, width=3
        )
        text(d, (end, top + 1), letter, 32, CREAM, anchor="mm")
    opposite = phase == "sabotage"
    endpoint = bx if opposite else ax
    t = ease((s - 0.15) / (1.35 if opposite else 1.2))
    a = ease((t - 0.42) / 0.58)
    px = mid + (endpoint - mid) * a
    py = bottom + (top + 57 - bottom) * t
    d.polygon(
        [(px, py - 18), (px + 18, py), (px, py + 18), (px - 18, py)],
        fill=RED if opposite else MINT,
        outline=INK,
        width=2,
    )
    text(
        d,
        (939, 552),
        "OPPOSING LINE" if opposite else "HOME LINE",
        21,
        CREAM,
        "ibmplexmono",
        anchor="mm",
    )
    return im


def local_deform(source, fields):
    # Deform only the bounded regions around expressive features. Keeping the
    # mesh in source coordinates locks ears, muzzles and paws to their plate.
    cols, rows = 24, 18
    w, h = source.size
    xs = [round(i * w / cols) for i in range(cols + 1)]
    ys = [round(i * h / rows) for i in range(rows + 1)]
    vertices = []
    for y in ys:
        line = []
        for x in xs:
            dx = dy = 0
            for cx, cy, rx, ry, mx, my in fields:
                distance = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
                if distance < 6:
                    weight = exp(-distance)
                    dx += weight * mx
                    dy += weight * my
            line.append((x + dx, y + dy))
        vertices.append(line)
    mesh = []
    for j in range(rows):
        for i in range(cols):
            quad = (
                vertices[j][i]
                + vertices[j + 1][i]
                + vertices[j + 1][i + 1]
                + vertices[j][i + 1]
            )
            mesh.append(((xs[i], ys[j], xs[i + 1], ys[j + 1]), quad))
    return source.transform(
        source.size, Image.Transform.MESH, mesh, Image.Resampling.BILINEAR
    )


def breath(d, x, y, s, tint):
    # Short, tapering curls of visible heat and breath, animated on twos.
    for i in range(3):
        phase = (s * 0.48 + i * 0.343) % 1
        points = [
            (
                x + 13 * sin(phase * 8 - j * 0.19 + i) + 5 * j / 9,
                y - phase * 44 - j * 1.9,
            )
            for j in range(12)
        ]
        alpha = round(125 * sin(phase * pi))
        d.line(points, fill=(*tint, alpha), width=2)


def puppy(s, p):
    src = art("puppy")
    t = int(s * 12) / 12
    pose = local_deform(
        src,
        [
            (148, 202, 100, 90, 1.8 * cos(2 * t), 5 * sin(2.7 * t)),
            (374, 195, 111, 93, -3.5 * cos(t * 1.4), 8 * sin(1.4 * t)),
            (266, 317, 48, 76, 7 * sin(1.4 * t + 0.5), 3 * cos(t)),
            (575, 238, 95, 75, 2 * cos(t), 4 * sin(2.1 * t + 1)),
        ],
    )
    fx = Image.new("RGBA", src.size)
    d = ImageDraw.Draw(fx)
    for j in range(3):
        phase = (s * 0.34 + j * 0.33) % 1
        x = 137 + 25 * phase + 4 * sin(phase * 4)
        y = 161 - 74 * phase
        size = 5 + 8 * phase
        alpha = int(180 * sin(phase * pi))
        d.line(
            [
                (x - size, y - size),
                (x + size, y - size),
                (x - size, y + size),
                (x + size, y + size),
            ],
            fill=(255, 232, 177, alpha),
            width=2,
        )
    pose.paste(fx, mask=fx)
    return cover(pose, (W, H), 1.00 + 0.12 * p, 0.50 - 0.15 * p, 0.25 + 0.15 * p)


def printer(s, p):
    local = s - 3.6
    jam = max(0, s - 4.8)
    shake = 5.4 * exp(-2 * jam) * sin(44 * jam) if jam else 0
    pose = local_deform(
        art("printer"), [(381, 279, 200, 130, shake, abs(shake) * 0.45)]
    )
    d = ImageDraw.Draw(pose)
    if local > 0:
        feed = ease(local / 1.09)
        length = 79 * feed
        fold = ease(jam / 0.34)

        # Fanfold paper. Each face is cast into shadow as the rollers seize.
        def paper_edge(k):
            x = 237 + (8 + 22 * fold) * k**2 + shake * k
            y = 382 + length * k
            return x, y, 203 + 29 * k

        for j in range(8):
            u, v = j / 8, (j + 1) / 8
            x, y, width = paper_edge(u)
            nx, ny, nwidth = paper_edge(v)
            slope = 2 + 5 * fold * u
            nslope = 2 + 5 * fold * v
            shade = (
                (int(239 - 63 * fold), int(223 - 64 * fold), int(183 - 52 * fold))
                if j % 2
                else (242, 223, 175)
            )
            d.polygon(
                [(x, y), (x + width, y + slope), (nx + nwidth, ny + nslope), (nx, ny)],
                fill=shade,
            )
            if ny - y > 2:
                # Printed consignment record and holes on each tractor edge.
                for offset in (6, width - 7):
                    d.ellipse(
                        (x + offset, y + 2, x + offset + 2, y + 4), fill="#716c55"
                    )
                left, right = x + 18, x + width - 16
                ink = "#8c876a" if j % 2 else "#62684f"
                d.line((left, y + 3, right, y + slope + 3), fill=ink)
                for offset in [0, 32, 125, width - 34]:
                    d.line((left + offset, y + 3, left + offset + 1, ny + 2), fill=ink)
                if j == 2:
                    for n in range(17):
                        bx = left + 40 + 3 * n
                        d.line((bx, y + 2, bx + 1, ny - 1), fill=INK, width=1 + n % 2)
    if jam > 0.05:
        # A spring-loaded trouble flag pops out by the roller.
        d.ellipse((476, 304, 491, 319), fill="#ffb752", outline=INK, width=2)
        frac = ease(jam / 0.30)
        x, y = 572, 245 - int(44 * frac)
        d.line((x, 279, x + 1, y), fill="#19231c", width=5)
        d.polygon(
            [(x, y), (x + 68, y - 5), (x + 71, y + 16), (x, y + 23)],
            fill="#c78d45",
            outline=INK,
            width=2,
        )
        d.line((x + 3, y + 2, x + 64, y - 2), fill="#fce0a4")
        d.ellipse((x + 3, y + 8, x + 6, y + 11), fill=INK)
        text(d, (x + 12, y), "JAM", 14, INK)
    return cover(pose, (W, H), 1.02 + 0.13 * p, 0.48 + 0.13 * p, 0.80)


def dragon(s, p):
    t = int(s * 12) / 12
    src = art("dragon").copy()
    d = ImageDraw.Draw(src)
    # Hand-drawn blink cels take over the two eyes during two quick blinks.
    blink = max(max(0, 1 - abs(s - q) / 0.18) for q in [3.5, 6.35])
    if blink > 0.38:
        for x, y, rx, ry in [(473, 135, 19, 24), (534, 108, 14, 19)]:
            stop = y - ry + 2 * ry * blink
            if blink > 0.9:
                d.pieslice((x - rx, y - ry, x + rx, y + ry), 180, 360, fill="#798749")
            d.polygon(
                [
                    (x - rx, y - ry + 5),
                    (x + rx - 4, y - ry),
                    (x + rx, stop),
                    (x, stop + 3),
                    (x - rx, stop - 4),
                ],
                fill="#72814a",
            )
            d.line(
                [(x - rx, stop - 4), (x, stop + 3), (x + rx, stop)], fill=INK, width=2
            )
    pose = local_deform(
        src,
        [
            (479, 159, 136, 130, 6 * cos(1.7 * t), 8 * sin(1.7 * t)),
            (634, 178, 75, 80, 3 * cos(t), 9 * sin(1.7 * t)),
            (312, 392, 105, 82, 2 * sin(t * 2), 4 * cos(2 * t)),
            (144, 413, 77, 32, 0, 2 * exp(-8 * abs(s - 4)) * cos((s - 4) * 40)),
        ],
    )
    fx = Image.new("RGBA", src.size)
    d = ImageDraw.Draw(fx)
    for x, y in [(63, 359), (130, 375), (194, 366)]:
        breath(d, x, y, s + x / 70, (255, 237, 196))
    for k in range(15):
        phase = (s * 0.6 + k * 0.233) % 1
        x = 204 + (k * 53) % 83 + 9 * sin(phase * pi)
        y = 272 - 76 * phase
        d.ellipse((x, y, x + 2, y + 4), fill=(250, 175, 76, int(190 * sin(pi * phase))))
    pose.paste(fx, mask=fx)
    return cover(pose, (W, H), 1.01 + 0.06 * p, 0.43 + 0.14 * p, 0.51 - 0.13 * p)


def route_tag(im, phase, s):
    # A single enamel destination plate keeps the home/opposing distinction on
    # the picture once the prop has arrived in its scene.
    a = ease(s / 0.42)
    if a == 0:
        return
    name = {
        "defend": "A   /   YOUR TRACK",
        "sabotage": "B   /   THEIR TRACK",
        "reinforce": "A   /   YOUR TRACK",
    }[phase]
    layer = Image.new("RGBA", (360, 62))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle(
        (0, 0, 359, 61), radius=6, fill="#19251f", outline="#e3c98c", width=2
    )
    for x in (12, 347):
        d.ellipse((x - 3, 28, x + 3, 34), fill="#cbb378")
    text(d, (180, 31), name, 27, CREAM, "russoone", anchor="mm")
    paste(im, layer, 50 - 430 * (1 - a), 48)


def frame(shot, progress, seconds):
    """Draw a private vote, its destination, then the card's illustrated world."""
    cut = {"defend": 4.52, "sabotage": 1.88, "reinforce": 1.72}[shot]
    if seconds < cut:
        return phone_scene(seconds) if shot == "defend" else dispatch(seconds, shot)
    render = {"defend": puppy, "sabotage": printer, "reinforce": dragon}[shot]
    im = render(seconds, progress)
    route_tag(im, shot, seconds - cut)
    return im
