# Jambaloop party welcome film

The completed **59-second welcome** matches the newer illustrated game films and reuses the existing Max/Poppy recording, Jambaloop logo, show artwork, typefaces, lobby music and sound effects. No new voice-generation request is needed.

## Finished assets

- `public/videos/welcome.mp4` — 1280 × 720, 24 fps, H.264/AAC, stereo 48 kHz, fast-start MP4 with an embedded English caption track.
- `public/videos/welcome.jpg` — poster image.
- `public/videos/welcome.vtt` — native English captions with speaker names.

The film covers the hosts, TV/phone controls, joining, captain game selection, a quiz example, an animated game showcase and the handover to the captain. The voice take ends at about 57.6 seconds; a short closing hold completes the 59-second cut.

The video has not yet been connected to the party welcome. Follow [`docs/WELCOME_FILM_INTEGRATION.md`](../../docs/WELCOME_FILM_INTEGRATION.md) for the existing playback hook, live QR/code placement, audio cleanup, captions and fallbacks. Welcome is an introduction, not an additional game in the catalogue.

## Rebuild from the repository root

Use Python 3.11 or newer and FFmpeg/ffprobe on PATH. The supplied movie was rendered with Python 3.12.14, Pillow 13.0.0, NumPy 2.3.5 and FFmpeg 7.1.5.

```sh
python3 -m pip install -r scripts/welcome-film/requirements.txt
python3 scripts/build-welcome-film.py
```

The builder writes the finished assets above. Audio masters, diagnostics and render previews stay in the ignored `.tmp/welcome-film/` directory. It rebuilds only the welcome; it does not regenerate the existing game films or call a paid service.

```sh
# Inspect selected frames without encoding the full film.
python3 scripts/build-welcome-film.py --frames 4.6 9.7 18.5 27.5 36.3 44 54 58.5

# Render a visual overview of every scene.
python3 scripts/welcome-film/scenes.py --contact-sheet

# Check the finished MP4 without rebuilding it.
python3 scripts/build-welcome-film.py --verify-only
```

`scenes.py` contains the welcome's shot direction and animation and imports the existing game-film rendering modules. `audio.py` mixes the recorded hosts, music and sound effects. The builder derives `cues.json` and captions from the existing `welcomeScript` and recording timings.

## Delivered-cut validation

- 59.000 seconds; 1,416 decoded frames at 24 fps.
- H.264, 1280 × 720, YUV420P; stereo 48 kHz AAC.
- 13 caption cues, with the final spoken cue ending at 57.56 seconds.
- Measured encoded loudness: −16.03 LUFS; true peak: −3.91 dBTP.
- Full media decoding, caption-text comparison and fast-start container checks passed.
- Final-film frames were inspected for clear text and matching TV/phone selections.

Native captions-on browser playback and physical Fire TV controls still need verification during application integration. The standalone source package's review page passed JavaScript syntax checking, but Chromium was unavailable in the rendering environment.
