#!/usr/bin/env python3
"""Mix the Fork film's dialogue, original bluegrass theme and picture-synced Foley.

python scripts/mix-fork-film.py scripts/fork-film/audio/dialogue.mp3 master.wav
The picture cue sheet lives at scripts/fork-film/sound-cues.json. Times are seconds.
Requires Python 3, ffmpeg and ffprobe. Produces 48 kHz stereo PCM for the final video encode.
"""

import argparse
from array import array
import json
import math
from pathlib import Path
from random import Random
import subprocess
import sys
from tempfile import TemporaryDirectory
import wave

ROOT = Path(__file__).resolve().parents[1]
RATE = 24000  # Foley is band-limited. Final dialogue and music stay full-bandwidth.
TAU = math.tau


def transient(kind, start_rng):
    """Model the short mechanical sounds in the scene, including their natural tails."""
    length = {
        "bell": 1.55,
        "signal": 0.42,
        "lever": 0.50,
        "printer": 0.80,
        "wheels": 2.4,
    }[kind]
    samples = array("f")
    noise_state = 0.0
    # Each wheel crosses the same joint twice. The leading gaps tighten on approach.
    joints = [0.13, 0.23, 0.59, 0.68, 0.98, 1.06, 1.32, 1.41, 1.71, 1.81, 2.13, 2.23]
    active = -1
    for i in range(int(RATE * length)):
        t = i / RATE
        if kind == "bell":
            age = max(0.0, t - 0.168)
            # Two unequal striker taps excite the same four inharmonic metal modes.
            value = sum(
                amp
                * (
                    math.sin(TAU * hz * t) * math.exp(-t * decay)
                    + 0.6 * math.sin(TAU * hz * age) * math.exp(-age * decay)
                )
                for hz, amp, decay in [
                    (713, 0.14, 3.5),
                    (1137, 0.06, 4),
                    (1920, 0.05, 6.5),
                    (3011, 0.025, 12),
                ]
            )
        elif kind == "signal":
            value = 0.12 * math.sin(TAU * 587 * t) * math.exp(-14 * t)
            age = max(0, t - 0.112)
            value += 0.13 * math.sin(TAU * 782 * age) * math.exp(-14 * age)
        elif kind == "printer":
            # Two short carriage passes, then the motor winds down on the jam.
            noise_state += 0.10 * (start_rng.uniform(-1, 1) - noise_state)
            age = t if t < 0.34 else t - 0.34
            width = 0.22 if t < 0.34 else 0.43
            envelope = math.sin(math.pi * min(1, age / width)) ** 2
            motor = math.sin(TAU * (360 * age - 210 * age * age))
            teeth = 0.5 + 0.5 * math.cos(TAU * 37 * age)
            value = envelope * (0.080 * motor * teeth + 0.17 * noise_state)
        elif kind == "lever":
            noise_state += 0.23 * (start_rng.uniform(-1, 1) - noise_state)
            pull = noise_state * 0.28 * math.sin(math.pi * min(t / 0.20, 1))
            age = max(0, t - 0.19)
            value = pull + 0.40 * math.sin(TAU * 112 * age) * math.exp(-28 * age)
            if age > 0:
                value += 0.23 * noise_state * math.exp(-54 * age)
                value += 0.10 * math.sin(TAU * 690 * age) * math.exp(-48 * age)
        else:
            noise_state += 0.039 * (start_rng.uniform(-1, 1) - noise_state)
            if active + 1 < len(joints) and t >= joints[active + 1]:
                active += 1
            envelope = math.sin(math.pi * t / length) ** 1.25
            rattle = 0.48 * noise_state
            if active >= 0:
                age = t - joints[active]
                rattle += 0.21 * math.sin(TAU * 126 * age) * math.exp(-57 * age)
                rattle += 0.09 * math.sin(TAU * 652 * age) * math.exp(-104 * age)
            value = rattle * envelope
        # Ramp the last few samples so a trimmed clip never produces a click.
        samples.append(value * min(1, (length - t) / 0.012, t / 0.001))
    return samples


def foley(cues, path):
    seconds = cues["duration"]
    count = round(seconds * RATE)
    track = array("f", [0.0]) * count
    rng = Random(52)
    for kind, times in cues.items():
        if kind == "duration":
            continue
        for i, where in enumerate(times):
            if not 0 <= where < seconds:
                raise ValueError(f"{kind} cue at {where} is outside the film")
            if kind == "ticket":
                # Use the same paper swishes players hear when selecting cards.
                name = ["card-slide", "card-place-1", "card-place-2"][i % 3]
                pcm = subprocess.check_output(
                    [
                        "ffmpeg",
                        "-v",
                        "error",
                        "-i",
                        str(ROOT / f"public/audio/sfx/{name}.mp3"),
                        "-ac",
                        "1",
                        "-ar",
                        str(RATE),
                        "-af",
                        "volume=-2dB",
                        "-f",
                        "f32le",
                        "-",
                    ]
                )
                clip = array("f")
                clip.frombytes(pcm)
                if sys.byteorder != "little":
                    clip.byteswap()
            else:
                clip = transient(kind, rng)
            offset = round(where * RATE)
            for j, level in enumerate(clip[: count - offset]):
                track[offset + j] += level
    samples = array("h", (round(max(-1, min(1, value)) * 32767) for value in track))
    if sys.byteorder != "little":
        samples.byteswap()
    with wave.open(str(path), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        wav.writeframes(samples.tobytes())


def music_bed(seconds, work):
    theme = ROOT / "public/audio/music/game-tracks.mp3"
    length = float(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "csv=p=0",
                theme,
            ],
            text=True,
        )
    )
    if seconds <= length:
        return theme
    # The theme has a composed ending. Overlap it with the pickup on a new pass
    # so a long film never clicks or jumps back to the start under the hosts.
    overlap = 1.3
    copies = math.ceil((seconds - length) / (length - overlap)) + 1
    inputs = ["-i", theme] * copies
    cuts = []
    prior = "0:a"
    for i in range(1, copies):
        cuts.append(f"[{prior}][{i}:a]acrossfade=d={overlap}:c1=qsin:c2=qsin[pass{i}]")
        prior = f"pass{i}"
    result = Path(work) / "theme.wav"
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-nostdin",
            *inputs,
            "-filter_complex",
            ";".join(cuts),
            "-map",
            f"[{prior}]",
            "-t",
            str(seconds),
            "-c:a",
            "pcm_f32le",
            result,
        ],
        check=True,
    )
    return result


def render(voice, output, cues):
    seconds = cues["duration"]
    with TemporaryDirectory(prefix="jambaloop-mix-") as work:
        effects = Path(work) / "foley.wav"
        premix = Path(work) / "premix.wav"
        foley(cues, effects)
        score = music_bed(seconds, work)
        # Duck music and mechanical sounds under speech. Effects stay locked to picture;
        # do not stretch the speech or remove pauses from an edited performance.
        # Leave the bell and approaching train exposed until Max answers. The
        # same musical breath at the lever lets the result land before the return.
        hold = cues["lever"][0]
        music_ride = (
            f"volume='0.10+0.90*clip((t-3.35)/1.25,0,1)*"
            f"(1-0.88*clip((t-{hold - .6})/.55,0,1)*"
            f"(1-clip((t-{hold + 3.5})/1.3,0,1)))':eval=frame"
        )
        graph = ";".join(
            [
                "[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit=3[voice][key][fxkey]",
                f"[1:a]aresample=48000,volume=-5dB,equalizer=f=1900:t=o:w=1.2:g=-4,"
                f"{music_ride},atrim=duration={seconds},afade=t=in:d=0.16,afade=t=out:st={seconds-1}:d=1[music]",
                f"[key]apad=whole_dur={seconds}[sc]",
                "[music][sc]sidechaincompress=threshold=0.023:ratio=3:attack=14:release=240:link=average[bed]",
                "[2:a]aresample=48000,aformat=channel_layouts=stereo[dryfx]",
                f"[fxkey]apad=whole_dur={seconds}[fxsc]",
                "[dryfx][fxsc]sidechaincompress=threshold=0.018:ratio=3:attack=8:release=155[fx]",
                f"[bed][voice][fx]amix=inputs=3:normalize=0:duration=longest,atrim=duration={seconds}[mix]",
            ]
        )
        run = ["ffmpeg", "-hide_banner", "-nostdin", "-loglevel", "error", "-y"]
        subprocess.run(
            run
            + [
                "-i",
                voice,
                "-i",
                score,
                "-i",
                effects,
                "-filter_complex",
                graph,
                "-map",
                "[mix]",
                "-c:a",
                "pcm_f32le",
                premix,
            ],
            check=True,
        )
        # A constant programme gain preserves contrast between the lever and the hosts.
        # Keep intersample headroom for the consumer AAC encode.
        measure = subprocess.run(
            [
                "ffmpeg",
                "-hide_banner",
                "-nostats",
                "-i",
                premix,
                "-af",
                "loudnorm=print_format=json",
                "-f",
                "null",
                "-",
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        stats = json.loads(
            measure.stderr[measure.stderr.rfind("{") : measure.stderr.rfind("}") + 1]
        )
        gain = -16.0 - float(stats["input_i"])
        # Limit isolated dialogue transients at 4x rate. Gain stays fixed across
        # the edit and delay compensation keeps the lever precisely on frame.
        master = (
            f"volume={gain:.3f}dB,aresample=192000,"
            "alimiter=limit=0.79:attack=4:release=70:level=false:latency=1,aresample=48000"
        )
        subprocess.run(
            run
            + [
                "-i",
                premix,
                "-af",
                master,
                "-ar",
                "48000",
                "-c:a",
                "pcm_s24le",
                output,
            ],
            check=True,
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("voice", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument(
        "--cues", type=Path, default=ROOT / "scripts/fork-film/sound-cues.json"
    )
    args = parser.parse_args()
    render(args.voice, args.output, json.loads(args.cues.read_text()))
