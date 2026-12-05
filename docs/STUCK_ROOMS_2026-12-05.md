# Stuck rooms — 5 December 2026

Branch `work/stuck-rooms` (from `claude/marvel-race-continuation-ejnw29`). Six owner-approved changes so a room
is never left waiting on a screen that has gone. **Status:** built and tested locally; not pushed, not in a PR,
not merged, not deployed. No real-device or real-group check yet.

The background is in the three reliability reviews of 1 December
(`docs/CONNECTION_RELIABILITY_2026-12-01_{ROOMS,PARTY,QUIZ}.md`). Absent-player scoring and fairness (Spotlight
Wheel, Catch Up, team averages, missed-question penalties, Shade's hold) and phone typing redraws belong to
another branch and are not touched here.

## Shared rule: when the TV counts as "gone"

`room-presence.js` gains `tvGone(room)`: the TV has had no live stream **and** its last request or stream was
more than the existing reconnect grace ago (`reconnectWindow`, 18 seconds). `captainCovers(room, key)` is true
only for the current captain while the TV is gone. A request from the TV key (any request, not only the stream)
counts as the TV being present, so a TV that is back is in charge again at once.

The three steps that already let the captain cover (Don't Look! turn, Sketch Sprint drawing, Shade clue) keep
their existing **immediate** `tvAway` rule, because their tests and behaviour already rely on it. Every new cover
uses the grace, as the owner asked, so a TV blip of a few seconds never hands control to a playing captain.

After a server restart, `reviveRoom` gives the TV the same 30-second restore grace the phones get, so a captain
cannot cover in the moments before the TV's stream comes back to the new server.

## 1. The captain covers TV-only steps while the TV is gone

The server works out the one step the room is waiting on (`captainCover` in `server.js`) and sends it **only to the
captain's view**, with `tvGone: true`. The captain's phone shows one panel (`public/captain-cover-view.js`) with
one button, or two where the step is a choice. Every covered request goes through the same handler as the TV's,
with the same legality, retry (`actionId`) and freshness (`game`, `turnId`, `revision`, `index`, `phase`) checks;
the server refuses it from the captain whenever the TV is connected or within its grace.

| Game | Covered step | Rule |
| --- | --- | --- |
| Bank | Pass a disconnected turn | Same as the TV's pass: run lost, bank kept on an ordinary card; a pending opening Joker resolves as kept and wipes. The phone asks once more on the same panel (it costs points). |
| Relic Riot, Colour Circuit | Pass a disconnected turn | Same as the TV's pass, with the same confirm step. |
| Board Race | Roll, or choose the lane, for a team with **no** connected member | A team with anyone connected still rolls for itself. |
| Grid Gambit | Skip a stalled seat | Only while the seat on turn is disconnected. |
| Fork in the Tracks | Close the card vote; pull the lever when the driver is gone | The vote still closes by itself once both teams choose. The captain uses the driver's normal lever screen (`canJudge`). |
| Floor Time | End first speech, end second speech, close the vote, move past the verdict, and resume a paused timer | Only while the TV is gone (`whenTvGone` in `public/captain-controls.js`). |
| Hot Potato | Move the potato on from a disconnected holder | Same as the TV's rescue. |
| Rare Find | **Not covered** | The answer review stays TV-only, as the owner confirmed: only the TV sees and judges the unrecognised answers. The room's way out while the TV is gone is "End game early" (item 3). |

Bank's TV-side pass button and warning now show only on the TV (the captain gets the cover panel instead).
The Fork captain note is hidden while a cover is showing.

## 2. Captain hand-over

- The TV can move the captain at any time, not only in the lobby (`/captain`, now with a game check: an old game
  is refused with 409, choosing the current captain again is a quiet 204). During play this sits in the TV's new
  **Room tools** panel (header button, floating over the stage on the immersive TV).
- A captain who has been disconnected for **2 minutes** (`longAwayMs`, `LONG_AWAY_MS` overrides it for tests)
  hands the role to the phone that has been connected longest (`connectedSince`, a plain Map, so it is in the
  sealed copy). **No new timer:** the check runs in the request middleware and in the existing 3-second presence
  loop, so nothing needs re-arming in `resumeTimers`.
- The new captain gets a short notice once ("You are the captain now", with why), dismissed with OK. The notice
  goes only to that phone.

## 3. End game early

`POST /end-game` with `{ game, confirm: true }`, from the TV, or from the captain while the TV is gone.

- Every screen offers it behind one confirm step on the same panel; no pop-up and no live paging.
- The game is abandoned: all timers stopped, no Game Night points or standings, `game` advances so every late
  request from the old game is stale. The room returns to the lobby carousel on the same game, and the lobby says
  "<Game> was ended early. No Game Night points were given for it."
- Nothing secret is revealed: the reset clears hands, decks, roles, ballots and answer keys before the next view
  is built (tests check every released mode, Bloodmoon included).
- Marble Race: during a race the TV (or covering captain) can end it early with a two-tap "End race early"; the
  heat is closed and the room returns to its lobby (the lobby game number is unchanged, since the race is not a
  scored game).
- A game already at its results cannot be "ended early" (409): Play again / Choose another game are the exits.
  A request naming an old game is a quiet 204.

## 4. Remove from next game

In the lobby the TV, or the captain, sees "Away for a while" with **Remove from next game** for each seat that
has been disconnected for 2 minutes (the same "a while" as the captain hand-over). The server refuses a connected
seat, an old game and anyone but the TV or captain. Removal deletes the seat and everything tied to its key
(presence, join-retry id, avatar), so it no longer counts towards the player limit or the deal, and the old key
is refused (403) even after a sealed restore. The person can rejoin as a new player with the same name. Removing
the captain hands the role on. It is a single tap: the seat is already away and nothing is lost that rejoining
does not give back.

## 5. Phones keep the saved seat after "room not found"

A phone told 404 keeps its saved seat for **20 minutes** from the first 404 (`keepPlayerAfterMissing` in
`public/room-session.js`, matching `KEEP_MAX_AGE_MS`, the TV's sealed-copy window). A later 404 does not extend
it; a 403 still forgets the seat at once; once the room answers again the seat is an ordinary recent room. A TV
restoring the room after a deploy therefore gets its phones back by key instead of "That nickname is taken".

## 6. Double "Play again" / "Next game"

`/rematch` (Play again, Choose another game) and `/playlist/next` return a quiet 204 for a request naming a game
the room has already moved past, exactly like a double Next. A request for the current game that is not ready (not
finished, or an out-of-date playlist version) is still refused with 409. Three existing tests that expected 409
for the second press now expect 204.

## Tests

New server tests (all passing):

- `test/stuck-rooms-cover.test.js`: every covered step above; the captain is refused while the TV is connected
  and within the grace; stale and duplicate covered requests; privacy of every covered view; a sealed handover in
  the middle of a covered step (the restored TV is in charge during its restore grace, then the captain covers).
- `test/stuck-rooms-captain.test.js`: TV moves the captain mid-game; stale/duplicate moves; two-minute hand-over
  to the longest-connected phone, the notice only on that phone, the hand-over surviving a sealed restore, and
  the role staying put when nobody else is connected.
- `test/stuck-rooms-end.test.js`: end early in every released mode (no points, lobby, nothing secret in any
  view, late requests stale, confirm required, the captain refused while the TV is here); Bloodmoon ended by the
  covering captain; Marble Race.
- `test/stuck-rooms-remove.test.js`: removal limits, deal, rejoin as new, captain hand-on, sealed restore.
- `test/stuck-rooms-phone-seat.test.js`: the 20-minute window, a 403 still forgets, and a restored room taking
  the phone back by key.
- `test/stuck-rooms-double.test.js`: double Play again, Choose another game and Next game.

Browser check `scripts/stuck-rooms-browser.mjs` (added to the CI "Cards" group): Bank with the TV gone, the
captain's cover at 390 and 320 wide, the confirm step and the pass; the TV coming back (the cover goes); ending the
game from the TV's room tools at 1280×720; the lobby note on both phones; and the captain ending a quiz early at
320 wide. It checks every control in those panels is at least 44px and nothing scrolls sideways. Passed locally
on port 32025.

## Decisions made differently from the brief, and why

- **Existing immediate covers kept.** Don't Look!, Sketch Sprint and Shade still hand over as soon as the TV's
  stream drops (their existing tested behaviour); only the new covers wait for the grace.
- **Fork verdict** uses the driver's existing lever screen for the covering captain instead of a separate button,
  so there is one way to pull it.
- **"Away for a while" is 2 minutes** for both the captain hand-over and seat removal.
- **Ending a finished game** is refused: the results screen already has its own exits.
- **Seat removal has no confirm step** (see item 4).

## What is left

- Real-device checks: a Fire TV that sleeps, Wi-Fi drop on a phone captain, two phones on the same seat.
- A real group playing through a TV leaving and coming back in Bank, Fork in the Tracks and Floor Time.
- The three immediate covers could move to the grace later if a group finds them too eager; that needs their
  tests changed deliberately.
- Rare Find still has no cover for the review step by design; if groups get stuck there, "End game early" is the
  only exit while the TV is gone.
