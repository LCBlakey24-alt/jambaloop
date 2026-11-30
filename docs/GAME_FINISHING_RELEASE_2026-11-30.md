# Finishing the games: audit, fixes and content depth (30 November 2026)

This batch starts from `main` at `c01093186e3d64cd104fc9256e714e168f9e78da` (PRs #195 and #196), whose baseline passed **1,030 / 1,030** tests. It audits all 30 registered room modes and standalone Marble Race, fixes confirmed defects, deepens the thinnest banks and polishes TV and phone screens. It adds no game tile, account, paid service, runtime AI or new hosting.

Each worker area has its own detailed record:

- **Game audits:** [Quiz and mechanics](GAME_AUDIT_2026-11-30_QUIZ_AND_MECHANICS.md) · [Party and social](GAME_AUDIT_2026-11-30_PARTY_AND_SOCIAL.md)
- **Answer clue:** [Numeric answer balance](NUMERIC_DISTRACTORS_2026-11-30.md)
- **Sourced facts:** [Thin cells A](FACTUAL_THIN_CELLS_2026-11-30_A.md) · [B](FACTUAL_THIN_CELLS_2026-11-30_B.md) · [C](FACTUAL_THIN_CELLS_2026-11-30_C.md) · [Rare Find Hard sets](RARE_FIND_HARD_2026-11-30.md)
- **Creative banks:** [After Hours prompts](AFTER_HOURS_DEPTH_2026-11-30.md) · [Fork in the Tracks cards](FORK_DEPTH_2026-11-30.md) · [Floor Time scenarios](FLOOR_TIME_DEPTH_2026-11-30.md)

## For players

- **Fairer games.**
  - Turn-based games no longer hand the first seats an extra turn.
  - Bank shuffles who goes first.
  - Way Off never knocks out someone it also calls a winner.
  - Fill the Blank never deals two players the same card.
  - Spot the Bluff never shows the bluffer the prompt before the unmasking.
  - A playing captain can no longer cut another team's turn or a clue short.
  - Number questions no longer give the answer away by sitting in the middle.
- **Fewer stalls and early endings.**
  - Rounds finish when the last player leaves.
  - Clue-givers and artists who step away keep their turn.
  - A phone that falls asleep no longer ends a Spot the Bluff or Sketch Sprint match.
- **Much more to play.**
  - Over 400 newly sourced estimate and ordering questions, so every topic now has at least five in every difficulty band.
  - 22 new Hard Rare Find sets.
  - 518 new After Hours prompts and cards.
  - 100 new Floor Time debates.
  - 214 new Fork in the Tracks cards.
- **Clearer screens.**
  - Results explain a tie decided by faster answers.
  - Team players see their team's result first.
  - Names and awards are no longer cut off.
  - Timers no longer cover buttons or words.
  - Next question always fits on a 720p TV.

## Confirmed defects fixed

Each fix has a regression test that failed before it and passes after.

| Game | Defect | Fix | Test |
|---|---|---|---|
| Grid Gambit | With 5, 7, 8, 10 or 11 players the first seats got an extra pick | Whole laps only; the last partial lap is left unplayed | `test/audit-turn-fairness.test.js` |
| Board Race | A turn limit that wasn't a whole lap gave the first pieces an extra roll | The limit rounds up to a whole lap at the start | same |
| Bank | The first player to join always took the first turn, including in rematches | Seats shuffled with the server's random source, like Relic Riot and Colour Circuit | `test/bank-room.test.js` (seat order pinned) |
| Catch Up | Final places and the leaderboard used individual points while stars followed the winning side | Places follow the side result | `test/audit-catch-up-ranks.test.js` |
| Way Off | With everyone equally far, the slowest player was eliminated while credited as a joint winner; in big rooms the quarter cut could eliminate a closest guess | Only guesses further than the closest can go; if all are level nobody goes, and the TV says so | `test/audit-way-off-ties.test.js` |
| Top Answers | The last player leaving after everyone else answered stalled the round | Presence completes the poll or prediction | `test/party-social-audit.test.js` |
| Sketch Sprint | With the timer off, the last guesser leaving held the round open; an away artist lost their turn | The round finishes on presence; artists keep their place | same |
| Fill the Blank | Hands were separate shuffles, so two players could hold and play the same card | One shuffled deck per round; redraws avoid cards others hold | same |
| Shade | An away clue-giver was dropped for good; with 9–20 players the same people gave clues every match | Away givers keep their place; a queue kept across matches puts those who missed out first | same |
| Spot the Bluff | Away bluffers were dropped and the queue reset each match; the vote waited for players with nothing to vote for, and a round with no replies stalled | Places kept and carried into rematches; only players with a legal choice are waited for | same |
| Spot the Bluff | Once the vote opened (without discussion), the server sent the secret prompt to the bluffer and the TV, so the bluffer could read it and argue their reply fitted (owner report) | Only voters keep the prompt until the unmasking | `test/spot-the-bluff.test.js` |
| Spot the Bluff, Sketch Sprint | Fewer than three phones connected as a round began ended the whole match, so a sleeping phone could end it | The first Next holds the game and says why; reconnecting carries on; a second press after three seconds ends it | `test/short-handed-hold.test.js` |
| Don't Look!, Sketch Sprint, Shade | A playing captain could end another team's turn, close a drawing just after their own correct guess, or close a clue early | Only the TV moves these steps on while it is connected; the captain covers if the TV goes away | `test/captain-controls.test.js` |
| Shared quiz bank, Grid Gambit | **Mathematical clue:** in numeric multiple choice the answer was one of the two middle values in 90.7% of questions (95.7% in Grid Gambit) | 141 reviewed wrong-answer sets; the answer's rank is now spread 56/58/57/55 (shared) and 23/24/24/23 (Grid Gambit) | `test/numeric-distractor-balance.test.js` |

### TV and phone fixes

Found by playing real question, reveal and results screens at 1280×720, 1920×1080 and 320×568 (`scripts/screen-phases-browser.mjs`), and by checking every game's phone at 320×568:

- **Knockout:** the timer sat on top of Pause. A stale rule placed it at 19% across; it is now centred between Pause and Reveal.
- **So Close / Way Off reveal:** with a two-line question (the longest in the bank is 115 characters), Next question fell below a 720p screen. It now ends at 711px of 720.
- **Floor Time on a 320px phone:** the timer covered "Prepare your case".
- **Game-night standings:** short names were cut to "A…". Award names and descriptions in the honours strip were cut too; it now shows the award and the winner.
- **Results:** a tie on points decided by faster correct answers is now explained.
- **Team games:** phones lead with the team's result ("#2 of 2 teams", "Won") rather than an individual "#1".

## Content: before and after

The counts come from `node scripts/content-inventory.mjs`, saved as [CONTENT_INVENTORY_2026-11-30.json](CONTENT_INVENTORY_2026-11-30.json). Different content units are reported separately and must not be added together.

| Bank (authored prompts or cards) | Before | After |
|---|---:|---:|
| Punchline Party, After Hours prompts | 180 | **292** |
| Fill the Blank, After Hours prompts | 170 | **279** |
| Fill the Blank, After Hours reply cards | 226 | **289** |
| Same Page, After Hours prompts | 160 | **266** |
| Spot the Bluff, After Hours prompts | 172 | **300** |
| Fork helpful cards, Family / After Hours | 141 / 124 | **191 / 190** |
| Fork nuisance cards, Family / After Hours | 129 / 124 | **161 / 157** |
| Floor Time scenarios, Family / After Hours | 100 / 62 | **158 / 104** |
| Floor Time matchups (pairings, not authored), Family / After Hours | 316 / 388 | 385 / 436 |

| Factual pool (selector-deduplicated) | Before | After |
|---|---:|---:|
| Ordinary estimates, easy/medium/hard | 146 (75/45/26) | **281 (110/86/85)** |
| Ordinary ordering, easy/medium/hard | 141 (82/37/22) | **284 (114/85/85)** |
| Ordinary shared trivia, all formats | 2,002 | **2,280** |
| So Close / Way Off usable estimates | 230 | **365** |
| Rare Find room sets, Hard | 5 | **27** |
| Thin category × format × band cells (1–3 entries) | 131 | **1** |

- **408 new sourced records:** 155 (A), 126 (B) and 127 (C), all estimates or orders.
  - Each carries source URLs, evidence, factual scope and a grade inside its band. Changeable facts name their year or edition.
  - Records checked only through an indexed copy of a blocked page say so. Facts that could not be verified were left out and are listed in the A/B/C records.
- **22 Hard Rare Find sets,** each a finite answer list with a source, aliases and near-miss rejections. The measured-panel edition is unchanged, and no frequencies were invented.
- **The remaining thin cell** is World News true/false hard, with 3 questions. It was outside this batch.
- **Numeric answers:** 141 wrong-answer sets were revised. Prompts, answers, levels and history ids are unchanged, and a hash test pins them.
- **Dates:** the per-edition labels in `public/content-updates.js` already read 30 November 2026. The whole-library `factsCheckedOn` stays 27 November 2026, because this is a bounded addition, not a full review of every older fact.

## Verification

The local results for the integrated branch are below. The pull request records CI, merge and Render evidence separately.

- **Unit and integration tests:** `npm test` on the integrated branch. Every worker branch also passed the full suite on its own, and the integrated runs grew from 1,068 tests to the final count.
- **Browser checks run locally**, all passing, against a local server unless noted:
  - **Screens and layout:**
    - `screen-phases` (Classic, Showdown, So Close, Way Off and Knockout question/reveal/results at three sizes);
    - `tv-all-modes --phones-only` (all 30 games at 390×844, 320×568 and 844×390);
    - `carousel-info`, `launcher`, `lobby-picker`, `tv-home-remote`, `fire-tv`, `phone-captain`.
  - **Games:** `bluff`, `bloodmoon`, `dont-look`, `sketch`, `shade`.
  - **Restart:** `room-restore` (starts its own server).

## Still needs real people or real devices

- **Group play:**
  - Bloodmoon balance and timings.
  - Large Don't Look! teams.
  - Catch Up with odd numbers (2 against 1).
  - Whether players notice Grid Gambit's unplayed partial lap.
  - Whether locking late after seeing guesses on the TV becomes a tactic in So Close and Way Off.
  - Bank match length.
  - The humour of the new After Hours prompts with an adult group.
- **Owner decisions** (not changed):
  - The bluffer and the Shade clue-giver can score more in big rooms (role value grows with players).
  - Fork has no player cap below 300, so its helpful cards cover 15 players before repeating.
- **Physical devices:**
  - Fire TV remote focus and Back on a real stick.
  - Marble Race over real Wi-Fi.
  - The new Way Off "nobody is out" line and short-handed notes on a real TV.
