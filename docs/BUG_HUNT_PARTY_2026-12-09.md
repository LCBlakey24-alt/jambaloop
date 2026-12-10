# Party games bug hunt — 9 December 2026

Branch `work/bughunt-party`, based on `main` 525e2a7. **Not pushed, not merged, not deployed.**

The owner asked for the party games to look right and to have no bugs on the television, on a desktop
browser and on phones. This record covers the fifteen party and card games plus standalone Marble Race.
The quiz games and the shared shell were another worker's.

Statuses are kept apart on purpose: what was **played**, what was **fixed**, what was **tested**, and what
was **not reached**.

## What was played, and on which screens

Everything was played in real Chromium against a local server, with real pages for the host and for each
phone, using the room's ordinary join and play requests.

| Screen | Size | How |
| --- | --- | --- |
| TV | 1280×720 and 1920×1080, `/?tv` | Every game, every screen of a full match |
| Desktop host | 1366×768 and 1440×900, not `?tv` | Every game, every screen of a full match |
| Phone | 320×568, 390×844 and 844×390 (landscape), touch | Every game, every screen of a full match |

**Games:** Punchline Party, Fill the Blank, Fork in the Tracks, Spot the Bluff, Bloodmoon, Hot Potato,
Same Page, Spotlight Wheel, Shade, Don't Look!, Sketch Sprint, Floor Time, Bank, Relic Riot (free-for-all
and Heroes v Monsters), Colour Circuit, and Marble Race (room flow and solo practice).

On each new screen of each game the harness (`scripts/screen-phases-party-browser.mjs`) measures every
visible element on all seven screens: text under the size floor (11px on phones, 16px at 720p rising to
24px at 1080p on the TV, 12px on a desktop window), controls smaller than 44px, anything off the screen
or hidden behind another element, clipped text, page scroll on screens meant to fit, and focus. During
this hunt it also learned to record console errors, page errors, failed requests and 4xx/5xx responses.

Passes run:

1. **Full match of every game on all seven screens** (16 entries, 180 distinct screens).
2. **Edge pass** (`--edges`) on every game: on each new screen a phone, the TV and the desktop host
   refresh and must come back to the same screen; a late joiner arrives mid-game on a phone; at the end
   Replay is double-clicked and must make exactly one new lobby, seat the late joiner and start the next
   game on every screen.
3. **After Hours** (`--after-hours`) on its six games: Fork in the Tracks, Punchline Party, Fill the
   Blank, Spot the Bluff, Same Page, Floor Time (64 screens). The 18+ label was on every screen.
4. **Relic Riot sizes:** free-for-all at 12; Heroes v Monsters at 5, 6, 7 and 12.
5. **Request fuzz** for the three card games (Relic Riot at 2, 5, 7 and 12 in both battle types, Colour
   Circuit at 2 and 8, Bank at 2 and 12): every request sent twice, players acting out of turn, and every
   player's view searched for other players' hands and the undealt deck.
6. **Double-tap monkey** on all fifteen games: real phones tapping every button they can see, twice in
   quick succession, for a whole match; repeated on a throttled connection for Relic Riot, Bank,
   Bloodmoon and Shade so the lazy game view arrives late.
7. **Marble Race room** on a 1366×768 desktop (Whirlpool), a 1280×720 TV (Cascade) and with WebGL
   switched off (Switchback): two phones tapping the same marble, double-clicked Start and Race again,
   a late joiner, a phone and the host refreshing mid-race, a watch-only phone, results compared across
   screens, and leaving back to the lobby.
8. **Marble Race solo practice** at 1366×768, 320×568, 390×844 without WebGL, 844×390 with reduced
   motion, and 1280×720: pick, course picker, double-pressed Start, the race, the finish order, Race
   again.
9. **TV reload**: after a reload the TV's focus is on the page, not on a button, so a stray remote press
   cannot act.

## Bugs found and fixed

Each one was seen in a browser first, given a failing check, then fixed.

### 1. Bank: the TV's "On their phone" cue was too small to read from the sofa

- **Symptom:** on a 720p TV the cue beside the player whose turn it is was 13.7px. Every other TV label
  keeps to 16px at 720p.
- **Cause:** the counting-desk art stylesheet (merged 9 December) set its own smaller size:
  `clamp(13px, 1.9vh, 21px)`.
- **Fix:** `public/live-art/bank.css` now uses `clamp(16px, 2.25vh, 28px)`: 16px at 720p, 24px at 1080p.
- **Test:** `test/bug-hunt-party-2026-12-09.test.js` (Bank cue); the harness measures it in a browser.
- Commit `c40a912`.

### 2. Marble Race: a refused tap stayed on screen through the whole race

- **Symptom:** when two phones tap the same marble, the loser is told "This pick is no longer
  available." That line then stayed at the top of the phone through the race and onto the next grid.
- **Cause:** the room page showed the server's refusal in its notice line and only cleared it on the
  next successful tap. A watch-only phone has nothing left to tap.
- **Fix:** `public/marble-preview/room-client.js` remembers the refusal and clears it when the phase or
  the heat changes. A notice that belongs to something else is left alone.
- **Test:** `scripts/marble-room-browser.mjs --flat` adds a fourth phone whose pick is refused and checks
  the notice is gone once the race starts (runs in CI under the Marble `fallback` surface); a unit pin in
  the bug-hunt test file.
- Commit `f72c6f0`.

### 3. Marble Race: two phone labels under the 11px floor

- **Symptom:** the course names in the picker were 10.6px at 320×568, and the "Whirlpool · Live" line was
  10.4px on a landscape phone.
- **Cause:** a `clamp` whose lower bound was `.66rem`, and a landscape rule at `.65rem`.
- **Fix:** both now bottom out at `.6875rem` (11px) in `public/marble-preview/brand.css` and `room.css`.
- **Test:** unit test (Marble phone labels); `scripts/marble-room-layout.mjs`.
- Commit `f72c6f0`.

### 4. Spot the Bluff: on a 1080p TV long names pushed the replies off the stage at the unmasking

- **Symptom:** with long player names, the "The Bluffer was …" banner wrapped to three lines on a
  1920×1080 TV. The reply cards beneath lost 48px: the last lines of the replies and their vote counts
  were cut off. It only showed at 1080p, where the type is larger but the column was still 960px wide.
- **Cause:** the banner sits in the intro column, which is capped at 960px for reading width.
- **Fix:** while the banner is up the intro carries a `has-unmask` class
  (`public/bluff-view.js`), and `public/bluff-show.css` lets that intro use up to 1500px while the
  heading and prompt keep their 960px reading width. Nothing else on the screen changed.
- **Test:** `scripts/bluff-browser.mjs` now plays a round with four long names and the three longest
  prompts, opens a 1920×1080 TV at the unmasking and checks nothing is hidden (in CI's Party group); a
  unit pin.
- Commit `fabb53d`.

### 5. Marble Race: course names too small on the TV

- **Symptom:** the course picker's names (Random, Switchback, Whirlpool, Cascade) were 11.5px on a 720p
  TV, on the one screen where the host chooses the course.
- **Cause:** the picker was sized for the phone and had no TV rule.
- **Fix:** a TV-only rule in `brand.css`: 16px at 720p, 24px at 1080p. Phones and the solo-practice page
  are unchanged.
- **Test:** `scripts/marble-room-layout.mjs` measures the names on TV-sized hosts; a unit pin.
- Commit `6e70ed8`.

### 6. Marble Race: a browser focus box round the race title

- **Symptom:** after starting a heat with the keyboard or a remote, or after a refresh, the browser's
  default focus ring was drawn round the "Marble Race" title for the whole race.
- **Cause:** the title is given focus so a screen reader announces the new phase. It is not a control,
  but it had no focus style of its own, so the browser drew its default.
- **Fix:** `.marble-game #phase-heading:focus { outline: none; }`. Focus still moves there and is still
  announced; buttons keep their focus rings.
- **Test:** `scripts/marble-room-layout.mjs` checks the outline when focus is on the heading; a unit pin.
- Commit `726eaae`.

### Harness changes (not bugs in the games)

`scripts/screen-phases-party-browser.mjs` gained console and network recording, `--desktop`, `--edges`,
`--after-hours` and a `relicriot-teams` entry. `scripts/screen-checks.mjs` gained a 12px floor for a
desktop window. Things it now deliberately ignores, because they are expected locally: a 409 on `/live`
when several host pages share one seat, and a 404 on `/keep` when `ROOM_SEAL_KEY` is not set.

## Checked and found clean

- **No private data leaks found.** Hands, the undealt deck, Bloodmoon roles, secret replies and ballots
  did not appear in another player's view, in the TV state or in the neutral host state. Card ids seen
  in other views were only the public played-card log and Relic Riot's Return to Sender. Bank's future
  deck stayed on the server.
- **No server errors.** No 5xx in any pass. Doubled requests were answered once; out-of-turn requests
  were refused cleanly.
- **No page errors or failed asset requests** in any game on any screen, including with the lazy game
  view arriving late.
- **Refresh:** a phone, the TV and the desktop host each came back to the same screen of every game.
- **Late joiner:** sees "You're on the list", is not dealt into the running game, and is seated for the
  next one.
- **Replay double-click:** exactly one new lobby, game number up by one, next game starts everywhere.
- **Relic Riot** at 5, 7 and 12 players and in Heroes v Monsters: controls reachable and nothing off the
  screen at any size.
- **Marble Race:** the same-marble race resolves to one owner; double-clicked Start and Race again are
  safe; the late joiner watches, then can pick for the next heat; a refresh mid-race resumes the same
  race; every screen shows the same finishing order; the flat map takes over without WebGL. Physics and
  course data were **not touched**, so the fairness run was not needed.
- **Existing suites re-run** after the fixes: see Test results below.

## Judgement calls for the owner (nothing changed)

1. **Bank phone heading:** the eyebrow reads "Name'S TURN": the uppercase style also capitalises the
   "s" after the apostrophe. Cosmetic.
2. **Relic Riot at 12 players on the TV:** the damage chip ("♥ −2") sits over the end of a name that is
   already shortened with an ellipsis. Readable, but tight.
3. **Marble Race on short landscape phones:** the two header links are 33px tall, a deliberate squeeze
   to leave room for the race; the "Course" eyebrow label is 9.9px (short labels are allowed 9px).
4. **Marble Race solo practice in a 1280×720 window:** small eyebrow labels are 10.6–11.8px. It is a
   desktop page, not the TV room screen, so it was left alone. If people do put practice on a TV, it
   would want the same TV sizes as the room.
5. **Late joiner on the results screen** still reads "The current game is underway" (shared shell).
6. **"Game night standings"** wraps to three lines on the desktop finale (shared shell).
7. **Punchline Party at 1440×900:** the writing panel is 7px taller than its box; nothing visible is
   lost.
8. **Captain's phone:** if it draws while the TV's stream is briefly away it can keep the Pause/cover
   control a moment longer. Not reproduced with a single steady TV.
9. **Relic Riot:** the relic a player is asking for is public while they pick. This looks intended.
10. **A second host tab** in the same room only updates about every five seconds (one live stream per
    seat). By design, but it looks laggy if someone opens the host twice.
11. **Without WebGL,** three.js writes errors to the console before the flat map takes over. Players see
    nothing wrong.

## Not reached

Said plainly:

- **Each game's settings dialog, option by option.** Games were played on their defaults, plus After
  Hours, Relic Riot's battle type and player counts, and Marble's three courses. Round counts, timers,
  Bank's targets and Joker counts, Shade and Sketch options and team modes were not each played through
  in a browser here.
- **A player dropping out and returning, and the active player vanishing, in a hand-driven browser.**
  These rely on the existing `party-reconnect` and `stuck-rooms` browser suites, which were re-run, not
  on new exploration.
- **Motion allowed, beyond the title cards.** The measuring passes run with reduced motion so screens
  settle. The title-card pass with motion on was run and was clean, but the mid-game animations were
  only watched in passing, not measured frame by frame.
- **Marble Race at 1920×1080** and Marble on a real Fire TV.
- **Bank at 12 players in the screen harness** (the driver stops at 500 steps); Bank at 12 was covered
  by the request fuzz only. Colour Circuit's largest table is 8.
- **Real devices.** Everything was Chromium at device sizes: no real iPhone Safari, Android or Fire TV.
- **Sealed room handover across a deploy** (needs `ROOM_SEAL_KEY`); no code near it was changed.
- **A real group.** No fix here changes rules, scoring or pacing.

## Test results

- `npm test`: **1579 tests, 1579 pass, 0 fail** (1574 before the hunt, plus five new pins in
  `test/bug-hunt-party-2026-12-09.test.js`).
- Browser suites re-run against the local server after the last fix, all passing: `bluff-browser`,
  `marble-room-browser --flat`, `marble-room-layout` (44 layouts), `marble-preview-browser`,
  `marble-remote-browser`, `bank-browser`, `bank-presentation-browser`, `card-table-browser`,
  `relic-riot-browser`, `party-reconnect-browser`, `stuck-rooms-browser`, `lazy-views-browser`,
  `after-hours-browser`, `punchline-show-browser`, `potato-bluff-pacing-browser`, and the party harness's
  title-card pass with motion allowed (46 screens, no findings).
- `marble-preview-browser` failed once on its own clock step ("Cannot fast-forward to the past": the
  script pauses the page clock 300ms ahead, and the machine was busy with the other suites) and passed
  when run on its own. It is a timing margin in the test, not a fault in the game; it was not changed.
- `scripts/marble-fairness.mjs` was not re-run: no physics, course or result code was touched.
- GitHub CI has not run on this branch, because it was not pushed.

