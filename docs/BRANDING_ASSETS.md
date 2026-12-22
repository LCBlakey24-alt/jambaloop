# Jambaloop branding assets

[Game illustrations, controller examples and export sizes](GAME_ART_DIRECTION.md)

## Note for AI assistants: the official logos (16 December 2026)

- **Jambaloop's logo has not changed.** Use the files listed below exactly as they are: do not redraw,
  regenerate, recolour, stretch or crop them, and do not retype the lettering in another font.
  `/branding/jambaloop-logo-white.webp` goes on dark backgrounds, `/branding/jambaloop-logo-navy.webp` on
  light ones, and `/branding/jambaloop-icon.png` is the emblem on its own.
- **Lettering:** Fredoka (`public/fonts/`). **Colours:** brand navy `#101226`; the four controller buttons run
  clockwise from the top in green, orange, purple and red.
- **The "Rookie Quest Games" credit** uses `/branding/rookie-quest-games-symbol.webp` (vector original:
  `rookie-quest-games-symbol.svg` beside it): a gold compass ring with a play triangle at its centre, gold
  `#CAA55B`. It was refreshed on 16 December 2026 to match the family's current symbol. Do not use an older
  copy or draw a new one.
- The whole Rookie Quest family (every logo, colour and font) is listed in the hub repository's
  `docs/BRAND.md` (`LCBlakey24-alt/Rookie-Quest`). Only the owner changes a logo.

## Files

The two supplied logo designs are stored, unmodified, in `public/branding/originals/`:

- `jambaloop-logo-navy-original.png` — dark navy lettering on a transparent background.
- `jambaloop-logo-white-original.jpg` — white lettering on a black background (uploaded image had JPEG contents).

The current web lockups pair the revised two-player emblem with Fredoka lettering (see
`public/fonts/fredoka-OFL.txt`). The white controller has matching end shapes. The four
buttons run clockwise from the top in green, orange, purple and red. The Fire TV launcher
sources use the same artwork. An installed APK receives those resources on its next app update.

The site loads display-ready transparent WebP files:
- `/branding/jambaloop-logo-navy.webp` on light backgrounds.
- `/branding/jambaloop-logo-white.webp` on dark and Arcade backgrounds.
- `/branding/jambaloop-icon.png`, the transparent emblem: the large browser icon and the source for the small ones below.
- `/app-icons/` (28 November 2026; replaced 10 December 2026 by PR #230): the home-screen icons for installing Jambaloop as an app on a phone (192 and 512 pixels, a 512-pixel maskable icon with extra margin, and a 180-pixel iPhone icon). Since PR #230 they are the current two-player emblem on brand navy `#101226`. The maskable icon keeps the emblem within 178 px of the centre, inside the 205 px safe circle Android may crop to (checked by `scripts/build-phone-app-art.py` and `test/phone-app-brand.test.js`).

### Installed phone app (12 December 2026)

Built from the project's own emblem and wordmark above; nothing redrawn, generated or third-party. See
`docs/PHONE_APP_BRANDING_2026-12-12.md`.

- `public/app-icons/launch/iphone-<width>x<height>.png`: twelve portrait iPhone launch screens (navy `#101226`,
  the emblem from `jambaloop-icon.png` centred, the lettering from `jambaloop-logo-white.webp` beneath, without its
  second emblem). 64-colour PNGs of about 50–85 KB, linked from `public/index.html` as `apple-touch-startup-image`.
  Rebuilt by `scripts/build-phone-app-art.py` (Pillow), which also writes the two tab icons below.
- `public/favicon.ico` (16, 32 and 48 px) and `public/app-icons/favicon-32.png`: the transparent emblem at browser-tab sizes.
- `public/app-icons/screenshots/phone-home.jpg` and `phone-lobby.jpg`: 780 × 1688 screenshots of the phone home
  and a phone lobby (invented player names) for Chrome's install sheet, captured from the running site by
  `scripts/capture-app-screenshots.mjs` (Playwright). Re-capture after a visible change to either screen.
- `public/offline.html` shows `/branding/jambaloop-logo-white.webp`; the service worker stores it with the page.

The wordmarks are shown in the global header and footer. `branding.css` chooses the correct variant based on the existing `body.playing` and `data-theme` switches. Do not apply CSS colour inversion to the colourful artwork.

The Fire TV 1.3 source uses an opaque 16:9 native launcher banner and television-mode fallback icon, exported
from these same current assets. `fire-tv-app/art/build_launcher_art.py` rebuilds the 1280 × 720 preview and
320 × 180 Android resources. The ordinary square icon remains the fallback outside television mode. Both
application and launch activity declare their artwork. This changes native source resources; the served 1.1
APK remains unchanged until a compatible signed update is built and tested. See `fire-tv-app/README.md`.

These are image assets, not editable vector source files. If rebuilding or refining them, retain the source files as archival references. The brand name is still provisional pending trademark clearance.

The original application's internal Quiz Club identifiers, README descriptions and existing game modes were intentionally left unchanged by this asset-only integration.

## Third-party assets

| Asset | Used for | Source | Licence |
|---|---|---|---|
| `public/audio/sfx/ui-tap.mp3`, `ui-click.mp3`, `ui-switch.mp3` | Soft interface clicks on the TV (browsing games, turning sound on) | Kenney UI Pack 2.0, kenney.nl (owner supplied the download, 27 November 2026) | Creative Commons Zero (CC0); licence text kept at `public/audio/licences/kenney-ui-pack-CC0.txt` |
| `public/audio/sfx/dice-shake.mp3`, `dice-throw-1.mp3`, `dice-throw-2.mp3`, `card-place-1.mp3`, `card-place-2.mp3`, `card-slide.mp3` | Dice rolls in Board Race and Dice Rally; cards going down in the trolley and card games (TV only) | Kenney Boardgame Pack, kenney.nl (owner supplied, 27 November 2026) | CC0; text at `public/audio/licences/kenney-boardgame-pack-CC0.txt` |
| `public/icons/kenney/*.svg` (36 icons) | Game icons, recoloured through CSS (`currentColor`) | Kenney Board Game Icons, kenney.nl (owner supplied, 27 November 2026). Converted on import: view box added, white fill replaced by `currentColor`. | CC0; text at `public/icons/kenney/LICENCE-CC0.txt` |
| `public/marble-preview/assets/*.glb` and `Textures/colormap.png` | Marble Race track, trackside fixtures and marbles (gravity edition, 6 December 2026). Eleven unmodified GLBs: `straight-wide` (deformed into the whole running surface), `funnel` (start hopper), `banner-high` and `banner-hanging-double` (start/finish gates), `fan-standing-four` (crosswind fans), `support-color-single-bottom/middle/top` (trestles and the corkscrew column), `tree` and `tree-tall` (hillside), `marble-center-butterfly-low` (marble shells). `colormap.png` is the kit's **Variation B** texture (`Models/Textures/variation-b.png`, yellow and purple). `ramp-start-c.glb` was removed with the jump gaps. The race adds original course geometry, pegs, dividers and twelve marble finishes. **Several courses (7 December 2026):** Whirlpool Coil and Cascade Forks reuse these same eleven files; no kit file was added or copied. Their bumpers, clock gates, forks and berms are original geometry, and each course changes only sky, light and tree tint within the Variation B palette. | Kenney Marble Kit 2.0, 22 May 2024, from the owner’s asset library. | CC0. The original notice, with a dated file list appended, is at `public/marble-preview/assets/License.txt`. |
| `public/models/cars/kart-*.glb` (5 models) and `Textures/colormap.png` | Quiz Race cars on the TV: each racer drives a kart, tinted and badged in their colour | Kenney Car Kit, kenney.nl (owner supplied, 27 November 2026) | CC0; text at `public/models/cars/LICENCE-CC0.txt` |
| `public/models/racing/*.glb` (9 models: two grandstands, pit garage, pit office, light tower, two banner towers, chequered flag, marquee) | Quiz Race trackside on the TV only: stands behind the back of the lap, pits by the start straight, light towers, towers and flags at the finish | Kenney Racing Kit 2.0, kenney.nl (owner supplied, 28 November 2026). Used as supplied. | CC0; text at `public/models/racing/LICENCE-CC0.txt` |
| `public/models/sprites/gravestone-*.webp`, `character-vampire.webp` | Bloodmoon scene-guide props; the live village uses flat illustrated symbols | Renders of Kenney Graveyard Kit 5.0 models made with `scripts/render-model-sprites.mjs` (owner supplied the kit, 27 November 2026) | CC0; text at `public/models/sprites/LICENCE-graveyard-kit-CC0.txt` |
| `public/models/sprites/train-tram-round.webp`, `track-tile.webp` | Legacy Fork scene-guide props; the live track uses the illustrated tram and drawn rails | Render of a Kenney Train Kit model, same script | CC0; text at `public/models/sprites/LICENCE-train-kit-CC0.txt` |
| `public/qr/jsQR.js` | Reads a room's QR code from the phone camera where the browser has no built-in reader (iPhones) | jsQR 1.4.0 from npm, unmodified | Apache-2.0; text at `public/qr/LICENSE-jsQR-Apache-2.0.txt` |
| `public/three-addons/*.js` | Loads the 3D models | three.js example modules, import paths adjusted for this site | MIT; text at `public/three-addons/LICENSE-three-MIT.txt` |

Also supplied and not used yet (all CC0): Kenney Playing Cards Pack, Board Game Info, Monster Builder Pack and UI Pack Space Expansion.

The pack's buttons, sliders, stars and fonts are not used: the site's controls are drawn in CSS to match each game's identity.

## Voices

Count Vesper is Jambaloop’s original narrator for Bloodmoon. George, the ElevenLabs library voice in the guide film, also voices the Hollowmere introduction and every in-game Vesper call. Poppy uses Vicky Cowan, the British radio presenter voice. The November 29 Hot Potato and Hollowmere pickups use the Robust delivery setting. Captions follow the recorded speakers. The Hot Potato film uses the mastered guide stem and timing file.

## Music

Every game has its own 45-second looping theme (`public/audio/music/game-<mode>.mp3`), made on 27 November 2026 with ElevenLabs Music on the owner's paid plan from the prompts in `scripts/generate-game-music.mjs`. Each prompt describes a mood and instruments only; none names a song, an artist or a show. The theme plays on the TV when the carousel lands on that game and carries on quietly during the game. `lobby.mp3` is the waiting-room music and the fallback. Nobody has listened to these on a real TV yet.

## How-to-play guides

Each game has a recorded, captioned guide (`public/audio/duo/guide-<mode>.mp3`, scripts in `public/guide-scripts.js`, animated scenes in `public/guide-show.js`), recorded on 27 November 2026 with the same ElevenLabs voices as the rest of the show. Max and Poppy hand over to Baz and Clive (Knockout), Vince (Quiz Race) and Count Vesper (Bloodmoon). Every rule in the scripts was checked against the game code, and every recording's transcript was checked against its script. Nobody has listened to them or watched them on a real TV yet.

Grid Gambit’s film opens inside its illustrated brass board cabinet. The presenter, contestants, dial and buzzer reuse inked Jambaloop studio artwork from the Classic Quiz film, colour-graded for Grid Gambit. The hands, score graphics, example phone and local character animation are composited in `scripts/show-films/grid_gambit.py` using the same Young Serif lettering as the playable game. Max and Poppy’s cast introduction and eight-line guide use their existing licensed ElevenLabs voices. The captions follow the recorded performances. The example Maths & Numbers tile comes from the game’s Level 1 multiple-choice pool. The instrumental and title sting use the same original five-note mallet motif. The score, synthesis and rebuild are in `scripts/show-films/grid_gambit_theme.py`.

## Shade (added 27 November 2026)

Shade is an original colour-clue game: its name, board (30 by 16 squares generated in code by `public/shade-grid.js`), rules text and look are ours, not a copy of any published game's board, name or artwork. Its typeface is Fredoka (SIL Open Font License, `public/fonts/fredoka-OFL.txt`). Its theme, title sting, intro and guide were made with the same ElevenLabs tools and voices as the other games.

## Don't Look! (added 27 November 2026)

Don't Look! is an original describe-and-guess game: its name, rules text, look and its 256 words (`dont-look-words.js`, written for Jambaloop, no brand names or real people) are ours. Its typeface is Paytone One (SIL Open Font License, `public/fonts/paytoneone-OFL.txt`). Its theme, title sting, intro and guide were made with the same ElevenLabs tools and voices as the other games.

## Marble Race artwork and film (28 November 2026)

Marble Race uses Grandstander ExtraBold from the existing self-hosted font pack
(SIL Open Font License, `public/fonts/grandstander-OFL.txt`). Its outlined SVG
and transparent PNG wordmarks are original typesetting of that face. The
square cover and the two separate landscape film plates were generated for
Jambaloop with ChatGPT image generation, then exported to WebP. Their final
ink-outline/halftone style and downhill composition replace the rejected wide,
softly rendered draft. The production masters are
`scripts/show-films/art/marble-cover.webp`, `marble-circuit.webp` and
`marble-workbench.webp`.

On 29 November 2026 the owner approved a corrected square illustration with
a full-width gold boost and a track that continues downhill beyond the frame.
The square master is a lossless export of that exact approved image. A new
landscape composition made from it updates the room-entry background and film
opening; both retain the original ink/halftone style and palette.

The eight original Marble guide lines were newly recorded with the existing
Max and Poppy ElevenLabs voices using `eleven_v3`. The film reuses the existing
`game-catchup.mp3` instrumental and existing sound effects with music ducking.
It has no runtime generation. The original marble patterns, UI diagrams and
animation are drawn in code; the game retains its existing Kenney CC0 models.
[Source, identity and rebuild details](MARBLE_RACE_ART_AND_FILM.md).

### Switchback Circuit interface illustrations

The square Marble Race cover, panoramic room backdrop and quiet contour-map panel are original AI-assisted Jambaloop illustrations made using the existing Marble Race art as the style reference. The interface masters live in `scripts/marble-art/`. Run `scripts/build-marble-brand.py` to export the square and landscape images. The separately approved film plates stay under `scripts/show-films/art/`. The controller uses the contour map directly from `public/marble-preview/circuit-map.webp`.

### Race broadcast overlays (16 December 2026)

The quality pass adds no files and no third-party art. The TV nameplates and the leader's gold "1" are drawn at run time on a canvas in the system font. The course map in the corner of the race picture is the existing original flat map (`flat-course.js`). The podium, caption strip and glass shading on the picker marbles are CSS. Details: [the quality audit](MARBLE_RACE_QUALITY_AUDIT_2026-12-16.md).

## Shared live game sets

The live TV sets use cropped, compressed 2D art from the corresponding how-to films in `scripts/show-films/art/` and `scripts/fork-film/`. The active game loads its own stylesheet from `public/live-art/`. Props sit around the real board, player choices or drawing canvas. Phones use the game's colours, type and a dedicated compact illustration. A player joining a room never needs to download the full TV set.

The game-to-stylesheet mapping is in `public/live-art.js`. Each game declares its main WebP as `--live-set` in its family stylesheet. Existing interface colours and layouts remain available while artwork loads.

### Characters reused during play

These four game-only WebPs use artwork from the original Jambaloop films. They total 137,558 bytes across the four games.

| Game | Live illustration in `public/live-art/` | Original artwork |
| --- | --- | --- |
| Grid Gambit | `gridgambit-presenter.webp` | `scripts/show-films/art/classic-1.webp`, with the Grid Gambit film’s green and brass colour treatment |
| Don’t Look! | `look-guesser.webp` | `scripts/show-films/art/dontlook-set-0.webp`, cropped around the turned-away contestant |
| Catch Up | `relay-handoff.webp` | `scripts/show-films/art/action-catchup-second.webp`, cropped around the baton exchange |
| Fork in the Tracks | `tracks-conductor.webp` | `scripts/fork-film/art/cab-conductor.webp`, cropped for the Driver’s cab |

The Hot Potato kitchen uses its existing mascot. Spin the Wheel shares its wheel geometry between the TV, the captain’s phone and the waiting phones. [See the six games in play](previews/game-art-2026-12-03/tv-and-phone-artwork.pdf).

### Contestant desks and ballots

The following artwork comes from Jambaloop's original guide films. These small WebPs are loaded during the relevant game. The labels, answers, votes, scores and role instructions are live HTML.

| Game | New images in `public/live-art/` | Source in `scripts/show-films/art/` |
| --- | --- | --- |
| Brain Ladder | `brain-engineer.webp` | `brain-set-1.webp`, the engineer at the puzzle workbench |
| Floor Time | `debate-mint-speaker.webp`, `debate-peach-speaker.webp`, `debate-audience.webp` | `debate-party.webp`, the two speakers and the voting audience |
| Rare Find | `rare-vault-seal.webp` | `rare-set.webp`, the brass star above the cabinet |
| Spotlight Wheel | `spotlight-presenter.webp` | `spotlight-set-1.webp`, the presenter at the microphone |
| Top Answers | `topanswers-ballot.webp` | `ballot-hand.webp`, the hand casting a vote |

[Compare the five TV sets and phone controllers](previews/show-desks-2026-12-03/contestant-desks.pdf).

### Phone controller illustrations

Each game uses one 480 × 288 WebP from `public/live-art/phone/` for the phone header, control panel and primary actions. Six original Jambaloop illustrations were created with AI assistance for Bloodmoon, Fork in the Tracks, Rare Find, Team Showdown, Punchline Party and Spotlight Wheel. Their settings depict the show, so everyone in the same room receives the same artwork regardless of private role, ballot or answer.

The other twenty images are reframed from the corresponding Jambaloop film sets. Run `python3 scripts/build-controller-plates.py` with Pillow to reproduce those versions. Each plate fits within 40 KiB. The browser downloads artwork for the current show when play begins.

### Team Showdown captains

Max captains Ruby, Poppy captains Sapphire, Baz joins a three-team game for Jade, and Clive captains Amber in a four-team game. The room assigns these presenters independently of the human room captain who starts and advances the game.

The 27 original exchanges in `public/showdown-calls.js` and the revised introduction use the established ElevenLabs cast. Each exchange pairs the winning voice with a rival who is present, or both regular captains for a tie or unanswered round. The corresponding `react-rivalry-*.mp3` files in `public/audio/duo/` are mastered, prerecorded dialogue with line timings in `public/duo-recordings.js`. The TV plays them when Sound is on. Phones show the verdict in text.

## Grid Gambit display lettering

Grid Gambit uses the Latin cut of Young Serif Regular, self-hosted at `public/fonts/youngserif.woff2`. The original authors released it under the SIL Open Font License 1.1. Its copyright and licence are included in `public/fonts/youngserif-OFL.txt`. Other character sets fall back to the house fonts. [Young Serif project](https://github.com/noirblancrouge/YoungSerif) · [Google Fonts distribution](https://github.com/google/fonts/tree/main/ofl/youngserif)

## Bank preparation artwork (29 November 2026; not live)

The isolated [Bank review package](../prototypes/bank/README.md) uses three original AI-assisted illustrations created with ChatGPT image generation: a square vault cover, a wide TV vault room with a clear centre, and a compact phone composition based on the cover. The generation prompts are recorded in `prototypes/bank/art/prompts.json`; exported masters remain under `prototypes/bank/art/masters/`. `build-art.py` creates the WebP sizes and a byte/hash manifest. The 480 × 288 phone export is below 40 KiB. None of these images contains gameplay text or determines a card's value.

The 52 ordinary faces, two Joker identifiers and one card back are original SVGs generated by `prototypes/bank/build-card-art.mjs`. Ranks, suits and pip counts are exact vector paths, with no dependency on generated raster lettering or another card pack. The palette is navy, steel, ivory and amber, with coral for the red suits. These are review assets; they have not been added to the live artwork registry.

The Bank title reuses Bungee and the interface reuses Outfit from the existing self-hosted font collection. Both SIL Open Font License notices remain in `public/fonts/bungee-OFL.txt` and `public/fonts/outfit-OFL.txt`. The portable HTML embeds their notices alongside the fonts. No new voice recording, music, sound effect or guide film is claimed by this preparation.

### Bank counting desk (4 December 2026)

The shelf poster features a nickel handwheel and three jester-backed cards. The live table uses a separate original illustration of a night teller’s desk and a compact crop for the phone. Both were created using built-in image generation with the original Bank, Board Race and Rare Find covers as references. Rank, suit and Joker artwork still come from the 55 path-drawn production SVGs. The three register icons are original interface drawings. The cover and phone masters, export specifications and prompt notes are in the [Bank art package](../prototypes/bank/art/). The live desk is `public/bank/counting-desk.webp` (TV only, 124 KiB) and the register icons are `public/bank/teller-marks.svg`. Brought onto the current Bank on 8 December 2026 from PR #210 ([integration record](ART_PRS_INTEGRATION_2026-12-08.md)).

### Bank multiplayer promotion (29 November 2026)

Following the owner's integration approval, the original exports were copied byte-for-byte to `public/covers/bank.webp`, `public/covers/bank-small.webp`, `public/live-art/bank-set.webp` and `public/live-art/phone/bank.webp`. All 55 exact cards and their SHA-256 manifest are under `public/bank/`. The generated guide scene `public/scenes/bank.svg` and its source in `public/show-scenes.js` use original vector artwork. Release verification and deployment are recorded separately in [BANK_INTEGRATION_2026-11-29.md](BANK_INTEGRATION_2026-11-29.md).

The live Bank title uses the existing **Archivo Black** face because Spin the Wheel already uses Bungee and the collection keeps a distinct display-font source for each show. Its existing SIL Open Font License is `public/fonts/archivoblack-OFL.txt`; body text remains Outfit. The offline review keeps its original Bungee title. Bank has an illustrated, captioned guide with optional device speech, existing house music and a procedural title cue. No Bank presenter recording, dedicated music track or MP4 film is advertised or requested by the client. (Superseded on 1 December 2026: Bank now has a recorded introduction and guide, its own theme and title sting, and game sounds; see below. There is still no Bank film.)

## ElevenLabs batch (1 December 2026)

The owner approved spending the remaining Creator-plan credits on more voiced material before the membership ends. Everything below was generated on 1 December 2026 on that paid ElevenLabs plan, whose terms grant commercial use of the generated audio; ElevenLabs states that Eleven Music output is cleared for nearly all commercial uses, including games. Every prompt and line is original: no named song, artist, show or real person, and no impressions. The full record, including the credit ledger, is [ELEVENLABS_BATCH_2026-12-01.md](ELEVENLABS_BATCH_2026-12-01.md). Nobody has listened to these on a real TV yet.

**Voices.** The new host lines use the established cast and voice ids in `public/duo-scripts.js` (Max, Poppy, Baz, Clive, Vince and Count Vesper) with `eleven_v3` text-to-dialogue. Takes containing Poppy were recorded at the robust stability setting so her British accent holds. The lines are in `public/host-calls-2026-12-01.js` and, for the second 1 December batch of 107 takes (`docs/ELEVENLABS_BATCH_2026-12-01B.md`), `public/host-calls-2026-12-01b.js`; the recordings are `public/audio/duo/react-*.mp3`, `skip-4.mp3` to `skip-6.mp3`, the card-game introductions `bank.mp3`, `relicriot.mp3`, `colourcircuit.mp3` and the guides `guide-bank.mp3`, `guide-relicriot.mp3`, `guide-colourcircuit.mp3` and `guide-moreless.mp3`, with caption timings in `public/duo-recordings.js`. On 5 December 2026 `relicriot.mp3` and `guide-relicriot.mp3` were re-recorded with Max and Poppy against the current Relic Riot scripts (the earlier takes described an older version of the game); see `docs/AUDIO_PRIORITY_PLAN_2026-12-01E.md`.

**Floor Time prompts.** Every family debate prompt and choice in `debate-scenarios.js` was recorded as a separate clip (`public/audio/debate/<id>-<n>.mp3`) with `eleven_v3` text-to-speech in Max's and Poppy's voices, by `scripts/generate-debate-clips.mjs`. The exact recorded wording is in `public/debate-recordings-2026-12-01.js`; a clip only plays while the live wording still matches. After Hours prompts were not recorded.

**Party prompts.** The family prompts of Same Page, Top Answers, Rare Find, Punchline Party and Fill the Blank, More or Less's questions and answers, the So Close and Way Off measurement questions and Brain Ladder's first two rungs were recorded the same way by `scripts/generate-prompt-clips.mjs` (`public/audio/prompts/<id>.mp3`, where the id hashes the game and the exact prompt; registry in `public/prompt-recordings-2026-12-01.js`). The prompt text is Jambaloop's own content. After Hours prompts were not recorded.

**Music.** Three new 45-second looping themes made with ElevenLabs Music from the prompts in `scripts/generate-game-music.mjs`: `public/audio/music/game-bank.mp3` (late-night jazz card room), `game-relicriot.mp3` (playful fantasy arena) and `game-colourcircuit.mp3` (bright neon card table).

**Sound effects.** Made with ElevenLabs Sound Effects (`/v1/sound-generation`, prompt influence 0.5) from the prompts in `scripts/generate-sfx.mjs`, mastered by `scripts/master-audio.mjs`, and played on the TV only when Sound is on:

| File | Length asked | Prompt |
|---|---|---|
| `bank-coins.mp3` | 1.6 s | A small heap of coins poured into a metal cash box, then the lid clicks shut, satisfying and bright |
| `bank-joker.mp3` | 1.8 s | A cheeky jester laugh on a kazoo, a slide whistle dropping down and a deflating balloon, comedic, no voice |
| `bank-bust.mp3` | 1.5 s | A cash register drawer slams shut, then two sad descending tuba notes, comedic |
| `relic-hit.mp3` | 0.9 s | Cartoon fantasy sword striking a wooden shield, a playful thwack with a little sparkle |
| `relic-shield.mp3` | 1.2 s | Bright metallic shield clang followed by a magical shimmer of protection |
| `relic-heal.mp3` | 1.4 s | Gentle sparkling magical healing chime with a warm harp glissando rising |
| `relic-storm.mp3` | 2.2 s | A rolling magical thunderclap with crackling sparks and a gust of wind, fantasy |
| `relic-down.mp3` | 1.6 s | A comedic hero tumbles over: a clatter of tin armour, a wobble and a soft thud |
| `circuit-play.mp3` | 0.6 s | A short electric zap and neon hum as a card snaps onto a glowing table |
| `circuit-turn.mp3` | 0.8 s | A quick playful tape rewind whoosh, reversing direction |
| `circuit-surge.mp3` | 1.4 s | A rising electric power surge with crackles and a bright synth stab at the top |
| `circuit-last.mp3` | 0.9 s | Two quick friendly synth alert beeps, game show last card warning |
| `shade-drop.mp3` | 0.5 s | A single soft drop of paint plopping onto a canvas, gentle and satisfying |
| `shade-reveal.mp3` | 1.6 s | A colourful paint splash with a shimmering magical chime opening up |
| `look-correct.mp3` | 0.5 s | A single bright bicycle bell ding, cheerful and short |
| `look-buzzer.mp3` | 1.2 s | A comedic game show time-up horn, short, friendly and silly |
| `grid-flip.mp3` | 0.8 s | A wooden quiz board tile flipping over with a soft clack and a light shimmer |
| `blood-night.mp3` | 3 s | A distant wolf howl over cold night wind in a misty forest, eerie but not scary |
| `blood-dawn.mp3` | 3 s | A single deep church bell toll echoing across a foggy village at dawn, a crow caws once |
| `blood-banish.mp3` | 2 s | A heavy wooden door slams shut in a stone hall with a long echo |
| `wayoff-drop.mp3` | 1.8 s | A comedic trapdoor creaks open, a cartoon falling whistle, then a soft bump |
| `catch-caught.mp3` | 1.3 s | A metal cage door clangs shut, followed by a comedic springy boing |
| `debate-gavel.mp3` | 1 s | A wooden gavel strikes twice on a sound block in a quiet hall |
| `sketch-ding.mp3` | 1 s | A quick pencil scribble on paper then a bright little ding |
| `bluff-unmask.mp3` | 2 s | A dramatic orchestral stab with a mysterious harp glissando, detective reveal, instrumental |
| `sting-bank.mp3` | 3.5 s | Late-night jazz card room sting, a shuffle of cards, a brushed snare roll and a cool muted trumpet hit, instrumental |
| `sting-relicriot.mp3` | 3.5 s | Playful fantasy arena sting, a heroic little brass fanfare, hand drums and a sword shing, instrumental |
| `sting-colourcircuit.mp3` | 3.5 s | Bright neon card table sting, a rising synth arpeggio, an electric zap and a glowing chord, instrumental |

Where they play: Bank (coins on Bank, a jester on a Joker, a sad till on a lost run), Relic Riot (hit, shield, heal, storm, a hero falling), Colour Circuit (a card played, Turnaround, Surge, a last-card alert), Shade (a guess placed, the reveal), Don't Look! (each correct word, time up), Grid Gambit (a tile opening), Bloodmoon (nightfall, dawn, a banishment), Way Off (a player going out), Catch Up (caught), Floor Time (the verdict), Sketch Sprint (each correct guess) and Spot the Bluff (the unmasking). The three `sting-*` files are the title stings for Bank, Relic Riot and Colour Circuit. `public/moment-calls.js` (`gameSfxFor`) decides each one from what the TV already shows.

### Moonmoss and Afterglow shelf illustrations

Relic Riot’s cover shows Bramble-8 holding the deck’s four-point relic in the moonlit arena. Colour Circuit’s dealer fans a coral circle, amber diamond, teal triangle and violet square across the Afterglow table. Both original AI-assisted print illustrations were made for Jambaloop using each game’s existing cover and other Jambaloop posters as visual references. The full-resolution lossless masters live in `scripts/card-table-art/masters/`. Run `node scripts/build-card-table-art.mjs` with ImageMagick to export the 800px and 360px shelf images. The launcher adds each wordmark over the quiet lower quarter. The earlier layered drawings remain in `public/card-table/*-cover.svg` for film production.

### Bank, Relic Riot and Colour Circuit films

The three card guides use Jambaloop’s existing card vault, Moonmoss heroes and Afterglow dealer artwork. Their offline compositors animate individual cards, hands, counters and table features. Each soundtrack uses the game’s existing cast guide, music and effects. More or Less uses its original observatory art with a new elimination scene and its current recording. The native captions and illustrated playback follow the same dialogue as the TV guide. Production sources and rebuild commands are in [the illustrated film guide](../scripts/show-films/README.md).

**8 December 2026 ([integration record](ART_PRS_INTEGRATION_2026-12-08.md)).** The Colour Circuit film (PR #209, Afterglow Printworks) and the Bank film (PR #210, counting desk) were re-cut with new pictures over the exact previously approved soundtrack; both play as current films. PR #209's re-cut Relic Riot film was not brought in: its soundtrack is the withdrawn recording for the old four-hero, two-to-four-player rules, so `public/videos/relicriot.mp4` stays the earlier cut and stays withdrawn in `public/outdated-recordings.js` until the film is re-recorded against the current rules.

### Moonmoss move illustrations

Relic Riot’s five shared moves and four hero signatures are original, AI-assisted 2D illustrations. The artists used Jambaloop’s own Board Race, Fork in the Tracks and Rare Find imagery as the print references. The four neutral portraits and four casting portraits share costumes, props and lighting with the deck. The cast portraits are crops from the corresponding action paintings. The neutral Moonmoss card back comes from the card Bramble holds on the printed cover. Its face was straightened and the obscured corner restored from the opposite brass corner. The original four vector portraits remain available at their published URLs for older clients.

The full move prints live under `public/card-table/relic-moves/`. `public/card-table/hero-poses/` contains the cast portraits. `scripts/build-card-table-art.mjs` produces the compact WebPs from the full artwork. `public/relic-action-motion.js` draws the brief, silent TV effects for a move the server has already resolved; its small spell glyphs are inline SVG drawn for PR #209.

**Where they appear in the 12-character game (8 December 2026).** PR #209 was drawn for the old four-hero game. In the current Relic Riot (`public/relic-riot-view.js`) the painted portraits replace the vector portraits of Luma Reed, Bramble-8, Nimbus Nell and Mox Cap everywhere a portrait shows (the active seat on the TV uses the casting pose); the nine prints show on the phone's chosen card and the TV's last play for Relic Rattle, Quick Jab, Pocket Ward, Campfire Snack, Bright Idea, Lantern Lunge, Hedge Hammer, Cloud Cushion and Parcel Pounce; the Moonmoss card back stands in the empty arena. **Not illustrated yet:** the eight characters added on 2 December 2026 (Pip Thimble, Captain Marigold, Grumble Gus, Fizzwick, Snaggle, Madame Moth, Boulder Bob, Whoops), which keep their vector portraits from `build-card-table-art.mjs`; the shared Shield Bash and Cheeky Swipe; the other two named cards of each original hero; and all named cards of the eight newer characters. Those cards stay plain icon cards and their spells use the generic impact spark. PR #209's field guide was not brought in.

### The complete Moonmoss portrait cast, 10 December 2026

Pip Thimble, Captain Marigold, Grumble Gus, Fizzwick, Snaggle, Madame Moth, Boulder Bob and Whoops now have original 2D portraits in the existing Moonmoss printed illustration style. The images were generated for Jambaloop using its Luma Reed and Bramble-8 illustrations as references. The brief followed each current character’s species, costume, props and personality in `relic-riot-game.js`. They appear in the character pick, TV seats, phone identity and target controls, knocked-out list and final standings.

The 384 px portraits live at `public/card-table/<character>.webp`. Their 144 px phone derivatives are rebuilt from those committed portraits by `scripts/build-card-table-art.mjs`. The eight new phone files total about 67 KiB, with each below 9 KiB. The original four casting portraits remain available. The newer eight use their neutral portrait during an active turn. The separate card-print map still selects only illustrations that have been authored for that particular card.

The accurate written guide now uses the illustrated scout and troll. Relic Riot’s withdrawn old film remains subject to its existing rule-version guard.

### Relic Riot fights on the TV (16 December 2026)

The fights arena on the Relic Riot TV ([build note](RELIC_RIOT_FIGHTS_BUILD_2026-12-16.md)) adds no new image, font, sound or third-party file, and nothing was bought or downloaded. Everything new is drawn in code at run time: the arena floor, rim, lanterns and backdrop (`public/relic-fight-arena3d.js`), the flat fallback picture (`public/relic-fight-draw.js`), and every effect (bursts, bolts, shield bubbles, the trellis wall, the lamp glow, chains, storm clouds, lightning, dust and hearts). Each standing figure is a card drawn in code around the character's existing Moonmoss portrait (`public/card-table/<id>.webp`, or the casting pose in `public/card-table/hero-poses/` for the four that have one), with the name in Grandstander and the title in DM Sans, the fonts already registered above. Face-down cards use the existing Moonmoss card back. three.js is the copy the game already serves at `/vendor/three.module.js` from its installed `three` package (MIT licence), the same one the other 3D screens use.

### Grid Gambit knowledge theatre, 10 December 2026

`public/live-art/trivia-gridgambit-set.webp` is an original AI-assisted 2D illustration created for the live Grid Gambit set. It follows the existing cover, green-ink presenter and Classic Quiz print treatment: bottle-green theatre arches, engraved amber rails, a globe and books. Its quiet centre contains no printed board, answers, names or scores; the real 36-square board remains HTML. The earlier cover and film plates are retained.

The 1440 px TV WebP is approximately 165 KiB. The 560 px handset derivative at `public/live-art/phone/gridgambit.webp` is approximately 21 KiB; it uses the same scenery without loading the TV image. Both are static, decorative backgrounds. Grid-specific rules in `public/live-art/trivia.css` keep questions on solid ink, preserve the existing fonts, leave the forced-colour UI intact and use six compact topic rows at widths of 480 px and below so topic words stay readable. No gameplay, audio, video or third-party artwork was changed.

The computer player robot face (`public/computer-player.svg`, 13 December 2026) is original vector art drawn for Jambaloop, with no third-party source. It marks a computer player everywhere it appears ([build record](COMPUTER_PLAYERS_BUILD_2026-12-13.md)).

## Pinfall Party

*13 December 2026, branch `claude/strike-night` (stage 1, Classic; not merged or deployed).*

- **Display face:** Shrikhand Regular by Jonny Pinhorn, SIL Open Font License 1.1. Taken from the Google Fonts repository (`ofl/shrikhand`), cut to the Latin range and self-hosted at `public/fonts/shrikhand.woff2` as the family `Show Strike`; the licence and copyright notice are in `public/fonts/shrikhand-OFL.txt`. Body text stays on the house fonts.
- **Artwork, all original and drawn for Jambaloop:** the "Starlight Lanes" cover (`public/covers/strike.webp`, `strike-small.webp`), TV set (`public/live-art/strike-set.webp`, styled by `public/live-art/strike.css`) and phone scene (`public/live-art/phone/strike.webp`) were hand-written as SVG (lane, pins, ball, stars and neon) and rasterised in headless Chromium; the handset badge is a new cell in `public/live-art/controls/show-marks.svg`; the panel scene is `public/scenes/strike.svg` from `public/show-scenes.js`; the emblem is in `public/show-identity.js`. No third-party art pack, photograph or AI image is used.
- **3D alley:** every texture (maple boards, arrows, pin stripes, ball swirl, masking panel, back wall, overhead scoreboard) is drawn in code in `public/strike-alley.js`; the pins are a lathe of an original outline. "Starlight Lanes" is a fictional venue, not a real bowling chain.
- **Audio:** none. The introduction and guide lines are written only and are not recorded; no music, sting, sound effect or film exists for Pinfall Party.

## The Night Broker (13 December 2026; branch only, not playtested)

The Night Broker is an original sealed-locker deal game (the brief is [BRIEF_THE_OFFER_2026-12-13.md](BRIEF_THE_OFFER_2026-12-13.md); the build record is [THE_OFFER_BUILD_2026-12-13.md](THE_OFFER_BUILD_2026-12-13.md)). Its look is a station left-luggage hall: teal steel lockers with brass number plates, an amber departure board and luggage tickets. It deliberately uses none of a TV deal show's name, catchphrases, red boxes, telephone, studio set or presenter. "The Night Broker" is a working title and needs a name-clearance check before any public release.

- **Artwork.** All of it is original and drawn in code. `scripts/build-offer-art.mjs` draws the hall (lockers, a trolley with one kept locker, a departure board, a luggage ticket and a frosted Broker window) as SVG and exports it through Chromium to `public/covers/offer.webp`, `public/covers/offer-small.webp`, `public/live-art/offer-set.webp` (TV only) and `public/live-art/phone/offer.webp`. The emblem in `public/live-art/controls/show-marks.svg` (`#offer`), the scene in `public/show-scenes.js`/`public/scenes/offer.svg`, the guide lockers in `public/guide-show.js` and every in-game locker in `public/offer.css` are original CSS or SVG. No third-party pack is used.
- **Typeface.** Big Shoulders Stencil Bold (Latin subset), self-hosted at `public/fonts/bigshouldersstencil.woff2` as the 'Show Offer' face. It is released under the SIL Open Font License 1.1; the copyright and licence are in `public/fonts/bigshouldersstencil-OFL.txt`. [Google Fonts distribution](https://github.com/google/fonts/tree/main/ofl/bigshouldersstencil). Body text uses the existing house fonts.
- **Audio and film.** None. The Broker is text only. The duo intro and guide lines in `public/duo-intros.js` and `public/guide-scripts.js` are scripts, not recordings; `public/game-media.js` lists The Night Broker in `awaitingRecording` (the shared list of games with no recordings yet), so no recorded intro, guide, film, theme or title sting is claimed or requested, and the illustrated guide uses captions with optional device speech. No ElevenLabs credits were used.

## Tumble Tray display lettering and tray (13 December 2026; branch only)

Tumble Tray uses the Latin cut of Alfa Slab One Regular, self-hosted at `public/fonts/alfaslabone.woff2` under the CSS name 'Show Edge'. The Alfa Slab One Project Authors released it under the SIL Open Font License 1.1 (Reserved Font Name "Alfa Slab"). Its copyright and licence are included in `public/fonts/alfaslabone-OFL.txt`. Other character sets fall back to the house fonts. [Google Fonts distribution](https://github.com/google/fonts/tree/main/ofl/alfaslabone)

The tray, cabinet, counters, chutes, Lighthouse token and harbour backdrop are original Jambaloop drawings made in code: the 3D scene in `public/over-the-edge/tray-3d.js` (three.js primitives and canvas textures), the flat tray and phone thumbnail in `public/over-the-edge/flat.js`. No third-party asset pack is used. The palette (teal cabinet, brass, coral, amber, sea green, harbour blue and gold) is the game's own and deliberately unlike Marble Race's Variation B.

## Turnbuckle Tussle (13 December 2026, branch only)

Turnbuckle Tussle is an original stat-card game with twenty original cartoon wrestlers. It uses **no** real wrestlers, promotions, title belts, logos, catchphrases or entrance music, and it does not copy any commercial card game's name, card layout or wording. No third-party asset pack is used.

- **Portraits and cards:** the twenty wrestler portraits are drawn in code as inline SVG (`public/slam-deck-art.js`), in one shared cartoon style, and the card frame, stat icons, ring and winner's belt are drawn in HTML/CSS (`public/slam-deck-view.js`, `public/slam-deck.css`). They are a first pass for owner review.
- **Ring set, covers and phone scene:** `public/live-art/slamdeck-set.webp`, `public/covers/slamdeck.webp`, `public/covers/slamdeck-small.webp` and `public/live-art/phone/slamdeck.webp` are rendered from original vector drawings by `scripts/build-slam-deck-art.mjs` (Chromium rasterises, ImageMagick writes WebP). The panel scene `public/scenes/slamdeck.svg` comes from `public/show-scenes.js`, and the handset badge is a new cell in `public/live-art/controls/show-marks.svg`.
- **Typeface:** Bowlby One, self-hosted at `public/fonts/bowlbyone.woff2` (Latin subset from the Google Fonts distribution), SIL Open Font License 1.1; copyright and licence in `public/fonts/bowlbyone-OFL.txt`. [Google Fonts distribution](https://github.com/google/fonts/tree/main/ofl/bowlbyone)
- **Sound:** the game reuses the house ring bell, `bell.mp3` (made with ElevenLabs Sound Effects for the house set, see `scripts/generate-sfx.mjs`), at the start of each bout, and the shared `card-slide.mp3` on each reveal. **No Turnbuckle Tussle voice, theme, title sting or film has been recorded.** The introduction and guide are written scripts read by the device voice with captions, and the game is listed in `awaitingRecording` (`public/game-media.js`).

## Illustrated shelf update, 17 December 2026

The four covers below supersede the original square set renders in the 13 December entries.
The TV sets, phone backdrops, character rosters, fonts and official logos are unchanged.

| Cover | Illustration |
| --- | --- |
| Pinfall Party (`strike`) | An orange bowling ball streaks through the pins under the Starlight Lanes stars. |
| The Night Broker (`offer`) | A brass-trimmed suitcase catches the light inside a teal station locker. |
| Tumble Tray (`edge`) | The lighthouse counter tips over the lip of the tray with the pier behind it. |
| Turnbuckle Tussle (`slamdeck`) | Two original masked wrestlers on opposing cards, separated by the ring's lightning bolt. These are cover illustrations, not new playable characters. |

Created for Jambaloop with image generation using our existing cover and phone art as the style reference.
No stock art, external character references or embedded titles. The shelf supplies each show's real lettering.
The four 627 px cells of the square sheet were exported with Lanczos resampling to opaque WebP at 410 px
(quality 81) and 192 px (quality 78) in `public/covers/`. The scene builders for edge, offer and slamdeck
now write their original square comparison renders to `build/set-previews/` so rebuilding a TV or phone set
cannot overwrite a poster.

### Turnbuckle Tussle trading cards, 18 December 2026

The 20 Showstoppers in `public/ink/turnbuckle/` are original comic portraits generated for Jambaloop from the house roster descriptions. They use no photographs, outside promotion marks or third-party card artwork. The 224 px prints are for small cards and nameplates. The 512 px prints are loaded for active wrestlers on the TV. `scripts/pack-wrestler-art.mjs` packs five four-panel master sheets in Classic roster order. The local masters are unnecessary for gameplay.

The original medallions in `public/slam-deck-art.js` remain as fallbacks. Main Event draws the card frames, roster numbers, names, stats, starting HP and moves from the playable roster and the current match. Relic Riot reuses its existing Moonmoss illustrations with new frames and action emblems drawn in code.

The six additional Hall of Fame portraits use the original veteran designs and the same inked style as the Showstoppers. The 3 × 2 original sheet runs from Lighthouse Lionel, Clockwork Clara and Volcano Vera to Stormchaser Sid, Barnacle Bea and The Headmistress. Each panel was inset four pixels and exported to 512 px and 224 px WebP at quality 84. The match renderer draws the metallic frames and the H01–H06 serials. The live plates show changing health in Gauntlet and Tournament. [See the six rendered cards](previews/ringside-2026-12-18/hall-of-fame-collection.webp).

### Game Night trailer and circuit details

The new trailer reuses the existing approved Jambaloop logo, Rookie Quest Games symbol, Fire TV backdrop, covers, Fredoka and Outfit fonts, in-house films and recorded cast. The [edit notes](../scripts/game-night-trailer/README.md) and mix script identify the exact shots, sound effects and original recordings. The guide and trailer have separate captions. The 3D crown, track supports and spinner bands are original procedural geometry with no new texture files or external runtime requests. The optional GLB for a single support is a design handoff. The game generates the pair as a single mesh.

### Star Cup, 20 December 2026

The two championship images are original renders made for Jambaloop. The geometry came from a single owner-approved Meshy Pro text-to-3D generation. The brief specified a deep star cup, looping handles, fluted stem and stepped base. The gold material, reflective studio lighting and camera move were applied locally in Blender. The private design handoff holds the 35 cm GLB and transparent master. The model has 1,990,252 triangles and stays outside the public site. This asset is separate from the CC0 packs and the official logos.

- `public/branding/champion-turn.webp` is one strip of 16 square 128 px frames rendered from different camera angles. The stylesheet advances one full frame at a time over 680 ms. The last frame also serves as the still for reduced motion.
- `public/branding/champion.webp` is the 512 px still used only when building a results poster. The original enamel SVG remains the fallback there.

### Marble Race finishes, 20 December 2026

Lagoon's sea-green ribbon, Apricot's glazed stripes and Onyx's cut diamonds and flecks are original colour maps painted by `public/marble-preview/course.js`. Each uses the existing 320 × 160 canvas, palette and marks. One core sphere is shared within a mounted course. There are no new model files, texture downloads, screen-space glass effects or extra lights in the game. The optional close-up test uses the same materials under studio lights. The wide race still uses the existing nameplates, tethers and camera.

## 3D asset shelf (22 December 2026; staged, not used by any game yet)

A vetted shelf of lightweight GLB models in `prototypes/asset-shelf/models/<game>/`, with figures in `prototypes/asset-shelf/catalogue.json` and the full record in [ASSET_SHELF_2026-12-22.md](ASSET_SHELF_2026-12-22.md). Nothing on the shelf is loaded by a live game: an integrating change must copy a model into `public/models/` and add its own row to the table above. Each pack was downloaded and its licence file read before any file was taken; the licence texts are kept in `prototypes/asset-shelf/licences/`. kenney.nl and poly.pizza answered the build machine with HTTP 403, so the Kenney packs came from Kenney's own OpenGameArt uploads (same author, same CC0 notice inside each zip) and the KayKit packs from Kay Lousberg's GitHub repositories. Each game keeps its own look: Quiz Race stays on Kenney's racing kits, Symbol Dash gets the separate Toy Car Kit, Relic Riot KayKit's dungeon set, The Night Broker KayKit's furniture set, Pinfall Party Kenney's furniture pack, Tumble Tray Kenney's Mini Arcade and Marble Race the Marble Kit it already uses.

| Pack | Author | Source and download | Licence | Retrieved | Files taken (original → shelf file under `prototypes/asset-shelf/models/`) |
|---|---|---|---|---|---|
| Car Kit 3.1 | Kenney (kenney.nl) | https://opengameart.org/content/car-kit (https://opengameart.org/sites/default/files/kenney_car-kit_3.1.zip) | CC0 1.0; text at `prototypes/asset-shelf/licences/kenney-car-kit-CC0.txt` | 2026-12-22 | `race.glb` → `quiz-race/race.glb`; `race-future.glb` → `quiz-race/race-future.glb`; `cone.glb` → `quiz-race/cone.glb` |
| Toy Car Kit 1.0 | Kenney (kenney.nl) | https://opengameart.org/content/toy-car-kit (https://opengameart.org/sites/default/files/kenney_toy-car-kit.zip) | CC0 1.0; text at `prototypes/asset-shelf/licences/kenney-toy-car-kit-CC0.txt` | 2026-12-22 | `vehicle-racer.glb` → `symbol-dash/vehicle-racer.glb`; `vehicle-speedster.glb` → `symbol-dash/vehicle-speedster.glb`; `vehicle-drag-racer.glb` → `symbol-dash/vehicle-drag-racer.glb`; `vehicle-vintage-racer.glb` → `symbol-dash/vehicle-vintage-racer.glb`; `vehicle-monster-truck.glb` → `symbol-dash/vehicle-monster-truck.glb`; `gate-finish.glb` → `symbol-dash/gate-finish.glb`; `gate.glb` → `symbol-dash/gate.glb`; `item-coin-gold.glb` → `symbol-dash/coin-gold.glb` |
| Racing Kit 1.2 | Kenney (kenney.nl) | https://opengameart.org/content/racing-kit (https://opengameart.org/sites/default/files/Racing%20Kit%20%281.2%29.zip) | CC0 1.0; text at `prototypes/asset-shelf/licences/kenney-racing-kit-CC0.txt` | 2026-12-22 | `barrierRed.gltf` → `quiz-race/barrier-red.glb`; `barrierWhite.gltf` → `quiz-race/barrier-white.glb`; `barrierWall.gltf` → `quiz-race/barrier-wall.glb`; `overheadLights.gltf` → `quiz-race/overhead-lights.glb`; `overheadRoundColored.gltf` → `quiz-race/overhead-round.glb`; `lightRedDouble.gltf` → `quiz-race/light-red-double.glb`; `treeLarge.gltf` → `quiz-race/tree-large.glb`; `treeSmall.gltf` → `quiz-race/tree-small.glb`; `fenceStraight.gltf` → `quiz-race/fence-straight.glb`; `pylon.gltf` → `quiz-race/pylon.glb` |
| Mini Characters 2.0 | Kenney (kenney.nl) | https://opengameart.org/content/mini-characters (https://opengameart.org/sites/default/files/kenney_mini-characters_2.0.zip) | CC0 1.0; text at `prototypes/asset-shelf/licences/kenney-mini-characters-CC0.txt` | 2026-12-22 | `character-female-a.glb` → `quiz-race/crowd-a.glb`; `character-male-b.glb` → `quiz-race/crowd-b.glb`; `character-female-c.glb` → `quiz-race/crowd-c.glb`; `character-male-d.glb` → `quiz-race/crowd-d.glb` |
| Furniture Pack 1.0 | Kenney (kenney.nl) | https://opengameart.org/content/furniture-kit (https://opengameart.org/sites/default/files/kenney_furniturePack.zip) | CC0 1.0; text at `prototypes/asset-shelf/licences/kenney-furniture-kit-CC0.txt` | 2026-12-22 | `benchCushion.obj` → `pinfall-party/bench-cushion.glb`; `loungeSofa.obj` → `pinfall-party/lounge-sofa.glb`; `stoolBar.obj` → `pinfall-party/stool-bar.glb`; `tableRound.obj` → `pinfall-party/table-round.glb`; `televisionModern.obj` → `pinfall-party/television-modern.glb`; `speaker.obj` → `pinfall-party/speaker.glb`; `trashcan.obj` → `pinfall-party/trashcan.glb` |
| Marble Kit 2.0 (Variation B texture) | Kenney (kenney.nl) | https://kenney.nl/assets/marble-kit (owner-supplied zip (kenney_marble-kit), the same kit already used by Marble Race) | CC0 1.0; text at `prototypes/asset-shelf/licences/kenney-marble-kit-CC0.txt` | 2026-12-22 | `fan-simple-four.glb` → `marble-race/fan-simple-four.glb`; `fan-simple-two.glb` → `marble-race/fan-simple-two.glb`; `fan-standing-two.glb` → `marble-race/fan-standing-two.glb`; `funnel-long.glb` → `marble-race/funnel-long.glb`; `bump-a.glb` → `marble-race/bump-a.glb`; `wave-b.glb` → `marble-race/wave-b.glb`; `split-double.glb` → `marble-race/split-double.glb`; `helix-quarter-left.glb` → `marble-race/helix-quarter-left.glb`; `tunnel.glb` → `marble-race/tunnel.glb`; `end-hole-rounded.glb` → `marble-race/end-hole-rounded.glb` |
| Mini Arcade 1.2 | Kenney (kenney.nl), with Fleur Keijsers and Guus Vermeulen | https://opengameart.org/content/mini-arcade (https://opengameart.org/sites/default/files/kenney_mini-arcade_1.zip) | CC0 1.0; text at `prototypes/asset-shelf/licences/kenney-mini-arcade-CC0.txt` | 2026-12-22 | `ticket-machine.glb` → `tumble-tray/ticket-machine.glb`; `prizes.glb` → `tumble-tray/prizes.glb`; `claw-machine.glb` → `tumble-tray/claw-machine.glb`; `column.glb` → `tumble-tray/arcade-column.glb` |
| KayKit Dungeon Remastered 1.0 | Kay Lousberg (kaylousberg.com) | https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0 (git commit b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07, addons/kaykit_dungeon_remastered/Assets/gltf/) | CC0 1.0; text at `prototypes/asset-shelf/licences/kaykit-dungeon-remastered-CC0.txt` | 2026-12-22 | `chest_gold.glb` → `relic-riot/chest-gold.glb`; `pillar_decorated.gltf.glb` → `relic-riot/pillar-decorated.glb`; `pillar.gltf.glb` → `relic-riot/pillar.glb`; `coin_stack_large.gltf.glb` → `relic-riot/coin-stack.glb`; `key.gltf.glb` → `relic-riot/key.glb`; `candle_triple.gltf.glb` → `relic-riot/candle-triple.glb`; `torch_lit.gltf.glb` → `relic-riot/torch-lit.glb`; `sword_shield_gold.gltf.glb` → `relic-riot/shield-gold.glb` |
| KayKit Furniture Bits 1.0 | Kay Lousberg (kaylousberg.com) | https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0 (git commit 96d5930a8dbdb363409bbc2d3341718b00e17c9c, addons/kaykit_furniture_bits/Assets/gltf/) | CC0 1.0; text at `prototypes/asset-shelf/licences/kaykit-furniture-bits-CC0.txt` | 2026-12-22 | `table_medium.gltf` → `night-broker/broker-desk.glb`; `chair_A.gltf` → `night-broker/desk-chair.glb`; `lamp_table.gltf` → `night-broker/desk-lamp.glb`; `cabinet_medium.gltf` → `night-broker/cabinet.glb`; `book_set.gltf` → `night-broker/book-set.glb` |
| Potato | Paulo Moisés (OpenGameArt) | https://opengameart.org/content/potato (https://opengameart.org/sites/default/files/potato.obj) | CC0 1.0; text at `prototypes/asset-shelf/licences/oga-potato-CC0.txt` | 2026-12-22 | `potato.obj` → `hot-potato/potato-plain.glb` |
| Meshy text-to-3D (owner's paid plan, API) | Generated for Jambaloop with Meshy (meshy.ai); prompts in docs/ASSET_SHELF_2026-12-22.md | https://help.meshy.ai/en/articles/16102098-can-i-use-meshy-assets-commercially (Meshy API v2 text-to-3d, meshy-t3-preview geometry (triangles) + meshy-n1 texture) | Owned by the owner under Meshy's paid-plan terms (private, full commercial use, no credit needed); see note below; text at `prototypes/asset-shelf/licences/meshy-generated.txt` | 2026-12-22 | `kart-bumper.glb` → `quiz-race/kart-bumper.glb`; `kart-wedge.glb` → `symbol-dash/kart-wedge.glb`; `ball-return.glb` → `pinfall-party/ball-return.glb`; `pinsetter-hood.glb` → `pinfall-party/pinsetter-hood.glb`; `potato-mascot.glb` → `hot-potato/potato-mascot.glb`; `wrestling-ring.glb` → `turnbuckle-tussle/wrestling-ring.glb`; `turnbuckle-post.glb` → `turnbuckle-tussle/turnbuckle-post.glb`; `prize-belt-v2.glb` → `turnbuckle-tussle/prize-belt.glb`; `ring-bell.glb` → `turnbuckle-tussle/ring-bell.glb`; `card-stand.glb` → `turnbuckle-tussle/card-stand.glb`; `pusher-marquee.glb` → `tumble-tray/lighthouse-topper.glb`; `locker-bank.glb` → `night-broker/locker-bank.glb` |

**Meshy models.** Thirteen text-to-3D generations made through the Meshy API on the owner's paid plan on 22 December 2026 (twelve on the shelf; the first title belt was rejected because its centre plate looked like a real wrestling company's logo, and it is not stored anywhere in the repository). Meshy's help centre ([commercial use](https://help.meshy.ai/en/articles/16102098-can-i-use-meshy-assets-commercially), [ownership](https://help.meshy.ai/en/articles/10137554-what-is-the-ownership-of-the-generated-models), read 22 December 2026) says paid-plan and API output is privately owned by the subscriber, usable commercially including in games, with no credit required; models stay private after a subscription ends; publishing one to the Meshy Community would make it CC0, so these must not be published there. The formal Terms of Use page could not be fetched from the build machine (bot check), so the owner should confirm it before a store release. Prompts were original descriptions without brands, people, characters or logos, and no reference images were uploaded. The API request has no licence setting, so the owner should also check that these thirteen models show as Private in the Meshy account. Every Meshy model is marked **Review** until the owner has looked at it, except `symbol-dash/kart-wedge.glb`, which is marked **do not ship yet** because its tyres carry garbled lettering that resembles a tyre brand.

**Looked at and not taken:** Poly Pizza (HTTP 403, so no licence could be read); Quaternius Cars (CC0, but offered as a Google Drive folder that could not be listed from the build machine; the models were not inspected); Kenney Food Kit (no potato); Kenney Mini Arena (a soldier, swords and a statue by its file list, not a wrestling ring); Kenney Mini Arcade `gambling-machine` and `prize-wheel` (gambling imagery in a family game); Kenney Toy Car Kit `item-box` and `item-banana` (too close to a well-known kart game's item pick-ups); Kenney Racing Kit `flagTankco` and billboards (carry the kit's made-up sponsor names).
