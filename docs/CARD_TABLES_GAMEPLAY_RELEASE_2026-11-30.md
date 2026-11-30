# Card tables and gameplay improvements

Date: 30 November 2026. This record describes the implemented release candidate. Deployment is verified separately against the reviewed commit; this document does not claim an Amazon submission.

## Playable additions

**Relic Riot** is an original fantasy card battle for two to four players. Each player receives a distinct hero, a personal deck and a private phone hand. The TV shows the shared arena, current turn, public health, protection and card counts. Players inspect effects, select a rival when required, then explicitly play. Chains are bounded to three plays and a player can decline unused extra plays after playing at least one card.

The opening lap limits each rival's health loss to two per opponent's whole turn. With four players, at most six health can be lost before a player's first turn from the initial twelve. Two-player duels give the second seat one visible protection. The escalating simultaneous storm begins on lap nine, prevents indefinite defensive cycling, and permits a shared victory when the final survivors fall together.

**Colour Circuit** is an original colour, number and symbol matching game for two to eight players. Seven cards start each private hand. Jump, Turnaround, Charge +2, Prism and Surge +4 provide the familiar skip, direction, penalty and colour-choice decisions. The active phone highlights legal choices, explains unavailable cards and requires an explicit colour for Prism or Surge. Surge eligibility is checked privately. Drawing permits only that exact card to be played or kept; penalties do not stack. The last card is announced automatically, avoiding a phone-latency reaction penalty.

Both games use server-authoritative actions, full TV/phone discovery and Game Night settings. The TV cannot inspect or play a hand. A captain retains normal start/rematch controls. The TV can explicitly pass a genuinely disconnected turn after reconnect grace, with a visible consequence; there is no automatic turn deadline. Waiting players join the next match when capacity allows.

## Presentation and accessibility

- Original hero portraits, covers, table scenes and emblems are reproducible from `scripts/build-card-table-art.mjs`. No reference game's characters, art, logo or rulebook wording is imported.
- Relic Riot has a Moonmoss Arena with four distinct heroes; Colour Circuit has a circuit table with a visible discard, draw pile, direction and turn boundary.
- Colour is paired with shapes: coral circles, amber diamonds, teal triangles and violet squares. Cards remain inspectable when a player is waiting.
- Card selection never submits a move. Attack targets and colour choices require a separate Play action. Pending requests disable the controller to prevent double taps.
- The TV has no private hand markup. Small phones can scroll their hand and reach the card inspector/actions; landscape uses two columns. TV layouts are checked at 1280×720 and 1920×1080, phones at 320×568, 390×844 and 844×390.
- Card and turn effects follow accepted state changes. Hydration/reconnection never replays an old move; reduced motion suppresses movement without inventing extra card sounds.
- Both additions have illustrated guides, captions and optional device narration. They do not advertise unrecorded presenter films. More or Less now uses an updated illustrated guide because its previous how-to film teaches the retired early-finish rule.

## Existing game corrections

1. **Quiz Race:** actual movement now integrates the displayed speed cap, including a boost combined with final-sprint answers. Numerical integration and split-tick tests check the correction.
2. **More or Less elimination:** if all remaining players miss, they proceed to the next scheduled question when one remains. No points are awarded, earlier eliminations stay out and the selected round limit still bounds the match.
3. **Way Off and Knockout places:** survivors retain their existing winner/decider rules. Eliminated players place by survival round; simultaneous eliminations share a place. TV results, personal ranks and Game Night stars use the same authoritative rank map.
4. **Question difficulty:** the existing selector remains inside the chosen authored band when it recycles exhausted questions. The audit found no missing/invalid/conflicting grades, while identifying thin specialist combinations that the existing settings validator handles explicitly. Authored grades are not a substitute for family answer-rate feedback.

See [the mathematics review](GAMEPLAY_BALANCE_REVIEW_2026-11-30.md) for numerical examples, question counts and preserved rules.

## Verification and balance evidence

The local full repository run passed **981 tests**. Focused checks cover complete authenticated HTTP games, private GET/live projections, stale/duplicate/forged actions, immutable rejection, host/captain permissions, reconnect grace, exact sealed recovery of decks/hands/receipts, shared results, Game Night awards and rematches with waiting entrants. An independent integration review found no blocking issue in those paths.

The dedicated browser harness is `scripts/card-table-browser.mjs`, included in the existing Cards CI job. It uses ordinary shuffled rooms and actual phone controls; it checks the listed viewport sizes, asset loads, card inspection, rival/colour selection, pending double taps, Draw/Keep, completed results, reduced motion and controller silence. Browser execution and screenshots are a release gate; syntax and pure presentation tests alone do not establish visual fit.

Reproducible balance probes:

| Game | Probe | Observations |
| --- | --- | --- |
| Colour Circuit | `node scripts/colour-circuit-balance.mjs` — 600 seeded matches across 2, 4 and 8 seats | Every match emptied a hand normally; no sampled stall or turn-limit result. Median completed turns: 26, 42 and 65. Every action preserved all 104 cards. |
| Relic Riot | `node scripts/relic-riot-balance.mjs 400` — 3,600 matches across 2, 3 and 4 seats and three policies | Every game ended; no player was knocked out before their first turn. Median total turns were 12–18, 17–23 and 24–29 respectively. All sampled games finished by lap thirteen. |

These are software policies, not human match durations or proof of equal hero strength. Random-action four-player Relic winner credit was approximately 22.1% Luma, 23.5% Bramble, 30.2% Nell and 24.2% Mox. Weakest-target tactical bots still favoured Bramble; other policies changed the picture substantially. Initiative, targeting politics and elimination wait remain explicit family playtest questions.

Full rules and caveats: [Relic Riot](RELIC_RIOT_RULES_2026-11-30.md) and [Colour Circuit](COLOUR_CIRCUIT_RULES_2026-11-30.md).

## Next real-device session

Play one two-player and one larger-table match of each addition. Check reading distance on the Fire TV, phone hand scrolling, learning the hero effects, target selection and how long an eliminated player waits. Use Easy for quiz games and note specific questions that need rewording. Do not infer physical Fire TV performance or human balance from desktop Chromium or bot simulations alone.

Amazon owner contact details, privacy/support ownership checks, signing/upload and store submission remain deferred until the creator is home. This gameplay batch neither publishes an Amazon listing nor replaces the old downloadable APK.
