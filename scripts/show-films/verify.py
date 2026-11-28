#!/usr/bin/env python3
"""Decode delivered films and check picture, sound, movement and caption timing.

    python scripts/show-films/verify.py             # all 26 films
    python scripts/show-films/verify.py bloodmoon tracks

Requires FFmpeg, ffprobe and NumPy. Run on completed exports. All checks are
offline. The motion check detects frozen scenes; it cannot judge art direction.
"""

import argparse
from fractions import Fraction
import json
import math
import os
from pathlib import Path
import re
import subprocess

import numpy as np
from marble_source import load_source as load_marble_source

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SIZE = (1280, 720)
FPS = 24
SAMPLE_FPS = 4
SAMPLE_W, SAMPLE_H = 96, 54
SOURCES = json.loads((HERE / "audio-source.json").read_text())
SOURCES["marble"] = load_marble_source()
VIDEO = ROOT / "public/videos"
TIME = re.compile(r"(?:(\d{2,}):)?([0-5]\d):([0-5]\d)\.(\d{3})$")
RANGE = re.compile(r"^(\S+) --> (\S+)(?:\s+.*)?$")


def seconds(token):
    match = TIME.fullmatch(token)
    if not match:
        raise ValueError(f"invalid WebVTT time {token!r}")
    hour, minute, second, millis = match.groups()
    return int(hour or 0) * 3600 + int(minute) * 60 + int(second) + int(millis) / 1000


def caption_ranges(path, duration):
    text = path.read_text(encoding="utf-8-sig").strip()
    header, *blocks = re.split(r"\n\s*\n", text)
    if not header or header.splitlines()[0] != "WEBVTT":
        raise ValueError("missing WEBVTT header")
    ranges = []
    for block in blocks:
        lines = block.splitlines()
        index = next((i for i, line in enumerate(lines) if "-->" in line), None)
        if index is None and lines[0].split()[0] in {"NOTE", "STYLE", "REGION"}:
            continue
        match = RANGE.fullmatch(lines[index]) if index is not None else None
        if not match or not any(lines[index + 1 :]):
            raise ValueError(f"empty or malformed caption: {block!r}")
        begin, end = map(seconds, match.groups())
        if begin >= end or begin < 0 or end > duration + 0.05:
            raise ValueError(
                f"caption outside film: {begin:.3f}–{end:.3f} / {duration:.3f}s"
            )
        if ranges and begin < ranges[-1][1] - 0.001:
            raise ValueError(f"overlapping spoken cues at {begin:.3f}s")
        ranges.append((begin, end))
    if not ranges:
        raise ValueError("empty caption file")
    return ranges


def decode(path):
    # Both output maps must run to EOF. Scaling for analysis happens after video decode.
    args = [
        "ffmpeg",
        "-hide_banner",
        "-nostdin",
        "-nostats",
        "-xerror",
        "-v",
        "info",
        "-threads",
        "1",
        "-i",
        str(path),
        "-filter_threads",
        "1",
        "-map",
        "0:v:0",
        "-vf",
        f"fps={SAMPLE_FPS},scale={SAMPLE_W}:{SAMPLE_H}:flags=area,format=gray",
        "-threads:v",
        "1",
        "-c:v",
        "rawvideo",
        "-f",
        "rawvideo",
        "pipe:1",
        "-map",
        "0:a:0",
        "-af",
        "ebur128=peak=true:framelog=verbose",
        "-f",
        "null",
        "-y",
        os.devnull,
    ]
    completed = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    log = completed.stderr.decode(errors="replace")
    if completed.returncode:
        raise ValueError("media decode failed: " + log[-1400:])
    frames = np.frombuffer(completed.stdout, dtype=np.uint8).reshape(
        -1, SAMPLE_H, SAMPLE_W
    )
    # ebur128 reports the programme measurements without re-encoding or normalising the samples.
    summary = log.rsplit("Summary:", 1)[-1]
    loudness = re.search(r"^\s*I:\s+([-+.\w]+) LUFS", summary, flags=re.M)
    peak = re.search(r"^\s*Peak:\s+([-+.\w]+) dBFS", summary, flags=re.M)
    if not loudness or not peak:
        raise ValueError(
            "FFmpeg did not produce BS.1770 loudness and true-peak readings"
        )
    return frames, float(loudness[1]), float(peak[1])


def moving_shots(frames, beats):
    covered = 0
    moving = 0
    for begin, end in beats:
        if end - begin < 1.2:
            continue
        # Compare several interior samples of the SAME beat. A static slide cut
        # to another slide must not count as action happening within either shot.
        lo, hi = round((begin + 0.16) * SAMPLE_FPS), min(
            len(frames) - 1, int((end - 0.16) * SAMPLE_FPS)
        )
        if hi <= lo:
            continue
        indices = np.linspace(lo, hi, 4).astype(int)
        sample = frames[indices].astype(np.int16)
        excursion = sample.max(axis=0) - sample.min(axis=0)
        covered += 1
        # Dismiss codec dither: at least half a percent of the thumbnail must
        # change by more than six luminance levels during a beat.
        if np.mean(excursion > 6) >= 0.005:
            moving += 1
    return moving, covered


def verify(mode):
    path = VIDEO / (mode + ".mp4")
    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_streams",
            "-show_format",
            "-of",
            "json",
            path,
        ],
        capture_output=True,
        text=True,
    )
    if result.returncode:
        raise ValueError(result.stderr.strip())
    metadata = json.loads(result.stdout)
    streams = metadata["streams"]
    vid = next(s for s in streams if s["codec_type"] == "video")
    aud = next(s for s in streams if s["codec_type"] == "audio")
    if (
        vid["codec_name"],
        vid["width"],
        vid["height"],
        vid["pix_fmt"],
        Fraction(vid["avg_frame_rate"]),
    ) != ("h264", *SIZE, "yuv420p", FPS):
        raise ValueError("expected H.264, 1280×720, YUV420P, 24 fps")
    if (aud["codec_name"], aud["channels"]) != ("aac", 2):
        raise ValueError("expected stereo AAC")
    duration = float(metadata["format"]["duration"])
    if abs(float(vid["duration"]) - float(aud["duration"])) > 0.15:
        raise ValueError("audio and video duration differ by over 150 ms")
    source = SOURCES.get(mode)
    expected = (
        source["duration"]
        if source
        else json.loads((ROOT / "scripts/fork-film/sound-cues.json").read_text())[
            "duration"
        ]
    )
    if abs(duration - expected) > 0.15:
        raise ValueError(
            f"runtime {duration:.3f}s differs from director's cut {expected:.3f}s"
        )
    captions = caption_ranges(path.with_suffix(".vtt"), duration)
    beats = (
        [(cue["start"], cue["end"]) for cue in source["cues"]] if source else captions
    )
    # Every voice cue must be covered from beginning to end, allowing caption splits.
    for begin, end in beats:
        coverage = sum(max(0, min(end, r) - max(begin, l)) for l, r in captions)
        if source and coverage < end - begin - 0.15:
            raise ValueError(f"missing captions in voice cue {begin:.3f}–{end:.3f}s")
    frames, loudness, peak = decode(path)
    if abs(len(frames) / SAMPLE_FPS - duration) > 0.3:
        raise ValueError("truncated decoded video")
    if not math.isfinite(loudness) or not -24 <= loudness <= -12:
        raise ValueError(f"unexpected programme loudness {loudness:.1f} LUFS")
    if not math.isfinite(peak) or peak >= 0:
        raise ValueError(f"peak {peak:.2f} dBTP has no headroom")
    moving, total = moving_shots(frames, beats)
    if moving < min(3, len(beats)):
        raise ValueError(f"only {moving} of {total} sampled beats showed motion")
    return duration, path.stat().st_size, len(captions), moving, total, loudness, peak


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("modes", nargs="*", help="game IDs; default is every mode")
    args = parser.parse_args()
    games = [*SOURCES, "tracks"]
    modes = args.modes or games
    if any(mode not in games for mode in modes):
        parser.error("unknown mode; available IDs: " + ", ".join(games))
    rows = {}
    failed = []
    for mode in modes:
        try:
            dur, size, cues, moving, total, loud, peak = verify(mode)
        except (
            OSError,
            ValueError,
            StopIteration,
            KeyError,
            subprocess.SubprocessError,
        ) as error:
            print(f"FAIL {mode}: {error}", flush=True)
            failed.append(mode)
            continue
        rows[mode] = size
        print(
            f"PASS {mode}: {dur:.2f}s, {size/1000:.0f} kB, {cues} captions, "
            f"{moving}/{total} moving beats, {loud:.1f} LUFS, {peak:.2f} dBTP",
            flush=True,
        )
    if rows:
        lo = min(rows, key=rows.get)
        hi = max(rows, key=rows.get)
        print(
            f"Verified {len(rows)}/{len(modes)}. Total {sum(rows.values())/1_000_000:.2f} MB. "
            f"Smallest {lo} {rows[lo]/1000:.0f} kB; largest {hi} {rows[hi]/1000:.0f} kB."
        )
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
