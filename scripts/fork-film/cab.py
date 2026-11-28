"""Animated cab close-ups for Fork in the Tracks. Each cel and the railway interior is original production artwork."""

from array import array
from functools import lru_cache
from math import sin, cos, pi, radians, exp, log10
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

ART = Path(__file__).with_name("art")
FONTS = Path(__file__).resolve().parents[2] / "public" / "fonts"
WIDTH, HEIGHT = 1280, 720
INK = "#16282a"
BRASS = "#e7ac51"
CREAM = "#f5ddb0"


def image(name):
    with Image.open(ART / ("cab-" + name + ".webp")) as source:
        return source.convert("RGBA")


@lru_cache(maxsize=1)
def background():
    # The enamel window frames stay bolted to the cab. Only the view behind them travels.
    bg = image("interior").convert("RGB")
    aperture = Image.new("L", bg.size, 0)
    draw = ImageDraw.Draw(aperture)
    for pts in (
        [
            (131, 202),
            (164, 178),
            (209, 172),
            (248, 193),
            (259, 235),
            (259, 467),
            (129, 441),
        ],
        [
            (312, 232),
            (323, 203),
            (349, 194),
            (411, 205),
            (445, 229),
            (451, 265),
            (448, 479),
            (312, 465),
        ],
        [
            (499, 267),
            (514, 228),
            (542, 214),
            (705, 210),
            (728, 222),
            (739, 253),
            (739, 484),
            (501, 487),
        ],
        [
            (787, 251),
            (802, 213),
            (826, 199),
            (997, 188),
            (1026, 204),
            (1039, 241),
            (1039, 482),
            (789, 485),
        ],
    ):
        draw.polygon(pts, fill=255)
    # Feather just inside the drawn window reveal, retaining the print outlines.
    aperture = aperture.filter(ImageFilter.GaussianBlur(3.0))
    # Mirror pairs give the scrolling industrial panorama a continuous seam.
    tile = bg.crop((505, 243, 733, 488)).resize((364, 349), Image.Resampling.LANCZOS)
    panorama = Image.new("RGB", (728, 349))
    panorama.paste(tile, (0, 0))
    panorama.paste(tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (364, 0))
    return bg, aperture, panorama


def outside(t):
    bg, mask, landscape = background()
    field = bg.copy()
    offset = int(t * 124) % landscape.width
    for x in range(-offset, WIDTH, landscape.width):
        field.paste(landscape, (x, 143))
    return Image.composite(field, bg, mask)


def smooth(v):
    v = min(1, max(0, v))
    return v * v * (3 - 2 * v)


def pulse(p, a, b):
    return smooth((p - a) / 0.09) * (1 - smooth((p - b) / 0.12))


@lru_cache(maxsize=4)
def character(name, blink=False):
    cel = image(name)
    if blink and name == "conductor":
        pen = ImageDraw.Draw(cel)
        for polygon, lash in [
            (
                [
                    (361, 140),
                    (369, 140),
                    (379, 144),
                    (385, 151),
                    (381, 157),
                    (369, 157),
                    (362, 153),
                ],
                [(361, 150), (369, 152), (379, 152), (385, 149)],
            ),
            (
                [
                    (407, 155),
                    (413, 151),
                    (425, 153),
                    (437, 161),
                    (446, 171),
                    (437, 173),
                    (422, 170),
                    (411, 164),
                ],
                [(407, 159), (417, 164), (430, 167), (445, 169)],
            ),
        ]:
            pen.polygon(polygon, fill="#ebaa6e")
            pen.line(lash, fill="#492d21", width=3)
    return cel


# A regular cage near the torso, with closer vertical strips across the eyelids,
# jaw and cap. Coordinates are in the illustration's 900 x 675 reference frame.
X = sorted(set(range(0, 901, 30)) | {348, 359, 379, 392, 405, 438, 455, 474})
Y = sorted(
    set(range(0, 676, 30))
    | {675, 96, 111, 133, 141, 153, 165, 174, 188, 204, 212, 220, 230, 242, 278}
)


def falloff(x, y, cx, cy, rx, ry):
    return exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2)


@lru_cache(maxsize=1)
def cage():
    # Precompute influence weights once; a shot then just interpolates its poses.
    nodes = []
    for y in Y:
        row = []
        for x in X:
            row.append(
                (
                    x,
                    y,
                    falloff(x, y, 445, 140, 190, 206),
                    falloff(x, y, 95, 376, 151, 172),
                    falloff(x, y, 250, 472, 119, 124),
                    falloff(x, y, 437, 422, 322, 213),
                    falloff(x, y, 411, 137, 68, 20),
                    falloff(x, y, 392, 237, 56, 21),
                )
            )
        nodes.append(row)
    return nodes


@lru_cache(maxsize=1)
def driver_speech():
    """Read the isolated voice once. One 1,000-sample RMS window is one film frame."""
    pcm = subprocess.check_output(
        [
            "ffmpeg",
            "-nostdin",
            "-loglevel",
            "error",
            "-ss",
            str(112 / 24),
            "-i",
            str(ART.parent / "audio" / "dialogue.mp3"),
            "-t",
            str(152 / 24),
            "-ac",
            "1",
            "-ar",
            "24000",
            "-f",
            "s16le",
            "-",
        ]
    )
    samples = array("h")
    samples.frombytes(pcm)
    if sys.byteorder != "little":
        samples.byteswap()
    response = []
    last = 0
    for start in range(0, len(samples), 1000):
        win = samples[start : start + 1000]
        power = sum(v * v for v in win) / (len(win) * 32768**2)
        db = 10 * log10(max(1e-9, power))
        # Ease into vowels and ignore breath/room tone between phrases.
        level = smooth((db + 38) / 24)
        last = 0 if db < -42 else level * 0.78 + last * 0.22
        response.append(last)
    return response


def actor(name, p, t):
    male = name == "conductor"
    # The driver checks the apparatus, takes the line to camera, then visibly shrugs.
    gesture = (
        pulse(p, 0.18, 0.38) * 0.60 + pulse(p, 0.52, 0.88)
        if male
        else pulse(p, 0.18, 0.70)
    )
    glance = (
        pulse(p, 0.12, 0.39) - 0.75 * pulse(p, 0.54, 0.83)
        if male
        else -pulse(p, 0.05, 0.32) + 0.5 * pulse(p, 0.43, 0.79)
    )
    emphasis = pulse(p, 0.51, 0.82) if male else pulse(p, 0.48, 0.65)
    levels = driver_speech() if male else ()
    index = round(t * 24)
    syllable = levels[index] if 0 <= index < len(levels) else 0
    bounce = sin(2 * pi * t * 1.9)
    blink = male and any(abs(p - mid) < 0.012 for mid in (0.18, 0.49, 0.84))
    points = []
    for row in cage():
        points.append(
            [
                (
                    x
                    - glance * 16 * head
                    - gesture * 17 * hand
                    + gesture * 4 * elbow
                    - bounce * shoulder * 1.6,
                    y
                    + emphasis * 8 * head
                    + gesture * 47 * hand
                    + gesture * 20 * elbow
                    + gesture * 7 * shoulder
                    + emphasis * 7 * brow
                    - syllable * 11 * jaw
                    - bounce * 3 * head,
                )
                for x, y, head, hand, elbow, shoulder, brow, jaw in row
            ]
        )
    mesh = []
    for j, (top, bottom) in enumerate(zip(Y, Y[1:])):
        upper, lower = points[j], points[j + 1]
        for i, (left, right) in enumerate(zip(X, X[1:])):
            mesh.append(
                (
                    (left, top, right, bottom),
                    (*upper[i], *lower[i], *lower[i + 1], *upper[i + 1]),
                )
            )
    return character(name, blink).transform(
        (900, 675), Image.Transform.MESH, mesh, Image.Resampling.BILINEAR
    )


@lru_cache(maxsize=1)
def hat():
    actor_cel = character("conductor")
    pts = [
        (324, 98),
        (337, 84),
        (368, 76),
        (361, 67),
        (359, 54),
        (361, 40),
        (375, 20),
        (399, 10),
        (424, 5),
        (454, 7),
        (478, 16),
        (502, 31),
        (529, 50),
        (557, 80),
        (571, 107),
        (579, 133),
        (576, 150),
        (561, 157),
        (546, 159),
        (535, 150),
        (523, 135),
        (507, 129),
        (491, 125),
        (470, 119),
        (447, 109),
        (424, 102),
        (404, 99),
        (383, 99),
        (364, 98),
        (349, 103),
        (333, 106),
    ]
    matte = Image.new("L", actor_cel.size)
    ImageDraw.Draw(matte).polygon(pts, fill=255)
    result = actor_cel.copy()
    result.putalpha(ImageChops.multiply(result.getchannel("A"), matte))
    return result.crop((320, 0, 584, 164))


@lru_cache(maxsize=1)
def console():
    c = Image.new("RGBA", (487, 282))
    d = ImageDraw.Draw(c)
    d.polygon(
        [(-6, 59), (316, 0), (455, 74), (508, 282), (-5, 281)],
        fill="#19292b",
        outline="#121c1b",
        width=7,
    )
    d.polygon(
        [(-4, 70), (310, 13), (427, 70), (49, 164), (-4, 144)],
        fill="#bf8347",
        outline="#19292b",
        width=5,
    )
    d.polygon(
        [(-4, 78), (308, 24), (402, 67), (48, 152), (-4, 134)],
        fill="#568074",
        outline="#172b29",
        width=4,
    )
    # A brass-bordered aperture deliberately has an empty mount where a brake should be.
    d.rounded_rectangle(
        (43, 168, 226, 253), radius=9, fill=BRASS, outline="#0e2021", width=4
    )
    d.rounded_rectangle(
        (51, 175, 218, 246), radius=6, fill="#314543", outline="#87673c", width=2
    )
    d.text(
        (135, 177),
        "BRAKE",
        font=ImageFont.truetype(str(FONTS / "russoone.woff2"), 27),
        fill=CREAM,
        anchor="mt",
    )
    d.line((80, 211, 191, 211), fill=BRASS, width=1)
    for x in (97, 175):
        d.ellipse((x - 8, 219, x + 8, 235), fill="#997a4c")
        d.ellipse((x - 6, 220, x + 6, 232), fill="#192526")
    for x, y in (
        (13, 77),
        (305, 31),
        (391, 67),
        (61, 139),
        (246, 186),
        (417, 140),
        (293, 233),
    ):
        d.ellipse((x - 4, y - 4, x + 4, y + 4), fill="#202927", outline=BRASS, width=2)
        d.line((x - 2, y + 1, x + 2, y - 1), fill="#dec19a", width=1)
    return c


def controls(frame, t, x, y):
    frame.paste(console(), (x, y), console())
    # At 2x scale the knurled knob and brass shaft keep smooth silhouettes through the arc.
    layer = Image.new("RGBA", (860, 610))
    d = ImageDraw.Draw(layer)
    anchor = (432, 460)
    angle = radians(-32 + sin(t * 2 * pi * 1.9) * 1.2 + sin(t * 2.2) * 3.5)
    knob = (round(anchor[0] + sin(angle) * 246), round(anchor[1] - cos(angle) * 246))
    d.ellipse((348, 431, 512, 491), fill="#102222", outline="#bf9653", width=7)
    d.ellipse((386, 433, 477, 471), fill="#877b54", outline=INK, width=6)
    for width, color in (
        (32, "#101c1d"),
        (21, "#b77c33"),
        (10, "#edba66"),
        (3, "#f4dc9d"),
    ):
        d.line((anchor, knob), fill=color, width=width)
    kx, ky = knob
    d.ellipse(
        (kx - 34, ky - 34, kx + 34, ky + 34), fill="#a5432a", outline="#152323", width=7
    )
    d.arc((kx - 23, ky - 22, kx + 22, ky + 18), 182, 276, fill="#f4bd6a", width=6)
    d.arc((kx - 28, ky - 25, kx + 27, ky + 27), 19, 94, fill="#522b22", width=7)
    front = layer.resize((430, 305), Image.Resampling.LANCZOS)
    frame.paste(front, (x, y - 156), front)


def frame(shot, progress, seconds):
    if shot not in ("cab", "handoff"):
        raise ValueError(f"Unknown cab shot {shot!r}")
    p, t = progress, seconds
    out = outside(t + (9 if shot == "handoff" else 0))
    new = shot == "handoff"
    who = "relief" if new else "conductor"
    cel = actor(who, p, t)
    x = round(
        (494 if new else 367)
        + (1 - smooth(p / 0.28)) * (28 if new else 12)
        + 4 * sin(t * 1.7)
    )
    y = round((88 if new else 68) + 2.5 * sin(2 * pi * t * 1.9))
    out.paste(cel, (x, y), cel)
    if new:
        # The cap enters on a toss, hits her head, and settles on the spring-back.
        fly = smooth((p - 0.05) / 0.45)
        settle = max(0, p - 0.5)
        hx = x + 320 - (1 - fly) * 697
        hy = (
            y
            - 30
            + (1 - fly) * 202
            - sin(pi * fly) * 122
            - exp(-settle * 17) * sin(settle * 38) * 15 * (fly == 1)
        )
        angle = (1 - fly) * 52 - exp(-settle * 17) * sin(settle * 38) * 8 * (fly == 1)
        cap = hat().rotate(angle, Image.Resampling.BICUBIC, expand=True)
        out.paste(
            cap,
            (round(hx + (264 - cap.width) / 2), round(hy + (164 - cap.height) / 2)),
            cap,
        )
    controls(out, t, -26, 456)
    return out
