"""Offline welcome soundtrack: existing cast, ducked lobby bed, and light Foley.

The mix uses Python and local FFmpeg/ffprobe; waveform verification uses NumPy.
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
import wave


ROOT = Path(__file__).resolve().parents[2]
DIALOGUE = ROOT / "public/audio/duo"
TIMELINE = Path(__file__).with_name("timeline.mjs")
MUSIC = ROOT / "public/audio/music/lobby.mp3"
TARGET_LUFS = -16.0
# AAC can add small intersample peaks. Leave a full decibel for that encoding.
TARGET_TRUE_PEAK = -3.0
SFX_CUES = [
    {"at": 5.85, "name": "whoosh", "gain": 0.14, "length": 1.2},
    {"at": 17.10, "name": "ui-tap", "gain": 0.13, "length": 0.55},
    {"at": 23.25, "name": "card-slide", "gain": 0.13, "length": 0.9},
    {"at": 41.38, "name": "lockin", "gain": 0.13, "length": 1.2},
    {"at": 54.84, "name": "whoosh", "gain": 0.12, "length": 1.2},
    {"at": 67.50, "name": "card-slide", "gain": 0.15, "length": 0.9},
    {"at": 77.10, "name": "fanfare", "gain": 0.18, "length": 1.55},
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


def verify_dialogue(media, timeline):
    """Match each delivered voice cue to the recorded performance, including timing."""
    import numpy as np

    rate = 6000
    margin = round(rate * .025)

    def speech_band(path):
        raw = subprocess.check_output([
            "ffmpeg", "-v", "error", "-nostdin", "-i", str(path), "-map", "0:a:0",
            "-af", "highpass=f=300,lowpass=f=2500", "-ac", "1", "-ar", str(rate),
            "-f", "f32le", "-",
        ])
        return np.frombuffer(raw, dtype="<f4")

    delivered = speech_band(media)
    takes = {segment["take"] for segment in timeline["segments"]}
    recordings = {take: speech_band(DIALOGUE / f"{take}.mp3") for take in takes}
    measurements = []
    for cue in timeline["cues"]:
        middle = (cue["start"] + cue["end"]) / 2
        segment = next(s for s in timeline["segments"]
                       if s["playAt"] <= middle < s["playAt"] + s["sourceEnd"] - s["sourceStart"])
        count = round(rate * min(.7, (cue["end"] - cue["start"]) * .66))
        source_at = round((segment["sourceStart"] + middle - segment["playAt"]) * rate) - count // 2
        at = round(middle * rate) - count // 2
        sample = recordings[segment["take"]][source_at:source_at + count].astype(np.float64)
        window = delivered[at - margin:at + count + margin].astype(np.float64)
        if len(window) < count + 2 * margin:
            raise ValueError(f"Missing delivered speech at {middle:.2f}s.")
        # Normalisation leaves room for the ducked music and the AAC encoder.
        energy = np.convolve(window ** 2, np.ones(count), mode="valid") * np.sum(sample ** 2)
        correlations = np.correlate(window, sample, mode="valid") / np.sqrt(np.maximum(energy, 1e-20))
        peak = int(np.argmax(correlations))
        match = float(correlations[peak])
        error_ms = abs(peak - margin) * 1000 / rate
        if match < .8 or error_ms > 20:
            raise ValueError(f"Speech at {middle:.2f}s does not match {segment['take']} on its edit.")
        measurements.append((match, error_ms))
    return {
        "matched_lines": len(measurements),
        "minimum_correlation": round(min(value for value, _ in measurements), 3),
        "maximum_alignment_error_ms": round(max(error for _, error in measurements), 2),
    }


def assemble_dialogue(segments, duration, path):
    """Cut in decoded time and lay the approved recordings on a sample clock."""
    rate = 48000
    sample_bytes = 3
    head = 0
    with wave.open(str(path), "wb") as track:
        track.setparams((1, sample_bytes, rate, 0, "NONE", "not compressed"))
        for segment in segments:
            start, end = segment["sourceStart"], segment["sourceEnd"]
            position = round(segment["playAt"] * rate)
            if position < head:
                raise ValueError("Welcome dialogue edits overlap.")
            track.writeframesraw(bytes((position - head) * sample_bytes))
            # Seek within the decoded audio. A packet-level MP3 seek can clip
            # the first consonant on an edit or leave a click at a quiet cut.
            filters = (
                f"atrim=start={start}:end={end},asetpts=PTS-STARTPTS,aresample={rate},"
                f"afade=t=in:d=0.004,afade=t=out:st={end - start - 0.006:.3f}:d=0.006"
            )
            clip = subprocess.check_output([
                "ffmpeg", "-v", "error", "-nostdin", "-threads", "1",
                "-i", str(DIALOGUE / (segment["take"] + ".mp3")), "-filter_threads", "1",
                "-af", filters, "-ac", "1", "-ar", str(rate), "-f", "s24le", "-",
            ])
            track.writeframesraw(clip)
            head = position + len(clip) // sample_bytes
        track.writeframesraw(bytes((round(duration * rate) - head) * sample_bytes))


def build(duration: float, directory: Path, force=False):
    directory.mkdir(parents=True, exist_ok=True)
    output = directory / "welcome-audio.wav"
    cache = directory / "welcome-audio.json"
    timeline = json.loads(subprocess.check_output(["node", str(TIMELINE)], text=True))
    if duration != timeline["duration"]:
        raise ValueError(f"Film runtime {duration} differs from the recording edit {timeline['duration']}.")
    segments = timeline["segments"]
    takes = list(dict.fromkeys(segment["take"] for segment in segments))
    assets = [DIALOGUE / f"{take}.mp3" for take in takes] + [MUSIC]
    assets += sorted({ROOT / "public/audio/sfx" / (cue["name"] + ".mp3") for cue in SFX_CUES})
    for path in assets:
        if not path.is_file():
            raise FileNotFoundError(f"Required existing audio is missing: {path}")
    specification = {
        "version": 2,
        "duration": duration,
        "dialogue_edits": segments,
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
    voice = directory / "welcome-dialogue.wav"
    assemble_dialogue(segments, duration, voice)
    inputs = ["-i", voice, "-stream_loop", "-1", "-i", MUSIC]
    fmt = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo"
    filters = [
        f"[0:a]{fmt},highpass=f=65,asplit=2[dialogue][key]",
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
    if abs(float(probe(raw)["format"]["duration"]) - duration) > .001:
        raise RuntimeError("The programme mix ended before the closing hold.")
    measured = measure(raw, directory / "audio-analysis.log", "loudness pass 1")
    normalization = (
        f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TRUE_PEAK}:LRA=8:"
        f"measured_I={measured['input_i']}:measured_TP={measured['input_tp']}:"
        f"measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}:"
        f"offset={measured['target_offset']}:linear=true:print_format=json"
    )
    sample_count = round(duration * 48000)
    mastering_filter = (
        normalization + ",aresample=48000,asetpts=N/SR/TB,"
        f"apad=whole_len={sample_count},atrim=end_sample={sample_count},asetpts=N/SR/TB"
    )
    normalized = run_logged([
        "ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-y", "-threads", "1",
        # loudnorm may drain a partial block short. Pad the quiet closing hold
        # to the edit length so a Fire TV player sees the same audio/video end.
        "-i", raw, "-filter_threads", "1", "-af", mastering_filter,
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le", output,
    ], directory / "audio-normalize.log", "loudness pass 2")
    stream = probe(output)["streams"][0]
    if int(stream["duration_ts"]) != sample_count or stream["time_base"] != "1/48000":
        raise RuntimeError("Mastered audio does not cover the exact film edit.")
    final = measure(output, directory / "audio-master-check.log", "master check")
    if abs(float(final["input_i"]) - TARGET_LUFS) > 1.0 or float(final["input_tp"]) > -2.0:
        raise RuntimeError(f"Soundtrack is outside the delivery limits: {final}")
    metadata = {
        "fingerprint": fingerprint,
        "specification": specification,
        "source_voice_durations": {
            take: float(probe(DIALOGUE / f"{take}.mp3")["format"]["duration"]) for take in takes
        },
        "source_measurement": measured,
        "normalization": loudness_report(normalized),
        "master_measurement": final,
        "output": relative(output),
        "output_sha256": sha256(output),
    }
    cache.write_text(json.dumps(metadata, indent=2) + "\n")
    return output, metadata
