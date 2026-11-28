#!/usr/bin/env python3
"""Build the hand-animated Fork explainer and matching poster from local sources.

Run with Python 3, Pillow (with WOFF2 support), numpy and ffmpeg installed.
Scenes render directly to an encoder pipe. Only the final film ships to players.
"""

import json
from functools import lru_cache
from math import exp, sin
from pathlib import Path
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw

DIRECTORY = Path(__file__).resolve().parent
SOURCES = DIRECTORY / "fork-film"
PUBLIC = DIRECTORY.parent / "public"
sys.path.insert(0, str(SOURCES))
import cab
import cards
import exterior
import junction

FPS = 24
# Cut on dialogue and action. Boundaries in frames also avoid float rounding at joins.
SHOTS = (
    (0, "open"),
    (112, "cab"),
    (264, "defend"),
    (510, "sabotage"),
    (684, "reinforce"),
    (874, "lever"),
    (984, "score"),
    (1076, "handoff"),
    (1174, "close"),
)
DURATION = json.loads((SOURCES / "sound-cues.json").read_text())["duration"]


@lru_cache
def title_sign():
    sign = Image.new("RGBA", (407, 295))
    draw = ImageDraw.Draw(sign)
    edge = [
        (0, 26),
        (25, 0),
        (381, 0),
        (406, 26),
        (406, 268),
        (381, 294),
        (25, 294),
        (0, 268),
    ]
    draw.polygon(edge, fill="#172b24", outline="#17251b", width=4)
    inner = [
        (9, 29),
        (29, 9),
        (378, 9),
        (397, 29),
        (397, 264),
        (378, 285),
        (29, 285),
        (9, 264),
    ]
    draw.line(inner + [inner[0]], fill="#e5ae54", width=4, joint="curve")
    for x in (24, 383):
        junction.circle(draw, x, 147, 5, "#e2b46a", "#141d18", 2)
        draw.line((x - 2, 149, x + 2, 145), fill="#705629", width=1)
    junction.text(draw, (203, 42), "HOW TO PLAY", 23, "#eac082", "barlowcondensed")
    junction.text(draw, (204, 102), "FORK", 87, "#fbdca1")
    junction.text(draw, (203, 160), "IN THE", 30, "#edaf51", "russoone")
    for x in (73, 270):
        draw.line((x, 160, x + 65, 160), fill="#c58e46", width=2)
    junction.text(draw, (204, 217), "TRACKS", 77, "#fbdca1")
    return sign


def title(im, seconds):
    # Enamel sign drops onto its hanging chains and settles before the first line ends.
    t = min(seconds / 0.52, 1.0)
    settle = round(
        6 * exp(-5 * max(0, seconds - 0.52)) * sin(12 * max(0, seconds - 0.52))
    )
    y = round(110 - (1 - junction.ease(t)) * 348 + settle)
    x = 35
    draw = ImageDraw.Draw(im)
    for hook in (x + 49, x + 358):
        if y > 0:
            draw.line((hook, 0, hook, y + 5), fill="#312f24", width=4)
            draw.line((hook + 2, 0, hook + 2, y + 5), fill="#b99558", width=1)
    im.paste(title_sign(), (x, y), title_sign())
    return im


def frame(shot, seconds, progress):
    if shot in ("open", "close"):
        im = exterior.frame(shot, progress, seconds)
        if shot == "open":
            return title(im, seconds)
        # A short fade gives the final train pass and musical cadence a clean ending.
        return (
            Image.blend(
                im,
                Image.new("RGB", im.size, "#13211c"),
                0.92 * junction.ease((progress - 0.84) / 0.16),
            )
            if progress > 0.84
            else im
        )
    if shot in ("cab", "handoff"):
        return cab.frame(shot, progress, seconds)
    if shot in ("defend", "sabotage", "reinforce"):
        return cards.frame(shot, progress, seconds)
    if shot == "score":
        return junction.score(seconds)
    if shot == "lever":
        return junction.lever(seconds)
    raise ValueError(shot)


def render():
    target = PUBLIC / "videos"
    scratch = DIRECTORY.parent / ".tmp"
    scratch.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="fork-film-", dir=scratch) as tempdir:
        stage = Path(tempdir)
        audio = stage / "master.wav"
        subprocess.run(
            [
                sys.executable,
                str(DIRECTORY / "mix-fork-film.py"),
                str(SOURCES / "audio/dialogue.mp3"),
                str(audio),
            ],
            check=True,
        )
        cmd = [
            "ffmpeg",
            "-nostdin",
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "rawvideo",
            "-pixel_format",
            "rgb24",
            "-video_size",
            "1280x720",
            "-framerate",
            str(FPS),
            "-i",
            "pipe:0",
            "-i",
            str(audio),
            "-map",
            "0:v",
            "-map",
            "1:a",
            "-c:v",
            "libx264",
            "-profile:v",
            "high",
            "-level",
            "3.1",
            "-pix_fmt",
            "yuv420p",
            "-preset",
            "fast",
            "-crf",
            "22",
            "-maxrate",
            "3800k",
            "-bufsize",
            "7600k",
            "-g",
            "48",
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
            "-colorspace",
            "bt709",
            "-vf",
            "scale=out_color_matrix=bt709",
            "-c:a",
            "aac",
            "-b:a",
            "144k",
            "-movflags",
            "+faststart",
            str(stage / "tracks.mp4"),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        try:
            for (start, shot), end in zip(
                SHOTS, [s for s, _ in SHOTS[1:]] + [DURATION * FPS]
            ):
                print(f"Rendering {shot}", flush=True)
                for n in range(end - start):
                    im = frame(shot, n / FPS, n / (end - start - 1)).convert("RGB")
                    if im.size != (1280, 720):
                        raise ValueError(f"{shot} rendered at {im.size}")
                    proc.stdin.write(im.tobytes())
                    if shot == "open" and n == 36:
                        im.resize((960, 540), Image.Resampling.LANCZOS).save(
                            stage / "tracks.jpg",
                            quality=81,
                            optimize=True,
                            progressive=True,
                        )
            proc.stdin.close()
            if proc.wait():
                raise RuntimeError("Fork film encoder failed")
        finally:
            if proc.poll() is None:
                proc.kill()
                proc.wait()
        for name in ("tracks.mp4", "tracks.jpg"):
            (stage / name).replace(target / name)


if __name__ == "__main__":
    render()
