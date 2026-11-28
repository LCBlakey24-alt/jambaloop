# Fork in the Tracks film

Rebuild the 51-second film from the repository root with `JAMBALOOP_VIDEOS=tracks python scripts/build-explainer-videos.py`. The offline build needs Node, Python 3, Pillow with WebP and WOFF2 support, NumPy and FFmpeg with libx264. It writes the MP4 and its poster to `public/videos/`. The site serves those files and the English WebVTT captions through the existing game setup.

The original illustrated plates and transparent character cels are in `art/`. The compositor moves the car and wheels independently, animates the card examples, and drives Max’s mouth from the recorded dialogue. The music and card sounds come from the game’s existing audio library. Additional mechanical sounds are synthesized by the mixer. The project’s self-hosted typefaces supply the lettering.

| To change | Edit |
| --- | --- |
| Shot order, duration, title or encode | `scripts/build-fork-film.py` |
| Trolley, Driver, card scenes or route outcome | `exterior.py`, `cab.py`, `cards.py` or `junction.py` in this directory |
| Max and Poppy’s dialogue | `audio/dialogue.mp3` and `public/videos/tracks.vtt` |
| Bell, card, lever, printer or wheel timing | `sound-cues.json` and `scripts/mix-fork-film.py` |

The example follows Track A. The puppies and the baker dragon defend A. The printer goes to the opposing track, B. The Driver selects B to be hit. Each player on the spared team earns 100 personal points. Check the script and captions against `fork-game.js` and `public/fork-cards.js` when the rules change.
