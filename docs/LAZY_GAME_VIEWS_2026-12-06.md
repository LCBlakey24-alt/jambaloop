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

## Round two, 7 December 2026

**Status.** Branch `work/lazy-views-2`, based on `claude/marvel-race-continuation-ejnw29` 64c3e88 (main, with round one
live). Built and tested locally. Not pushed, not merged, not deployed. No new dependency, no build step. No game rule,
score, content, recording, caption or visual design changed.

### What a first visit loaded

Round one left 98 scripts (1.10 MB of source) in the home screen's static graph. By size, after `app.js` (254 KB), the
largest were not game views but the narrator's tables: the in-game host calls (`duo-scripts.js` with
`host-calls-2026-12-01*.js`, about 114 KB), the recorded prompt and debate clips that only the TV's question reader uses
(`prompt-recordings*`, `debate-recordings*`, about 70 KB, imported by `moment-calls.js` for one function), the
illustrated guide and its script (`guide-show.js`, `guide-scripts.js`, 48 KB), then `game-views.js` (33 KB, the lobby),
`learning.js` (20 KB), the film-picture manifest (16 KB), the four So Close modules (25 KB), the quiz editor (10 KB)
and room safety (12 KB). No file was fetched under two addresses (`split: []` in every measurement, before and after).

### What is lazy now

Game views, through the existing `gameViews` loader (same holding frame, retry, Try again/Reload and lobby prefetch):

| Mode | Module(s) | How it was untangled |
|---|---|---|
| So Close, Way Off | `so-close-view.js`, `so-close-reveal.js`, `so-close-ruler.js` (and `so-close-scale.js`) | The lobby's scoring note (`estimateRoundStake`) moved to `answer-controls.js` (So Close re-exports it); the number wheel rows were already there. The reveal ruler's motion is created the first time a reveal is drawn, not when app.js loads. |
| Hot Potato | `potato-stage.js` | Drawn inside `partyView`, which already waits for the mode's modules; it now calls the stage through the loader. The potato arc and heat outside the frame are optional calls. |
| Knockout | `knockout-ladder.js` | The ladder and hearts are drawn only in Knockout's own frame. The reveal effects that run after any render (`playKnockout`, `rememberLadder`, `shatterPhoneHeart`, which also runs in Knockout's lobby) are optional calls; a broken heart only exists in Knockout. |
| Sketch Sprint | `sketch-canvas.js` (beside `sketch-view.js`) | The pen's document listeners are wired once, when the module arrives (before the drawing board is first drawn). Painting and Clear are optional calls. |

Other on-demand modules, through a second loader in `view-loader.js` (`onDemand`, by feature, with the same retry and
export checks; `featureImporters`, `featureExports`, `featureModules`):

| Feature | Module(s) | When it is fetched |
|---|---|---|
| Host calls | `duo-scripts.js` (and `host-calls-2026-12-01.js`, `-01b`, `-26`) | On the TV, once Sound is on. The cast, game introductions and welcome moved to the new `duo-intros.js` (still static: the home screen, carousel and narrator use them); `duo-scripts.js` re-exports them unchanged, so every script and test that imports it is untouched. A reaction moment before the lines arrive (a second or two after Sound is switched on, on Fast 3G) simply has no line, as when someone is already talking. The welcome's skip quip picks from the three base quips until the extra ones arrive. |
| Read questions | `public-prompt.js` (and the prompt and debate recording tables) | On the TV, once Sound and Read questions are both on. `publicPrompt` moved out of `moment-calls.js` unchanged. Until it arrives nothing is read, rather than the device voice standing in for a recorded clip; the question on screen is read as soon as it arrives, if still open. |
| Guide | `guide-show.js` (and `guide-scripts.js`) | Prefetched by the TV's lobby. A briefing that starts before it arrives waits for it (only if the room is still on the same briefing); if it cannot be fetched, the briefing ends, so the room never waits on a guide that will not come. |
| Quiz library | `quiz-editor.js` | When the library opens. The lobby reads the saved quizzes from `custom-quiz.js` (the editor re-exports the same function). The dialog shows its heading and "Opening your quiz library…" meanwhile, or a plain message if it fails. |
| Room safety | `room-safety.js` | When the safety panel or the After Hours age check first opens. If the age check cannot be fetched, the request fails like any other: nothing grown-up is confirmed. |

Phones never fetch the host calls, the question reader or the guide.

### Before and after

Same method as round one: headless Chromium against a local server, "Fast 3G" (562.5 ms round trip, 1.44 Mbit/s
down), reduced motion; phone 390×844 touch, TV the Fire TV Stick profile. Home figures from
`node scripts/load-measure-browser.mjs`; game figures from `node scripts/lazy-views-measure-browser.mjs` (before = 64c3e88
served on the same port).

| | Requests | Scripts | Bytes | Home control on screen | Idle |
|---|---|---|---|---|---|
| Phone, first visit, before (round one) | 112 | 98 | 2.28 MB | 15.5 s | 17.2 s |
| Phone, first visit, after | **94** | **80** | **2.00 MB** | **13.4 s** | **15.0 s** |
| Phone, return visit, before | 112 (111 cached) | 98 | 0 | 0.22 s | 0.23 s |
| Phone, return visit, after | 94 (93 cached) | 80 | 0 | 0.20 s | 0.21 s |
| TV, first visit, before | 125 | 98 | 2.52 MB | 15.4 s | 19.0 s |
| TV, first visit, after | **107** | **80** | **2.24 MB** | **13.4 s** | **16.9 s** |
| TV, return visit, before | 125 | 98 | 0.5 KB | 0.78 s | 1.33 s |
| TV, return visit, after | 107 | 80 | 0.5 KB | 0.78 s | 1.33 s |

Start to the first game frame, and a phone opening a game already in progress on a first visit ("cold"). "Lobby
scripts" is what the screen had fetched by the time it settled in the lobby (the TV's includes the guide's two
modules); no mode fetched anything after Start, before or after.

| Mode | TV Start, before → after | Phone Start, before → after | Lobby scripts (TV / phone), before → after | Phone cold, before → after |
|---|---|---|---|---|
| So Close (now lazy) | 58 → 50 ms | 36 → 34 ms | 98 / 98 → 86 / 84 | 16.5 → **15.4 s** |
| Hot Potato (now lazy) | 58 → 95 ms | 40 → 40 ms | 98 / 98 → 83 / 81 | 16.0 → **14.9 s** |
| Knockout (now lazy) | 94 → 62 ms | 46 → 44 ms | 98 / 98 → 83 / 81 | 15.9 → **14.9 s** |
| Sketch Sprint (pen now lazy) | 51 → 83 ms | 26 → 42 ms | 99 / 99 → 84 / 82 | 17.0 → **14.9 s** |
| Classic quiz (no lazy view) | 51 → 51 ms | 54 → 30 ms | 98 / 98 → 82 / 80 | 16.0 → **14.0 s** |

How to read it:

- The home screen drops 18 scripts and about 275 KB of source (98 modules, 1.10 MB → 80 modules, 0.82 MB), so the home
  control is on screen about 2 s sooner on Fast 3G on both screens. Start stays instant: the lobby has already fetched
  the picked game's modules and Start fetches nothing; differences of a few tens of milliseconds are noise (the room's
  live stream is already open).
- The cold open (a phone opening a game already running) is about 1–2 s quicker for every mode, including the four
  whose modules are now lazy: their one extra round of requests once the room names the game costs less than the
  scripts no longer loaded at start-up. Classic shows the start-up saving alone.
- Bytes are uncompressed on the local server; the live site sends Brotli over HTTP/2.

### What stayed static, and why

- `game-views.js` (33 KB): most of it is `lobbyView`; the board, dice and wheel views are about 9 KB and share helpers
  with it. Not worth a split.
- `moment-calls.js` (22 KB): only the TV with Sound on uses it, but it decides each sound effect and commentary moment
  on every state, and eight test files import it (five of them also check its calls in app.js by their source text). A later split could join it
  to the host-calls feature.
- `duo-recordings.js` (47 KB): the home screen's narrator panel and the carousel ask whether each introduction has a
  recording (`playableTake`), which needs the table.
- `learning.js` (20 KB): the lobby uses `practicePlan` and `explainer`.
- `film-picture.js` and its manifest (28 KB): `attachFilmPicture` runs synchronously when any film player is drawn
  (guides, site guide, explainer); making it asynchronous changes the films' fallback timing.
- `bloodmoon-prediction.js`, `relic-riot-voice.js`: tiny, used outside the game's view (as in round one).

### Tests

- `test/lazy-game-views.test.js` (16 tests, 5 new): Hot Potato draws a neutral frame (no question) until its stage
  arrives; the on-demand modules exist, are imported at written-out addresses, load by feature and export what the
  screen calls (the guide module hands over its scripts); each split keeps one copy of what both sides use (the So
  Close scoring note, the cast and welcome through `duo-scripts.js`, the shared skip quips, the saved-quiz reader,
  `publicPrompt`); the screen fetches voice lines only on a TV with Sound on (the reader also needs Read questions,
  and reads nothing until it is here), the guide from the TV's lobby (ending a briefing it cannot load), the library
  editor on opening (with the dialog's heading kept) and the age check on demand (failing safe); the optional calls
  for effects outside a game's frame; the sketch pen connected exactly once. The home-graph test now also covers the
  on-demand modules and their private helpers (`so-close-scale`, the `host-calls-*` passes, the prompt and debate
  tables, `guide-scripts`) and checks the home screen's static graph is at most 81 modules.
- Six test files changed only where they reach moved code: five import `publicPrompt` from `public-prompt.js`, and
  the delayed-commentary fixture hands the production function its pools through `hostCalls()`. No assertion changed.
- `scripts/lazy-views-browser.mjs`, three new checks: the TV's lobby fetches the guide (versioned) but no voice lines,
  Sound on fetches the host calls and Read questions the reader, each versioned; So Close and Knockout opened on a
  phone with a module held back show the holding frame, then the game; the quiz library opens once its editor arrives.
  The last found a real fault in the first version (the placeholder had no heading, and the dialog threw), now fixed
  and covered by the unit test.
- `scripts/lazy-views-measure-browser.mjs` now reads the extra seats' live streams; an unread stream filled up on the
  slower So Close lobby and the server then counted the seat as gone, so Start was refused.
- Browser suites, all passing locally (Chromium 158, a fresh server where the suite needs one): `launcher`,
  `tv-all-modes`, `phone-home`, `install-app`, `short-phone`, `fire-tv`, `room-restore`, `bank-restore`, `lazy-views`,
  `stuck-rooms`, `typing-while-others-reply`, `screen-phases`, `screen-phases-party`, `so-close`, `so-close-ruler`,
  `live-guesses`, `potato-match`, `potato-bluff-pacing`, `knockout`, `sketch`, `game-guide`, `commentators`,
  `host-reactions`, `welcome-show`, `phone-captain`, `showdown-rivalry`, `hostile-text`, `after-hours`,
  `after-hours-night`, `appstore-safety`. Run back to back on one long-lived server, `tv-all-modes` and both
  `screen-phases` suites ran out of rooms ("All game rooms are in use"); on a fresh server `tv-all-modes` passed.
  `screen-phases` failed once on a wheel question's text (28 px cut, a mode with no change here) and passed on the
  rerun; `screen-phases-party` failed once on a Relic Riot storm frame (7.2 px guard label at 320 px) and then passed
  twice; it also passed on 64c3e88. Both read randomly drawn content and timing.
- `npm test`: 1,526 tests, all pass.

### Risks

- **Voice lines a moment late.** Switching Sound on starts the host-call fetch (about 1–2 s on Fast 3G); a moment in
  that window has no line. Turning Read questions on likewise: the open question is read once the reader arrives, or
  not at all if its time is up.
- **A briefing on a TV whose lobby could not prefetch the guide** waits for it; if it cannot be fetched the briefing is
  ended, and the captain can ask again.
- **The first After Hours confirmation on a cold page** waits for `room-safety.js` (one request).
- **`skipQuips` is shared state**: `duo-scripts.js` appends its extra quips to the array exported by `duo-intros.js`
  when it loads, as it already did to its own pools.
- As in round one: a new game view or on-demand module must be listed in `view-loader.js`; the home-graph test catches
  a lazy module (or one of the helpers listed in the test) imported statically again.
