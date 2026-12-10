# Completed games-night rehearsal — 10 December 2026

## Scope

The baseline was main `e48ab19427e13cee7e5a6f43b03f683eec457db6`. This is a local browser/API simulation, not a physical Fire Stick or human group playtest. No live rooms were used.

`scripts/games-night-rehearsal-browser.mjs` exercises four evenings:

| Participants | Team Showdown teams | Completed sequence |
| --- | --- | --- |
| 6 | 2 | Classic → Same Page → Team Showdown → Showdown rematch |
| 12 | 2 | Same sequence |
| 6 | 3 | Same sequence |
| 12 | 4 | Same sequence |

Every evening uses a real host browser, a 390×844 captain browser, a 320×568 ordinary phone browser and authenticated, drained NDJSON streams for the other seats. Settings, answers, transitions and results use the normal HTTP endpoints; the runner never injects internal room state. Its small authored custom quiz makes expected results deterministic. The scripted answers are for correctness testing, not a model of player skill or group enjoyment.

Checks include:

- All sixteen games reach their real results, including the rematches.
- Captains can set the playlist; ordinary players cannot. Stale playlist edits fail. Queued custom question bodies stay private.
- Concurrent host/captain Next and Rematch requests move the room once. Late answers cannot alter the next question/game.
- Duplicate quiz answers retain the first choice. Duplicate typed answers are rejected according to the existing game contract.
- A locked phone survives reload. An unsubmitted text draft survives a brief browser-offline interval, reconnects and can be submitted through the actual phone form. This does not model a phone operating system suspending the browser for minutes.
- Player IDs, names, captain and avatar references remain unchanged across games. New joins are not used to repair the session.
- Independent expected star totals verify each completed game's normalized award, shared places and cumulative wins. Reloading both result screens cannot award again.
- Host, captain and ordinary player receive the same safe recap. Authentication keys, private question bodies, ballots and roles are absent.
- The complete six/twelve-player recap is reachable on TV and the 320px phone. Escape returns focus to its opener.

The runner accepts only a local HTTP origin (`localhost`, `127.0.0.1` or `[::1]`) and rejects credentials, extra paths, query strings and fragments. Assertions do not print room keys or whole private response payloads.

## Confirmed defect and fix

With twelve players and two teams, Team Showdown's 1280×720 finale let the question-review box overlap the team scores. On the unmodified baseline, the team cards occupied **y249.14–328.20**, while Review started at **y277.70**. The resulting **50.5px overlap** hid the round-win totals. The rehearsal's DOM assertion failed on this baseline; this was not inferred from source code alone.

The expanded checks also found that three-team landscape-tablet results could run below the result panel, especially after keyboard interaction exposed the TV toolbar and reduced available height by 54px.

The fix is confined to Showdown's TV rules in `public/tv-broadcast.css`:

- Intrinsic rows reserve space for the headline, actions, complete team cards and review, independently of the individual ranking's length.
- Replay and Choose another game share a row. The review's summary has a 44px target, and opened review content scrolls within its own region.
- The secondary individual-speed note remains on phones; the TV prioritizes team round wins.
- Landscape-tablet cards give captain/player-count labels their full width, retaining all labels. A bounded heading and smaller vertical panel padding keep the complete team results in view when TV tools are shown.

No scoring, timing, capacity, server permission, phone layout or team-assignment rule changed.

## Verification

- Original six- and twelve-player four-game simulations passed their gameplay/session checks before the layout regression was added.
- The new overlap assertion failed on baseline as quantified above.
- Final corrected browser matrix: **four evenings, sixteen completed games, twelve TV/tablet finale combinations** at 1280×720, 1920×1080 and 1024×768, including the visible TV toolbar, expanded review, final ranking entry, complete recap and keyboard focus. No browser JavaScript exceptions occurred. The observed run took **51.6 seconds** in this cloud runner; this is test duration, not a device performance benchmark.
- Four boundary checks reject a public HTTPS origin, non-root path, query string and URL credentials before browser/network work.
- Existing `test/showdown-rivalry.test.js` and `test/party-finales.test.js`: **13 passed, zero failed/skipped** under Node 22.
- Browser captures are written to `browser-screenshots/games-night-rehearsal/` and are collected by the rehearsal CI job. They are test artifacts, not checked-in game artwork.

To repeat against a local server:

```sh
SITE=http://127.0.0.1:32000 CHROME_BIN=/usr/bin/chromium node scripts/games-night-rehearsal-browser.mjs
```

Full-project tests, CI, merge and deployment belong to the parent PR's release record. Real-device keyboards, prolonged OS suspension, physical remote/GPU behaviour, and human pacing/balance still need separate playtests.
