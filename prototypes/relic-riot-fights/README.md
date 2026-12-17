# Relic Riot fights: look test

A standalone page that shows Relic Riot plays as a small 3D scene: each character is a standing card figure (a "standee") in the Moonmoss Arena, and when a player plays a card at someone, their figure crosses the floor, does the move, the target reacts, and the attacker goes home.

**This is a look test only.** It is not linked from the site, the game does not load it, and nothing in the real game (engine, room, views, CSS) was changed. The brief is [docs/BRIEF_RELIC_RIOT_3D_FIGHTS_2026-12-16.md](../../docs/BRIEF_RELIC_RIOT_3D_FIGHTS_2026-12-16.md).

## Opening it

The page loads the repository's own three.js and the real Relic Riot art by relative path, so serve the **repository root** and open this folder:

```
npx http-server -p 35210 .        # or any static server, from the repository root
# then open http://localhost:35210/prototypes/relic-riot-fights/
```

(`http-server` is not a project dependency; any static file server works. Opening the file straight from disk shows the flat 2D version, because browsers block module imports from `file:`.)

## Scenes (URL query)

| Query | What it shows |
| --- | --- |
| `?scene=fight&move=lunge` | One play. `move` is one of `strike`, `jab`, `lunge`, `bolt`, `pierce`, `slam`, `dive`, `steal`, `pickpocket`, `vanish`, `chains`, `sides`, `shield`, `block`, `dodge`, `first-lap`, `knockout`, `support`, `guard-up`, `storm`. |
| `?scene=gallery` | All 20 plays one after another (about 71 seconds). |
| `?scene=table&players=6` | 3 to 8 players: seven plays in a row taken from a real game played by the engine. |
| `?scene=roster` | All 12 characters, each with their own cards. |
| `&motion=reduce` | Reduced motion: three stills per play (Before, The hit, After). The page also follows the system's reduced-motion setting. |
| `&render=2d` | The plain 2D fallback (used automatically when WebGL is missing or the 3D fails). |
| `&quality=low` | Lower pixel ratio. |
| `&clean` | Hides the test controls. |
| `&t=2.1` | Freezes the clock at that second (for screenshots). |

## Files

- `build-events.mjs`: runs the **real** engine (`relic-riot-game.js`, read only) and writes `events.js`: the 20 plays and the 3 to 8 player tables, with the engine's own `played`/`storm` events, effects and messages. Run `node prototypes/relic-riot-fights/build-events.mjs` from the repository root to rebuild it.
- `motion.js`: the timeline. Every frame is a pure function of the clock (`RRF.frame(scene, seconds)`), so stills and sheets are exact.
- `faces.js`: draws each standee face (frame, portrait, name plate) and the effect sprites in code.
- `arena3d.js`: the three.js arena (floor, rim, backdrop, lanterns, standees, effect pools).
- `flat.js`: the 2D canvas fallback using the same camera maths.
- `overlay.js`, `style.css`: seat plates, change badges and the caption strip, in the real game's wording and colours.
- `boot.js`, `index.html`: page start-up and test controls.
- `capture.mjs`: screenshots and measurements with Playwright (`node prototypes/relic-riot-fights/capture.mjs [--only=moves,sheets,gallery,table,roster,reduced,flat] [--fps] [--out=folder]`). Playwright is not a project dependency; set `PLAYWRIGHT_CHROMIUM` to a Chromium binary.
- `screenshots/`: the pictures referred to in the brief. `sheet-*.jpg` show the stages of one play; `reduced-*.jpg` show the reduced-motion stills.

## Art and code used

Only art already in the repository and recorded in `docs/BRANDING_ASSETS.md`: the Moonmoss portraits (`public/card-table/<id>.webp`), the four cast poses (`public/card-table/hero-poses/`), the move prints (`public/card-table/relic-moves/`) and the Moonmoss card back. Fonts are the self-hosted Grandstander and DM Sans (SIL Open Font Licence, `public/fonts/`). three.js 0.187.0 (MIT) from `node_modules`. The floor, backdrop, lanterns and every effect are drawn in code here. No new assets, downloads or dependencies.

## Rough edges

See the brief's "What is rough" section. In short: figures are flat cards, so side-on angles show a thin edge; crowded 7 to 8 player tables overlap when an attacker reaches a neighbour; the roster's turning highlight goes edge-on; frame rates here are software rendering only.
