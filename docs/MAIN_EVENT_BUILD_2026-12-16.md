# Turnbuckle Tussle Main Event: stage 1 build record (16 December 2026)

**Status: a rules engine, a roster, a balance simulation and tests, on the branch `claude/main-event-engine` only.**
It is not registered as a game, not wired into any room, has no TV or phone screens and has never been played by
people. It is not shipped, live or playable. Nothing in `released-games.js`, `public/game-config.js`, `server.js`,
any room adapter or any view changed. Classic Turnbuckle Tussle (`slamdeck`) is untouched.

Design sources: the Version 2 part of `docs/BRIEF_TURNBUCKLE_MAIN_EVENT_2026-12-13.md` (on the branch
`claude/turnbuckle-main-event`) and the last section of [the owner direction record](OWNER_DIRECTION_2026-12-16.md),
"Go with what you think is best", whose choices settle the brief's open decisions. Where they disagree, the owner
direction record wins.

## What stage 1 contains

| Part | File |
| --- | --- |
| 32 wrestlers, six named moves each, damage formula, house unlock track and the house checks | `main-event-roster.js` |
| Pure, seeded rules engine with whitelisted views | `main-event-game.js` |
| Seeded balance simulation | `scripts/main-event-sim.mjs` |
| Tests: rules, every edge, exactly-once, views and pack privacy, plain data, determinism | `test/main-event-game.test.js` (18 tests) |
| Tests: roster, names, pending wrestlers, unlocks, tuned numbers, a small seeded balance check | `test/main-event-roster.test.js` (7 tests) |

### What it does not contain

- No room adapter, no turn timer, no handover wiring, no HTTP routes, no SSE events.
- No TV or phone screens, no 3D ring, no announcer, no ring bell, no animation.
- No house collection storage. The engine takes "what this house has unlocked" as an input (checked) and reports
  "what this match unlocks" as an output; storing it in the TV's local storage is stage 2.
- No computer players (the simulation's strategies are a starting point for them).
- No late joiners. A player who arrives after setup is not added; stage 2 decides whether the adapter rebuilds the
  match before the opening bell or makes them watch.
- No bell-question variant (the host option to set the order with a trivia question). It is off by default in the
  owner direction record and was left for stage 2.
- No alternative special moves (the unlock track names them at 10 matches; no moves are written for them yet).

## Rules as built

- **Setup.** 2 to 8 players. Free-for-all for any count; Tag Team for 4 to 8 (2 v 2, 3 v 2, 3 v 3, 4 v 3, 4 v 4,
  and three or four pairs as an option for 6 or 8). Teams are dealt from the seed unless the adapter passes them.
- **Selection.** Pick (default): a seeded seat order, one wrestler each, no duplicates, a timeout picks a random free
  wrestler, always the standard card (a rare trophy plays as standard in Pick). Pack wheel (host option): the server
  deals every pack before anyone spins, without replacement, rarity rolled at 80 / 17 / 3, wrappers cosmetic and
  independent of rarity, and which pack each seat opens is fixed too, so the spin is theatre. The host's timeout
  is "Spin for them" and opens the same stored pack. Open all together is available for 6 or more players.
- **Roll-off.** Every player rolls 1 to 100 from the seed. Ties roll again between the tied players only (nested if
  they tie again). Highest goes first; the order is fixed for the match; knocked-out wrestlers are skipped.
- **A turn.** The active player chooses a target and one of six moves. Damage is the number printed for that
  wrestler. Momentum (0 to 5): +1 for landing a basic or special, +1 for being hit. Signature costs 3. Finisher
  needs 5 and a target at 35 hit points or less, spends all 5 and never does less than 35, so it always knocks out.
  Grapple specials need the target at 85% of their starting hit points or less. An Aerial special cannot follow the
  same wrestler's Aerial special on their previous turn.
- **Defender reaction** (host setting, off by default). The attack is announced without its move. The target may
  Brace (25% less, rounded) or Counter by naming a class (right: reversed, no damage, attacker loses 5; wrong: 25%
  more). A Signature can be braced but a Counter against it does nothing. A Finisher ignores both. No answer, or the
  timeout, is no reaction.
- **Tag Team.** One legal wrestler per team. Teams act in turn, ordered by each team's best roll; inside a team the
  best roll starts. A tag uses the turn and gives the incoming partner +1 momentum. Apron partners recover 3 hit
  points at the start of each of their team's turns, never above their start. A knocked-out legal wrestler is out
  and the next partner climbs in; a team with nobody left loses.
- **Final Bell** after the lap limit. A lap is one turn for each wrestler still standing (Free-for-all) or one turn
  for each team (Tag Team). Most hit points wins, then most damage dealt; still level is a draw with a shared first
  place. In Tag Team the team score is the share of its starting total still standing.
- **Autopilot** (the timeout for a turn): the wrestler's strongest basic, at the rival who last hit them if they are
  still a legal target, otherwise a rival drawn from the match's seed.
- **Withdraw** (host): from the roll-off or between turns. A withdrawn wrestler takes no placing. Withdrawing the
  active wrestler ends that turn; a legal wrestler in Tag Team is replaced by the next partner.
- **Exactly once.** Every command carries `gameId`, `turnId` (the step it answers) and `actionId`. A repeated
  action id returns the earlier outcome without changing anything; a reused action id with a different request, or
  any command for an earlier step (including an old timer), is refused without changing anything. The input state is
  never mutated.
- **Views.** `publicView(state)` is a whitelist for the TV and every phone; `publicView(state, playerId)` adds that
  player's own actions (targets, the six moves for each target with damage and the reason a move is greyed, tag
  partners, Brace or Counter). The seed state, receipts, the pending move and unopened packs are never included. An
  unopened pack shows only its slot and wrapper, even to the player it is for. During a Defender reaction only the
  attacker's phone sees the pending move.
- **Events.** Each resolved step stores `lastTurn = {turnNumber, events}` (and a short `log` of recent turns):
  `attack` (attacker, target, move id and name, tier, class, animation, damage, result, reaction, autopilot, hit
  points and momentum after), `knockout` (with `finisher` and the move name), `tag`, `climb-in`, `team-out`,
  `apron-recovery`, `next-turn`, `final-bell`, `winner`, `withdrawn`, `picked`, `pack-opened`, `rolloff`,
  `opening-bell` and `incoming`. All plain data, for the stage 2 animation and announcer.
- **Unlocks.** `sanitiseHouse` keeps only known ids, never more than the track allows for the match count, always the
  new-house set, and rares only for wrestlers the house is entitled to. A finished match reports `unlocks`: the next
  step of the track, any new cosmetic extras, and any rare cards opened in that match as trophies. Unlocks never
  change numbers.
- **Pending wrestlers.** The 12 Contenders carry `clearance: 'pending'`. `offeredWrestlers` leaves them out of Pick
  and the Pack wheel unless a test or the simulation passes `includePending`. A brand-new house therefore offers its
  8 Showstoppers, which still seats 8 players with no duplicates. The Pack wheel is capped at the number of offered
  wrestlers (8 for a new house, rather than players + 2).

## Final numbers

Every number lives in `RULES` and `TIMING` (`main-event-game.js`) or `POWER`, `BASICS` and the damage formula
(`main-event-roster.js`). The tests pin them.

### Hit points

| Players | Free-for-all, standard card | Brief's first number |
| --- | --- | --- |
| 2 | 100 | 100 |
| 3 | 150 | 100 |
| 4 | 200 | 80 |
| 5 | 170 | 80 |
| 6 | 130 | 60 |
| 7 | 120 | 60 |
| 8 | 110 | 60 |

| Tag Team | Each wrestler on the larger team | Smaller team (same total, rounded to 5) |
| --- | --- | --- |
| 2 v 2 | 100 | |
| 3 v 2, 3 v 3 | 70 | 105 for 3 v 2 |
| 4 v 3, 4 v 4 | 50 | 65 for 4 v 3 |
| Three pairs | 100 | |
| Four pairs | 80 | |

Foil +5 and Prism +10 on top, unchanged at every size (odds 80 / 17 / 3).

### Moves, momentum and the rest

| Number | Value | Changed? |
| --- | --- | --- |
| Basic power | 9 to 11 by move (Punch 9; Forearm Smash, Big Boot, Knife-edge Chop 10; Clothesline, Running Lariat, Dropkick, Shoulder Block 11) | No |
| Special power | Strike 13, Grapple 16, Aerial 20 | No |
| Signature power, cost | 24, 3 momentum | No |
| Finisher power, floor, condition | 35, never below 35, full momentum and target at 35 or less | No |
| Damage | power + (class stat − 60) ÷ 10, rounded half up (Strike: Power, Grapple: Stamina, Aerial: Agility) | No |
| Damage on the current roster | basics 6–15, specials 13–24, Signatures 21–28, Finishers 35–39 | — |
| Momentum | 0 to 5; +1 landing a basic or special; +1 being hit | No |
| Grapple special condition | target at 85% of their starting hit points or less | Yes (was 85 hit points) |
| Aerial special condition | not two turns running | No |
| Brace / wrong Counter / reversal | 25% less / 25% more / attacker loses 5 | No |
| Apron recovery, tag momentum | 3 a turn, +1 | No |
| Final Bell | after 16 laps | Yes (was 12) |
| Head start | 2 players: the second wrestler starts with 4 momentum. Tag Team with two teams: the second team's first legal wrestler starts with 2 | New |
| Timers (seconds) | standard: pick 20, spin 15, roll-off 6, turn 15, reaction 4. Relaxed: 30, 20, 6, 25, 6 | Turn and pick as the brief; the rest are first numbers for stage 2 |

## Simulation results

`node scripts/main-event-sim.mjs --matches 2000 --reaction` (seed 20261216, 2000 matches a row for each
yardstick, about 7 minutes). Every wrestler is unlocked and pending Contenders are included, so all 32 are measured.
Win rates are relative to an even share: 1.00 is exactly average, 1.20 means 20% more wins than an even share.
Minutes assume 15 seconds a turn, the turn timer's maximum, as asked; real turns with animation will differ.

Two yardsticks for "equal skill":

- **Mixed**: each seat plays one of four strategies drawn at random (random legal; greedy: knock out if possible,
  else most damage at the lowest bar; saver: greedy but a Signature only when it knocks out; avenger: greedy but hits
  back at whoever last hit them). Every seat has the same expected skill, and choices vary as people's do. This is
  the yardstick the numbers were tuned against.
- **Greedy**: every seat plays greedy. Identical, nearly deterministic play turns each match-up into a fixed race, so
  it exaggerates the turn order and single match-ups (two-player greedy is close to "who moves first in this
  pairing"). Reported as a stress test.

| Row | Turns mean (p10–p90) | Minutes mean (p10–p90) | Finisher ends | Final Bell | Turn order, mixed (first … last) | Turn order, greedy | Wrestler spread, mixed (best … worst) | Wrestler spread, greedy |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Free-for-all, 2 players | 8.9 (8–10) | 2.2 (2.0–2.5) | 24.0% | 0.0% | 1.11 / 0.89 | 0.76 / 1.24 | granite-gran 1.40 … sir-scone 0.68 | ika-fale 1.53 … masked-librarian 0.26 |
| Free-for-all, 3 players | 19.6 (17–23) | 4.9 (4.3–5.8) | 21.6% | 0.0% | 1.34 / 0.82 / 0.84 | 1.44 / 0.77 / 0.78 | ika-fale 1.23 … jetpack-juno 0.80 | kettlebell-kai 1.18 … moonbeam-mabel 0.78 |
| Free-for-all, 4 players | 36.8 (33–41) | 9.2 (8.3–10.3) | 23.1% | 1.1% | 1.27 / 0.92 / 0.93 / 0.88 | 1.30 / 0.84 / 0.92 / 0.94 | neon-nightjar 1.17 … sir-scone 0.71 | hailstorm-hattie 1.21 … callum-reid 0.69 |
| Free-for-all, 5 players | 40.3 (37–44) | 10.1 (9.3–11.0) | 21.1% | 0.1% | 1.05 / 0.91 / 1.04 / 1.03 / 0.98 | 1.29 / 0.92 / 0.90 / 1.03 / 0.86 | tomasz-nowak 1.22 … sir-scone 0.74 | iron-pudding 1.21 … glitter-goliath 0.75 |
| Free-for-all, 6 players | 38.4 (35–42) | 9.6 (8.8–10.5) | 21.8% | 0.0% | 1.18 / 0.98 / 0.87 / 0.95 / 1.00 / 1.03 | 1.12 / 0.99 / 0.97 / 0.95 / 1.06 / 0.92 | professor-pretzel 1.44 … kettlebell-kai 0.78 | dayo-adeyemi 1.21 … mateo-rios 0.79 |
| Free-for-all, 7 players | 42.2 (39–46) | 10.6 (9.8–11.5) | 22.8% | 0.0% | 1.15 / 0.93 / 0.91 / 1.08 / 1.01 / 1.02 / 0.90 | 1.22 / 0.88 / 0.93 / 0.97 / 0.97 / 1.06 / 0.96 | ika-fale 1.37 … turbo-tortoise 0.70 | ika-fale 1.26 … hailstorm-hattie 0.82 |
| Free-for-all, 8 players | 45.1 (42–48) | 11.3 (10.5–12.0) | 21.8% | 0.0% | 1.06 / 0.95 / 1.02 / 0.96 / 1.00 / 0.98 / 1.02 / 1.01 | 1.19 / 1.05 / 0.94 / 0.79 / 0.94 / 0.92 / 1.10 / 1.06 | iron-pudding 1.24 … banjo-bouncer 0.72 | professor-pretzel 1.32 … priya-shah 0.70 |
| Tag Team 2 v 2 | 22.7 (21–25) | 5.7 (5.3–6.3) | 19.7% | 0.3% | 1.03 / 0.97 | 0.48 / 1.51 | turbo-tortoise 1.13 … professor-pretzel 0.86 | masked-librarian 1.28 … duchess-drizzle 0.67 |
| Tag Team 3 v 2 | 24.8 (22–28) | 6.2 (5.5–7.0) | 17.0% | 0.7% | 1.02 / 0.97 | 1.28 / 0.72 | ika-fale 1.12 … sir-scone 0.84 | hailstorm-hattie 1.31 … sir-scone 0.57 |
| ↳ by team size, mixed | team of 2 1.08, team of 3 0.92 | | | | | | | |
| Tag Team 3 v 3 | 26.1 (23–30) | 6.5 (5.8–7.5) | 16.3% | 1.8% | 1.00 / 1.00 | 0.54 / 1.46 | priya-shah 1.20 … neon-nightjar 0.84 | mateo-rios 1.32 … duchess-drizzle 0.65 |
| Tag Team 4 v 3 | 26.4 (23–30) | 6.6 (5.8–7.5) | 10.1% | 3.2% | 1.11 / 0.89 | 1.03 / 0.97 | rosa-valdera 1.16 … sir-scone 0.90 | marmalade-max 1.25 … thunderwool 0.85 |
| ↳ by team size, mixed | team of 4 1.08, team of 3 0.92 | | | | | | | |
| Tag Team 4 v 4 | 27.0 (23–32) | 6.8 (5.8–8.0) | 7.9% | 8.0% | 0.98 / 1.02 | 1.02 / 0.98 | rosa-valdera 1.12 … duchess-drizzle 0.87 | rosa-valdera 1.31 … bernie-marsh 0.77 |
| Tag Team, three pairs | 32.5 (28–37) | 8.1 (7.0–9.3) | 18.9% | 1.5% | 1.13 / 0.89 / 0.99 | 1.19 / 0.94 / 0.88 | priya-shah 1.16 … pixel-pirate 0.86 | duchess-drizzle 1.12 … rosa-valdera 0.88 |
| Tag Team, four pairs | 35.8 (32–40) | 9.0 (8.0–10.0) | 18.9% | 0.4% | 1.18 / 0.96 / 0.91 / 0.95 | 1.29 / 1.06 / 0.82 / 0.83 | priya-shah 1.26 … neon-nightjar 0.84 | priya-shah 1.12 … dayo-adeyemi 0.80 |
| Free-for-all, 4 players, Defender reaction on | 42.4 (38–47) | 10.6 (9.5–11.8) | 18.6% | 19.4% | 1.25 / 0.93 / 0.87 / 0.95 | 1.24 / 0.95 / 0.88 / 0.92 | moonbeam-mabel 1.19 … thunderwool 0.68 | hana-mori 1.28 … pixel-pirate 0.71 |

Win rate relative to an even share (1.00 = average), Free-for-all 4 players, 2000 matches each:

| Wrestler | Mixed | Greedy |
| --- | --- | --- |
| neon-nightjar | 1.17 | 0.82 |
| masked-librarian | 1.16 | 1.12 |
| jetpack-juno | 1.15 | 0.73 |
| tomasz-nowak | 1.15 | 1.07 |
| samir-haddad | 1.12 | 0.98 |
| bernie-marsh | 1.12 | 1.02 |
| mateo-rios | 1.11 | 1.11 |
| glitter-goliath | 1.10 | 1.04 |
| dot-dynamo | 1.09 | 0.91 |
| pixel-pirate | 1.09 | 1.01 |
| jada-brooks | 1.08 | 1.08 |
| hailstorm-hattie | 1.07 | 1.21 |
| granite-gran | 1.07 | 1.10 |
| thunderwool | 1.06 | 1.06 |
| callum-reid | 1.03 | 0.69 |
| polite-yeti | 1.02 | 0.85 |
| duchess-drizzle | 1.01 | 0.91 |
| ika-fale | 1.00 | 1.17 |
| iron-pudding | 0.99 | 0.84 |
| dayo-adeyemi | 0.99 | 0.95 |
| moonbeam-mabel | 0.97 | 1.10 |
| grace-lind | 0.96 | 0.91 |
| hana-mori | 0.95 | 0.99 |
| captain-compost | 0.89 | 1.00 |
| professor-pretzel | 0.88 | 1.09 |
| turbo-tortoise | 0.86 | 1.15 |
| banjo-bouncer | 0.85 | 1.04 |
| rosa-valdera | 0.85 | 1.00 |
| marmalade-max | 0.85 | 0.89 |
| priya-shah | 0.82 | 0.98 |
| kettlebell-kai | 0.80 | 0.98 |
| sir-scone | 0.71 | 1.14 |

Rarity, Pack wheel, 4 players, 4000 matches each:

| Rarity | Plays (mixed) | Mixed | Greedy |
| --- | --- | --- | --- |
| prism | 465 | 1.11 | 0.96 |
| foil | 2790 | 1.00 | 1.07 |
| standard | 12745 | 1.00 | 0.99 |

Strategy, mixed tables: Free-for-all 4 players (2000 matches) and Tag Team 2 v 2 (2000):

| Strategy | Free-for-all | Tag Team |
| --- | --- | --- |
| random | 1.17 | 0.53 |
| avenger | 1.13 | 1.25 |
| greedy | 0.90 | 1.25 |
| saver | 0.80 | 0.95 |

## Every number or name changed from the brief, and why

1. **Starting hit points for 3 to 8 players** (brief: 100 / 80 / 60 by size; now 150, 200, 170, 130, 120, 110).
   With the brief's 80 a 4-player Free-for-all lasted about 15 turns (3.7 minutes at 15 seconds a turn); the target
   was 8 to 14 minutes. 200 gives 36.8 turns (9.2 minutes) with mixed play. This **reverses the brief's direction**
   for 3 to 5 players (more hit points than 2 players), because more wrestlers share each knock-out. 6 to 8 players
   were set so matches stay near 10 to 11 minutes with the Final Bell rare. 2 players keep the brief's 100.
2. **Tag Team hit points** (brief: 100 each on the larger team). At 100 each, 3 v 3 and larger always reached the
   Final Bell. Now 100 (2 v 2), 70 (teams of 3), 50 (teams of 4), and 100 / 80 for three / four pairs. The
   equal-total rule for odd sizes is kept. 4 v 3 was very sensitive: at 45 or 55 the smaller team won about two
   matches in three; 50 brings it to 54 / 46 (team of 4 / team of 3).
3. **Final Bell after 16 laps** (brief: 12). A lap shrinks as wrestlers go out, so the last two standing play only two
   turns a lap. With the new hit points, 12 laps rang the bell in about half of all 4-player matches; at 16 it rings
   in about 1%.
4. **Grapple condition as a share** (brief: target at 85 hit points or less). Identical at 100 hit points; with 150
   or 200, an absolute 85 kept Grapple specials locked out for most of a match.
5. **Head-start momentum** (new; not in the brief). In a 2-player match the second wrestler starts with 4 momentum,
   which took the first mover's edge in mixed play from 1.32 to 1.11 (66% to 55.5% of wins). In 2 v 2 Tag Team the
   second team's first wrestler starts with 2: 1.28 down to 1.03. For 3 or more Free-for-all players and for pairs,
   head starts of 1 to 5 momentum, extra momentum for being hit, and up to 20 extra hit points for later places all
   failed to remove the first mover's edge, so none was added.
6. **Turbo Tortoise's Finisher**: "Shell Shock" is now **Tortoise Topple**. It is very close to a real wrestler's
   finishing move name.
7. **Bernie Marsh's special**: "Old School Suplex" is now **Vintage Suplex**. "Old School" is the well-known name of a
   real wrestler's signature move.
8. **Pack wheel size** is capped at the number of wrestlers the house can offer. A new house offers 8 while the
   Contenders are pending, so 6 to 8 players see a wheel of 8, not players + 2.

Everything else (move powers, damage formula, momentum, Signature and Finisher rules, rarity edge and odds,
reactions, tags, apron recovery, timers) is the brief's first number, unchanged.

## Findings that tuning did not fix

- **Going first in a Free-for-all of 3 or 4.** Mixed play: first place wins 1.34× an even share with 3 players
  (about 45% against 33%) and 1.27× with 4 (about 32% against 25%); 5 to 8 players are 1.05 to 1.18. The cause is
  pile-on targeting: the first attacker makes someone else the weakest, and everyone who aims at the lowest bar then
  finishes that wrestler, so the first attacker is the last to be targeted. Momentum head starts, more momentum for
  being hit and extra hit points for later places did not change it. This is the main balance question for the
  owner and a real group. Options for later, none built: a "snake" order that reverses each lap; the first lap with
  basics only; or the bell-question order variant.
- **Two-player greedy mirrors** are decided by tempo in each pairing (wrestler spread 0.26 to 1.53 and order
  0.76 / 1.24 in the greedy column); with varied play the spread is 0.68 to 1.40.
- **Ganging up on the weakest does not pay** in Free-for-all: random play won 1.17× and greedy 0.90× in mixed
  4-player tables, because hitting the weakest helps the wrestlers nobody is hitting. In Tag Team the greedy and
  avenger players win and random play loses, as expected.
- **Defender reaction** lengthens a 4-player match from 36.8 to 42.4 turns and rings the Final Bell in 19% of them.
  It is off by default; if a host turns it on, the lap limit may need raising for that setting.
- **Rare cards** in mixed play: Prism 1.11 (only 465 plays, so about ±0.08), Foil 1.00, standard 1.00. A small edge
  that does not decide matches, as the owner asked.
- **Wrestler spread** stays inside 1.5× the average everywhere except the two-player greedy stress test (Ika Fale
  1.53). Sir Scone is the weakest in mixed 4-player play (0.71) and Professor Pretzel the strongest in 6-player (1.44);
  no wrestler was retuned, because the brief's card numbers and the greedy column disagree about who is weak.

## Unclear points and how they were settled

- **The Counter needs a hidden move.** If the TV showed the move before the reaction, Counter would always be right.
  The pending move is shown only to the attacker until it lands; the TV and the target see "X is coming for Y". The
  reaction window opens for every attack (Finishers and autopilot included) so its absence never gives the move away.
- **A Counter against a Signature** does nothing (not treated as a wrong guess). Brace and Counter against a
  Finisher do nothing.
- **Reversal momentum:** no momentum changes on a reversal. The 5 hit points can knock the attacker out; the
  defender is credited.
- **"Not two turns running"** applies to Aerial specials only, and only to the same wrestler's previous turn; a tag
  or any other move resets it.
- **Laps:** one turn per standing wrestler in Free-for-all, one turn per team in Tag Team.
- **Draws:** the brief does not say. Final Bell ties break on damage dealt, then share first place.
- **Tag Team final score:** share of the team's starting total still standing (rare bonuses make totals differ
  slightly), then damage dealt.
- **Team order with three or four teams:** by each team's best roll.
- **Withdraw** is a host command from the roll-off on; during selection the timeout covers an absent player.
- **The house check** keeps the new-house set even if a TV sends less, and drops anything the match count does not
  entitle; a rare trophy counts only for a wrestler the house is entitled to.

## What stage 2 needs

- A room adapter (in the `slam-room.js` and `bank-room.js` pattern) that authenticates actors, creates the match
  with a secret seed from `node:crypto`, keeps `room.mainEvent` as plain data, and arms one timer per step from
  `stepTimer(state)`, calling `act(state, {role:'host'}, {type:'timeout', turnId})` when it fires. The timer must be
  listed in `TRANSIENT` in `room-handover.js` and re-armed in `resumeTimers` in `server.js` after a sealed handover.
- Main Event as a format inside Turnbuckle Tussle's lobby (no new tile), with the host settings: mode, Pick or Pack
  wheel, Open all together, Defender reaction, pace, team format.
- TV and phone screens (one action per screen, 320 px), the 3D ring with the flat fallback and reduced motion, driven
  only by `lastTurn.events`.
- The announcer (device voice, captions, opt-in) and the code-made ring bell.
- The house collection in the TV's local storage (`jambaloop.mainEvent.collection`), sent to the server, checked with
  `sanitiseHouse`, and replaced by `unlocks.house` after a match.
- Computer players (the simulation's strategies are a starting point).
- Late joiners, the bell-question order variant and alternative special moves, if wanted.
- A name check written up for the 12 Contenders and all new move names before any of them is shown.

## Not checked

- Any real group. Every balance figure is a simulation with simple strategies.
- The first-mover edge for 3 and 4 players with real people.
- How long a real turn takes with animation; the minutes above assume 15 seconds a turn.
- Name clearance for the 12 Contenders, their ring names and every special, Signature and Finisher name (only the two
  changes above were made from general knowledge; no register search was done).
- The stage 2 room wiring, handover, screens, 3D, sound and Fire TV performance: none exist yet.
- Amazon's simulated-gambling wording for the Pack wheel.
