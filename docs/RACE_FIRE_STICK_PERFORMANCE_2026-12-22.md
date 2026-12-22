# Quiz Race on a Fire Stick: rendering cost, 22 December 2026

**Nothing here has been checked on a physical Fire Stick.** Every number is desktop Chromium with software
WebGL (SwiftShader) and a throttled CPU. Counts (draw calls, triangles, texture memory) carry over to a real
device; milliseconds do not, and are only useful for comparing two builds on the same machine.

## How it was measured

`scripts/race-fire-tv-profile-browser.mjs`: 1280x720, Fire TV user agent, pixel ratio 1.5, main thread slowed
4x and 6x through DevTools. It runs a Symbol Dash race on the long circuit with a runaway leader, a chasing
pack and stragglers who never answer, then its action replay. `RACE_LENGTH_SCALE` shortens the distance only;
circuit, scenery and camera are those of a real long race. Before is commit `2ed5c5c` (#331 at `d01d2ab` plus
a read-only `raceStats()` hook on the canvas).

## Before (quiet machine, 4x)

| Karts | Race draw calls, median / max | Triangles | Textures | Frame ms, median / p95 / longest | Longest opening frame |
| --- | --- | --- | --- | --- | --- |
| 2 | 127 / 190 | 418k | 4.3 MB | 133 / 133 / 150 | 1,833 ms |
| 12 | 657 / 803 | 459k | 9.3 MB | 167 / 200 / 217 | 1,950 ms |
| 30 | 695 / 844 | 510k | 10.9 MB | 183 / 233 / 250 | 2,750 ms |
| 12, reduced motion | 1,105 / 1,105 | 476k | 9.3 MB | 167 / 250 / 383 | 1,817 ms |
| 30, reduced motion | 1,710 / 1,753 | 468k | 10.9 MB | 767 / 1,117 / 1,117 | 4,750 ms |

The reported 1,090-call reduced-motion overview is confirmed: that camera shows the whole circuit, so nothing
is culled, and every wall, dash, tyre and tree was its own draw. About 405,000 of the triangles were spectators.

## What changed

- **Still scenery is merged** by material (`bakeStill`): kerbs, dashes, bridge walls, trees, rocks, tyres and,
  once loaded, the stands and pits. Places and colours are unchanged.
- **Lighter spectators**: 72 triangles each, was 252. Same number, places, colours and bob.
- **Smaller number badges** (64 px, was 128 px).
- **At most one buffer pixel per layout pixel on a TV**, with one extra step down (0.6). If that is still slow
  the crowd stops bobbing, once. A level that fails twice is not tried again, so quality cannot see-saw.
- **The flat track stays until the 3D view is ready**: models loaded, shaders compiled, one frame drawn. It then
  fades in, or cuts with reduced motion. Without WebGL the flat track simply stays.
- **Less work per frame**: scratch vectors and colours are reused, and standings write only values that changed.

Scoring, race speed, question timing, server rules, audio and the shove animation are untouched.
