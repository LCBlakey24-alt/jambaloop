#!/usr/bin/env python3
"""Extract bounded illustrated guides from the existing, original film masters.

No media generation, network access or new soundtrack. Run from any directory:
  python scripts/build-film-pictures.py --node /path/to/node22

Consecutive dialogue lines sharing a directed guide scene use one settled frame.
Fork uses its actual shot cuts, Marble its eight directed shots, and welcome its
illustrated walkthrough shots. The film remains the audio/caption clock during illustrated play.
"""
import argparse
import ast
from concurrent.futures import ThreadPoolExecutor
import hashlib
from io import BytesIO
import json
from pathlib import Path
import subprocess
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
VIDEO = ROOT / 'public/videos'


def duration(path):
    return float(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1', str(path)
    ]))


def group_scenes(cues, scenes):
    groups = []
    previous = None
    for cue, scene in zip(cues, scenes, strict=True):
        if scene != previous:
            groups.append(float(cue['start']))
            previous = scene
    groups[0] = 0.0
    return groups


def sources(node):
    guides = json.loads(subprocess.check_output([
        node, '--input-type=module', '-e',
        "import {gameGuides} from './public/guide-scripts.js'; console.log(JSON.stringify(gameGuides));"
    ], cwd=ROOT))
    films = json.loads((ROOT / 'scripts/show-films/audio-source.json').read_text())
    plans = {}
    for mode, source in films.items():
        # These directors cut to a new composition on every line, even when the
        # fallback HTML scene name is reused (attack, shield or chain, for example).
        if mode in {'bank', 'relicriot', 'colourcircuit', 'moreless'}:
            plans[mode] = [0.0] + [float(cue['start']) for cue in source['cues'][1:]]
            continue
        # Include detail as well as scene: two differently labelled examples
        # within one scene name must not accidentally share an illustration.
        scenes = [line[2:] for line in guides[mode]]
        plans[mode] = group_scenes(source['cues'], scenes)
    fork = ast.parse((ROOT / 'scripts/build-fork-film.py').read_text())
    shots = next(ast.literal_eval(node.value) for node in fork.body
                 if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == 'SHOTS' for t in node.targets))
    plans['tracks'] = [frame / 24 for frame, _ in shots]
    marble = json.loads((ROOT / 'scripts/show-films/marble-audio-source.json').read_text())
    plans['marble'] = [0.0] + [float(cue['start']) for cue in marble['cues'][1:]]
    welcome = json.loads((ROOT / 'scripts/welcome-film/shots.json').read_text())
    plans['welcome'] = [start for start, _, _ in welcome]
    return plans


def build_film(job):
    mode, starts = job
    movie = VIDEO / f'{mode}.mp4'
    length = duration(movie)
    directory = VIDEO / 'stills' / mode
    directory.mkdir(parents=True, exist_ok=True)
    frames = []
    for index, (start, end) in enumerate(zip(starts, starts[1:] + [length], strict=True)):
        # Past entrances, before the next cut. Keep the time in the manifest
        # so a future artwork refresh can reproduce and inspect the same shot.
        capture = round(start + (end - start) * .62, 3)
        filename = f'{index + 1:02d}.jpg'
        path = directory / filename
        decoded = subprocess.check_output([
            'ffmpeg', '-v', 'error', '-nostdin', '-y', '-threads', '1',
            '-ss', str(capture), '-i', str(movie), '-frames:v', '1',
            '-vf', 'scale=960:540', '-threads', '1', '-filter_threads', '1',
            '-f', 'image2pipe', '-vcodec', 'png', 'pipe:1'
        ])
        Image.open(BytesIO(decoded)).convert('RGB').save(path, 'JPEG', quality=79, optimize=True)
        frames.append([round(start, 3), f'/videos/stills/{mode}/{filename}', capture])
    return mode, {'duration':length, 'sha256':hashlib.sha256(movie.read_bytes()).hexdigest(), 'frames':frames}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--node', default='node')
    parser.add_argument('--mode', action='append', help='Rebuild this film and preserve other entries. Repeat for a batch.')
    args = parser.parse_args()
    plans = sources(args.node)
    destination = ROOT / 'public/film-picture-manifest.js'
    if args.mode:
        for mode in args.mode:
            if mode not in plans:
                parser.error(f"Unknown film: {mode}")
        plans = {mode: plans[mode] for mode in args.mode}
        manifest = json.loads(destination.read_text().split('export const filmPictures = ', 1)[1].removesuffix(';\n'))
    else:
        manifest = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for mode, entry in pool.map(build_film, sorted(plans.items())):
            manifest[mode] = entry
            print(f'{mode}: {len(entry["frames"])} illustrated scenes', flush=True)
    text = '// Generated by scripts/build-film-pictures.py from existing original MP4s.\n'
    text += '// Each frame is [start seconds, image path, extraction seconds]. No images load on import.\n'
    text += 'export const filmPictures = ' + json.dumps(manifest, ensure_ascii=False, separators=(',', ':')) + ';\n'
    destination.write_text(text)
    print(f'{len(manifest)} films; {sum(len(entry["frames"]) for entry in manifest.values())} pictures', flush=True)


if __name__ == '__main__':
    main()
