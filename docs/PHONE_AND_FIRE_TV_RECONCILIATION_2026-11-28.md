# Phone and Fire TV reconciliation (PR #145 onto the PR #157 continuation)

28 November 2026, late. Development and verification record. **Nothing here is merged into `main`, deployed to
Render or published as an APK.**

## Branches

- **Base:** PR #157, `review/codex-continuation-2026-11-28` at `f690725be83def3d1bc8e726554d0d7ca7cc628b`. It was
  still the newest open continuation when this work started: no later PR stacked on it, and its head matched
  the handoff. Ancestry: #157 → #156 → #155/#154 → #153 → … → `main` `44a5c5c`. `main` contains none of it.
- **Integrated:** PR #145, `feature/mobile-simple` at `7312ab13e5849ca48a57cedaf2293842a19a2fe5`. It branches from
  `main` `44a5c5c`, so it shares no history with the continuation beyond `main`.
- **This work:** `claude/marvel-race-continuation-ejnw29`, created from `f690725`. The exact final commit is in
  the draft pull request (this file is part of that commit, so it cannot name its own hash).
- **Method:** PR #145's 18 non-merge commits were cherry-picked in order and each conflict was resolved against the
  newer code. A trial whole-branch merge conflicted in 19 files. The 3-way merge also spliced parts of PR #145's
  Bloodmoon view into the newer file outside the conflict markers. That file was rebuilt from the continuation's
  version, and only the intended change was reapplied.

## Baseline before editing

`npm ci` and `npm test` on `f690725` (Node 22.23.5): **532 tests, 532 passed**, 0 failed, cancelled or skipped.

## What was integrated from PR #145

| PR #145 change | Status here |
| --- | --- |
| One-screen phone (no Back/Next pager); simple lobby with Start, Change game and Settings for the captain; Settings shows this game's settings with More options; short end screen; leaving mid-game asks first | Integrated. The continuation's only pager change (keeping the Fork film reachable) became a scroll-and-obstruction check in `phone-captain-browser.mjs`. |
| Removal of two committed `_audit-*.tmp.mjs` scripts | Integrated. |
| Install as an app (manifest, icons, `sw.js`, `offline.html`, install button; never on the TV) | Integrated, with additions (see below). |
| Compact eight-player ballots on a phone | Integrated. |
| Each player's own status on their phone | Integrated. |
| "Play this game" and playlist settings for every game | **Already present** through PR #154's group-aware `queuedSettings`, which is stricter (team-aware limits, refuses a game the group is too small for). Only PR #145's tests were taken, adapted to join enough players, plus a test that a too-small group leaves the room unchanged. |
| Captain's phone controls every step except a listed few (`public/captain-controls.js`) | Integrated. Sketch Sprint and Spotlight had already been fixed in #157. Rare Find keeps the continuation's panel scoring, team play and private per-phone result, with PR #145's captain footer on top. **Floor Time**, which PR #145 predates, keeps its live steps with the TV host through the same list: the captain is a speaker or a voter there. |
| Bloodmoon "glance" fix | **Mostly already present** in the newer private-brief night (#153). The remaining open-screen tell was the name buttons: the Warden's own seat was a button, and a vampire's partner and the Warden's last guard were greyed out. Refusals also named the role. Now every role gets the same buttons, every refused night pick reads "Choose someone else.", and "Guard yourself" is inside the brief. PR #145's glance test and browser script are adapted to the newer view; the Node test fails on the previous view. |
| Live phone screens never overlap; compact captain row; So Close/Way Off Lock in on screen; Quiz Race phone scrolls | Integrated. Coexists with #157's Board Race panel fix. |
| Per-game lobby lines; practice only where it fits | Integrated, with lines added for Floor Time, More or Less and Rare Find's scoring. The continuation's own walk-throughs for Bloodmoon, Fork in the Tracks (rewritten for the current rules) and Floor Time are **kept**, so PR #145's reasons for removing them no longer apply. |
| Phone home (Resume, Join card, Scan, "Hosting? Open Jambaloop on your TV", See the games); no site header in a room | Integrated. |
| Fire TV: no restart on display, font or remote changes; renderer replaced instead of closing; page-load log | Integrated, then corrected (see below). |
| Fire TV install steps in the README | Integrated. |
| `public/tv.apk` 1.1 rebuild (22f4258) | **Left out on purpose:** the served APK must not be replaced in this task. The continuation's own 1.1 APK, with its newer artwork, stays. |

## What this work added or corrected

1. **Fire TV recovery lost the room (corrected).** PR #145's renderer recovery loaded the home page in a new
   WebView, on the basis that "the site remembers" the room. It did not: the TV's room session, including its host
   key, is in session storage, and a new WebView starts with none, so the phones were left waiting. Inside the TV
   app only (`JambaloopTV/` user agent), `public/room-session.js` now also keeps the hosted room in local storage,
   for up to 12 hours and until the TV leaves it. A fresh page rejoins it. Browsers, including Silk on the same
   stick, keep the tab-only behaviour.
2. **No reload loops on the TV.** `PageRecovery.java` reopens the page by itself twice in three minutes. A third
   stop shows "Jambaloop had to stop", and OK tries again. It reopens the last Jambaloop page (the lobby, or the
   Marble Race room), never another site.
3. **Saved-state failure.** The app no longer saves the whole WebView history, which can be too large to save and
   can fail to restore. It saves only the page address and reopens that page.
4. **Stale assets after an update.** Room API replies carry `X-Jambaloop-Build`. A phone or installed app left open
   across a redeploy reloads once to fetch matching files. It reloads at most once per build and three times per
   tab, never without session storage, and it rejoins its room if that room still exists. Game files were already
   revalidated on every load (`max-age=0` plus ETag), and the service worker never caches them.
5. **Offline messaging.** `offline.html` says the server may be restarting and that games are live, so nothing
   works offline. It retries quietly with back-off and reloads only after the server answers. The room strip says
   "No connection" when the phone is offline.
6. **CI coverage.** PR #145's `phone-home` and `live-layout` browser scripts were never in a CI job; they now run.
   The Fire TV workflow runs `fire-tv-app/check/PageRecoveryCheck.java` before building.
7. **Marble Race wobble (owner report).** In the phone's driver view, your own marble at the bottom of the screen
   is a flattened sphere. It copied the ball's rolling rotation, so its outline swung between a tall egg and a low
   dome and tipped sideways. The flattening now sits on a still outer group, and only the round sphere inside it
   turns. The pattern still rolls; nothing else about the view changed. Phone frames captured before and after
   show the difference. `test/marble-hood.test.js` covers it.
8. **Bloodmoon on a short phone.** The short-phone cap on the night list never applied: it was outranked by
   `.blood-seats.is-picking`. The old fixed-height screen hid that by squeezing the list. With screens that grow,
   the Night Cipher's opener sat 19 px below a 320×568 screen with sixteen names.
9. **TV app offline screen.** A late "page finished" call for a failed load could switch OK off on the "can't
   reach the internet" notice. This predates the branch and was found in an independent review.
10. **Browser checks corrected, without loosening them.** These five checks read state too early, or encoded
    behaviour that PR #145 deliberately changed:
    - Floor Time and the lobby carousel read the room or shelf before it had updated.
    - The race camera measured before the phone layout had resized.
    - The Bloodmoon capacity check expected the Warden to have one extra button, which was the very tell being
      removed.
    - The captain-setup check looked for the film in phone Settings; it now checks How to play on the phone and
      that the film plays on the TV.

Privacy and continuity: no new data reaches other phones, the TV state, logs or caches. The service worker still
never touches `/api` or the live stream (now checked by running `sw.js` against stand-ins). The question-version,
race-round and pending-request protections, Board Race name escaping, invitation fallback and carousel pointer
handling are unchanged, and their regression tests pass.

## Tests run on the final tree

All results below are for the final tree of the draft PR.

- **Node:** `npm test`: **594 tests, 594 passed**, 0 failed, cancelled or skipped (baseline 532). The new tests
  cover captain controls (including Floor Time), the Bloodmoon glance, `play-this-game`, the phone home, install,
  `app-update` (service worker run against stand-ins, build-reload limits, cache headers on a real server),
  TV-app room recovery, the marble hood and live layout. The glance, room-recovery and marble-hood tests were shown
  failing on the previous code.
- **Syntax and diff:** `node --check` passes for every tracked `.js`/`.mjs` file, and `git diff --check` is clean.
- **Java:** `fire-tv-app/check/PageRecoveryCheck.java` passes 322 checks locally and in CI. The Fire TV workflow
  compiled the new `MainActivity`/`PageRecovery` and built the APK (artifact only; `public/tv.apk` is unchanged).
- **Browser, run locally in Chromium 1243 (this container can launch it):**
  - every Party, Quiz, Racing and Controllers suite from the CI matrix
  - the launcher, film library, every game at both TV sizes (`tv-all-modes`) and the phone race camera
  - all five Marble Race runs (preview, room, remote, flat, layout)
  - The final run passed, apart from `lobby-picker`, which hit the timing flake above; after the fix it passed
    three times in a row.
- **GitHub checks:** see the pull request for the latest commit. On `2be6b19` the Node, gameplay/question QA,
  Fire TV build and all four Marble Race jobs passed. The Marble Race room job had failed on the three earlier
  commits, at a phone screenshot of the driver view; it could not be reproduced locally, even on two CPU cores.
- **Independent review:** a separate read of the whole diff found no confirmed defects. Its notes:
  - offline OK (fixed, item 9)
  - recovery needs Android 8 or later (documented)
  - the reload limit is per tab (by design)
  - the build header shows the start of the commit hash (minor, left as is)
- **Not tested:** a physical Fire TV Stick, an iPhone, an installed Android app, or a real group on home Wi-Fi.

## Not done, and why

- **Physical devices.** Nothing here was tried on a real Fire TV Stick, iPhone Safari, Android Chrome install or a
  real group on home Wi-Fi. Chromium automation is not a substitute. The renderer-loss path (`onRenderProcessGone`)
  cannot be triggered in a desktop browser at all: the browser scenario reproduces only what the site sees (a fresh
  page with empty session storage).
- **APK.** `MainActivity.java` is now source version 1.2, but `public/tv.apk` is unchanged (still 1.1). After the
  Fire TV workflow builds 1.2 and it passes a physical test, replace `public/tv.apk`, signed as before.
- **Not reconciled:** the Marble Race preview pages do not use the build check (they are separate pages with their
  own client). Rooms are still in server memory (#41), so a redeploy still ends every game.

## Next practical step

Review the draft PR's latest checks, then install the 1.2 build on the owner's Fire TV Stick HD and play one room
with two or three phones. Join from the phone home and by QR, install the app on one phone, swipe the carousel,
use the captain's Settings, Pause and Next, and play a Bloodmoon night side by side. Then press Home on the stick
for a few minutes and reopen the app to check that it comes back to the room.
