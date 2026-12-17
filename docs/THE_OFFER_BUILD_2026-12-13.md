# The Night Broker: build record

**13 December 2026 · owner-approved build · branch `claude/the-offer` only**

## Status

| Step | Status |
| --- | --- |
| Rules | Owner approved the build on 13 December 2026 using the [brief](BRIEF_THE_OFFER_2026-12-13.md)'s recommended defaults. |
| Engine and privacy tests | Built and passing locally (`test/the-offer-game.test.js`, `test/the-offer-room.test.js`, `test/the-offer-http.test.js`). |
| UI and browser test | Built; `scripts/the-offer-browser.mjs` passes locally and is wired into the New games group of `.github/workflows/launcher-browser.yml`. |
| Reviewed PR | None yet. Committed locally on the branch, not pushed. |
| Deployed | **No.** Not merged, not on Render. |
| Playtested with a real group | **No.** Offer pacing, the Broker's factors and tipster earnings are provisional until a group plays it. |

Built as "The Offer"; renamed **The Night Broker** on 13 December 2026 after the name-clearance check (display names only; the game id `offer` and file names are unchanged). The official register searches are still needed before any public release. All values are **fictional points only**: no money, prize, purchase or wager, and no currency symbol anywhere.

## What was built

- **Engine** `offer-game.js`: the authoritative rules. Ladders, opening schedule, the Broker's published formula with a seeded temperament and wobble, Ask the room, decisions, staged reveal, Helper and Spoiler earnings, ranking, the away-contestant pass, and `publicView`, a whitelist built afresh for each viewer. Actions carry `gameId`, `turnId`, `revision` and `actionId` like Bank: a retry with the same ID is a harmless duplicate, a reused ID with other content is refused, and a stale revision is refused. Claims and team votes check their own round or offer number instead of the revision, so answers from several phones at once are not refused.
- **Shared rules** `public/offer-rules.js`: the host settings (`readOfferRules`), the format a room actually plays and the one-line lobby summary, used by the server, the setup form and Game Night.
- **Room adapter** `offer-room.js`: authenticates the `x-game-key`, supplies `node:crypto` randomness, keeps room phase (`offer-turn`, `offer-result`, `finished`) and scores in step, owns the single `room.offerTimer` (claim window and reveal steps), the presence check, the away-contestant pass, the contestant draw and the per-viewer projection `publicOffer`.
- **Server** `server.js`: settings validation, `POST /api/rooms/:code/offer` and `/offer-pass`, `/advance` (Next and completing a reveal), captain cover (`offer-pass`), results and Game Night places, presence sweep, sealed-handover revive and `resumeTimers`. `room-handover.js` lists `offerTimer` in `TRANSIENT`.
- **Views** `public/offer-view.js` (TV hall and phone controller), `public/offer.css`, `public/live-art/offer.css`, and the setup fieldset, actions and captain cover in `public/app.js`.
- **Registration**: `released-games.js`, `public/game-config.js` (2–12 players, party game, not After Hours), identity, typeface, tile, shelf steps, How to play summary, guide script and scenes, narration text, show marks and scene, Game Night defaults, site guide and lazy view loader. Tests that list or count the games were updated on purpose.
- **Art**: original, drawn in code (`scripts/build-offer-art.mjs`); details and the font licence are in [BRANDING_ASSETS.md](BRANDING_ASSETS.md#the-offer-13-december-2026-branch-only-not-playtested).

## Rules as built

- **Ladders.** Full hall: 20 lockers, 1 to 10,000 (total 30,068). Quick hall: 12 lockers, 1 to 10,000 (total 27,056).
- **Schedule.** Full opens 5, 4, 3, 3, 2, 1 (18 of the 19 others) with an offer after each round; Quick opens 4, 3, 2, 1 (10 of 11). Two lockers are left for the last decision.
- **The Broker's offer** = average of every unopened value (the contestant's own included) × the rising factor + temperament + wobble, clamped to the lowest and highest unopened value and rounded to two significant figures. Factors (hundredths): Full 22, 34, 46, 60, 76, 90; Quick 30, 50, 70, 88. Temperament is cautious −4, even 0 or generous +4, drawn once per game from a private seed; the wobble is up to ±6 per offer number from the same seed. Identical boards at the same offer number always get the same offer in a game. The TV hints at the temperament ("The Broker sounds generous tonight").
- **Decisions.** Take the offer or Play on after each round. After the last offer, with the final swap on (default), Keep your locker or Swap for the other; with it off, playing on opens your own locker.
- **Tipsters.** Every non-contestant is privately told one other unopened locker (spread so that as few tipsters as possible share one) and a lean: Helper or Spoiler, drawn from a balanced bag. A tipster whose locker is opened is told a new one with the next offer.
- **Ask the room.** Once per round, before the first locker of the round is opened. Each tipster taps Low (75 or less), Middle (100 to 750), High (1,000 or more) or No comment. The window closes after 15 seconds or once every connected tipster has answered; claims then appear together on the TV. A tipster who is away or does not answer shows No comment. When the claimed locker opens, the TV marks the claim True or Bluff and keeps an honesty record for each tipster.
- **Staged reveal.** Decided by the server, 2.6 seconds per step: (1) the other lockers, (2) the contestant's own locker and the departure board clears, (3) leans and earnings. The TV or captain can press Next to complete it at once.
- **Earnings.** Helper: 10% of the result. Spoiler: 10% of what the result was below the contestant's best offer (zero if they did at least as well). Leans are revealed after each turn.
- **Ranking.** Total (default): own result + tipster earnings (+ the optional Spot the Spoiler bonus). Best result only (host setting): own result, ties split on tipster earnings. Equal scores share a place. Only players who took their contestant turn are placed.
- **Formats.** Everyone takes one turn in a shuffled order (default up to 8 players). From 9 players the default ("Everyone, teams from 9") plays **Teams**: 2–4 teams (default 3), each takes one contestant turn; any team member picks and opens, Take/Play on and Keep/Swap are majority votes on the team's phones, a tie goes to the team captain; other teams' players tip. **Contestant draw**: the host sets 2–6 contestants, drawn fairly (least recently contestant in this room first); everyone else tips; contestants rank by result alone, and a Sharpest tipster line is shown at the end.
- **Spot the Spoiler** (optional, off): after deciding, the contestant (or team captain) names one tipster; naming a Spoiler adds 100 points.
- **Absent players.** After the 18-second presence grace the TV (or the captain while the TV is gone) may **Move on**: the turn goes to the end of the queue exactly as it was, with no penalty. If they are still away when everyone else has played, **Finish without them** marks them "did not play"; they are left out of the placings and Game Night stars.

## Privacy

Locker values, each tipster's told locker and lean, the seed, wobble and temperament and the action receipts live only in `room.offer` on the server. `publicView` is a whitelist: an unopened value appears only at its reveal stage, `mine` (told locker, value, band, lean, own claim) is added only for that tipster's phone, claims are hidden while the room is answering, and the TV (host key) gets the neutral view. The temperament itself is not sent, only the hint sentence. Nothing is logged. The tests scan every snapshot, the TV stream and the server's output for these fields, and the browser test checks that a tipster's secret card and locker value are drawn on their phone only.

## Decisions taken for the brief's open questions

1. Ranking: Total by default, Best result only as a host setting.
2. Ladders: as proposed.
3. Broker: published formula, three temperaments and a secret wobble; the TV hints at the temperament.
4. Final swap: on by default.
5. Claims: bands (Low, Middle, High, No comment). Band edges 75 and 1,000 serve both ladders.
6. Ask the room: once per round, before opening.
7. Shares: Helper 10% of result, Spoiler 10% of the missed value; leans shown after each turn.
8. Spot the Spoiler: included as an option, off by default.
9. Big groups: Teams from 9 players by default; Contestant draw and Quick hall are host settings.
10. A contestant who leaves for good: did not play.
11. Broker voice: text only.
12. Name: renamed The Night Broker on 13 December 2026 (formerly "The Offer"); official register searches still needed.

Further build decisions: claims are revealed together when the window closes (not one by one); the Spot the Spoiler bonus counts in Total only; a team turn's spoiler guess is the team captain's; tipster earnings in Teams go to the individual player, whose place is their team's result plus their own tips.

## Known limits

- **Not playtested.** Factors, temperament spread, the 15-second claim window, reveal timing and tipster earnings are provisional.
- **No optional decision clock.** The brief's optional 30-second offer clock is not built; decisions have no clock (the brief's default).
- **No computer players.** Bots are a separate brief and are not built. *(16 December 2026: computer players are built on the branch `claude/computer-players-3`; see [the computer players build record](COMPUTER_PLAYERS_BUILD_2026-12-13.md#phase-3-16-december-2026-branch-claudecomputer-players-3).)*
- **No audio or film.** The Broker is text only; intro and guide lines are unrecorded scripts and are labelled as such in `public/game-media.js` (`awaitingRecording`, the shared list since the 13 December integration). No ElevenLabs credits were used.
- **The departure board** clears at the second reveal step, but once every other locker is shown at step one the kept value can be worked out a moment early. It is a presentation beat, not a secret: the decision has already been made.
- **Contestant draw** places only the drawn contestants; tipsters who were not drawn appear in the Sharpest tipster line but have no place.
- Teams of more than one only vote on the two decisions; any member can pick and open lockers, first tap wins.

## Tests and checks run (13 December 2026)

- `npm test` (full suite): before, on `main` 6941396, 1,774 tests with 1,772 passing (the 2 failures were timing flakes in So Close and Bloodmoon reconnection tests that pass on their own); after, on this branch, 1,802 tests with 1,802 passing and none failing.
- New: `test/the-offer-game.test.js` (17 engine tests), `test/the-offer-room.test.js` (5 adapter tests), `test/the-offer-http.test.js` (3 real-server tests: setup validation, a complete Quick game for three phones with every snapshot, the TV stream and the logs checked, and a sealed handover in the middle of Ask the room).
- Browser: `scripts/the-offer-browser.mjs` (three phones at 320×568 portrait, 568×320 landscape and 390×844, TV at 1280×720 driven by the remote's arrow keys and OK, reduced motion, a 9-player Teams full hall), plus the existing launcher, lazy views, game guide, lobby picker, Bank, site guide, play controls, Game Night and stuck rooms suites, and `tv-all-modes.mjs` for `offer` at 1280×720 and 1920×1080 and the phone check.
