"""Offline welcome soundtrack: existing cast, ducked lobby bed, and light Foley.

Uses only Python's standard library and the local FFmpeg/ffprobe executables.
No network or voice-generation service is used.
"""

from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import time


ROOT = Path(__file__).resolve().parents[2]
VOICE = ROOT / "public/audio/duo/welcome.mp3"
MUSIC = ROOT / "public/audio/music/lobby.mp3"
TARGET_LUFS = -16.0
# AAC can add small intersample peaks. Leave a full decibel for that encoding.
TARGET_TRUE_PEAK = -3.0
SFX_CUES = [
    {"at": 5.85, "name": "whoosh", "gain": 0.14, "length": 1.2},
    {"at": 17.10, "name": "ui-tap", "gain": 0.13, "length": 0.55},
    {"at": 23.25, "name": "card-slide", "gain": 0.13, "length": 0.9},
    {"at": 36.30, "name": "lockin", "gain": 0.13, "length": 1.2},
    {"at": 39.19, "name": "whoosh", "gain": 0.12, "length": 1.2},
    {"at": 57.45, "name": "fanfare", "gain": 0.18, "length": 1.55},
]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def relative(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(ROOT))
    except ValueError:
        return str(path.resolve())


def run_logged(command, log: Path, label: str):
    """Run a local tool, retaining its diagnostics and emitting a 4s heartbeat."""
    log.parent.mkdir(parents=True, exist_ok=True)
    started = last_notice = time.monotonic()
    print(f"[{label}] starting", flush=True)
    with log.open("w", encoding="utf-8") as handle:
        process = subprocess.Popen(
            [str(value) for value in command],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=handle,
        )
        try:
            while True:
                try:
                    code = process.wait(timeout=0.25)
                    break
                except subprocess.TimeoutExpired:
                    now = time.monotonic()
                    if now - last_notice >= 4:
                        print(f"[{label}] working · {now - started:.0f}s", flush=True)
                        last_notice = now
        except BaseException:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()
            raise
    details = log.read_text(encoding="utf-8", errors="replace")
    if code:
        raise RuntimeError(f"{label} failed (exit {code}).\n{details[-5000:]}")
    print(f"[{label}] finished · {time.monotonic() - started:.1f}s", flush=True)
    return details


def probe(path: Path):
    completed = subprocess.run(
        ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)],
        check=True, capture_output=True, text=True,
    )
    return json.loads(completed.stdout)


def loudness_report(log: str):
    blocks = re.findall(r'\{[^{}]*"input_i"[^{}]*\}', log, flags=re.S)
    if not blocks:
        raise RuntimeError("FFmpeg produced no loudness measurement.\n" + log[-2500:])
    report = json.loads(blocks[-1])
    for key in ("input_i", "input_tp", "input_lra", "input_thresh", "target_offset"):
        if not math.isfinite(float(report[key])):
            raise RuntimeError(f"Non-finite audio measurement: {key}={report[key]}")
    return report


def measure(path: Path, log: Path, label="audio measurement"):
    details = run_logged([
        "ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-threads", "1",
        "-i", path, "-map", "0:a:0", "-vn", "-sn", "-filter_threads", "1",
        "-af", f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TRUE_PEAK}:LRA=8:print_format=json",
        "-f", "null", "-",
    ], log, label)
    return loudness_report(details)


def build(duration: float, directory: Path, force=False):
    directory.mkdir(parents=True, exist_ok=True)
    output = directory / "welcome-audio.wav"
    cache = directory / "welcome-audio.json"
    assets = [VOICE, MUSIC]
    assets += sorted({ROOT / "public/audio/sfx" / (cue["name"] + ".mp3") for cue in SFX_CUES})
    for path in assets:
        if not path.is_file():
            raise FileNotFoundError(f"Required existing audio is missing: {path}")
    specification = {
        "version": 1,
        "duration": duration,
        "dialogue_start": 0.0,
        "music_gain": 0.15,
        "ducking": {"threshold": 0.025, "ratio": 8, "attack_ms": 15, "release_ms": 300},
        "target_lufs": TARGET_LUFS,
        "normalization_true_peak_dbtp": TARGET_TRUE_PEAK,
        "sfx": SFX_CUES,
        "assets": [{"path": relative(path), "sha256": sha256(path)} for path in assets],
    }
    fingerprint = hashlib.sha256(json.dumps(specification, sort_keys=True).encode()).hexdigest()
    if not force and output.is_file() and cache.is_file():
        saved = json.loads(cache.read_text())
        if saved.get("fingerprint") == fingerprint and saved.get("output_sha256") == sha256(output):
            print("[audio] reusing verified local soundtrack", flush=True)
            return output, saved

    raw = directory / "welcome-audio-unmastered.wav"
    inputs = ["-i", VOICE, "-stream_loop", "-1", "-i", MUSIC]
    fmt = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo"
    filters = [
        f"[0:a]{fmt},highpass=f=65,apad=whole_dur={duration},atrim=duration={duration},"
        "asetpts=PTS-STARTPTS,asplit=2[dialogue][key]",
        f"[1:a]{fmt},atrim=duration={duration},asetpts=PTS-STARTPTS,volume=0.15,"
        f"afade=t=in:d=0.45,afade=t=out:st={duration - 1.1:.3f}:d=1.1[bed]",
    ]
    layers = ["[bed]"]
    for index, cue in enumerate(SFX_CUES):
        inputs += ["-i", ROOT / "public/audio/sfx" / (cue["name"] + ".mp3")]
        length = min(cue["length"], duration - cue["at"])
        fade = min(0.25, length / 3)
        tag = f"fx{index}"
        milliseconds = round(cue["at"] * 1000)
        filters.append(
            f"[{index + 2}:a]{fmt},atrim=duration={length:.3f},asetpts=PTS-STARTPTS,"
            f"volume={cue['gain']},afade=t=out:st={length - fade:.3f}:d={fade:.3f},"
            f"adelay={milliseconds}:all=1[{tag}]"
        )
        layers.append(f"[{tag}]")
    filters += [
        "".join(layers) + f"amix=inputs={len(layers)}:normalize=0:duration=longest:"
        f"dropout_transition=0,atrim=duration={duration}[background]",
        "[background][key]sidechaincompress=threshold=0.025:ratio=8:attack=15:release=300[ducked]",
        "[dialogue][ducked]amix=inputs=2:normalize=0:duration=first:dropout_transition=0,"
        f"atrim=duration={duration},afade=t=out:st={duration - 0.4:.3f}:d=0.4[out]",
    ]
    graph = ";\n".join(filters)
    (directory / "welcome-audio-filter.txt").write_text(graph + "\n")
    run_logged([
        "ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-y", "-filter_complex_threads", "1",
        *inputs, "-filter_complex", graph, "-map", "[out]", "-ar", "48000", "-ac", "2",
        "-c:a", "pcm_f32le", "-t", duration, raw,
    ], directory / "audio-mix.log", "dialogue-ducked mix")
    measured = measure(raw, directory / "audio-analysis.log", "loudness pass 1")
    normalization = (
        f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TRUE_PEAK}:LRA=8:"
        f"measured_I={measured['input_i']}:measured_TP={measured['input_tp']}:"
        f"measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}:"
        f"offset={measured['target_offset']}:linear=true:print_format=json"
    )
    normalized = run_logged([
        "ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-y", "-threads", "1",
        "-i", raw, "-filter_threads", "1", "-af", normalization,
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le", "-t", duration, output,
    ], directory / "audio-normalize.log", "loudness pass 2")
    final = measure(output, directory / "audio-master-check.log", "master check")
    if abs(float(final["input_i"]) - TARGET_LUFS) > 1.0 or float(final["input_tp"]) > -2.0:
        raise RuntimeError(f"Soundtrack is outside the delivery limits: {final}")
    metadata = {
        "fingerprint": fingerprint,
        "specification": specification,
        "source_voice_duration": float(probe(VOICE)["format"]["duration"]),
        "source_measurement": measured,
        "normalization": loudness_report(normalized),
        "master_measurement": final,
        "output": relative(output),
        "output_sha256": sha256(output),
    }
    cache.write_text(json.dumps(metadata, indent=2) + "\n")
    return output, metadata
