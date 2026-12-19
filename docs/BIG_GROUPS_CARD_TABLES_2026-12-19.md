# Big groups at the card and table games (19 December 2026)

**Owner direction (19 December 2026):** "every game should allow a large amount of people." Tournament stays at
eight. This record covers the five games that had low caps in `public/game-config.js`: Colour Circuit (8),
Relic Riot (12), Bank (12), The Night Broker (12) and Tumble Tray (12). The aim was 30 players, and at least 20,
with everyone taking a real part.

**Status:** built and tested on branch `claude/big-groups-cards`. It has not been reviewed in a pull request,
merged or deployed, and no real group has played it.

## What changed, game by game

| Game | Before | Now | How a big group plays |
| --- | --- | --- | --- |
| Colour Circuit | 2–8 | **2–30** | Up to 8 play alone. From 9, crews share the 8 seats (30 players means 6 crews of 4 and 2 of 3). |
| Relic Riot | 2–12 | **2–30** | Up to 12 play alone. From 13, crews share the 12 seats (30 players means 6 crews of 3 and 6 of 2). |
| Bank | 2–12 | **2–30** | Up to 12 play alone. From 13, the room plays as **6 crews** (30 players means 6 crews of 5). |
| The Night Broker | 2–12 (the engine already took 30) | **2–30** | Teams from 9 (Everyone, the default). "Everyone takes a turn" switches to teams above 12. Teams now pass the lockers round. |
| Tumble Tray | 1–12 | **1–12 alone, up to 30 in Teams** | The Teams mode already existed. Individual play stays at 12, and the start screen points to Teams. |

## Crews (Colour Circuit, Relic Riot, Bank)

These three games are played one turn at a time, and each one's rules were balanced for a set number of seats.
The 8×7 deal fills Colour Circuit's deck. Relic Riot's storm, attack limits and balance tables cover 2–12. Bank's
length grows with every seat. Adding seats would break those numbers, or make the wait between turns very long.
Instead, a big group is dealt into **crews** (`table-crews.js`):

- **Dealing.** The room is shuffled and dealt round-robin into crews, so crew sizes differ by at most one. Crews
  are named Foxes, Owls, Otters, Hares, Badgers, Herons, Robins, Wrens, Stoats, Larks, Newts and Puffins. They
  have no colour names, because Colour Circuit's cards use colours. A fresh deal happens every game.
- **Rules.** The rules engine sees only seats (`crew-1`… with the crew's name). Nothing in the engines changed,
  so every card, the storm, every point and every balance table is exactly as before. **Bank's settled rules are
  untouched.** Each crew plays the existing rules as a single seat: one starter, one bank and one run.
- **Taking part.**
  - One member at a time is the **caller** and has the controls. The crew's other phones show the same hand and
    who is calling.
  - The call rotates per turn at Colour Circuit and Relic Riot, and **after every card decision** at Bank (keep,
    replace, higher or lower, bank). One Bank turn therefore passes along the crew.
  - At Relic Riot's pick, any crewmate may choose the crew's character.
  - If a caller's phone has been away past the 18-second reconnect grace, a connected crewmate takes the call
    instead.
  - A seat counts as present while any member is. The TV's "end this disconnected turn" therefore only appears
    when the whole crew is away.
- **Winning.** Places are the seat's places. Every member of a winning crew wins, and Game Night standings credit
  each person.
- **Privacy.**
  - A crew's hand reaches only that crew's phones. The TV and other crews never see it: the engine's public view
    is taken for the viewer's seat.
  - Bank's future deck stays on the server.
  - Crewmates who are not calling get no legal moves, no targets and no buttons. The server refuses their
    actions with 403 ("It is Ada's turn to play for your crew").
  - The whitelist public views are kept. Crew lists (IDs and names) are public, like the player list already
    was.
- **State and timers.** State is plain data in `room.tableCrews`, which is kept by the sealed room handover and
  cleared with the room's other per-game fields when settings change. No new timer was added, so `resumeTimers`
  and `TRANSIENT` need nothing new.
- **Retries.** A network retry from a former caller is still answered as a duplicate (204) after the call has
  moved on.
- **Computer players** at Bank and Colour Circuit act only when they hold their crew's call.

### Why Bank uses six crews, not twelve

Bank's length grows with every seat. A seeded simulation of the real engine (`scripts/bank-balance.mjs`, target
20, two Jokers, 400 games per size) gave these figures:

| Seats | Turns (median / 90th) | Minutes (median / 90th) | Wins by seat |
| ---: | --- | --- | --- |
| 2 | 49 / 120 | 19.8 / 47.6 | 52.1% / 47.9% (2,000 games) |
| 4 | 68 / 137 | 27.4 / 54.1 | within 3.0 points of even |
| **6** | **92 / 165** | **36.5 / 65.3** | **18.8, 17.5, 19.0, 15.5, 14.5, 14.8% (even is 16.7%; largest gap 2.3 points)** |
| 8 | 106 / 188 | 42.3 / 73.2 | within 3.3 points |
| 12 | 146 / 213 | 58.1 / 84.2 | within 3.3 points |

The minutes assume 5 seconds a choice plus 6 seconds between turns. With 400 games the sampling error is about 2
points, so the seat gaps are within noise.

Twelve crews of 2–3 would make a 30-person Bank about an hour long. Six crews of 5 keep it the length of a
six-player game, and every member still calls about one card decision in five during their crew's turns.

### Fairness and length at the maximum

- **Seats.** Crews are dealt at random, and the existing engines already randomise the first seat. A person's
  chance of winning is therefore their crew's seat chance, whatever the crew's size: every member of a winning
  crew wins. A smaller crew calls more often each; that affects how often you call, not your chance of winning.
- **Colour Circuit at 8 seats** (`node scripts/colour-circuit-balance.mjs 400`, re-run 19 December):
  - median 65 turns, 90th percentile 102;
  - the random starter won 14.0% (even is 12.5%);
  - wins by seat ranged from 10.5% to 15.5% (about ±1.7 points of sampling error at 400 games).
  - At about 12 seconds a turn for a crew talking it over, that is about 13 minutes median and 20 at the 90th
    percentile.
- **Relic Riot at 12 seats** (`node scripts/relic-riot-balance.mjs 0.25`, re-run 19 December):
  - free-for-all: median 18.0 and 90th percentile 20.0 minutes at 20 seconds a turn; seats within 1.6 points of
    even;
  - Heroes v Monsters 6 v 6: 15.7 and 17.3 minutes; first side +0.0 points.
  - A crew that confers for 25 seconds a turn makes that about 22 and 25 minutes (free-for-all).
- **Bank at 6 crews:** 36.5 minutes median and 65 at the 90th percentile at target 20 (see the table above).
  Targets of 30 and 40 are longer, as they already were.

## The Night Broker

The engine already accepted up to 30 players and had a Teams format (2–4 teams; "Everyone" became teams from 9).
The room cap of 12 was lifted to 30. Two changes were made so that a big room plays well:

1. **"Everyone takes a turn" becomes teams above 12 players** (`OFFER_EVERYONE_LIMIT`). Thirty separate 5-minute
   turns would last two and a half hours. The setup label says so.
2. **The team locker hand.** Before, any team member could pick, ask and open, so in a team of ten the fastest
   phone did everything.
   - Now one teammate at a time **has the lockers** (`teamHand`). They pick, ask and open. The lockers pass to the
     next teammate after every pick and every open, skipping members who are away.
   - The other teammates' phones say "Fitzgerald F. is choosing your locker. The lockers pass round your team
     after each pick or open. Your vote counts on every offer."
   - The TV's cue reads "Fitzgerald F. has the lockers".
   - **Every teammate still votes on every offer and on the final swap**, as before. Votes remain private: other
     phones and the TV see only a count; a voter sees only their own vote.
   - The holder is worked out from the turn's move count and who is present. It is plain data, with no new
     timer.

TV readability with 20–30 tipsters:

- More than 10 claims or Helper and Spoiler rows pack into two columns.
- The final table splits into two tables side by side above 12 rows, and three above 24.

All 30 names fit at 1280×720 and 1920×1080.

Fairness and length (`scripts/offer-big-balance.mjs`, real engine, 2,000 seeded games each, one scripted
strategy):

| Room | Minutes (median / 90th) | Best team result by turn position (even) | A player finishes first |
| --- | --- | --- | --- |
| 30 players, 3 teams, Full hall | 18.7 / 19.6 | 33.1 · 32.5 · 34.4% (33.3%) | 9.2% (teams of 10) |
| 29 players, 4 teams, Full hall | 25.2 / 26.1 | 22.9 · 25.1 · 24.4 · 27.6% (25%) | 5.2% (teams of 7 and teams of 8 alike) |
| 30 players, 3 teams, Quick hall | 13.2 / 13.2 | 31.9 · 34.3 · 33.8% (33.3%) | 9.2% |
| 13 players, 2 teams, Full hall | 12.6 / 13.0 | 53.7 · 46.3% (50%) | 25.2% (team of 6) and 26.3% (team of 7) |

Each turn's lockers are shuffled independently, so turn order cannot carry an advantage. The 13-player split is
3.7 points from even, about three standard errors; it is most likely the seeded generator, but it is recorded
honestly. Team size does not change a player's chance of finishing first.

## Tumble Tray

Teams (2–4) already existed: half a team right earns a counter, the whole team right earns two, and team members
take turns to drop. The game now takes **30 in Teams**. **Individual play stays at 12.**

- With 30 individual droppers, each question would mean up to 30 drops of up to 20 seconds each.
- `maximumPlayers('edge', 'individual')` is 12, and starting individual play with 13 or more is refused with
  "Tumble Tray supports up to 12 individual players. Choose Teams for a bigger group (up to 30)."
- Joining is allowed up to 30, so a host can switch to Teams.

The TV's team board already lists each team's members on one line, cut off with an ellipsis. Two-line lists were
tried and pushed the fourth team off a 720p screen, so they were left out. A 10-question game with 4 teams has
about as many drops as an individual game of 4 to 8 players, roughly the brief's 10–12 minutes.

## Text that changed

- **Lobby lines** (`public/game-views.js`):
  - Relic Riot: "2–30 players · crews above 12".
  - Colour Circuit: "2–30 players · crews share a hand above 8".
  - Bank: "2–30 players · up to 12 alone, then six crews…".
  - The Night Broker: "… · teams above 12".
  - Tumble Tray: "up to 12 players; Teams take up to 30".
- **Setup help** (`public/app.js`): the Bank, Night Broker, Relic Riot and Tumble Tray Teams notes, and the
  "Everyone takes a turn (teams above 12)" option.
- **Full rules** (`public/learning.js`): Relic Riot, Colour Circuit, The Night Broker, Bank and Tumble Tray.
- **Home launcher** (`public/home-launcher.js`): Relic Riot's step.
- **Pick screen:** the Relic Riot TV pick screen says "N of 12 crews have chosen" and how many players are in how
  many crews.
- `playerRange` now reads 2–30 for all four card tables and 1–30 for Tumble Tray, which feeds every tile count.
- README, `docs/BANK_CARD_GAME_DESIGN.md` and CLAUDE.md now note the Bank crews alongside the settled rules.

**Recorded audio was not changed.** The owner's 5 December 2026 Relic Riot re-recording (the introduction, the
guide and the Max and Poppy introduction) says "two to twelve players", and the captions must match the
recording. Those three spoken lines are left as recorded, and `test/home-text-audit.test.js` allows exactly that
one recorded exception (every written line must say 2–30). It is still true of the seats, but a re-record should
say "two to thirty". No credits were spent.

## Tests and checks

- **New `test/table-crews.test.js`** (11 tests):
  - limits and `playerRange`;
  - even, random dealing;
  - Bank at 13, 20 and 30 players, with 31 refused;
  - Bank call rotation, retries and refusals;
  - an away Bank caller skipped, and a passed whole-crew turn;
  - Bank view privacy and handover;
  - card-table seat counts;
  - Colour Circuit shared-hand privacy, caller-only play and rotation, and a full game to the finish with places
    shared by crews;
  - Relic Riot pick by any member, play by the caller, and a wholly away crew passed.
- **New `test/big-groups-http.test.js`** (5 tests, real server):
  - **Colour Circuit and Relic Riot:** 30 join and the 31st gets 409; crews agree between the TV and every phone;
    one hand per crew that no other crew sees; the TV has no hand; a crewmate's play is refused; callers rotate;
    no hand on the TV's live stream and no card ID in the server log.
  - **Bank:** six crews; the call moves on after a decision; a retry is answered as a duplicate; no deck in any
    view.
  - **The Night Broker:** 30 in teams; the lockers pass round at least four teammates in a round; vote counts
    only.
  - **Tumble Tray:** 30 in Teams start; a 13-player individual start is refused with the Teams pointer.
- **Updated tests:**
  - `bank-discovery`, `bank-http`, `card-table-http`, `card-table-room`, `the-offer-game` (hand rotation) and
    `computer-players-room` (the cap test now uses Turnbuckle Tussle);
  - `home-text-audit` now expects 2–30, plus the recorded-audio exception;
  - `marble-room` (the smaller-game Marble lobby now opens from Turnbuckle Tussle);
  - `stuck-rooms-remove` (the room fills to Colour Circuit's 30, and the deal checks crew members);
  - `phone-look-3` (the crew CSS sits before the phone-only third-batch block).
- **Browser** (`PORT=4123 node server.js`, Chromium):
  - existing scripts passed: `bank-browser`, `bank-presentation-browser`, `card-table-browser`, `the-offer-browser`,
    `relic-riot-fights-browser` and `over-the-edge-browser`;
  - `relic-riot-browser` fails at its first step (the two-player pick screen at 1280×720 is 18px too tall). It
    fails the same way on unchanged `origin/main` (e5d05b3), so it was there before this work.
- **New `scripts/big-groups-cards-browser.mjs`:** thirty players with long names in each game.
  - **TV** at 1280×720 and 1920×1080: no sideways scroll, nothing past the right edge, and the game fits the
    screen. Colour Circuit's seats name their members, every crew is shown, and the turn panel names the caller.
  - **Phones** at 320×568, the caller's and a crewmate's: the crewmate sees the shared hand and who is playing,
    and has no play button. At The Night Broker, the locker holder picks and a teammate sees who is choosing.
  - **The Night Broker on the TV:** 20 claims, 20 Helpers and Spoilers, and a 30-row final table.
  - **Tumble Tray Teams:** the TV and a phone.
  - Result: passed.
- **Full `npm test`** on this branch (19 December 2026): **2,265 tests, 2,265 passed, 0 failed**, about 11 minutes.

## Left open

- No real group has played crews, team locker passing or 30-player rooms. Pacing figures are simulation
  estimates.
- **Recorded audio:** the Relic Riot recording says "two to twelve players". Re-record when credits allow.
- **Relic Riot's 3D arena plates** show the crew name and character but not the members; the turn panel names the
  caller, and the static plates and phones list members. A members line on the 3D plates crowded the 12-plate
  arena at 720p.
- **Team limits:** The Night Broker and Tumble Tray teams stay at 2–4. Eight per team works at 30; more teams
  would need new team names and colours.
- **Bank length:** at six crews and target 20, Bank runs about 36 minutes median. Hosts wanting a shorter game
  should use Colour Circuit, or a later option could offer four crews (27 minutes median).
- **Pre-existing:** the `relic-riot-browser` two-player pick screen is 18px too tall at 1280×720 on `main`.
