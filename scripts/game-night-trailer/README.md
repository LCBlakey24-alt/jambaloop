# Game Night trailer

The home **How to play** dialog offers the 35.625-second trailer separately from the longer welcome and rules films. Selecting **Watch trailer** is the first network request for trailer media. Closing it releases the video and returns focus to the launcher in the guide. No room, account or sound is required.

The web copy is 720p H.264 Main, 24 fps, AAC stereo and English WebVTT. The 1080p master uses 1080p motion graphics with scaled 720p game clips. The phone tap demonstration is illustrated. The handset fan uses browser screenshots. The card wall and wordmark use the actual cover files and the white official lockup without redrawing it. The closing count is the 34 standard games plus Marble Race. Review the count, controller and narration together if the launcher changes.

## Rebuild from the project root

Use a writable scratch folder with around 1.5 GB available. The offline tools are Node 22, Playwright with Chromium, FFmpeg with libx264, Python 3 and NumPy. These are production tools for the video editor only. No paid service is called.

Unpack the supplied Game Night trailer source bundle into the scratch folder. It contains `rushes/` with the three short captures and three simulated phone screens. The raw clips are separate from the app bundle to keep them out of the deployed files. Keep them private to the project. To recut using new captures, keep the same file names or update the edit list and frame ranges. Use an empty scratch directory for each render.

```sh
export CHROME_BIN="$(command -v chromium || command -v google-chrome)"
work="$PWD/.trailer-work"
out="$work/delivery"
# Unpack the source bundle into "$work" before the next step.
node scripts/game-night-trailer/prepare.mjs "$work"
node scripts/game-night-trailer/render.mjs "$work"
bash scripts/game-night-trailer/picture.sh "$work"
python3 scripts/game-night-trailer/mix.py "$work"
bash scripts/game-night-trailer/finish.sh "$work" "$out"
```

`finish.sh` writes the site copy and poster to public/videos and copies the reviewed captions into the delivery folder. Match any dialogue edits in `public/videos/game-night-trailer.vtt`. Scrub a selection without changing the full render with `SAMPLE=42,166,440,522,616 WIDTH=800 node scripts/game-night-trailer/render.mjs "$work"`. Do not check scratch outputs into Git.

## Footage and audio

- Board Race uses a real server roll of three. A fixed-step capture compresses 5.4 seconds to 2.5. The roll still settles on three.
- Marble Race uses a seeded Switchback heat and the course renderer. Quiz Race uses simulated racers and an editorial chase camera, with simplified spectators and no foreground towers for that shot. These clips demonstrate play, not Fire Stick performance.
- The shorter intercuts come from the existing game introductions in public/videos. `footage.mjs` maps their source times to presentation frames. The animated countdown is shortened for the trailer.
- Max and Poppy come from the existing welcome recording, Poppy's wheel reaction and Vince's race start use the original takes. The music is the existing Quiz Race theme. Effects are in public/audio/sfx. All mix edits are local. See the project branding ledger for provenance.

## QA

Start a disposable server and run `SITE=http://127.0.0.1:32000 node scripts/trailer-browser.mjs` with CHROME_BIN set. Check native Back, play/pause, turning captions off, audio recovery and control size on an actual Fire Stick before submitting. The browser checks simulate remote events.
