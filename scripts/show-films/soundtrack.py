"""Mix the original cast, show theme and Foley with the actions in a guide."""

from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[2]
AUDIO = ROOT / "public/audio"
# Scene numbers follow each game's dialogue. Offsets are fractions of that shot.
CUES = {
    "bank": [(2, .58, "card-slide"), (3, .52, "card-place-1"), (4, .53, "bank-coins"), (5, .63, "bank-bust"), (6, .40, "bank-joker"), (8, .66, "bell"), (9, .33, "card-slide")],
    "relicriot": [(3, .70, "card-place-1"), (4, .34, "relic-shield"), (5, .44, "card-slide"), (7, .51, "relic-storm"), (8, .69, "cheer")],
    "colourcircuit": [(2, .27, "circuit-play"), (3, .56, "circuit-turn"), (5, .69, "circuit-surge"), (6, .44, "circuit-last")],
    "gridgambit": [(1, .62, "ui-tap"), (3, .57, "lockin"), (4, .48, "correct"), (6, .71, "bell")],
    "classic": [(2, 0.57, "lockin"), (5, 0.61, "reveal")],
    "wheel": [(1, 0.13, "wheel"), (2, 0.61, "bell"), (3, 0.64, "lockin")],
    "board": [(1, 0.20, "dice-shake"), (1, 0.66, "dice-throw-1"), (4, 0.64, "correct")],
    "dice": [(1, 0.15, "dice-shake"), (1, 0.61, "dice-throw-2"), (2, 0.54, "correct")],
    "knockout": [(2, 0.23, "bell"), (4, 0.55, "wrong"), (6, 0.58, "cheer")],
    "punchline": [(3, 0.23, "card-slide"), (4, 0.66, "lockin"), (5, 0.68, "cheer")],
    "cards": [(1, 0.23, "card-slide"), (2, 0.70, "card-place-1"), (5, 0.48, "reveal")],
    "bluff": [(1, 0.35, "card-slide"), (5, 0.56, "lockin"), (6, 0.63, "reveal")],
    "bloodmoon": [(2, 0.34, "card-slide"), (6, 0.18, "whoosh"), (7, 0.67, "lockin")],
    "potato": [(3, 0.48, "whoosh"), (4, 0.37, "tick"), (5, 0.42, "sizzle")],
    "quizrace": [(2, 0.28, "bell"), (5, 0.61, "whoosh"), (8, 0.52, "cheer")],
    "showdown": [(2, 0.52, "lockin"), (5, 0.56, "reveal")],
    "samepage": [(2, 0.59, "lockin"), (3, 0.38, "card-slide"), (4, 0.67, "correct")],
    "spotlight": [(2, 0.20, "wheel"), (3, 0.51, "ui-tap"), (5, 0.55, "correct")],
    "brain": [(2, 0.66, "lockin"), (3, 0.50, "correct"), (5, 0.57, "wrong")],
    "topanswers": [(1, 0.59, "lockin"), (3, 0.70, "ui-tap"), (4, 0.54, "reveal")],
    "rare": [(2, 0.65, "lockin"), (4, 0.60, "reveal"), (5, 0.62, "correct")],
    "soclose": [(3, 0.46, "lockin"), (4, 0.55, "reveal"), (6, 0.59, "correct")],
    "wayoff": [(3, 0.35, "tick"), (4, 0.61, "wrong"), (6, 0.49, "cheer")],
    "catchup": [(2, 0.28, "tick"), (3, 0.56, "correct"), (4, 0.56, "wrong")],
    "shade": [(4, 0.62, "ui-tap"), (6, 0.55, "reveal"), (7, 0.62, "correct")],
    "dontlook": [(2, 0.49, "card-slide"), (7, 0.48, "correct"), (8, 0.37, "tick")],
    "sketch": [(2, 0.19, "ui-tap"), (4, 0.65, "lockin"), (5, 0.53, "correct")],
    "moreless": [(3, 0.60, "lockin"), (4, 0.58, "reveal"), (5, 0.64, "correct")],
    "debate": [(2, 0.30, "bell"), (4, 0.65, "lockin"), (5, 0.55, "reveal")],
    "marble": [(1, 0.52, "ui-tap"), (3, 0.42, "whoosh"), (4, 0.42, "whoosh"), (6, 0.29, "ui-tap"), (7, 0.78, "cheer")],
}


def mix(mode, source, output):
    duration = source["duration"]
    cues = source["cues"]
    inputs = [
        "-i",
        ROOT / source["stem"],
        "-stream_loop",
        "-1",
        "-i",
        ROOT / source["music"] if source.get("music") else AUDIO / "music" / f"game-{mode}.mp3",
    ]
    fmt = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo"
    filters = [
        f"[0:a]{fmt},highpass=f=65,apad,atrim=duration={duration},asplit[dialogue][key]",
        f"[1:a]{fmt},atrim=duration={duration},volume=0.20,afade=t=in:d=0.45,"
        f"afade=t=out:st={duration-1.3:.3f}:d=1.3[bed]",
        "[bed][key]sidechaincompress=threshold=0.024:ratio=5:attack=14:release=260[music]",
    ]
    layers = ["[dialogue]", "[music]"]
    for i, (index, fraction, name) in enumerate(CUES[mode]):
        cue = cues[index]
        ms = round(1000 * (cue["start"] + (cue["end"] - cue["start"]) * fraction))
        inputs.extend(["-i", AUDIO / "sfx" / f"{name}.mp3"])
        tag = f"effect{i}"
        filters.append(f"[{i+2}:a]{fmt},volume=0.20,adelay={ms}|{ms}[{tag}]")
        layers.append(f"[{tag}]")
    filters.append(
        "".join(layers)
        + f"amix=inputs={len(layers)}:normalize=0,atrim=duration={duration},"
        f"loudnorm=I=-16:TP=-2:LRA=8,aresample=48000[out]"
    )
    subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-v",
            "error",
            "-y",
            "-filter_complex_threads",
            "1",
            *inputs,
            "-filter_complex",
            ";".join(filters),
            "-map",
            "[out]",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            output,
        ],
        check=True,
    )
