#!/usr/bin/env python3
"""Export review-only Bank illustration sizes from the committed art masters."""
from pathlib import Path
from PIL import Image, ImageOps
import hashlib
import json

ROOT = Path(__file__).resolve().parent
ART = ROOT / 'art'
SPECS = [
    ('cover', 'cover.webp', (410, 410), 88, None),
    ('cover', 'cover-small.webp', (205, 205), 84, None),
    ('stage', 'stage.webp', (1600, 900), 84, None),
    ('phone', 'phone.webp', (480, 288), 84, 40960),
]

def build():
    manifest = []
    for source, filename, size, quality, limit in SPECS:
        image = Image.open(ART / 'masters' / (source + '.webp')).convert('RGB')
        image = ImageOps.fit(image, size, method=Image.Resampling.LANCZOS)
        target = ART / filename
        while True:
            image.save(target, 'WEBP', quality=quality, method=6)
            if limit is None or target.stat().st_size <= limit:
                break
            quality -= 4
            if quality < 24:
                raise RuntimeError('Phone illustration exceeds its budget')
        manifest.append(dict(path='art/' + filename, width=size[0], height=size[1],
                             bytes=target.stat().st_size, quality=quality,
                             sha256=hashlib.sha256(target.read_bytes()).hexdigest()))
    (ART / 'illustration-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(json.dumps(manifest, indent=2))

if __name__ == '__main__':
    build()
