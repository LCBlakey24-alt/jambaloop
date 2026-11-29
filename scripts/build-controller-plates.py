"""Reframe Jambaloop film scenery for the phone. Requires Pillow."""
from pathlib import Path

from PIL import Image, ImageOps

ART = Path(__file__).resolve().parents[1] / "public" / "live-art"
# Keep the set's identifying prop inside the smaller action surface.
# The six bespoke paintings in phone/ are independent masters.
CROPS = {
    "classic": ("trivia-classic-set", .66, .58),
    "wheel": ("trivia-wheel-set", .78, .53),
    "board": ("trivia-board-set", .76, .65),
    "dice": ("trivia-dice-set", .77, .6),
    "knockout": ("trivia-knockout-set", .64, .63),
    "cards": ("cards-set", .75, .7),
    "bluff": ("bluff-set", .80, .62),
    "samepage": ("samepage-set", .73, .6),
    "debate": ("debate-set", .73, .6),
    "quizrace": ("neon-pit-lane", .62, .64),
    "catchup": ("relay-stadium", .69, .62),
    "sketch": ("sketch-workbench", .76, .66),
    "potato": ("potato-kitchen", .75, .59),
    "shade": ("shade-gallery", .72, .52),
    "dontlook": ("look-studio", .69, .58),
    "brain": ("brain-lab", .7, .5),
    "topanswers": ("survey-topanswers", .74, .64),
    "soclose": ("survey-soclose", .74, .57),
    "wayoff": ("survey-wayoff", .79, .6),
    "moreless": ("survey-moreless", .73, .61),
}

if __name__ == "__main__":
    output = ART / "phone"
    output.mkdir(exist_ok=True)
    for mode, (source, x, y) in CROPS.items():
        with Image.open(ART / (source + ".webp")) as original:
            # Crop into the scene before resizing, instead of shrinking a whole TV panorama.
            width, height = original.size
            window = (round(width * .75), round(height * .81))
            left, top = round((width - window[0]) * x), round((height - window[1]) * y)
            scene = original.crop((left, top, left + window[0], top + window[1]))
            phone = ImageOps.fit(scene, (480, 288), method=Image.Resampling.LANCZOS, centering=(x, y))
            phone.save(output / (mode + ".webp"), quality=72, method=5)
