# Jambaloop games night guide

The 79-second animated guide follows one group from hosting on a TV to keeping the same phones connected for another game. The opening uses the official transparent Jambaloop wordmark, the Fire TV ribbons and the illustrated covers from the game shelf. The quiz, racing, drawing, bluffing and Hot Potato sequences reuse the original game-film animation.

| Time | What the viewer sees |
| --- | --- |
| 0:00 | Max and Poppy introduce the guide |
| 0:06 | A host opens the site on a TV or connects a laptop and selects **Host a party** |
| 0:12 | Each phone opens its browser, enters a name and joins using the QR or six-digit room code |
| 0:23 | The captain swipes through the game covers as the TV selection follows |
| 0:33 | Classic Quiz settings, a private phone answer, the shared reveal and the final standings |
| 0:55 | Five animated game examples and the per-game instructions |
| 1:07 | Replay, choose a different game or load the next entry in a playlist |
| 1:11 | The hosts hand the room back to the captain |

The film ships at `public/videos/welcome.mp4` with its poster, speaker-labelled WebVTT and an embedded English subtitle track. The illustrated viewing option uses one still for each of the thirteen story beats. The live lobby overlays its own room QR and code at 16.30–22.89 seconds. The standalone export shows an illustrated scanning target. [Playback and room integration](../../docs/WELCOME_FILM_INTEGRATION.md)

## Reproduce the cut

Use Node 22 or later, Python 3.11 or later, FFmpeg and ffprobe. The picture and sound sources are checked into the repository. Install the Python dependencies once, then run from the repository root.

```sh
python3 -m pip install -r scripts/welcome-film/requirements.txt
python3 scripts/build-welcome-film.py --preset fast --crf 21 --threads 2
python3 scripts/build-film-pictures.py --mode welcome
python3 scripts/build-welcome-film.py --verify-only
```

`timeline.mjs` selects the recorded Max and Poppy lines from the welcome and Classic Quiz guides and supplies the caption timings. `audio.py` combines those takes with the existing music and effects. `shots.json` gives the boundaries for both the animated scenes and the illustrated player, including the four-second music-only playlist example. `scenes.py` renders the typography, original show art, TV and phone controls.

To inspect the actual delivered pictures, extract a contact sheet from the encoded master.

```sh
python3 scripts/welcome-film/scenes.py --contact-sheet --movie public/videos/welcome.mp4
```

The shared builder checks frame count, frame rate, colour format, audio/video synchronisation, embedded captions, full-stream decoding, fast-start metadata and integrated loudness. It also compares every delivered spoken cue with the original recorded performance. Intermediate PCM audio, measurements and sample frames are written to `.tmp/welcome-film/`. [Decoded storyboard](../../docs/previews/games-night-guide/welcome-storyboard.webp)
