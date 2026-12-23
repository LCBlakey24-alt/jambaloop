# Bowling alleys, no home page styles, flat games (23 December 2026)

The owner, 23 December 2026: "let's get rid of all the 3D views other than the bowling … see if we can add more elements,
add a bit more detail to it … unique designs to the bowling rink as well, so like different themes … let's get rid of the
different themes on the main site, like on the home page, because they don't really do anything."

On `claude/flat-games-bowling-alleys`, on top of #359. **Not merged and not deployed.** Not yet played by a real group, or
on a real phone, television or Fire TV Stick.

## Eight alleys

Starlight Lanes, Sunset Beach, Frosty Lanes, Jungle Temple, Sweet Shop, Spooky Manor, Moon Base and Neon City. Each has
its own lane (maple, pier planks, ice, stone slabs, wafer, old floorboards, metal plates, a glowing grid), gutters,
pins' stripes, sign, painted wall and things standing beside the lanes. All drawn in code; nothing was bought or
downloaded.

- **Choosing one:** a picture of each in Pinfall Party's settings (`strikeAlley`). It starts on **Surprise me**: the
  server picks as the match starts, so every screen shows the same alley, and never the same one twice running.
- **Looks only.** Every alley rolls the same (`test/strike-alleys.test.js`).
- **Phones and the flat lane** use the alley's colours too (`flat` in `public/strike-alleys.js`).

## More to look at in every alley

- A new set of pins comes down row by row with a small bounce.
- Pins and balls have shadows; on a computer they also show faintly in the polish of the lane.
- A strike, a spare, the touch that wins Last Pin Standing and a throw that takes most of a big rack set off a shower of
  paper in the alley’s colours.
- Snow, fireflies and dust drift through some of them.
- On the wide lanes the picture stands a little to the left, so no pin is hidden behind the scores.

## Keeping it light

- What stands beside the lanes is two meshes in all (one lit, one glowing), whatever the alley.
- A TV stick gets no reflections, fewer drifting bits, and nothing moves while it waits for a ball: it still stops drawing
  altogether (`scripts/strike-budget-browser.mjs`, now run in Frosty Lanes, the busiest). One that cannot keep up still
  goes over to the flat lane.

## Adding another

1. A name in `strikeAlleys` (`public/game-config.js`).
2. Its colours in `public/strike-alleys.js`.
3. A wall and a set of props in `public/strike-scenery.js`.
4. A 320 × 180 picture in `public/alleys/`.

## The home page

One look, the Jambaloop one. The Styles button, its page and the Visual style setting have gone, with the arcade,
Christmas and lodge colours. A room or a saved Game Night that still names a style is accepted and ignored.
