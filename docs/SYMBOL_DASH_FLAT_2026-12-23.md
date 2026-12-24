# Symbol Dash in two dimensions (23 December 2026)

The owner, 23 December 2026: "If any of these games can be turned from 3D to 2D, I think that could massively help with
the processing of it." This is the first of the three 3D games. On `claude/symbol-dash-2d`; **not merged, not deployed
and still Coming Soon** until the owner has seen it. Not yet played by a real group or on a real Fire TV Stick.

## What players see

- **TV:** one straight lane each, first to the flag. The place, name, mascot and kart stay in the same line all race.
  Up to 16 lanes; above that the eleven leaders have lanes and everybody else shares one.
- **Phone:** the symbol to find is large where the 3D road used to be, with the grid under the thumb. Alerts sit on its
  edge. It fits one screen from 320 × 480 to a phone held sideways.
- The result, the league table and the replay use the same page. The rules, bots, boosts, shoves and shields are the
  same: the server decides the race and only the drawing changed.

## How it works

- `public/dash-lanes.js`: no 3D library and no canvas. Everything that moves is a CSS transform, so the TV lays the page
  out once per race. Fallbacks for reduced motion are built in.
- `flatRace()` in `public/game-config.js` picks it: always on the public site, and with `?flat` in a preview. Previews
  otherwise keep the 3D race, so its checks still run.
- `test/dash-lanes.test.js` covers the lanes, the crowd, the pages and that nothing measures the page mid-race.

## Opening it (23 December 2026, awaiting the owner's yes)

- `quizrace` joins `openGameIds`, so the wall shows 17 open games and 18 coming soon.
- **Phone:** a strip shows the racers next to you: the one ahead, you, and the one behind, moving live, with the one a
  Shove would hit marked. It takes the place of the locked view from your own car (owner's idea). Every size from
  320 × 480 to 430 × 850 upright, and 667 × 331 to 932 × 380 sideways, fits without scrolling.
- **Finish:** the podium builds up from last to first like the other games, then the results. A finish is a time
  ("41.04 s"), or how much of the track was covered. Teams race on their first member home.
- **Replay:** no longer plays by itself between the finish and the results. "Watch it again" is on the results page.
- **Start:** nothing covers the 3, 2, 1.
- **Cars:** the race car seen from above is the game's tile, and what every racer drives on the TV and on the phone, in
  their own colour with their mascot in the cockpit (owner's choice).
- Not yet played by a real group, or on a real phone or Fire TV Stick.

## What it saves

The same 12-player race on a 1280 × 720 TV page, measured on the build computer, which draws 3D without a graphics chip.
A real TV will show a smaller gap in frames; this has not been measured on a Fire TV Stick.

| | Flat | 3D |
|---|---|---|
| Frames a second | 60 | 13 |
| Page work in each second | 80 ms | 999 ms |
| Memory in use by the page | 3 MB | 13 MB |
| Downloaded up to the race | 2.8 MB | 6.5 MB |

## Next in two dimensions

1. **Pinfall Party:** the server already decides every ball. A flat top-down lane with ten pins needs the ball's path
   and the fall order it already sends.
2. **Marble Race:** the largest job. The course is a 3D path worked out on the server; a flat version is a side-on
   drop drawn from the same positions.

## Sound in the race, and the closing countdown (same day, after it opened)

A whole game played with Sound on showed that the TV had only music and an engine hum between the lights and the flag.

- `createRaceCalls` in `public/race-audio.js` now calls the race's moments, named as in `public/sound-plan.js`: the
  lights going out, a soft note for right taps (at most three a second), a new leader once clear, somebody on fire, the
  final sprint, a bell and a cheer for the first racer home, and a tune for the others.
- A race closes ten seconds after the first racer is home, and nothing said so. The TV now counts it down ("9 seconds to
  get home!") with a tick each second. The server sends `closesIn`.
- `scripts/sound-check-browser.mjs` can play Symbol Dash and Pinfall Party, so their sounds are checked like the others'.
