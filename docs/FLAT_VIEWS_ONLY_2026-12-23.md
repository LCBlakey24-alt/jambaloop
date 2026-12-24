# Flat views only, except the bowling (23 December 2026)

The owner, 23 December 2026: "let's get rid of the 3D racetrack, because I think the 2D one looks quite good on its own.
Just having that single line, having all the racers race across … So let's get rid of all the 3D views other than the
bowling."

On `claude/flat-games-bowling-alleys`. **Not merged and not deployed.** The 3D views had been switched off on the public
site since 22 December; this takes their code, models and settings out.

## What went

| Game | Gone | What it uses |
| --- | --- | --- |
| Symbol Dash | The circuits, camera, driver's view, steering, trackside models and karts | One straight lane for each racer (`public/dash-lanes.js`), and the racers next to you on the phone |
| Board Race | The 3D board, pawns and dice tower | The flat board and its rolling die |
| Dice Rally | The 3D dice | The flat dice |
| Tumble Tray | The 3D tray | The flat tray (`public/over-the-edge/flat.js`) |
| Relic Riot, Main Event (both locked) | The 3D arena and ring | Their flat ones |

Also gone: the Kenney Car Kit and Racing Kit models, and the switch between flat and 3D (`flatViewsOnly`, `?flat`,
`public/flat-views.css`), since there is nothing left to switch between.

## What stays

- **Pinfall Party's lane** and three.js itself, which only that game loads. See
  [the eight alleys](BOWLING_ALLEYS_AND_SIMPLER_HOME_2026-12-23.md).
- **Marble Race** was a separate page and still 3D on 23 December. It was rebuilt flat on 24 December 2026 ([record](MARBLE_RACE_FLAT_2026-12-24.md)): its 3D scene, camera code and models are gone. It stays locked as Coming Soon until the owner has seen it and says to open it.
- **A race's look setting** (`raceTrack`) is still accepted from old rooms and saved Game Nights, and ignored.

## Small phones

The strip of racers next to you used to leave the smallest phones with squares of 35 to 43 px. On screens up to 620 px
tall the strip and the symbol to find are now slimmer, so all sixteen squares are 44 px or more
(`scripts/symbol-dash-compact-browser.mjs`, every width from 320 to 430 px).

## Sounds between the moments

The owner: "avoid any long pauses with no noise. It shouldn't really be quiet, there should be noises constantly, but not
too much." Playing all eighteen open games with a loudness meter on the TV found no silence, but long stretches with only
the music: about 20 seconds while nobody answered, and up to 48 seconds in Catch Up.

When nothing else has been heard for a few seconds, the TV now plays something quiet that belongs to the stage
(`quietMoment` in `public/everyday-sounds.js`, `thinking`, `watching` and `resting` in `public/sound-plan.js`):

- **People are thinking:** a soft clock in the game's own notes, closer together in the last twenty seconds. Hot Potato has
  its fuse, Catch Up footsteps close behind, Pinfall Party pins from another lane.
- **Coins settling** in Tumble Tray's tray.
- **A result staying up:** a small sparkle.

Nothing plays over a sound that is already on, while the game is paused, or during a wheel, dice or a race, which make
their own. Phones stay silent. It uses sounds the game already had; nothing was generated or bought.
