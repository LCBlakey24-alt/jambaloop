# Illustrated game films

Each film follows one example round using the art direction, lettering and voices of its game. The TV plays the selected guide during a room briefing. The game setup screen offers the same film on demand. Phones joining a room can skip the briefing from the captain controls. A TV with reduced motion enabled or unavailable movie playback uses the existing narrated scene guide.

## Rebuild

Install Python 3, NumPy, Pillow with WebP and WOFF2 support, Node and FFmpeg with libx264. The three card compositors also use FFmpeg’s librsvg decoder for the original illustrations. All art, voices, typefaces and music needed for a build are in the repository. Playback needs none of the build tools.

```sh
node scripts/show-films/sync-recorded-guide.mjs bank relicriot colourcircuit moreless
JAMBALOOP_VIDEOS=bank,relicriot,colourcircuit,moreless python scripts/build-explainer-videos.py
python scripts/build-film-pictures.py --mode bank
```

The first command synchronises the selected guides with the current cast recordings and generates the English captions. Run the last command for each edited film to refresh its illustrated fallback.

Omit the environment variable to rebuild the whole collection. The default is two render workers. Set `--jobs 1` on a smaller machine. The separate Fork compositor still builds its approved cut.

| Source | Role |
| --- | --- |
| `trivia.py`, `party.py`, `action.py`, `mystery.py`, `survey.py` | Shot direction, illustrated characters, props and worked examples |
| `bank.py`, `relic_riot.py`, `colour_circuit.py` | Card-table films using the games’ original decks, set illustrations and colour/symbol pairings |
| `art/` | Original 2D production artwork |
| `audio-source.json` | Cue times, dialogue and paths to recorded cast performances |
| `soundtrack.py` | Show music, dialogue ducking and action-specific sound effects |
| `public/videos/<mode>.vtt` | Native English captions, including speaker identification |
| `public/videos/<mode>.mp4`, `.jpg` | Finished video and lightweight poster |

The separate Marble Race playtest has its own `marble.py`, validated
`marble-audio-source.json`, square cover and landscape production plates.
`JAMBALOOP_VIDEOS=marble` builds its 61-second guide without registering a new
ordinary room mode. Its local on-demand player and written fallback live on the
Marble practice/room pages. See [artwork and film notes](../../docs/MARBLE_RACE_ART_AND_FILM.md).

When rules change, check the spoken words, the on-screen example, captions and the accessible scene guide together. The game engine remains authoritative for scoring.

## Review an export

Run `python scripts/show-films/verify.py` to decode the collection, compare media and caption timelines, sample movement across shots and measure programme loudness. Append space-separated game IDs to review a subset. With the site running, `SITE=http://127.0.0.1:32000 CHROME_BIN=/usr/bin/chromium node scripts/film-library-browser.mjs` exercises TV and portrait-phone playback. A physical TV and speaker listening pass complements these checks.
