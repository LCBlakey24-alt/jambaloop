#!/usr/bin/env python3
"""Build the narrated game films. JAMBALOOP_VIDEOS=wheel,shade selects a subset.

Run with Node, Python 3, Pillow, NumPy, and ffmpeg. An optional --posters pass
updates only the poster images. Each finished pair is staged before publication.
"""

import argparse
from bisect import bisect_right
from concurrent.futures import ProcessPoolExecutor
from importlib import import_module
import json
from math import ceil
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "scripts/show-films"
sys.path.insert(0, str(SOURCE))
from soundtrack import mix
from marble_source import load_source as load_marble_source

STUDIOS = {
    "bank": "bank",
    "relic_riot": "relicriot",
    "colour_circuit": "colourcircuit",
    "grid_gambit": "gridgambit",
    "trivia": "classic wheel board dice knockout",
    "party": "punchline cards bluff samepage debate",
    "action": "quizrace showdown catchup sketch potato",
    "mystery": "bloodmoon shade dontlook brain spotlight",
    "survey": "rare topanswers soclose wayoff moreless",
    # A standalone playtest film; this does not register a released game.
    "marble": "marble",
}
STUDIO = {mode: module for module, modes in STUDIOS.items() for mode in modes.split()}
FPS = 24


def build(job):
    mode, poster_only = job
    if mode == "tracks":
        # The Fork film has its own cel animation, shot timing and soundtrack.
        if poster_only:
            return mode
        subprocess.run(
            [sys.executable, ROOT / "scripts/build-fork-film.py"], check=True
        )
        return mode
    render = import_module(STUDIO[mode]).render
    source = (
        load_marble_source()
        if mode == "marble"
        else json.loads((SOURCE / "audio-source.json").read_text())[mode]
    )
    cues = source["cues"]
    starts = [cue["start"] for cue in cues]
    duration = source["duration"]
    dest = ROOT / "public/videos"
    scratch = ROOT / ".tmp"
    scratch.mkdir(exist_ok=True)
    with TemporaryDirectory(prefix=f"film-{mode}-", dir=scratch) as staging:
        stage = Path(staging)
        poster = render(mode, 0, 0.66, (cues[0]["end"] - starts[0]) * 0.66).convert(
            "RGB"
        )
        poster.resize((960, 540), Image.Resampling.LANCZOS).save(
            stage / "poster.jpg", quality=79, optimize=True, progressive=True
        )
        if not poster_only:
            mix(mode, source, stage / "sound.m4a")
            ffmpeg = [
                "ffmpeg",
                "-v",
                "error",
                "-nostdin",
                "-y",
                "-filter_threads",
                "1",
                "-f",
                "rawvideo",
                "-pix_fmt",
                "rgb24",
                "-video_size",
                "1280x720",
                "-framerate",
                str(FPS),
                "-i",
                "pipe:0",
                "-i",
                stage / "sound.m4a",
                "-map",
                "0:v",
                "-map",
                "1:a",
                "-vf",
                "scale=out_color_matrix=bt709",
                "-c:v",
                "libx264",
                "-threads",
                "2",
                "-preset",
                "veryfast",
                "-profile:v",
                "high",
                "-level:v",
                "3.1",
                "-crf",
                "23",
                "-maxrate",
                "3500k",
                "-bufsize",
                "7000k",
                "-g",
                "48",
                "-pix_fmt",
                "yuv420p",
                "-colorspace",
                "bt709",
                "-color_primaries",
                "bt709",
                "-color_trc",
                "bt709",
                "-c:a",
                "copy",
                "-movflags",
                "+faststart",
                stage / "film.mp4",
            ]
            proc = subprocess.Popen(ffmpeg, stdin=subprocess.PIPE)
            try:
                for n in range(ceil(duration * FPS)):
                    if n % (FPS * 5) == 0:
                        print(f"Rendering {mode}: {n / FPS:.0f}/{duration:.1f}s", flush=True)
                    ts = n / FPS
                    i = max(0, bisect_right(starts, ts) - 1)
                    start = starts[i]
                    end = starts[i + 1] if i + 1 < len(starts) else duration
                    local = max(0, ts - start)
                    u = min(1, local / (end - start))
                    frame = render(mode, i, u, local)
                    if frame.size != (1280, 720):
                        raise ValueError(
                            f"{mode} shot {i} at {ts} rendered {frame.size}"
                        )
                    proc.stdin.write(
                        frame.tobytes()
                        if frame.mode == "RGB"
                        else frame.convert("RGB").tobytes()
                    )
                proc.stdin.close()
                if proc.wait():
                    raise RuntimeError(f"ffmpeg failed for {mode}")
            finally:
                if proc.poll() is None:
                    proc.kill()
                    proc.wait()
            (stage / "film.mp4").replace(dest / f"{mode}.mp4")
        if mode == "gridgambit":
            from grid_gambit import write_stills
            write_stills(stage / "stills")
            stills = dest / "gridgambit-stills"
            stills.mkdir(exist_ok=True)
            for picture in (stage / "stills").iterdir():
                picture.replace(stills / picture.name)
        (stage / "poster.jpg").replace(dest / f"{mode}.jpg")
    print(f"Built {mode}", flush=True)
    return mode


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--posters", action="store_true")
    parser.add_argument("--jobs", type=int, default=2)
    args = parser.parse_args()
    selection = os.getenv("JAMBALOOP_VIDEOS")
    modes = (
        list(STUDIO) + ["tracks"]
        if not selection
        else list(dict.fromkeys(selection.split(",")))
    )
    unknown = set(modes) - set(STUDIO) - {"tracks"}
    if unknown:
        parser.error(f"Unknown game(s): {', '.join(sorted(unknown))}")
    tasks = [(mode, args.posters) for mode in modes]
    with ProcessPoolExecutor(max_workers=min(len(tasks), max(1, args.jobs))) as pool:
        list(pool.map(build, tasks))
