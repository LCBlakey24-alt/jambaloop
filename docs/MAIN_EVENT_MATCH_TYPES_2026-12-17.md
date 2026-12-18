# Turnbuckle Tussle Main Event: match types and the Hall of Fame (17 December 2026)

The owner asked for Main Event to feel more like wrestling: a Battle Royal with everyone in at once, a Tournament,
and a Gauntlet where a new wrestler comes in every few rounds. They also asked for a higher tier of wrestlers. This
record covers what was built for that request on top of the stage 2 Main Event ([stage 2 record](MAIN_EVENT_STAGE2_BUILD_2026-12-17.md)).

**Status.** These are separate stages, and this record claims only the first two:

- built on branch `claude/main-event-match-types` (from PR #277's head, `223580a`);
- unit-tested, room-tested and browser-tested locally;
- not pushed, merged or deployed;
- not played by a real group.

Every new type is labelled **New · not yet group-playtested** in the settings, the scoring note, the lobby and
Game Night text, and on the TV during play. Classic stays Turnbuckle Tussle's default format, Standard stays Main
Event's default match, and `released-games.js` is unchanged.

## Where it lives

In the Turnbuckle Tussle settings, the Main Event **Match** setting now offers:

| Match | Players | What it is |
| --- | --- | --- |
| Free-for-all (Standard) | 2–8 | The stage 2 match, unchanged. The default. |
| Tag Team (Standard) | 4–8 | Unchanged. |
| Battle Royal | 3–8 | Everyone in the ring at once. |
| Gauntlet | 3–8 | Two start; another enters every two rounds. |
| Tournament | 4–8 | A bracket of short bouts. |

The player counts are in each option's label and in the lobby summary. The server checks them again at the bell:
for example "Battle Royal needs 3 to 8 players. Choose another match, or wait for more players." The new types are
Free-for-all only; the server refuses a Tag Team with a new type. Pick and Pack wheel both work with every type
(the wheel is checked in the engine tests, not in a browser run for the new types).

## Rules of each type

All numbers are provisional until a real group has played them.

### Battle Royal (3–8)

- Everyone picks (or spins for) a wrestler, then the bell rings with everyone in the ring.
- **Each round**, every wrestler privately locks in a target and a named move on their phone. The phone shows one
  action: choose who to hit, then the move.
- When everyone has locked in (or the round clock ends: 20 s, Relaxed 30 s), the TV plays the round. A fresh D100
  roll sets the order the moves play in.
  - A wrestler knocked out before their move comes up loses it ("already over the rope").
  - A move whose target has gone goes to the rival who last hit the attacker, or a seeded rival. If the chosen move
    is not allowed on the new target, the strongest basic is used.
- Knocked out means **over the top rope**: the TV shows "OVER THE TOP!", the card is thrown over the back rope, and
  the announcer says so.
- Last one standing wins. Hit points: 100 with 3 wrestlers, 110 with 4–8. The Final Bell (hit points decide) rings
  after 16 rounds; no simulated match reached it.
- A phone that is out watches a live list of who is still in, with hit points.
- No Defender reaction in the new types: everyone acts at once.

### Gauntlet (3–8)

- After the pick, the **D100 roll-off draws the entry order** (highest goes in first), shown on the TV as "Entry
  order". This random draw is what makes the Gauntlet fair to each player: nobody chooses their number.
- Entrants No. 1 and No. 2 start. Every **two rounds** the next entrant comes in, with a TV entrance: "Entrant
  No. 3", the bell and an announcer line. The ring never drops below two while anyone is still waiting.
- Rounds are locked in on phones exactly like a Battle Royal. Waiting wrestlers cannot act and cannot be hit.
- **Compensation for an early number** (found with the simulation, below):
  - Starting hit points: 100 for the last entrant, plus 10 for each entrant after you (No. 1 and No. 2 are equal).
    With 8 players No. 1 and No. 2 start on 160 and No. 8 on 100.
  - **A breather on every entrance:** everyone already in the ring gets up to 45 hit points back (never above their
    start) while the new entrant comes down the ramp.
- The Final Bell rings 14 rounds after the last entrant arrives; no simulated match reached it.
- A waiting phone says "You are entrant No. 4. You enter in 2 rounds" and shows who is in the ring. The TV shows an
  entry strip under the ring (No. 1 to No. 8, who is in, who is out, who is next and in how many rounds).

### Tournament (4–8)

- After the pick, the server draws a random bracket. **Odd numbers get a triple threat instead of a bye**, so
  everyone fights in the first round:

  | Players | First round | Then |
  | --- | --- | --- |
  | 4 | 2 singles | Final |
  | 5 | triple threat + singles | Final |
  | 6 | 2 triple threats | Final |
  | 7 | triple threat + 2 singles | Final (triple threat) |
  | 8 | 4 singles | Semi-finals, Final |

- Each bout is a short Standard match between its wrestlers: its own D100 roll-off for turn order, then turns.
  Hit points reset each bout: 70 for singles (no head start for the second wrestler), 110 for a triple threat (with
  the opening exchange). A bout's Final Bell rings after 12 laps.
- **A triple-threat winner carries 10 extra hit points into their next bout** (winning a three-way is harder).
- Between bouts the TV shows the winner ("THROUGH!", the bell, the announcer) and the bracket. The next bout starts
  after 6 s (Relaxed 8 s), or at once from the TV's **Next bout** button.
- **Spectators:** a phone that is not in the bout makes a **ringside call** (who wins this bout?), once, from the
  bout's roll-off to the end of its first lap. Calls are private until the bout ends; then the TV says how many of
  how many were right. A phone that is out of the Tournament keeps calling, sees the bout's live hit points and the
  bracket.
- **Placings:** by the round reached, then the place inside the bout you lost, then right calls (a tie-break only).
  The results say "Champion", "out in the semi-finals" and so on.

## The Hall of Fame (a new top tier)

Six new original veterans, set `hall-of-fame`, cleared for play:

| Wrestler | Gimmick | Finisher |
| --- | --- | --- |
| Lighthouse Lionel | Retired lighthouse keeper, seven feet tall | Rocks Ahead Drop |
| Clockwork Clara | Master clockmaker, never late for a bell | Grandfather Clock |
| Volcano Vera | Island powerhouse, rumbling for thirty years | Caldera Crash |
| Stormchaser Sid | Veteran high-flyer who chases weather fronts | Supercell Dive |
| Barnacle Bea | Old sea captain, wrestling longer than the ring has existed | Man Overboard |
| The Headmistress | Strict, silver-haired, unbeaten at parents' evening | Top of the Class |

- **A small step up.** Each one's five stats add up to **365**, where every Showstopper and Contender adds up to
  350. They have the same six-move card and no extra hit points. A first version at 370 gave them up to 1.29 times an
  even share in an 8-player Tournament; 365 keeps them between about 0.94 and 1.13 in every match type (table below).
- **Earned in the house collection** (TV only, as before): 2 at 5 matches, 4 at 10, all 6 at 20. The TV's results
  say "Into the Hall of Fame: …" when one unlocks.
- **Look.** Old-gold-on-navy card frames in the ring and a "Hall of Fame" badge on the pick board and the phone's
  pick list. Six new code-drawn portraits in the existing medallion style (`public/slam-deck-art.js`, kept apart
  from Slam Deck's own roster). No third-party art.
- **Original names only.** A general web search for each name with "wrestler" found no real wrestler using it (the
  closest was an unrelated real wrestler named Bea). No trade mark register was searched. No move name echoes a
  real wrestler's branded move as far as checked.
- "No duplicates" is unchanged: each wrestler can be in a match once.

## Fairness numbers

From `node scripts/main-event-sim.mjs --match-types --matches 3000` (seed 20261217), mixed strategies, whole
matches through the real engine. 1.00 is an even share. "By place" is the grid slot for a Battle Royal, the entry
number for a Gauntlet, and the first-round bout for a Tournament. Minutes use the clock model: half of each choice
timer, plus the TV's show beat for what happened.

| Row | Minutes mean (p10–p90) | By place | By set |
| --- | --- | --- | --- |
| Battle Royal, 3 | 2.1 (1.9–2.4) | 1.04, 1.00, 0.96 | Hall of Fame 0.99 |
| Battle Royal, 4 | 2.9 (2.6–3.3) | 0.94, 1.01, 1.02, 1.04 | Hall of Fame 1.08 |
| Battle Royal, 5 | 3.5 (3.2–3.7) | 1.05, 0.97, 1.01, 0.99, 0.97 | Hall of Fame 1.12 |
| Battle Royal, 6 | 4.0 (3.7–4.3) | 0.96 to 1.04 | Hall of Fame 1.06 |
| Battle Royal, 7 | 4.5 (4.2–4.9) | 0.95 to 1.04 | Hall of Fame 1.05 |
| Battle Royal, 8 | 5.0 (4.7–5.3) | 0.97 to 1.07 | Hall of Fame 1.05 |
| Gauntlet, 3 | 3.0 (2.8–3.3) | No. 1 1.03, No. 2 0.93, No. 3 1.04 | Hall of Fame 1.00 |
| Gauntlet, 4 | 4.2 (3.9–4.5) | 0.95, 1.02, 0.87, 1.16 | Hall of Fame 0.99 |
| Gauntlet, 5 | 5.4 (5.0–5.7) | 0.93, 0.99, 0.94, 1.06, 1.08 | Hall of Fame 0.95 |
| Gauntlet, 6 | 6.5 (6.2–6.9) | 1.07, 0.99, 0.87, 1.12, 0.95, 1.00 | Hall of Fame 0.94 |
| Gauntlet, 7 | 7.7 (7.3–8.2) | 1.09, 0.98, 0.95, 0.95, 1.02, 0.99, 1.02 | Hall of Fame 1.06 |
| Gauntlet, 8 | 8.9 (8.4–9.4) | 1.12, 1.13, 0.95, 1.09, 0.95, 0.93, 0.93, 0.91 | Hall of Fame 1.02 |
| Tournament, 4 | 5.6 (5.2–5.9) | singles 1.00 | Hall of Fame 1.04 |
| Tournament, 5 | 7.4 (6.9–7.8) | singles 0.93, triple threat 1.05 | Hall of Fame 1.05 |
| Tournament, 6 | 9.2 (8.6–9.8) | triple threat 1.00 | Hall of Fame 1.13 |
| Tournament, 7 | 10.9 (10.3–11.5) | singles 0.95, triple threat 1.07 | Hall of Fame 1.07 |
| Tournament, 8 | 12.7 (12.2–13.2) | singles 1.00 | Hall of Fame 1.12 |

No row reached its Final Bell. With 3,000 matches a row, a share has a noise of roughly ±0.04 to ±0.06, so
differences under about 0.1 are within chance.

What the numbers led to:

- **Battle Royal: no seat edge.** Each round's order is a fresh D100, so no grid slot is favoured (all within
  0.94–1.07).
- **Gauntlet: the entry order needed compensation.** With no compensation, late entrants won almost everything
  (8 players: No. 8 won 6.04 times an even share, No. 1 and No. 2 almost never). Extra hit points for early
  entrants alone did not fix it and made Final Bells common. A breather on every entrance did. A grid of 12 settings
  (extra HP 5/10/15 per later entrant × breather 30/40/50/60) at 600 matches each, then 3,000 matches at the chosen
  setting, gave **10 HP per later entrant and a 45 HP breather**. The remaining spread is up to about ±0.13 (8
  players: No. 1 and No. 2 at 1.12–1.13, No. 8 at 0.91). Because the D100 draws the entry order at random, every
  player has the same chance before the draw.
- **Tournament: bout turn order.** Standard's two-player head start (4 momentum for the second wrestler) is tuned
  for 100 hit points. At the Tournament's 70 it gave the second wrestler **78%** of bouts (measured 2,000 bouts). No
  head start gives **47% / 53%**. Other settings fell off cliffs (60 HP: 84% for the first wrestler). In a triple
  threat at 110 HP the turn order is 1.11 / 1.00 / 0.89.
- **Tournament: triple threat instead of a bye.** Without help, a triple-threat player has a smaller chance than a
  singles player (5 players: singles 1.60, triple threat 0.60). A 10 HP survivor bonus for the triple-threat winner
  evens it (5 players 0.93 / 1.05, 7 players 0.95 / 1.07). 20 HP over-corrected (0.69 / 1.21).
- **Hall of Fame:** 370 was too much in Tournaments (1.17–1.29), 360 gave no edge (0.91–0.99), 365 is between.

Standard and Tag Team rows are unchanged by this work (the stage 2 report still applies). One note on the existing
Standard numbers: at 2 players and this seed the first wrestler wins 1.13 / 0.87; the base branch gives the same
1.13 / 0.87 with the same seed, so it is not a regression, but it is larger than the stage 2 record's figure.

## Fire TV budget

Measured on the 1280×720 Fire TV profile (Fire TV user agent, the 3D ring, SwiftShader), at every round of a whole
**eight-wrestler Battle Royal**: peak **81–82 draw calls** and **39.3–40.7 texture MB** over three runs (budget:
about 100 draw calls and 48 MB). The Standard eight-seat ring measured 84 draw calls and 40.3 MB in the same
session, so the Battle Royal is no heavier. A Tournament draws only the bout's wrestlers in the ring, but keeps all
the match's card faces (eight at most), so a bout that is still playing out never loses its cards.

## Privacy, handover and timers

- **Lock-ins are private.** Only the owner's phone sees its locked-in move (`me.locked`). The TV and the other
  phones see who has locked in, never the choice. Moves appear only once the round is played. The tests check the
  TV view before and after a lock-in, the other phones' views, the shared log and the server log.
- **Ringside calls are private** until their bout ends; the TV and phones see only a count. After the bout, the list
  of who called right is public.
- **Plain data.** The new state (`matchType`, `round`, `choices`, `entryOrder`, `bracket`, `boutIndex` and so on) is
  plain objects and arrays. A JSON round trip mid-round and mid-bracket plays on identically (tested).
- **One timer, as before.** The round clock and the bout-end step use the existing `room.mainEventTimer`, already in
  `TRANSIENT` (`room-handover.js`) and re-armed in `resumeTimers` (`server.js`). No new timer was added. A sealed
  handover mid-round keeps the lock-ins inside the sealed room, still private, and the re-armed clock plays the
  round (tested through two real servers).
- **Away players.** When every wrestler still to lock in has had their phone closed for 5 s, the round plays at once
  on autopilot, as the Standard turn does.
- **Computer players** work in every type: they lock in from their own view (never another player's choice), make
  ringside calls (Easy and Medium a random fighter, Hard the one with the most hit points) and are tested through a
  whole Gauntlet and a whole Tournament on a real server.

## Show

- **Announcer and bell** (the device's own voice and the code-made bell, both off by default, TV only): entrances
  ("Entrant number 3… Jo!"), over-the-top eliminations, bout winners ("goes through!") and the winner.
- **Show beats** (`public/main-event-beats.js`): a round's moves play faster than separate turns (1.7 s a move,
  1.6 s an elimination) and a whole round may take up to 16 s, because it replaces up to eight separate turns.
  Entrances 2.6 s, bracket 2.4 s, bout winner 3.2 s.
- Move captions in a round read "Round 3 · Granite Gran · Basic · Strike".

## Tests

- `test/main-event-match-types.test.js` (new, 13 tests): setup limits; Battle Royal lock-in privacy, round order,
  over-the-top eliminations, autopilot; Gauntlet entry order, hit points, entrances, breathers, the ring never below
  two; Tournament brackets for 4–8, ringside calls (private, once, not for fighters), survivor bonus and placings;
  withdrawals in every type; plain data mid-round and mid-bracket; every type to a result with every strategy at
  every player count, deterministic; no lock-in in the TV view or log before its round.
- `test/main-event-room.test.js` (5 new tests): the server's type and count checks; a Battle Royal through real
  phones' API with privacy and log checks; a sealed handover mid-round; computer players through a whole Gauntlet
  and a whole Tournament.
- `test/main-event-roster.test.js` and `test/main-event-game.test.js`: updated for 38 wrestlers, the Hall of Fame
  totals, clearance and unlock track.
- `test/main-event-phone-redraw.test.js` (new, 3 tests): the room's projection has no send-time clock, so the same
  match gives the same update; a choosing phone's screen is unchanged by other wrestlers' lock-ins, their connection
  and its own ticking clock, and changes with its own lock-in and with each new step.

### Browser check

`scripts/main-event-types-browser.mjs` (new; added to the **Main Event** CI group, which now runs `main-event` then
`main-event-types`; about 4–5 minutes locally, against the group's 18-minute limit with the first check at about
5–6 minutes):

1. **Battle Royal, eight seats** on the Fire TV profile with three real phones (320 px portrait, 568×320
   landscape, reduced motion) tapping their own buttons and five seats through the API. Measures the budget every
   round, checks the TV fit and text floor at 1280×720 and 1920×1080, that all eight places are visible and
   uncovered on the results, and no sideways scroll on phones.
2. **Gauntlet, four seats** on a 1920×1080 TV with two phones: the entry strip, a later entrance, the waiting
   entrant's phone.
3. **Tournament, five seats** on a TV with WebGL switched off (the flat ring): the triple-threat bracket, a ringside
   call tapped on a phone, the bracket during a later bout, the placings.

In the Battle Royal it also checks that a phone still choosing keeps its buttons (the same screen, not a rebuilt
one) while two other seats lock in. It fails on any page error, console error or missing asset, and a tap whose step is
still open after 30 seconds reports how often that phone's screen was rebuilt (both scripts; taps the step's
clock beat are counted instead, see below). `ME_PHONE_THROTTLE=4` slows the phones' CPU to reproduce a slow runner
locally.

### Screenshots (`docs/main-event-match-types-2026-12-17/`)

- `types-tv-battle-royal-ring.jpg`: eight wrestlers on the Fire TV ring, a round's move caption.
- `types-tv-battle-royal-results.jpg`: eight places in two columns at 1280×720.
- `types-tv-gauntlet-start.jpg`, `types-tv-gauntlet-entrance.jpg`: the entry strip and a later entrance (1920×1080).
- `types-tv-tournament-bracket.jpg`: the flat ring, the bout on now and the bracket.
- `types-tv-tournament-results.jpg`, `types-tv-gauntlet-results.jpg`.
- 320 px phones: `types-phone-320-battle-royal-targets.jpg` (choosing a target), `types-phone-320-over-the-top.jpg`
  (out of the Battle Royal), `types-phone-320-gauntlet-waiting.jpg` (an entrant still waiting),
  `types-phone-320-ringside-call.jpg` (a spectator's call), `types-phone-320-tournament-finish.jpg`. The script names
  these by whichever phone reaches the moment first, so a run can produce a `landscape` file instead.
- `hall-of-fame-portraits.png`: the six new portraits.

## Fixed along the way (existing bugs)

- **The TV dropped the first ring stage after the renderer mounted.** `mountRenderer` ended with a line that used an
  undefined `seats`, so the first update after mounting (often the roll-off) was never drawn and only a console
  warning showed. The line was removed (`buildPlates` already sets it).
- **Stretched portraits on phones.** `.me-target span` and `.me-pick span` also matched the portrait's own span, so
  portraits in the target and pick lists were drawn as wide ovals. The rules now skip the portrait.
- **The flat ring could stop on a missing card face** (a Tournament's next bout replacing the faces while the last
  bout was still playing). Faces are now kept for the whole match, and the flat renderer skips a face it does not
  have yet instead of throwing.

- **CI timed out tapping a phone's button** (17 December 2026). The first CI runs of this branch failed with
  "element is not stable … element was detached from the DOM" for 30 seconds, in the Battle Royal, the Gauntlet and
  once in the Standard check (main passed it). The cause was in the browser checks: a tap read the step from the
  server, then waited up to 30 seconds for its button, but each step has its own clock (seven seconds for a round,
  4.5 for a turn at the checks' shortened timing). On CI's slower runner the clock sometimes ran out first: the
  server played the autopilot move, the next screen (entering with its swing animation, hence "not stable")
  replaced the buttons ("detached"), and the old tap waited for a button that never came back. With the phones'
  CPU slowed ten times and the clock shortened, the old check fails locally with exactly that message. Taps are now
  tied to their step (`forStep` in both scripts): short tries, and between them the server is asked whether the
  step is still the phone's. A tap the clock beat is given up and counted (the run prints how many), like a player
  who was too slow; a step still open after 30 seconds still fails, with the phone's recent screen rebuilds.
  Assertions that phones did lock in (Battle Royal, now also Gauntlet), attack and call are kept.
- **Phones rebuilt their buttons for updates that changed nothing on them** (found while checking the above). Every
  Main Event update carried a send-time clock (`serverNow`, unused by any screen), so each update, even a
  presence-only one, redrew every screen; and in a Battle Royal or Gauntlet round every other wrestler's lock-in
  redrew the phones still choosing (14 rebuilds in 10 seconds on one phone in a local eight-seat run). For a real
  player that loses a tap that lands as the buttons are replaced. `serverNow` is gone from the projection, and a
  phone now compares what it would show (`mainEventPhoneKey` in `public/main-event-view.js`, used by
  `public/app.js`): the step ids, the header label and the phone's own markup with the ticking clock left out. The
  TV still redraws for every lock-in, as it shows the count. The Battle Royal browser check now asserts a choosing
  phone keeps its buttons while two other seats lock in (it fails on the old code).

## Not done

- No real-group playtest of any new type; every number above is provisional.
- **Tournament length:** 7 players take about 11 minutes and 8 players about 13 (mean). Shorter bouts made the turn
  order unfair (see above), so this is left for an owner choice.
- No full-screen bracket page between bouts: the TV shows the bracket under the ring and a "THROUGH!" moment.
- The over-the-top animation is a simple toss over the back rope; no rope-climbing or apron fights.
- No extra types beyond the three (for example a ladder-style "first to N knockouts" or an "iron" timed match).
- Tag Team cannot be combined with the new types.
- The Contenders are still pending a name check and are never offered, as before.
- The Pack wheel with a new type is covered by the engine only, not by a browser run.

## Open choices for the owner

1. **Gauntlet pace:** a new entrant every two rounds, with a 45 HP breather and 10 HP per later entrant. A slower
   pace (every three rounds) would make longer matches.
2. **Tournament length at 7–8 players** (11–13 minutes): accept it, cap Tournaments at 6, or try quicker bouts with a
   group.
3. **Ringside calls** only break ties in the placings. They could instead score Game Night stars or a "best
   pundit" line.
4. **Hall of Fame edge:** 365 (chosen) or 370 (a clearer edge, up to 1.29 in Tournaments). Unlock pace: 2 at 5
   matches, 4 at 10, 6 at 20.
5. **Round names:** a 5- or 6-player Tournament calls its first round "Semi-finals" (two bouts, then the final).
6. **Caption turn numbers** in a Tournament count across bouts (Turn 17 in the final). They could restart each bout.
7. **Future idea from the owner (not built):** fully articulated 2D wrestler sprites in the style of pixel
   wrestling games. It would need original art (or a licensed pack recorded in `docs/BRANDING_ASSETS.md`) and its
   own Fire TV budget check.
