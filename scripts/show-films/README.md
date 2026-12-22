# Illustrated game films

Each film follows one example round using the art direction, lettering and voices of its game. The TV plays the selected guide during a room briefing. The game setup screen offers the same film on demand. Phones joining a room can skip the briefing from the captain controls. A TV with reduced motion enabled or unavailable movie playback uses the existing narrated scene guide.

## Rebuild

Install Python 3, NumPy, Pillow with WebP and WOFF2 support, Node and FFmpeg with libx264. Bank and Colour Circuit also use FFmpeg’s librsvg decoder for separately animated card layers. Relic Riot reads the shelf and arena WebPs, the nine illustrated move cards, and both the neutral and casting WebP portraits for each hero. All art, voices, typefaces and music needed for a build are in the repository. Playback needs none of the build tools.

```sh
node scripts/show-films/sync-recorded-guide.mjs bank relicriot colourcircuit moreless
JAMBALOOP_VIDEOS=bank,relicriot,colourcircuit,moreless python scripts/build-explainer-videos.py
python scripts/build-film-pictures.py --mode bank
```

The first command synchronises the selected guides with the current cast recordings and generates the English captions. Run the last command for each edited film to refresh its illustrated fallback.

For a picture-only edit, save a copy of the existing MP4 first. After rendering, the following command pairs the new picture with the exact previously approved AAC packets. Run the still generator on the final MP4 so its manifest hash matches the delivered file.

```sh
ffmpeg -i new-picture.mp4 -i previous-film.mp4 -map 0:v:0 -map 1:a:0 -c copy -movflags +faststart final-film.mp4
```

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

## What the game actually plays

Each enabled guide uses the versioned `public/videos/<mode>.mp4` in the running build. English subtitles start off for the welcome and game films, but remain selectable. If an MP4 fails to play in a room, show the current written rules rather than starting a second animated explainer. A blank picture with working audio can still switch to stills from the **same** film without restarting the soundtrack.

The current film library has 21 playable game guides, plus the welcome. Spin the Wheel, Dice Rally, Relic Riot and Marble Race have older recordings intentionally withheld because their rules changed. Pinfall Party, The Night Broker, Tumble Tray and the locked Turnbuckle Tussle still need a current film. Turnbuckle's older take remains withdrawn.

The 22 December rules comparison also withdraws these six films and matching narrated guides (their files and old scripts remain for reviewing the original recordings):

- Quiz Race: streak thresholds are 3/5 for quiz answers but 10/15 for Symbol Dash. Include the new visible directional shove and slowdown, and match the current phone controls.
- Grid Gambit: everyone else can submit a private play-along guess that scores nothing; the picker alone plays for points.
- Spot the Bluff: the bluffer earns 50 per fooled voter but that subtotal is capped at 150, plus 100 for escaping.
- Shade: the clue-giver's per-near-guess award is capped at 9 per round.
- Hot Potato: choose one, three or five potatoes; favour connected recipients with fewer turns; the holder at each expiry gets a catch and the fewest catches wins.
- Floor Time: everyone speaks twice in groups up to 12; above 12 each gets one scoring turn, and any returning guest plays for fun.

Update both spoken script and visual examples against the current rules before restoring a film. Until then use the written quick rules. Keep these distinctions rather than activating a silent or out-of-date clip just because the file exists.
