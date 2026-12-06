# Lazy game views, 6 December 2026

Follows [faster loading](FASTER_LOADING_2026-12-06.md#left-and-why), which left 125 script requests on a first visit
because `public/app.js` statically imported every game's view module.

**Status.** Branch `work/lazy-views`, based on `claude/marvel-race-continuation-ejnw29` 7658549. Built and tested
locally. Not pushed, not merged, not deployed. No new dependency, no build step. No game rule, score, content, audio or
visual design changed.

## Before and after

Same method as the faster-loading record: headless Chromium (158) against a local server, throttled to DevTools'
"Fast 3G" (562.5 ms round trip, 1.44 Mbit/s down), reduced motion. Phone 390×844 touch; TV the Fire TV Stick profile.
Home figures from `node scripts/load-measure-browser.mjs`; game figures from the new
`node scripts/lazy-views-measure-browser.mjs` (before = the base branch served on the same port).

| | Requests | Scripts | Bytes | Home control on screen | Idle |
|---|---|---|---|---|---|
| Phone, first visit, before | 139 | 125 | 2.53 MB | 18.5 s | 20.2 s |
| Phone, first visit, after | **112** | **98** | **2.28 MB** | **15.5 s** | **17.2 s** |
| Phone, return visit, before | 139 (138 cached) | 125 | 0 | 0.41 s | 0.43 s |
| Phone, return visit, after | 112 (111 cached) | 98 | 0 | 0.35 s | 0.36 s |
| TV, first visit, before | 152 | 125 | 2.77 MB | 18.5 s | 22.1 s |
| TV, first visit, after | **125** | **98** | **2.52 MB** | **15.5 s** | **19.0 s** |
| TV, return visit, before | 152 | 125 | 0.5 KB | 0.84 s | 1.39 s |
| TV, return visit, after | 125 | 98 | 0.5 KB | 0.80 s | 1.34 s |

Start to the first game frame (lobby open and settled, then Start through the room API), and a phone opening a game
already in progress on a first visit ("cold": a late joiner or a reopened tab):

| Mode | TV Start, before → after | Phone Start, before → after | Scripts fetched after Start | Phone cold, before → after |
|---|---|---|---|---|
| Bank | 71 → 89 ms | 33 → 41 ms | 0 → 0 | 19.0 → **17.0 s** |
| Bloodmoon | 88 → 88 ms | 39 → 47 ms | 0 → 0 | 19.0 → **18.0 s** |
| Relic Riot | 117 → 111 ms | 87 → 94 ms | 0 → 0 | 19.5 → **18.0 s** |
| Fork in the Tracks | 88 → 57 ms | 38 → 53 ms | 0 → 0 | 19.5 → **17.5 s** |
| Classic quiz (no lazy view) | 80 → 63 ms | 67 → 59 ms | 0 → 0 | 19.5 → **16.0 s** |

How to read it:

- Start stays instant because the lobby has already fetched the picked game's view (`scriptsInLobby` went from 125 to
  98 plus that game's 1–3 modules). The differences of a few tens of milliseconds are noise: the room's live stream is
  already open, so Start costs no new request either way.
- A cold open of a game with a lazy view pays one extra round of requests once the room's state names the game (about
  1–2 s on Fast 3G), which the 27 fewer start-up scripts more than cover. Classic shows the start-up saving alone.
- Bytes are uncompressed on the local server; the live site sends Brotli over HTTP/2, so absolute numbers there are
  smaller. 28 modules, about 252 KB of source, no longer load with the home screen.

## What is lazy

`public/view-loader.js` names each module with a written-out `import('./x.js')` and maps modes to modules:

| Mode | Module(s) (and their private helpers) |
|---|---|
| Bank | `bank-view.js` |
| Relic Riot, Colour Circuit | `card-table-view.js` (`relic-riot-view.js`, `card-table-moments.js`) |
| Quiz Race | `quiz-race-view.js` (`race-symbols.js`), `quiz-race-track.js` (`race-course.js`) |
| Bloodmoon | `bloodmoon-view.js` (`bloodmoon-challenge-view.js`, `bloodmoon-story.js`) |
| Shade | `shade-view.js` (`shade-grid.js`) |
| Fork in the Tracks | `fork-view.js` (`fork-cards.js`) |
| Grid Gambit, More or Less, Debate, Catch Up, Don't Look!, Sketch Sprint, Rare Find, Top Answers, Brain Ladder, Spotlight, Same Page, Spot the Bluff, Punchline Party | one view module each |

How the screen uses it (`public/app.js`):

- **Before drawing a game**, `render()` asks `gameViews.need(mode)` (not in the lobby or the waiting screen). If a
  module is missing it starts the import and draws a **neutral holding frame**: the game's name (already public in the
  lobby), Home and the connection strip, with no question, card, role, score or player text, so nothing private can
  flash. The holding frame is not a rendered phase: when the module arrives the game's first real frame enters exactly
  as it would have without the wait (same title sting, entrance animation and focus), and drafts are untouched (a
  phone's unfinished reply lives in session storage and is put back by the real frame; the browser check proves it).
- **Prefetch**: as soon as the lobby shows a picked game (carousel closed), its modules are fetched; at the end of a
  game, the next game in a Game Night playlist is fetched.
- **Failure** (offline mid-session, a deploy in between): a plain "*Game* didn't load" message with **Try again** (focused)
  and **Reload the page**, `role="alert"`, never a blank screen. A failed import is not retried in a loop; Try again,
  or the browser coming back online, imports again. The first retry asks for the same address; later ones ask for a
  fresh copy of the module, for browsers that remember a failed module.
- A module must export the functions the screen calls (`viewExports`); otherwise it counts as failed. That covers a page
  left open across a deploy fetching a newer file that no longer matches it.
- `party-views.js` keeps its synchronous `partyView()`; it reads the loaded modules and, if one is somehow missing,
  returns the holding frame instead of throwing.

**Versioned caching.** `static-assets.js` already put every written-out dynamic import in the page's import map and
left it out of `modulepreload`, so the lazy modules resolve to `/x.js?v=…` and are cached for a year exactly like the
rest (checked in the unit test and the browser check). Nothing in it changed.

**Service worker.** Unchanged: it handles only page loads, and only when the network fails. A view that cannot be
fetched is handled by the page's retry message above; the offline page is unchanged.

## What stayed static, and why

- `so-close-view.js`, `so-close-reveal.js`, `so-close-ruler.js`, `so-close-scale.js`: the estimate question is drawn
  inside the shared question screen (drafts, the number wheel, the reveal timeline), `estimateRoundStake` is used in the
  lobby's scoring note, and the ruler's motion is created when app.js loads. Small (about 25 KB) and entangled.
- `sketch-canvas.js`: its painter is wired up once at start-up for the drawing input.
- `potato-stage.js`, `knockout-ladder.js`: called on every render (the potato arc, the phone heart that shatters on any
  reveal), and Hot Potato is drawn inline in `party-views.js`.
- `bloodmoon-prediction.js`, `relic-riot-voice.js`: tiny and used by app.js outside the game's view (Game Night ballots,
  host reactions).
- `game-views.js` (board, dice and wheel views): shared with the lobby. The 3D board, race and GLTF loader were already
  dynamic.
- The voice line tables (`host-calls-*`, `duo-*`, `prompt-recordings-*`, `debate-recordings-*`, `guide-scripts.js`)
  are the largest remaining modules but are not game views; they belong to the narrator and would need their own change.

## Tests

- `test/lazy-game-views.test.js` (11 tests): state for an unloaded mode starts its import once and asks for a holding
  frame; the screen is told when the module arrives and the next draw uses it; a two-module mode waits for both; the
  error path (retry message, no retry loop, Try again imports afresh, attempts counted); a mismatched module counts as
  failed; a failed prefetch never leaves an unhandled rejection; the holding frame names only the game; `partyView`
  draws a neutral frame (no prompt or answer) then the game; every lazy module exists and exports what is called; no
  lazy module is in the home screen's static graph, each is in the import map with a version and none is preloaded;
  app.js waits, prefetches and offers a retry, and its holding frame reads nothing from the room state.
- Nine tests that draw `partyView` directly now load the views first (`await gameViews.loadAll()`); no assertion
  changed.
- `scripts/lazy-views-browser.mjs`: phone and TV home fetch no game view; the TV lobby prefetches Bank (versioned) and
  Start draws it with no holding frame; a phone opening Bloodmoon with its view blocked sees Try again (focused, no game
  data, fits 390 px) and Try again draws the game; a blocked Shade view is fetched again when the browser comes back
  online; a slow Punchline view shows the holding frame, then the game with the unfinished reply kept.
- Browser suites, all passing locally (Chromium 158): `launcher`, `tv-all-modes`, `phone-home`, `install-app`, `short-phone`, `fire-tv`, `room-restore`, `bank-restore`, `card-table`, `relic-riot`, `stuck-rooms`, `typing-while-others-reply`, `wheel-twists` (fixed twists), `dice-ride`, `screen-phases`, `screen-phases-party`, `bank`, `bluff`, `punchline-show`, `bloodmoon`, `shade`, `grid-gambit`, `fork`, `race-powers`, `sketch`, `game-night` and the new `lazy-views` (added to the Controllers group in `.github/workflows/launcher-browser.yml`). Two failed once and passed on rerun with no change: `screen-phases` (a knockout reveal 20 px cut at 1920, a mode with no lazy view) and `fork` (the script reads the room straight after a tap, before the card request lands).
- `npm test`: 1,513 tests, all pass.

## Risks

- **A cold open of a lazy game costs one more round trip** (about 1–2 s on Fast 3G) between the state arriving and the
  game drawing; the holding frame covers it. Players who were in the lobby never see it.
- **A deploy while a page is open**: a lazy module fetched after the server restarted comes from the new build. The
  build watcher (`app-build.js`) reloads such a page on the first room response from the new server, and a module
  without the expected exports is refused, but a change in a function's *behaviour* between builds would not be caught
  in the short window before the reload.
- **Older browsers that cache a failed module fetch** (some Chromium versions before the spec change): the second retry
  imports the module itself under a fresh address, but a failed *helper* of that module may stay failed until the page
  is reloaded; the message offers Reload for that case.
- **A new game view must be added to `view-loader.js`** (`viewImporters`, `modeViews`, `viewExports`) rather than
  imported statically into app.js; the unit test catches a call through the loader that a module does not export, and
  the home-graph test catches a lazy module imported statically again.
