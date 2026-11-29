#!/usr/bin/env python3
"""Build the Jambaloop welcome film from existing local assets.

Run from the repository root (the script also resolves paths independently):

  python3 scripts/build-welcome-film.py --prepare-only
  python3 scripts/build-welcome-film.py --frames 4.6 9.7 18.5 27.5 36.3 44 54 58.5
  python3 scripts/build-welcome-film.py
  python3 scripts/build-welcome-film.py --verify-only

The default build delivers 59 seconds of H.264/AAC at 1280×720 and 24 fps,
with a JPEG poster, separate WebVTT, and an embedded English caption track.
Builds use existing local assets; no network or voice-generation API is called.
Intermediates stay under the ignored .tmp/welcome-film directory.
"""

from __future__ import annotations

import argparse
import ast
from datetime import datetime, timezone
from fractions import Fraction
import html
import importlib.util
import json
import math
from pathlib import Path
import re
import shutil
import struct
import subprocess
import sys
import textwrap
import time


ROOT = Path(__file__).resolve().parents[1]
HERE = ROOT / "scripts/welcome-film"
SIZE = (1280, 720)
FPS = 24
DURATION = 59.0
FRAME_COUNT = round(DURATION * FPS)
DEFAULT_SAMPLES = [0.75, 4.6, 9.7, 18.5, 27.5, 36.3, 42.5, 48.6, 54.2, 58.5]


def local_path(value):
    path = Path(value)
    path = (path if path.is_absolute() else ROOT / path).resolve()
    if not path.is_relative_to(ROOT):
        raise ValueError(f"Outputs must stay inside the repository: {path}")
    return path


def relative(path):
    return str(Path(path).resolve().relative_to(ROOT))


def load_module(name, path):
    if not path.is_file():
        raise FileNotFoundError(f"Not ready yet: {path}")
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    if str(path.parent) not in sys.path:
        sys.path.insert(0, str(path.parent))
    spec.loader.exec_module(module)
    return module


def extract_cues():
    script = (ROOT / "public/duo-scripts.js").read_text(encoding="utf-8")
    recordings = (ROOT / "public/duo-recordings.js").read_text(encoding="utf-8")
    section = re.search(r"export const welcomeScript = \[(.*?)\n\];", script, flags=re.S)
    timings = re.search(r'"welcome":\s*(\[\[.*?\]\])', recordings)
    if not section or not timings:
        raise ValueError("The copied welcome script or recording boundaries could not be found.")
    quoted = r"'(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\""
    row = re.compile(r"\[\s*(" + quoted + r")\s*,\s*(" + quoted + r")\s*,\s*(" + quoted + r")\s*\]")
    lines = [tuple(ast.literal_eval(value) for value in match.groups()) for match in row.finditer(section.group(1))]
    times = json.loads(timings.group(1))
    if len(lines) != len(times) or len(lines) != 13:
        raise ValueError(f"Expected 13 matching dialogue/timing cues; got {len(lines)}/{len(times)}.")
    cues = []
    for (speaker, text, scene), (start, end) in zip(lines, times):
        text = re.sub(r"\[[^\]]*\]\s*", "", text)
        text = re.sub(r"\s{2,}", " ", text).strip()
        if speaker not in {"max", "poppy"} or not text or not 0 <= start < end <= DURATION:
            raise ValueError(f"Invalid welcome cue: {speaker}/{start}/{end}/{text}")
        if cues and start < cues[-1]["end"] - 0.001:
            raise ValueError("Welcome caption times overlap.")
        cues.append({"speaker": speaker, "text": text, "start": start, "end": end, "scene": scene})
    HERE.mkdir(parents=True, exist_ok=True)
    (HERE / "cues.json").write_text(json.dumps(cues, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return cues


def timestamp(seconds):
    value = round(seconds * 1000)
    hours, value = divmod(value, 3_600_000)
    minutes, value = divmod(value, 60_000)
    whole, millis = divmod(value, 1000)
    return f"{hours:02d}:{minutes:02d}:{whole:02d}.{millis:03d}"


def write_captions(cues, path):
    blocks = ["WEBVTT"]
    for index, cue in enumerate(cues, 1):
        # A literal speaker prefix survives WebVTT -> MP4 mov_text conversion.
        text = html.escape(cue["speaker"].title() + ": " + cue["text"], quote=False)
        lines = "\n".join(textwrap.wrap(text, width=58, break_long_words=False, break_on_hyphens=False))
        blocks.append(f"{index}\n{timestamp(cue['start'])} --> {timestamp(cue['end'])}\n{lines}")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n\n".join(blocks) + "\n", encoding="utf-8")


def scene_renderer():
    module = load_module("welcome_scenes", HERE / "scenes.py")
    if not callable(getattr(module, "render", None)):
        raise ValueError("scenes.py must expose render(t) -> PIL RGB 1280×720.")
    if abs(float(getattr(module, "DURATION", DURATION)) - DURATION) > 0.001:
        raise ValueError("The scene duration must match the 59-second welcome timeline.")
    if int(getattr(module, "FPS", FPS)) != FPS:
        raise ValueError("The scene frame rate must be 24 fps.")
    return module


def frame_at(renderer, second):
    image = renderer.render(float(second))
    if image.size != SIZE:
        raise ValueError(f"Frame at {second:.3f}s is {image.size}; expected {SIZE}.")
    return image if image.mode == "RGB" else image.convert("RGB")


def poster(renderer, destination, second):
    destination.parent.mkdir(parents=True, exist_ok=True)
    frame_at(renderer, second).save(destination, format="JPEG", quality=92, subsampling=0, progressive=True)
    print(f"[poster] {relative(destination)} · {second:.3f}s", flush=True)


def top_level_boxes(path):
    boxes = []
    length = path.stat().st_size
    with path.open("rb") as source:
        while source.tell() + 8 <= length:
            offset = source.tell()
            size, kind = struct.unpack(">I4s", source.read(8))
            if size == 1:
                size = struct.unpack(">Q", source.read(8))[0]
            elif size == 0:
                size = length - offset
            if size < 8 or offset + size > length:
                raise ValueError("Malformed MP4 top-level box.")
            boxes.append({"type": kind.decode("ascii", errors="replace"), "offset": offset, "size": size})
            source.seek(offset + size)
    return boxes


def verify(output, directory, audio, cues):
    print("[verify] checking streams, full decode, captions and encoded loudness", flush=True)
    media = audio.probe(output)
    video = next((stream for stream in media["streams"] if stream["codec_type"] == "video"), None)
    sound = next((stream for stream in media["streams"] if stream["codec_type"] == "audio"), None)
    subtitles = next((stream for stream in media["streams"] if stream["codec_type"] == "subtitle"), None)
    if not video or not sound or not subtitles:
        raise ValueError("The MP4 must contain video, audio and an embedded caption track.")
    actual = (video["codec_name"], video["width"], video["height"], video["pix_fmt"], Fraction(video["avg_frame_rate"]))
    if actual != ("h264", *SIZE, "yuv420p", FPS):
        raise ValueError(f"Unexpected video format: {actual}")
    if sound["codec_name"] != "aac" or sound["channels"] != 2 or sound["sample_rate"] != "48000":
        raise ValueError("Expected 48 kHz stereo AAC.")
    if subtitles["codec_name"] != "mov_text":
        raise ValueError("Expected embedded MP4 mov_text captions.")
    if int(video.get("nb_frames", -1)) != FRAME_COUNT:
        raise ValueError(f"Expected {FRAME_COUNT} encoded frames; found {video.get('nb_frames')}.")
    runtime = float(media["format"]["duration"])
    if abs(runtime - DURATION) > 0.075 or abs(float(video["duration"]) - float(sound["duration"])) > 0.075:
        raise ValueError(f"Incorrect runtime or audio/video duration mismatch: {runtime}")
    boxes = top_level_boxes(output)
    positions = {box["type"]: box["offset"] for box in boxes}
    if positions.get("moov", math.inf) >= positions.get("mdat", -1):
        raise ValueError("MP4 lacks fast-start metadata before its media data.")
    audio.run_logged([
        "ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-v", "error", "-xerror",
        "-err_detect", "explode", "-threads", "1", "-i", output,
        "-map", "0:v:0", "-map", "0:a:0", "-f", "null", "-",
    ], directory / "video-decode.log", "complete media decode")
    extracted = directory / "welcome-embedded-captions.vtt"
    audio.run_logged([
        "ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-v", "error", "-y",
        "-i", output, "-map", "0:s:0", "-c:s", "webvtt", extracted,
    ], directory / "captions-extract.log", "embedded caption check")
    restored = html.unescape(extracted.read_text(encoding="utf-8"))
    flattened = re.sub(r"\s+", " ", restored)
    for cue in cues:
        expected = cue["speaker"].title() + ": " + cue["text"]
        if expected not in flattened:
            raise ValueError(f"Embedded captions lost a spoken line: {expected}")
    measured = audio.measure(output, directory / "video-loudness.log", "encoded programme measurement")
    loudness = float(measured["input_i"])
    peak = float(measured["input_tp"])
    if not -17.0 <= loudness <= -15.0 or peak > -2.0:
        raise ValueError(f"Encoded audio is outside delivery limits: {loudness:.2f} LUFS / {peak:.2f} dBTP")
    print(f"[verify] PASS · {runtime:.3f}s · {FRAME_COUNT} frames · {loudness:.2f} LUFS · {peak:.2f} dBTP", flush=True)
    return {
        "passed": True, "full_decode": True, "duration_seconds": runtime,
        "frames": int(video["nb_frames"]), "loudness_lufs": loudness, "true_peak_dbtp": peak,
        "embedded_captions_verified": len(cues), "fast_start": True,
        "streams": media["streams"], "container": media["format"], "mp4_boxes": boxes,
    }


def encode(renderer, destination, soundtrack, captions, directory, args):
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = destination.with_name("." + destination.stem + ".partial.mp4")
    command = [
        "ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-y", "-loglevel", "warning",
        "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", "1280x720", "-framerate", str(FPS),
        "-i", "pipe:0", "-i", str(soundtrack), "-f", "webvtt", "-i", str(captions),
        "-map", "0:v:0", "-map", "1:a:0", "-map", "2:s:0",
        "-vf", "scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p",
        "-c:v", "libx264", "-preset", args.preset, "-crf", str(args.crf), "-threads:v", str(args.threads),
        "-profile:v", "high", "-level:v", "3.1", "-pix_fmt", "yuv420p",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-c:s", "mov_text", "-metadata:s:s:0", "language=eng",
        "-metadata:s:s:0", "handler_name=English captions", "-disposition:s:0", "0",
        "-metadata", "title=Welcome to Jambaloop", "-metadata", "comment=Standalone review film; live room QR is an application overlay.",
        "-t", str(DURATION), "-movflags", "+faststart", str(temporary),
    ]
    log = directory / "video-encode.log"
    started = last_notice = time.monotonic()
    print(f"[picture] rendering {FRAME_COUNT} frames at {FPS} fps", flush=True)
    with log.open("w", encoding="utf-8") as diagnostics:
        process = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=diagnostics)
        try:
            for number in range(FRAME_COUNT):
                image = frame_at(renderer, number / FPS)
                process.stdin.write(image.tobytes())
                now = time.monotonic()
                if now - last_notice >= 4 or number == FRAME_COUNT - 1:
                    done = number + 1
                    speed = done / max(0.001, now - started)
                    eta = (FRAME_COUNT - done) / speed
                    print(f"[picture] {done}/{FRAME_COUNT} · {done / FRAME_COUNT:.0%} · "
                          f"{speed:.1f} frames/s · {eta:.0f}s remaining", flush=True)
                    last_notice = now
            process.stdin.close()
            while True:
                try:
                    code = process.wait(timeout=0.25)
                    break
                except subprocess.TimeoutExpired:
                    now = time.monotonic()
                    if now - last_notice >= 4:
                        print("[picture] finalizing MP4 and fast-start metadata", flush=True)
                        last_notice = now
        except BaseException:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()
            temporary.unlink(missing_ok=True)
            raise
    if code:
        raise RuntimeError("Video encoding failed.\n" + log.read_text(errors="replace")[-5000:])
    return temporary, command


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--prepare-only", action="store_true", help="Write cues/captions and master the audio; do not import or render scenes.")
    mode.add_argument("--frames", nargs="*", type=float, metavar="SECONDS", help="Render PNG review frames only; omit times for representative scene samples.")
    mode.add_argument("--verify-only", action="store_true", help="Verify the existing MP4 without rendering it.")
    parser.add_argument("--output", default="public/videos/welcome.mp4")
    parser.add_argument("--poster", help="JPEG poster path; defaults beside the MP4.")
    parser.add_argument("--poster-time", type=float, default=4.6)
    parser.add_argument("--captions", help="WebVTT path; defaults beside the MP4.")
    parser.add_argument("--frames-dir", default=".tmp/welcome-film/frames")
    parser.add_argument("--work-dir", default=".tmp/welcome-film")
    parser.add_argument("--rebuild-audio", action="store_true", help="Ignore the local soundtrack cache.")
    parser.add_argument("--crf", type=int, choices=range(16, 29), default=20, metavar="16..28")
    parser.add_argument("--preset", choices=["ultrafast", "superfast", "veryfast", "faster", "fast", "medium", "slow"], default="medium")
    parser.add_argument("--threads", type=int, choices=range(1, 17), default=2, metavar="1..16")
    args = parser.parse_args()
    for executable in ("ffmpeg", "ffprobe"):
        if not shutil.which(executable):
            parser.error(f"Required local executable is missing: {executable}")
    output = local_path(args.output)
    poster_path = local_path(args.poster) if args.poster else output.with_suffix(".jpg")
    captions = local_path(args.captions) if args.captions else output.with_suffix(".vtt")
    directory = local_path(args.work_dir)
    directory.mkdir(parents=True, exist_ok=True)
    metadata_path = directory / "welcome-build.json"
    cues = extract_cues()
    write_captions(cues, captions)
    audio = load_module("welcome_audio", HERE / "audio.py")
    metadata = {
        "status": "prepared", "created_utc": datetime.now(timezone.utc).isoformat(),
        "duration_seconds": DURATION, "fps": FPS, "size": list(SIZE), "frame_count": FRAME_COUNT,
        "spoken_cues": len(cues), "last_caption_end": cues[-1]["end"],
        "end_card_after_speech_seconds": round(DURATION - cues[-1]["end"], 3),
        "live_join_overlay": {"start": 16.3, "end": 22.89, "fixed_qr_baked_in": False,
                              "room_code_source": "active room session", "qr_rectangle": [842, 224, 244, 244],
                              "room_code_rectangle": [804, 492, 320, 66], "coordinate_format": "x,y,width,height",
                              "note": "Integration must overlay the current room QR and room code during this scene."},
        "outputs": {"video": relative(output), "poster": relative(poster_path), "captions": relative(captions)},
        "sources": {"dialogue": "public/duo-scripts.js#welcomeScript", "timings": "public/duo-recordings.js#welcome",
                    "renderer": "scripts/welcome-film/scenes.py", "cues": "scripts/welcome-film/cues.json"},
        "caption_sha256": audio.sha256(captions),
    }
    if args.verify_only:
        if metadata_path.exists():
            metadata.update(json.loads(metadata_path.read_text()))
        metadata["verification"] = verify(output, directory, audio, cues)
        metadata["status"] = "verified"
        metadata["video_sha256"] = audio.sha256(output)
    elif args.frames is not None:
        renderer = scene_renderer()
        samples = args.frames or DEFAULT_SAMPLES
        frames_dir = local_path(args.frames_dir)
        frames_dir.mkdir(parents=True, exist_ok=True)
        metadata["frames"] = []
        for second in samples:
            if not 0 <= second < DURATION:
                parser.error(f"Frame times must be in [0, {DURATION}): {second}")
            target = frames_dir / f"welcome-{second:06.3f}.png"
            frame_at(renderer, second).save(target)
            metadata["frames"].append({"time": second, "path": relative(target)})
            print(f"[preview] {relative(target)}", flush=True)
        if not 0 <= args.poster_time < DURATION:
            parser.error("Poster time is outside the film.")
        poster(renderer, poster_path, args.poster_time)
        metadata["status"] = "preview_frames"
    else:
        soundtrack, audio_info = audio.build(DURATION, directory, force=args.rebuild_audio)
        metadata["audio"] = audio_info
        if not args.prepare_only:
            if not 0 <= args.poster_time < DURATION:
                parser.error("Poster time is outside the film.")
            renderer = scene_renderer()
            poster(renderer, poster_path, args.poster_time)
            temporary, command = encode(renderer, output, soundtrack, captions, directory, args)
            metadata["encoder_command"] = command
            metadata["verification"] = verify(temporary, directory, audio, cues)
            temporary.replace(output)
            metadata["verification"]["container"]["filename"] = str(output)
            metadata["status"] = "verified"
            metadata["video_sha256"] = audio.sha256(output)
            metadata["video_bytes"] = output.stat().st_size
            metadata["poster_sha256"] = audio.sha256(poster_path)
    metadata_path.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[done] {metadata['status']} · {relative(metadata_path)}", flush=True)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, RuntimeError, FileNotFoundError, subprocess.CalledProcessError) as error:
        print(f"Build failed: {error}", file=sys.stderr)
        raise SystemExit(1)
