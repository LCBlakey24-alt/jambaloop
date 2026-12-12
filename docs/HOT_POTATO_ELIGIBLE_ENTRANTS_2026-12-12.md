# Hot Potato: only entrants can win (12 December 2026)

Status: **merged in [#233](https://github.com/LCBlakey24-alt/jambaloop/pull/233) (merge `0f39ff7`) and deployed on 12 December 2026**; built from `main` d8c1597. Browser-tested in Chromium; not yet physical-tested. This
closes P0 item 1 of [the handoff audit](JAMBALOOP_HANDOFF_AUDIT_2026-12-11.md) once it is reviewed and merged.

## The bug

A seat that was away when a Hot Potato game started could win it and take Game Night stars. The audit
reproduced it with two people playing a timed single potato while a third seat was away. The away seat got a
win and three stars.

Cause: `server.js` ranked results from every seat still in the room. A single potato puts the caught holder
last and everyone else joint first. A match puts the fewest catches first. A seat that never played has no
catch, so it shared first place in both. The Game Night ledger takes its places from the same ranking, so the
away seat got the stars as well. The TV and phone match screens worked out the leaders from the seats too, so
they could name the away seat as a winner.

## The fix

- **Entrants are locked when the first potato starts.** `startParty` stores `room.party.entrants`: the public
  ids of everyone connected at that moment, including anyone inside the normal 18-second reconnect grace. It is
  a plain `Set`, so it travels in the sealed room copy. No new timer was added, so `resumeTimers` needs no
  change.
- **Only entrants play.** Only a connected entrant can be handed the potato: at a potato's start, after a
  correct answer and on a host rescue. The two players needed to start the next potato after a break must
  also be entrants. That count is checked in the engine (`advanceParty`) and in the server's "Two players
  must be connected" reply.
- **The results and the ledger use one source.** The new `potato-results.js` holds the Hot Potato results
  order (`potatoOrder`), places (`potatoPlacings`) and caught player. `server.js` uses them for the finished
  screens, each phone's `rank`, and the places it sends to `game-night-results.js`. Non-entrants get no place,
  so they get no win, podium, stars or scored game. They are still listed as participants with no placing,
  after the entrants.
- **Screens.** A non-entrant's seat carries `watching: true`. The TV dims it in the circle and leaves it out of
  the match standings and the winner line. That player's phone says they are watching this one and will be in
  the next game. They never see "You won", "You’re safe!" or a "joint 1st" line.

## Decisions

- **Seats away at the start, including ones that come back mid-match:** they watch the rest of this game. They
  are never handed the potato, never placed and earn no stars. They play the next game. Letting them in partway
  would hand them a win from fewer potatoes held, which is the same unfairness. Letting them hold the potato
  with nothing at stake would give the real players free passes.
- **New phones that join mid-game** already wait in `room.waiting` until the next game, so they are not seats
  in this one.
- **Entrants who drop out** keep their seat, catches and result, whether the drop is short or long. While
  away, they are skipped as a recipient, as before, and the host rescue still works.
- **Rooms sealed before this change** have no entrant set. Every seat counts for them, as it did before, so a
  handover across the deploy cannot break a game in progress.
- **Unchanged rules:** only the holder gets the question. A correct answer passes the potato to a connected
  player (now a connected entrant). A skip or wrong answer keeps it with the holder and gives a new question.
  The holder at expiry gets the catch, and fewest catches wins, with ties shared. The 1/3/5-potato choices and
  the scoring clock stay, including under Game Night's No rush. Untimed practice has no winner or stars.
  Privacy is unchanged: the question goes only to the holder and the answer never leaves the server.

Known limits, not changed here:

- An entrant who leaves for good after an early potato keeps their catches. If those catches are low, they
  can still place well.
- In the first 30 seconds after a room is restored, every seat looks connected. A game that starts in that
  window counts every seat as an entrant.

## Tests

The new tests use the server's own correct option and read back who holds the potato, so none depends on
question order.

`test/potato-eligible-entrants-http.test.js` runs the audit's exact case on a real server. Ada and Bo are
connected and Cy is away past the grace when a timed single potato starts. The TV's sealed copy is opened
with the test key, its clock is set to end in a moment, and it is sealed again. This is the pattern already
used in `audit-catch-up-ranks.test.js`. The copy goes to a new server. After the restore all three seats look
connected, and the clock ends by itself. The test checks the following:

- Only the safe player is placed first.
- Cy has no rank on the TV or the phone.
- There is one winner, and only the safe player has stars.
- A stale Next and Cy reconnecting change nothing.

On unmodified `main` this test failed: Cy ranked joint first and was listed as a winner. After the fix it
passes.

`test/potato-eligible-entrants.test.js` covers the engine. These tests ran against the behaviour-preserving
refactor commit, where results came from every seat as on `main`. Eight failed there; the exactly-once test
passed because the ledger's existing guard was already correct. All ten pass after the fix. They cover:

- The audit's case: a single potato with an away seat that comes back and is never handed the potato.
- Three potatoes with an away seat.
- Tied entrants sharing the win, with an away seat on 0 catches kept out of the tie.
- A real entrant who drops out mid-match, is rescued past and comes back with their result.
- A seat inside the reconnect grace at the start counting as an entrant.
- A break that waits for two entrants when only a non-entrant came back.
- Settling twice, a late expiry and a stale Next giving no second award or catch.
- The entrant set surviving encode/decode handover while every seat looks connected.
- The TV and phone screens for a match.
- The single-potato phone screen.

Results:

- Full `npm test` on the branch: **1716 passing, 0 failing**. The baseline was 1705 passing on `main`, plus
  the 11 new tests.
- `scripts/potato-bluff-pacing-browser.mjs` (`GAMES=potato PLAYERS=4,8`, on port 32160) passed. It plays real
  TV and phone pages through three potatoes at 4 and 8 players, so ordinary play is unchanged.
- `scripts/potato-match-browser.mjs` was not run, because it always starts its server on a random port.
