# Relic Riot — original rules and engineering notes

> **Superseded on 5 December 2026** by [the current rules, version `original-2026-12-05`](RELIC_RIOT_RULES_2026-12-05.md): twelve characters in two factions, a pick phase and 2–12 players. This page is kept as the history of the first four-hero version.

**Rules version:** `original-2026-11-30` · **Players:** 2–4 · **Status:** first playable implementation, awaiting human family playtests.

Relic Riot is a light, original fantasy card battle for Jambaloop. The shared TV shows the arena, heroes, health, shield, card counts and played effects. Each player’s phone holds their private hand. There are no quiz questions and no requirement to know a fantasy setting.

## The aim

Be the last hero standing. Everyone begins with **12 health** and three cards. The server randomly chooses the turn order and gives each player a different hero. It shuffles each hero’s own 24-card deck independently. The starting player draws their normal turn card immediately, so their opening hand has four cards. In a two-player duel, the second seat begins with **one visible shield** as a small initiative buffer. All other seats start with no shield.

The four heroes have the same common cards, with four copies of an individual trick:

| Hero | Personality | Hero trick |
| --- | --- | --- |
| **Luma Reed**, Lantern Scout | A bog explorer with an unusually lively lantern | **Lantern Lunge:** deal 4 damage to one rival. |
| **Bramble-8**, Brass Gardener | A friendly garden automaton | **Hedge Hammer:** deal 3 damage to one rival; if you have no shield, gain 1. |
| **Nimbus Nell**, Cloud Shepherd | A wanderer who tends the drifting clouds | **Cloud Cushion:** deal 3 damage to one rival and recover 1 health. |
| **Mox Cap**, Mushroom Courier | A forest courier who always has another parcel | **Parcel Pounce:** deal 1 damage to one rival, draw 2 cards, then Chain. |

The names, descriptions, deck, interface and text are original Jambaloop work. The existing roadmap identifies the requested commercial inspiration; these rules are independently written and do not import a commercial deck or characters.

## Your turn

1. Draw one card automatically. A hand holds at most **seven cards**; if it is already full, the draw is skipped.
2. Choose a card on your phone and read its effect. If it attacks, choose one rival who is still in the game. You cannot attack yourself.
3. Play the card. The server applies its whole effect. An ordinary card finishes your turn.
4. A **Chain** card lets you play another card. You may instead choose **End chain**, but you must play at least one card on your turn. No turn can contain more than **three played cards**, even if the third card has Chain.

The phone shows all of your cards while you wait, but only the active player can act. There are no reaction races, hidden timing bonuses or response windows that favour a faster phone.

## The deck

Each hero owns this complete 24-card deck:

| Copies | Card | Effect |
| ---: | --- | --- |
| 7 | Relic Rattle | Deal 3 damage to one rival. |
| 3 | Pocket Ward | Gain 2 shield. |
| 3 | Campfire Snack | Recover 2 health. |
| 3 | Bright Idea | Draw 1 card, then Chain. |
| 4 | Quick Jab | Deal 1 damage to one rival, then Chain. |
| 4 | Hero trick | Use the hero’s individual effect in the table above. |

Draw effects also respect the seven-card limit. Playing a card makes room before its draw effect is resolved. If the draw pile runs out, shuffle that hero’s discarded cards into a new draw pile. Cards in the hand stay in the hand. The card being resolved enters the discard pile after its effect, so it cannot draw itself back immediately.

## Damage, shield and recovery

- Shield blocks incoming attack damage first and is spent one point per damage blocked. Any remaining damage reduces health.
- A hero may hold at most **five shield**. Shield persists until an attack uses it; it does not expire at the next turn.
- Health cannot rise above **12**. Unused healing or shield above the cap is lost. A full-health or full-shield hero may still play those cards, but gains nothing beyond the cap.
- Hero tricks resolve both their attack and their self-benefit as one action. A target reaching zero health does not cancel the attacker’s shield, healing or draw. If the match continues, Mox may continue a Chain within the three-card limit. Bramble’s trick restores one shield only when there is none; it does not build an untouched shield stack by repeatedly attacking.
- At zero health, a hero is knocked out immediately. Their future turns are skipped. Their remaining cards stay private.

### The opening lap

During the first lap around the original table, each player can lose at most **two health to attacks from one opponent’s turn**, including a whole Chain. Shield still blocks first. The limit is tracked separately for each target, so splitting a Chain between different rivals is possible.

This is an explicit opening rule, not an invisible adjustment: with four players, a hero can lose at most `3 × 2 = 6` health before taking their first turn. Starting from 12 health therefore guarantees that every player gets to act before an attack can knock them out. The cap ends when the next lap begins.

## The gathering storm

Starting at the beginning of **lap 9**, before the next player draws, every remaining hero takes storm damage simultaneously. The storm deals **1** damage on lap 9, **2** on lap 10, **3** on lap 11, and one more each subsequent lap. Shield cannot block a storm.

The TV shows when the storm starts and its current strength. It prevents an endless defensive match or a table of repeatedly passed disconnected turns. Because health is capped at 12, a lap-20 storm deals 12 damage and ends the game at the latest. Card effects never create extra turns or restart the lap counter.

A lap follows the original seat order. Knocked-out seats are skipped; passing their position still counts towards crossing the table’s starting point. Every hero still playing takes the same storm damage at the same instant.

## Winning and ties

- If one hero remains after a card or storm, that hero wins.
- If the storm knocks out all remaining heroes together, those last heroes **share first place**. There is no arbitrary name, seat or ID tiebreak.
- Earlier knockouts rank below surviving heroes. Heroes knocked out by the same storm share the same place. The next place uses competition ranking: for example `1, 2, 3, 3` or `1, 1, 3, 4`.
- There is one match result per launch. A rematch creates new shuffles, a new random order and new hero assignments.

## Reconnecting and disconnected turns

A reconnecting player keeps their exact hero, health and hand. The game does not secretly select targets or play cards for them. After the room’s existing reconnect grace, the authenticated TV host can explicitly pass the active disconnected player’s turn. Passing forfeits any remaining Chain, retains that player’s current hand and resources, and advances the normal lap/storm clock. A connected player, another player or an unconfirmed client request cannot invoke this recovery action.

## Interface contract

| Surface | Public or private information | Available action |
| --- | --- | --- |
| TV | All heroes, health, shield, hand counts, active seat, public card effects, storm and results | Start/rematch; explicitly confirm a disconnected turn pass when permitted |
| Active phone | Public arena plus its own labelled card faces and legal rivals | Select a card, select a rival when needed, play; optionally end a Chain |
| Other player’s phone | Public arena plus that player’s own hand | Read cards while waiting |
| Spectator | Public arena only | Watch the match |

The authoritative `publicView()` projection includes original hero metadata, `hand` for the requesting player only, `legalCardIds`, `targetIds`, `canEnd`, `playsRemaining`, `cardsPlayed`, `round`, `stormStartsRound`, `stormDamage`, `nextStormDamage`, a small public event log, `winnerIds` and final `results` with `rank`.

The engine’s draw piles, opponents’ hands, action receipts and future card identities must never enter HTML, client JSON, event-stream messages or analytics. Sealed room recovery may retain the private engine state under the existing encrypted recovery mechanism; it must still project each viewer’s permitted state after recovery.

## Mathematical safeguards and tests

The implementation enforces the three-play limit, finite shield/health/hand bounds, exact card conservation, explicit simultaneous placements and the escalating storm. It derives the acting player from authenticated room identity rather than a request-supplied player ID. Every action includes a match ID, turn ID, revision and request ID. Repeating an accepted request is harmless; stale input and attempts to reuse an ID for a different action are rejected without changing the state.

`test/relic-riot-game.test.js` covers opening protection, legal targets, card effects, heal/shield caps, Chain limits, deck recycling, card conservation, private projections, input immutability, stale requests, retries, authority, disconnected passes, JSON recovery and simultaneous storm results. It also plays deterministic complete matches at two, three and four players.

`node scripts/relic-riot-balance.mjs 400` runs 400 complete matches for each combination of two/three/four seats and random/tactical/defensive software policies, for 3,600 matches in total. It reports turn counts, elimination waits, storm finishes, shared wins and fractional winner credit by hero and opening seat. Shared wins divide one win credit between winners so they do not inflate the total.

Those probes can find non-termination, conservation failures, obvious asymmetry and extreme software-policy results. They cannot establish a human win rate or guarantee a particular playing time. Family playtests must measure whether people understand Chain and the storm, whether tactical choices are enjoyable, and how long eliminated players wait. Do not advertise a fixed duration or claim the heroes are perfectly balanced from simulations alone.

### Initial reproducible probe, 30 November 2026

The final rules above passed **26 engine tests**, including 72 seeded complete matches with card-conservation and resource checks after every action. The separate 3,600-match policy probe completed every match, recorded no knockout before a player had taken their first turn, and finished every sampled game by lap 13. The mathematical ceiling remains lap 20; the lower sampled maximum is not a promised bound.

| Seats | Policy | Median total turns | 90th-percentile turns | Shared wins / 400 | Storm finishes / 400 |
| ---: | --- | ---: | ---: | ---: | ---: |
| 2 | Random legal action | 15 | 18 | 17 | 75 |
| 2 | Tactical, immediate-effect heuristic | 12 | 18 | 14 | 49 |
| 2 | Defensive heuristic | 18 | 20 | 50 | 159 |
| 3 | Random legal action | 21 | 26 | 30 | 134 |
| 3 | Tactical, immediate-effect heuristic | 17 | 23 | 13 | 90 |
| 3 | Defensive heuristic | 23 | 27 | 25 | 173 |
| 4 | Random legal action | 28 | 33 | 28 | 173 |
| 4 | Tactical, immediate-effect heuristic | 24 | 28 | 23 | 143 |
| 4 | Defensive heuristic | 29 | 34 | 49 | 267 |

The first design had a more defensive common deck, a larger shield-granting hero trick and a draw-only courier trick. Its four-player median was 33–38 turns across the same three policy families in an initial 200-per-cell probe. Tuning increased the common attack from two to three, reduced and limited the gardener’s free shield generation, and changed the courier into a bounded card/Chain specialist. This removed the obvious first-draft stall pattern while preserving distinct heroes.

**Remaining balance questions are visible in the results.** With four seats and random legal actions, fractional winner shares were Luma 22.1%, Bramble 23.5%, Nell 30.2% and Mox 24.2%. Under the tactical heuristic, which tends to attack a rival with low effective health, Bramble received 47.5% while the other heroes received 15.8%, 20.9% and 15.8%. Under the defensive heuristic, the corresponding shares were 22.1%, 24.3%, 20.2% and 33.3%. Target selection and card valuation therefore matter substantially; the current bots are not an equilibrium strategy or evidence of equal human strength.

Random-action duels split starting-seat winner credit approximately 49.9% / 50.1% with the visible one-shield second-seat buffer. The tactical heuristic still favoured the first seat at 64.8% / 35.3%, while the defensive heuristic favoured the second at 45.5% / 54.5%. Turn order is randomly assigned each game so joining first does not choose the advantageous position; initiative remains a playtest item.

In four-seat probes, the median wait after elimination was 2–5 further turns, and the 90th percentile was 12–15 turns depending on policy. The largest observed wait was 23 turns. These are turn counts, not elapsed time: real people may choose cards slowly. A family test should specifically assess that wait before expanding beyond four players.
