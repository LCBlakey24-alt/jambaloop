"""Write Grid Gambit's original mallet, plucked-string and bass score and title sting.

Run from any directory with Python, NumPy and ffmpeg. Both output files use the
same five-note phrase. The theme is exactly eight bars at 112 beats per minute.
"""

from pathlib import Path
import subprocess

import numpy as np


AUDIO = Path(__file__).resolve().parents[2] / "public/audio"
RATE = 44100
BEAT = 60 / 112


def tone(midi, length, colour):
    time = np.arange(round(length * RATE)) / RATE
    hz = 440 * 2 ** ((midi - 69) / 12)
    if colour == "mallet":
        wave = np.sin(2 * np.pi * hz * time) + 0.37 * np.sin(
            2 * np.pi * hz * 3 * time
        ) * np.exp(-8 * time)
        tail, attack = 4.6, 0.008
    elif colour == "pluck":
        wave = (
            np.sin(2 * np.pi * hz * time)
            + 0.27 * np.sin(4 * np.pi * hz * time)
            + 0.13 * np.sin(6 * np.pi * hz * time)
        )
        tail, attack = 6.8, 0.012
    else:
        wave = np.sin(2 * np.pi * hz * time) + 0.12 * np.sin(4 * np.pi * hz * time)
        tail, attack = 4.4, 0.018
    envelope = (
        np.minimum(1, time / attack)
        * np.exp(-tail * time)
        * np.minimum(1, (length - time) / 0.06)
    )
    return (wave * envelope).astype(np.float32)


def play(mix, beat, midi, sustain, gain, pan, colour):
    sample = round(beat * BEAT * RATE)
    voice = tone(midi, sustain * BEAT, colour)[: len(mix) - sample]
    left, right = np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2)
    mix[sample : sample + len(voice), 0] += gain * left * voice
    mix[sample : sample + len(voice), 1] += gain * right * voice


def save(mix, path, lufs):
    temp = path.with_suffix(".stage.mp3")
    subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-v",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(RATE),
            "-ac",
            "2",
            "-i",
            "pipe:0",
            "-af",
            f"loudnorm=I={lufs}:TP=-2:LRA=6",
            "-ar",
            str(RATE),
            "-c:a",
            "libmp3lame",
            "-b:a",
            "128k",
            str(temp),
        ],
        input=mix.astype("<f4").tobytes(),
        check=True,
    )
    temp.replace(path)


def main():
    mix = np.zeros((round(32 * BEAT * RATE), 2), dtype=np.float32)
    chords = [
        (50, 57, 62, 65, 69),
        (46, 53, 58, 62, 65),
        (43, 50, 55, 58, 62),
        (45, 52, 57, 61, 64),
    ]
    motif = [(0, 0), (0.75, 2), (1.5, 1), (2.25, 3), (3, 2)]
    for bar in range(8):
        root, fifth, *upper = chords[bar % len(chords)]
        for subdivision, note in [(0, root), (1.5, fifth), (2, root), (3.5, fifth)]:
            play(mix, bar * 4 + subdivision, note - 12, 0.85, 0.31, 0.5, "bass")
        for offbeat in (0.5, 1.5, 2.5, 3.5):
            for i, note in enumerate(upper):
                play(
                    mix,
                    bar * 4 + offbeat + i * 0.025,
                    note,
                    0.55,
                    0.10,
                    0.26 + i * 0.22,
                    "pluck",
                )
        notes = [upper[0] + 12, upper[1] + 12, upper[2] + 12, upper[1] + 19]
        for offset, degree in motif:
            play(
                mix,
                bar * 4 + offset,
                notes[degree],
                1.12,
                0.22 if bar % 2 == 0 else 0.16,
                0.52,
                "mallet",
            )
    mix[-1200:] *= np.linspace(1, 0, 1200)[:, None]
    save(mix, AUDIO / "music/game-gridgambit.mp3", -20)
    sting = np.zeros((round(2.5 * RATE), 2), dtype=np.float32)
    for offset, note in [(0, 74), (0.5, 81), (1, 77), (1.5, 86), (2, 81)]:
        play(sting, offset, note, 1.8, 0.30, 0.5, "mallet")
    for note in (50, 57, 62):
        play(sting, 2, note, 1.8, 0.22, 0.5, "pluck")
    save(sting, AUDIO / "sfx/sting-gridgambit.mp3", -14)


if __name__ == "__main__":
    main()
