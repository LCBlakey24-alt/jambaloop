# Jambaloop branding assets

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
- `/branding/jambaloop-icon.png` as the browser favicon / touch icon.
- `/app-icons/` (28 November 2026): the home-screen icons for installing Jambaloop as an app on a phone (192 and 512 pixels, a 512-pixel maskable icon with extra margin, and a 180-pixel iPhone icon). They are the symbol from `jambaloop-logo-navy-original.png`, cut out at full resolution and centred on white, so the controller's dark half stays visible. No new artwork.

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
| `public/marble-preview/assets/*.glb` and `Textures/colormap.png` | Marble Race track, ramps, trackside fixtures and marbles. The race adds original course geometry and twelve marble finishes. | Kenney Marble Kit 2.0, 22 May 2024, from the owner’s asset library. | CC0. The original notice is at `public/marble-preview/assets/License.txt`. |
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

Grid Gambit’s original green-and-amber scoreboard film was drawn and animated in `scripts/show-films/grid_gambit.py`. Max and Poppy’s cast introduction and eight-line guide use their existing licensed ElevenLabs voices. The captions follow the recorded performances. The example Maths & Numbers tile comes from the game’s Level 1 multiple-choice pool. The instrumental and title sting use the same original five-note mallet motif. The score, synthesis and rebuild are in `scripts/show-films/grid_gambit_theme.py`.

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

## Shared live game sets

The live TV sets use cropped, compressed 2D art from the corresponding how-to films in `scripts/show-films/art/` and `scripts/fork-film/`. The active game loads its own stylesheet from `public/live-art/`. Props sit around the real board, player choices or drawing canvas. Phones use the game's colours, type and a dedicated compact illustration. A player joining a room never needs to download the full TV set.

The game-to-stylesheet mapping is in `public/live-art.js`. Each game declares its main WebP as `--live-set` in its family stylesheet. Existing interface colours and layouts remain available while artwork loads.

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

### Bank multiplayer promotion (29 November 2026)

Following the owner's integration approval, the original exports were copied byte-for-byte to `public/covers/bank.webp`, `public/covers/bank-small.webp`, `public/live-art/bank-set.webp` and `public/live-art/phone/bank.webp`. All 55 exact cards and their SHA-256 manifest are under `public/bank/`. The generated guide scene `public/scenes/bank.svg` and its source in `public/show-scenes.js` use original vector artwork. Release verification and deployment are recorded separately in [BANK_INTEGRATION_2026-11-29.md](BANK_INTEGRATION_2026-11-29.md).

The live Bank title uses the existing **Archivo Black** face because Spin the Wheel already uses Bungee and the collection keeps a distinct display-font source for each show. Its existing SIL Open Font License is `public/fonts/archivoblack-OFL.txt`; body text remains Outfit. The offline review keeps its original Bungee title. Bank has an illustrated, captioned guide with optional device speech, existing house music and a procedural title cue. No Bank presenter recording, dedicated music track or MP4 film is advertised or requested by the client.
