"""The standalone Marble Race playtest film, outside the released-game registry."""

import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def load_source():
    source = json.loads((HERE / "marble-audio-source.json").read_text())
    duration = source.get("duration")
    if not isinstance(duration, (int, float)) or not math.isfinite(duration) or duration <= 0:
        raise ValueError("Marble film needs a positive duration in seconds")
    cues = source.get("cues", [])
    if len(cues) != 8:
        raise ValueError("Marble film has eight directed narration shots")
    previous = 0
    for index, cue in enumerate(cues):
        start, end = cue.get("start"), cue.get("end")
        if not all(isinstance(value, (int, float)) and math.isfinite(value) for value in (start, end)):
            raise ValueError(f"Marble cue {index + 1} needs measured start/end seconds")
        if not previous <= start < end <= duration:
            raise ValueError(f"Marble cue {index + 1} overlaps or falls outside the film")
        if cue.get("speaker") != ("Max" if index % 2 == 0 else "Poppy"):
            raise ValueError(f"Marble cue {index + 1} has the wrong presenter")
        if not isinstance(cue.get("text"), str) or not cue["text"].strip():
            raise ValueError(f"Marble cue {index + 1} is missing its spoken transcript")
        previous = end
    for key in ("stem", "music"):
        value = source.get(key)
        if not isinstance(value, str) or not value:
            raise ValueError(f"Marble film needs its explicit {key} source")
        path = (ROOT / value).resolve()
        if ROOT not in path.parents or not path.is_file():
            raise ValueError(f"Marble {key} must name a committed source file: {value}")
    return source
