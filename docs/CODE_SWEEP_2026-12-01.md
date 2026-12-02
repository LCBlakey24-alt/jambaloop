# Code sweep of the shared client and server code, 1 December 2026

Owner direction (1 December 2026): "Let's just do a full code sweep of all the games and everything… focus more
on the coding, the coding behind it."

This is the general code-quality sweep of the code every game shares: `server.js` and its room helpers, `public/app.js`,
the live stream and session handling, the sound and narration queue, the service worker and update path, and the shared
screens. It ran alongside separate pieces of work on connection scenarios in the game engines, layout, screen redesigns
and transitions, and does not repeat them. No game rule, score, content bank, audio file or visual design was changed.

**Status.** Branch `work/code-sweep`, based on `main` a755032. Built and tested locally. Not pushed, not merged, not
deployed.

## Summary

| | |
|---|---|
| Defects fixed, each with a test that failed first | 5 |
| New regression tests in `npm test` | 5 tests in 3 files |
| New repeatable browser and fuzz scripts | 3 |
| Server faults found by fuzzing every route in all 30 games | 0 |
| Places where player text became markup, across all 30 games on TV and phone | 0 |
| Findings listed for the owner, not fixed here | 11 |

## What was fixed

Ranked by what a player would notice.

### 1. With browser storage blocked, Jambaloop did not start at all (client, high for those affected)

A browser set to block cookies and site data throws when a page so much as reads `window.localStorage` or
`window.sessionStorage`. `app.js` did both while loading: `buildWatcher()` took `globalThis.sessionStorage` as a default
argument, and the saved theme was read with a bare `localStorage.getItem`. The module stopped, so the phone showed only
the static "Welcome to Jambaloop" shell: no join form, no way into a room. Every other storage use in the shared code
was already guarded; these two ran first.

- `public/app-build.js`: the store is read inside the existing guard, not as a default argument. Behaviour is otherwise
  unchanged: without storage nothing reloads, because the reload limit could not be kept.
- `public/app.js`: the theme is read and written through the guarded `stored`/`store` helpers (moved above their first
  use). Picking a look with a full store used to throw before the look changed.
- `public/quiz-editor.js`: a refused save or delete now shows "This browser is not letting Jambaloop save quizzes…" in
  the editor's own error line, in place of the browser's "The operation is insecure."

Tests: `test/code-sweep-client.test.js` (the watcher with both stores throwing; no bare storage call in `app.js`) and
`scripts/storage-blocked-browser.mjs` (a phone with storage denied, then with every write refused, joins from its home
screen, answers a question and sees the result; the big screen opens; no page errors). The browser script timed out
waiting for the join form before the fix.

### 2. One update a screen could not draw looked like a lost connection, and the fault was never reported (client, medium)

`connect()` wrapped the whole stream read in `catch {}`. If drawing one room update threw, the catch treated it as a
network failure: the live stream was dropped, the strip said "Reconnecting to this room…", the screen kept whatever it
had half drawn, and nothing reached the console. The same happened on the polling path, where the error was passed to
`connectionError`. A drawing fault in any game therefore looked like a bad connection and could not be diagnosed from
a player's report or a browser test.

- `public/room-keeper.js`: `readRoomStream` takes an optional fault handler. A frame that cannot be drawn is handed to
  it and the stream carries on. A line that is not JSON still ends the read, so the caller reconnects as before. Marble
  Race's screen passes no handler and behaves exactly as it did.
- `public/app.js`: `showUpdateFault` logs the fault with `console.error` and clears the drawn-state signature, so the
  next update is drawn from scratch. `refresh()` separates "the request failed" from "the reply could not be drawn".

Test: `test/code-sweep-client.test.js` (the updates either side of a fault are delivered, the fault is reported once,
malformed lines still reject). With this in place the all-games scan below would have shown any drawing fault as a
console error; it showed none.

### 3. The hosts' voice channel could stay "talking" for good (client, medium, TV with Sound on)

Narration is one channel: while a line is playing, no reaction line starts, the question reader waits and the music is
turned down. Two cases never released it.

- A recorded take that stops arriving on a poor connection fires neither `ended` nor `error`. The caption stayed on
  screen, the music stayed ducked and every later reaction was skipped until the next guide or welcome reset the channel.
- Some TV browsers accept `speechSynthesis.speak` and then report neither the end of the line nor an error. The
  read-aloud fallback then never left its first line. (It could also advance twice when a browser both threw and fired
  an error.)

`public/narrator.js`: a take that makes no progress for 8 seconds ends (and whatever was waiting on it carries on); one
that never began is handed to the device voice, exactly as a refused take already was. Each read-aloud line now moves
on exactly once, with a guard of two and a half times its reading time plus five seconds, so a voice that does report
is never hurried. Nothing overlaps: both paths still go through the single channel and its generation check.

Test: `test/code-sweep-narration.test.js` (a take that plays for 20 seconds is left alone, then stalls and lets go once;
a take that never starts falls back once; a silent device voice still reaches its second line and finishes once).

### 4. Every reply advertised Express, and only player photos told browsers not to guess a file's type (server, low)

The live site answered with `X-Powered-By: Express` (checked on `/app.js` and `/api/instance`). Player photos already
carried `X-Content-Type-Options: nosniff`; pages, scripts, the room API and error replies did not.

`server.js`: `app.disable('x-powered-by')` and one middleware setting `nosniff` on every reply, ahead of the body parser
so malformed requests carry it too. Cache headers are unchanged (`no-store` for the API, revalidation for game files).

Test: `test/code-sweep-server.test.js` (pages, scripts, icons, 404s, the room API with and without a key, a malformed
body).

### 5. The privacy and support pages answered 404 when the checkout sat under a dot-directory (server, low)

`res.sendFile` refuses an absolute path that contains a dot segment. Render's path has none, so the live site was not
affected, but any checkout under a folder such as `.claude/worktrees/…` served `/privacy` and `/support` as 404. They
are now sent relative to the public folder. Covered by the same server test (it failed on `/privacy` here before).

## What was checked and found sound

These are recorded so the next sweep does not repeat them, and each can be re-run.

**Every room route, fuzzed (`scripts/route-fuzz.mjs`).** For each of the 30 games the script creates a room, joins
players and walks the game forward. At each new step it sends several hundred requests to every room route that changes something, and reads every
read route, as the
TV, two players, a stranger and a wrong key: wrong types, arrays for objects, `__proto__` and `constructor`, 5,000
character strings, huge and fractional numbers, markup, stale stamps and truncated JSON. Result over two full runs: no
5xx reply, no dropped connection, no logged room fault, no server exit. Twenty-two games were fuzzed at every step
through to their results. Board Race reached its first score check, Fork in the Tracks its judging and Bloodmoon its
first verdict. Hot Potato, Grid Gambit, Bank and the two card tables were fuzzed in the lobby and their opening turn
(their later turns need the active player's real moves).

**Input limits.** Names: 24 characters, no control or direction characters, compared case-insensitively after Unicode
normalisation, and checked by the wording filter. Replies: 60 to 100 characters per game. Drawings: 220 strokes and
6,000 points a round, fixed colours and weights, whole numbers within the canvas. Photos: JPEG markers checked, 64,000
characters. Bodies: 128 KB (4 MB for a room handed back after a restart). Question history: 2,000 opaque ids per
device. Room creation and joining are rate limited per address. Live streams: one per key, dropped if a client falls
128 KB behind.

**Access.** Every changing route checks the key against the TV, the captain or the player it belongs to; the fuzz sent
each one with no key and with a wrong key. Error replies carry fixed wording, and logs record only an error's name
(room timers: name and message), never a body.

**Player text as markup (`scripts/hostile-text-browser.mjs`).** Six players with names such as
`<img src onerror=__x=1>`, `"><b id=xq>x` and `"onclick=__x=4 a="`, and replies carrying markup and both quote
characters, were played through all 30 games with a TV page and a phone page open (as far as the fuzz above gets:
Hot Potato, Grid Gambit, Bank and the card tables to their opening turn, where every name is already on screen). After every step both pages were
checked for the injected elements, attributes and script effect. Nothing was injected on either screen in any game.
This includes solo Board Race, where a team's name is the player's name.

**Page errors and warnings seen in that scan.** No uncaught error and no drawing fault on either screen in any game.
The only console output:

- TV, once per room: `404 /api/rooms/<code>/keep`. The TV asks whether the server keeps rooms across a restart; without
  `ROOM_SEAL_KEY` (as in local runs) the answer is 404 and the browser logs it. It does not occur where the key is set.
- TV, Board Race: `GL Driver Message … GPU stall due to ReadPixels`, from headless Chromium drawing 3D in software.

**Memory and timers.** Rooms are capped (128 by default) and removed after four idle hours with no screen attached.
Game-night results, safety reports and rate-limit buckets are bounded. A room's seen-question set grows by at most
2,000 ids per joined device. Timers are cleared when a game is reset, handed over or removed; the few that are not
cleared on removal are short, unreferenced and do nothing to a room with no screens.

**Listeners, intervals and nodes on the client.** Over four full quizzes with rematches in one room, on the TV and a
phone: 2 intervals, 53 document and window listeners and 61 listeners in total, unchanged from lobby to the end; DOM
nodes and heap flat after the first game (TV about 1,100 nodes and 3.3 MB, phone about 940 nodes and 3.1 MB).

**The sealed room copy.** With 100 players each bringing a full 2,000-id history, the copy the TV holds is 0.58 MB
against the 4 MB limit on handing it back (12 players: 75 KB).

**Audio.** With Sound off, the home screen and the lobby request no audio at all, on the TV or a phone. Sound effects
are fetched only after Sound is switched on; music and voice clips are fetched when played; guide films use
`preload="none"`. The service worker stores two files (the offline page and one icon) and answers only failed page
loads, so none of the 3,414 audio files (235 MB) is ever cached by it.

**Double submits and stale inputs.** Answers, party replies, race answers, Bank and card-table moves each hold a
per-request guard tied to the session, game and step, and the server rejects stale stamps.
`scripts/stale-game-inputs-browser.mjs` passes.

## Measurements

Taken with headless Chromium against a local server, which sends files uncompressed. The live site is served through
Cloudflare with Brotli (confirmed on `/app.js`), so the text figures on the wire are roughly a quarter of these. Nothing
in this sweep changed page weight, so there is no before and after.

| First visit | Requests | Size, uncompressed | Of which |
|---|---|---|---|
| Phone, home | 195 | 2.32 MB | 111 scripts 1.22 MB, 63 stylesheets 0.73 MB, 6 fonts 0.12 MB, 13 images 0.12 MB |
| Phone, lobby | 197 | 2.33 MB | as above plus the room |
| TV, home | 224 | 2.89 MB | as the phone, but 32 fonts 0.60 MB and 16 images 0.20 MB |
| TV, lobby with the game shelf | 231 | 2.88 MB | |
| Repeat visit, phone | 195 | 51 KB | every file revalidated, none downloaded |
| Repeat visit, TV | 224 | 58 KB | 222 replies "not modified" |

- Audio or video requested before Sound is on: 0.
- Scripts and styles compress to about 0.55 MB with Brotli (0.39 MB and 0.17 MB), so a phone's first visit is about
  0.9 MB on the live site and a TV's about 1.5 MB.
- Largest single files: `app.js` 228 KB, `branding/jambaloop-icon.png` 124 KB, `game-carousel.css` 65 KB.

**Full redraws caused by other players** (one TV and one phone watching, six players):

| Moment | TV | Phone |
|---|---|---|
| Lobby: three other players press Ready | 3 | 3 |
| Lobby: one player joins | 1 | 1 |
| Quiz question: four other players answer | 0 | 0 |
| Spot the Bluff, writing: four other players send a reply | 4 | 4 |
| Four idle seconds | 0 | 0 |

**Long tasks with the TV's processor slowed six times** (to imitate a streaming stick). Headless Chromium draws 3D in
software, so the three 3D screens read much slower here than on a TV with a graphics chip; treat their numbers as an
ordering, not as timings.

| Screen | Longest task | Note |
|---|---|---|
| Board Race: ready, rolling, reveal | 3.0 to 4.4 s | 3D board, software drawing |
| Quiz Race: race | 3.7 s | 3D track, software drawing |
| Dice: rolling | 1.0 to 2.6 s | 3D table, software drawing |
| Any game: first load into the lobby | 0.5 to 2.1 s | 111 script files parsed and the first draw |
| Bluff: vote count | 0.7 s | |
| Every other game step measured | under 0.6 s, most under 0.25 s | |

On an unslowed phone the longest task was 1.2 s (Quiz Race countdown, the first 3D frame); every step without 3D was about
0.3 s or less.

**Shared-screen accessibility** (phone home, join pop-up, big-screen home, lobby, question, reveal and results on both
screens): every button and link has a name, every field a label, every image an `alt`, no duplicate ids, the page
language is set, error lines are `role="alert"`, and each of the first twelve tab stops on every screen shows a visible
focus ring. Tap-target sizes are listed below.

## Found but not fixed here

Each has its evidence and the reason it was left. None is a rule or scoring matter.

| # | Area | Finding and evidence | Why it was left |
|---|---|---|---|
| 1 | Client, phones | While a player is typing a reply (Spot the Bluff, Punchline Party, Same Page, Rare Find), every other player's reply redraws the whole phone screen: 4 redraws for 4 replies, measured. The draft, focus and cursor are put back, so nothing is lost, but replacing the text box under a predictive keyboard can interrupt the word being composed. | The fix is to update the count in place. Those views are being redesigned on another branch; changing how they redraw here would collide. Best done there. |
| 2 | Layout | Phone tap targets under 44 px: the lobby's Ready, Start, Change game, Settings and guide buttons are 42 px high; in the join pop-up Close is 34 by 37 px, "Scan the QR code" and "Join the room" are 42 px, and the selfie disclosure is 28 px high. | CSS, owned by the layout branch. |
| 3 | Performance | A first visit makes 195 requests (phone) or 224 (TV) because the 111 script and 63 style files are separate, and a repeat visit revalidates every one. | Bundling needs a build step, which the project does not have; a decision for the owner. HTTP/2 at Cloudflare softens it. |
| 4 | Performance | The TV fetches 32 font files (0.60 MB) on its home screen, the phone 6: the TV loads every game's display face before a game is chosen. | Tied to per-game visual identity; belongs with the design work. |
| 5 | Caching | Fonts, pictures and audio are revalidated on every use (`max-age=0`). A voice line therefore waits for one round trip before it plays, even when cached. | Audio must stay in step with the caption timings shipped in the scripts, so a longer cache life is only safe with versioned file names. Owner decision. |
| 6 | Client | While the server is unreachable each open screen retries about once a second (stream reconnect every 0.8 to 2 s, plus a poll every 3.5 s) with no growing delay. | Fast recovery after a deploy depends on it, and reconnection is being tested on another branch. Worth a capped back-off later. |
| 7 | Server | Sketch Sprint sends the whole drawing (up to 220 strokes) to every screen on every stroke, and the live stream is not compressed. A full drawing costs each screen a few megabytes over a round. | Fine on home Wi-Fi; sending only new strokes changes the stream contract. |
| 8 | Client | The TV logs one `404 …/keep` console error per room where room keeping is off. | Harmless and absent on the live site once `ROOM_SEAL_KEY` is set; changing the status would change the API. |
| 9 | Server | A room's seen-question set has no overall cap (2,000 ids per joined device). 100 devices is about 200,000 short strings. | Bounded by room capacity and rate limits; not reachable in ordinary play. |
| 10 | Server | There is no Content-Security-Policy. | The screens use inline styles and data and blob pictures throughout; a policy needs its own tested change. The all-games scan found no injection for it to stop. |
| 11 | Tooling | The fuzz does not play Board Race, Hot Potato, Grid Gambit, Bank or the card tables past their opening turn, and `scripts/hostile-text-browser.mjs` was not given a deliberately broken screen to prove it fails. | Time. Both scripts are in the repo to extend. |

## New scripts

| Script | What it does | Time |
|---|---|---|
| `scripts/storage-blocked-browser.mjs` | Phone and big screen with storage denied, then full | about 30 s |
| `scripts/hostile-text-browser.mjs [modes]` | Every game with markup-shaped names and replies; fails on injected markup or a page fault; prints warnings and long tasks | 10 to 20 minutes for every game |
| `scripts/route-fuzz.mjs [modes]` | Malformed and out-of-turn requests to every room route in every game; fails on any server fault | 10 to 15 minutes for every game |

Each starts its own server on a free port, so they can run beside other work.

## Test results

- `npm test`: 1,194 tests, 1,194 passed, 0 failed (1,189 before this branch; 5 added).
- Each new test was run against the code before its fix and failed there.
- Browser scripts run against this branch with headless Chromium, all passing: `storage-blocked-browser`,
  `stale-game-inputs-browser`, `service-pages-browser`, `launcher-browser`, `phone-home-browser`,
  `install-app-browser`, `welcome-show-browser`, `commentators-browser`, `host-reactions-browser`,
  `room-restore-browser`.
- `scripts/route-fuzz.mjs`: two full runs on the server code before the header change (0 findings), and a short
  run of the script as committed (Classic Quiz and Spot the Bluff, pass).
- `scripts/hostile-text-browser.mjs`: one full run (0 injected, 0 page faults), and a short run of the script as
  committed (Classic Quiz, Same Page and Rare Find, pass).
- Not run: the Fire TV app build, the Marble Race scripts and the per-game browser scripts that other branches own.
