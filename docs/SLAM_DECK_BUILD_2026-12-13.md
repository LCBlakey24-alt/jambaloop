# Turnbuckle Tussle build record — 13 December 2026

**Status: built on branch `claude/slam-deck` only.** Not merged, not deployed, **not playtested with a real group**. The owner approved the build on 13 December 2026 from [the brief](BRIEF_SLAM_DECK_2026-12-13.md). It was built as "Slam Deck" and renamed **Turnbuckle Tussle** on 13 December 2026 after the name-clearance check (display names only; the game id `slamdeck` and file names are unchanged). The official register searches are still needed before any public release.

Turnbuckle Tussle (`slamdeck`) is an original wrestling stat-card trivia game for 2–8 players. Each player holds a secret pile of cartoon wrestler cards. A quick-fire bell question goes to everyone; the fastest correct answer picks the stat; Signature moves twist the bout; the highest stat takes every card in the bout.

## What was built

| Part | File |
| --- | --- |
| Roster (20 wrestlers, stats, specials, palettes) | `public/slam-deck-roster.js` |
| Pure rules engine (deal, bell, strike order, choose, Signature window, fixed-order resolution, endings, whitelist public view, private player view) | `slam-deck-game.js` |
| Room adapter (questions from the existing trivia banks with no-repeat history, receipts, presence, host controls, Game Night results, timers, handover) | `slam-room.js`, wired in `server.js` and `room-handover.js` |
| Code-drawn portraits, card frame and stat icons | `public/slam-deck-art.js` |
| TV and phone views | `public/slam-deck-view.js`, `public/slam-deck.css`, `public/app.js` |
| Balance simulation | `scripts/slam-deck-balance.mjs` |
| Cover, live-art set and phone art (rasterised from the same SVG art) | `scripts/build-slam-deck-art.mjs` → `public/covers/slamdeck*.webp`, `public/live-art/slamdeck-set.webp`, `public/live-art/phone/slamdeck.webp` |
| Catalogue entries | `released-games.js`, `public/game-config.js`, identity, font, scene, launcher, carousel, learning, narration/duo/guide scripts, moment calls, night settings, show marks |
| Tests | `test/slam-deck-game.test.js` (20), `test/slam-deck-http.test.js` (3), `scripts/slam-deck-browser.mjs` (CI: launcher-browser New games suite) |

### Rules as implemented

- **Card grab** (the only format; winner takes the cards). **Timed match** default: 15 bouts, most cards wins, equal counts share a place. **Title match** option: play on until one player holds every card.
- **Deal:** 20 cards for 2–4 players, 40 (two copies of the roster) for 5–8, dealt evenly face down with the remainder to the ringside pile. Shuffles use `node:crypto`.
- **Bell:** one four-option question to everyone, 8 seconds. Correct answers rank by **server receipt time**; answers within a **250 ms band** of the leader rank by fewer cards, then a seat order shuffled at the start. A wrong answer stuns that wrestler −10 for the bout. No answer has no effect. The bell closes early once every present player has answered.
- **Nobody right:** the last bout's winner chooses; on the first bout a random seat does. A chooser who does not pick in 6 seconds (or is away) gets their card's highest stat.
- **Signature window (5 s):** offered only to players whose current card's special can apply to this bout and who can pay for it (Crowd Roar and Rain Delay cost two charges, the rest one). Choices stay hidden until the reveal.
- **Charges:** start at 1, +1 for every 3 correct answers, maximum 2. Charges are deducted at the reveal; a special cancelled by Shh! still spends its charge.
- **Resolution order:** Shh! → stat changes (earliest striker's applies) → reversals (Topsy-Turvy, Slow and Steady) → bonuses, penalties, stun and the ring-size edge → compare → result effects (Wobble, Cuppa Break, Loot Drop, Jam Tomorrow).
- **Ties:** After You wins a tie; otherwise the earliest striker. A tie with no correct answers is a **stand-off**: the bout cards go to the ringside pile, which the next winner also takes.
- **Won cards** go to the bottom of the winner's pile in a server-shuffled order. The headline counts every card the winner takes, their own bout card included. When a ringside pile or a Loot Drop adds to it, a line underneath explains, for example "3 from the bout + 2 from ringside". A three-player deal leaves 2 of the 20 cards ringside, so the first winner of a three-player match takes 5 (checked by a regression test after the owner's screenshot query).
- **Pinned** players (no cards) watch and are placed by the bout they were pinned in.
- **Away players:** their top card still enters every bout. The bell does not wait for them. After `longAway`, the TV host (or the captain while the TV is gone) can **Withdraw** them: the pile goes ringside and they leave the placings.
- **Relaxed bell** host setting: 15-second bell, 1-second band; it also lengthens the choose (10 s), Signature (8 s) and reveal (8 s) steps. The Game Night "relaxed pace" option selects it.
- Cap 8 players. Family only; not in `afterHoursModes`.

### Decisions taken on the brief's open questions

1. Default mode: Card grab. **Belt match was not built** (not cheap: it needs a health model and different reveal).
2. Timed 15 bouts default; Title match option.
3. Server receipt time with a 250 ms band (1 s on Relaxed).
4. Wrong answer stuns −10.
5. Charges 1 / +1 per 3 correct / max 2; cancelled specials still spend.
6. Roster: the 20 names, gimmicks and special ideas kept; stats and three specials **rebalanced after review** (see balance below). The brief's table was updated to match.
7. Pinned players watch; no comeback rule.
8. Cap at 8; no Tag teams.
9. Relaxed bell included.
10. Art: first-pass code-drawn SVG (below).
11. Name: renamed Turnbuckle Tussle on 13 December 2026 (formerly "Slam Deck").

Further interpretation choices: Jam Tomorrow gains its charge on a loss (net +1 after spending); a stand-off counts as a loss for result effects; a reversal also inverts bonuses and penalties for the comparison; Curious Cat peeks during the choose step (only the chooser's phone sees the rival card), spends its charge at the reveal and cannot be cancelled by Shh! because it has already happened; the TV host's Next skips the rest of a reveal; quick-start difficulty is mixed; no bots and no pause control. *(16 December 2026: computer players are built on the branch `claude/computer-players-3`; see [the computer players build record](COMPUTER_PLAYERS_BUILD_2026-12-13.md#phase-3-16-december-2026-branch-claudecomputer-players-3).)*

## Privacy and authority

- Each phone receives only its own **top card**, charges and step. The TV and other phones get a whitelist public view: card counts, charges count, step, strike order after the bell, and cards only once revealed.
- The question's correct answer stays on the server until the bout reveal. Signature choices are hidden until the reveal. Nothing private is logged.
- Answers, choices and Signature actions carry a bout id and an action id; stale bouts, duplicate or reused action ids, answers after the bell, a second answer and a non-chooser's choice are refused.
- Room state is plain data (`room.slam`). The single timer lives in `TRANSIENT` (`slamTimer`), shifted in `reviveRoom` and re-armed by `armSlam` in `resumeTimers`, so a sealed handover mid-bell keeps the bout, answers and clock (tested).

## Balance results

**Rebalanced on 13 December 2026 after review** (the first build kept the brief's stats exactly and missed every target). The targets were: every card 42–58% at 2 and 4 players and 35–65% at 8; the chooser winning roughly 55–65% at 2–4 players.

`node scripts/slam-deck-balance.mjs` runs 300,000 seeded bouts per row. "Card win rate" is normalised to a two-player scale (share of bouts won × players ÷ 2). Stand-offs are nobody's win, so the average card sits at (1 − stand-off rate) ÷ 2: 48.6% at 2 players, 46.5% at 4, 42.9% at 8. That's why the ranges below are centred below 50%.

| Full rules | Before: card win rates | Before: chooser | After: card win rates | After: chooser | After: stand-offs |
| --- | --- | --- | --- | --- | --- |
| 2 players | 36.2% (Sir Scone) – 69.7% (Glitter Goliath) | 82.9% | **44.4% – 54.7%** | **58.7%** | 2.8% |
| 4 players | 23.1% (Sir Scone) – 96.3% (Glitter Goliath) | 59.5% | **42.5% – 56.5%** | **62.1%** | 7.0% |
| 8 players | 10.0% (Masked Librarian) – 111.2% (Glitter Goliath) | 38.0% | **37.7% – 50.4%** | **60.0%** | 14.3% |

("Before" is the first build's 100,000-bout run. The stats-only probe, which has no specials or stun but now includes the ring-size Guard, gives 39.2–57.9% with the chooser at 59.5%.)

Chooser win rate at every room size after the change (40,000 bouts on each of 3 further seeds): 58–59% (2), 57–58% (3), 62% (4), 55% (5), 62% (6), 60–61% (7), 60% (8). At 40,000 bouts a single seed has about a point of sampling noise. On that scale the weakest 4-player card dips to 40.9–42.2% on some seeds, against 42.5% at 300,000. The 4-player bottom edge is the tightest margin in the set.

### What changed

1. **Ring-size edge (rule change, for owner approval).** Picking your own best stat beats one rival easily but seven rarely. So the chooser won 83% of decided 2-player bouts and 38% of 8-player bouts, and no roster with equal 350 totals fixes that: compressing every card's stats towards 70 left the 2-player chooser at 82%. The new rule is applied at step (d) with the bonuses:

   | Wrestlers in the bout | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
   | --- | --- | --- | --- | --- | --- | --- | --- |
   | Edge | rival Guard +15 | each rival Guard +5 | none | none | chooser First strike +3 | +5 | +8 |

   It follows the bout size, so it changes as players are pinned. The TV stat call and the chooser's phone say "Small ring: every rival gets Guard +15" or "Big ring: … First strike +8" before the reveal, and the reveal shows the notes on each card. The low 8-player chooser rate was structural (more cards in each bout), so a First strike bonus at 6–8 players, scaled with room size, is the fix the review proposed.
2. **Stat-switching specials toned down.** Crowd Roar and Rain Delay now **cost 2 Signature charges** (the card text says so; a player with one charge is not offered them). Ramp Rocket stays at one charge, because it switches to Agility, where seven cards peak and the switch is already a gamble. Glitter Goliath's Crowd came down from 99 to 94.
3. **Afterburner** (Jetpack Juno) is now **+12 on Speed or Agility** instead of +15 on Speed only. Speed is the stat Slow and Steady reverses, so a Speed-only bonus was rarely worth it.
4. **Stats re-tuned within the 350 budget, capped at 95** (minimum 30). Each card's defining stat stays its highest: Gran, Yeti, Banjo, Thunderwool and Kai keep Power; Dot, Max, Nightjar and Pretzel keep Agility; Hattie, Juno and Pirate keep Speed (Pirate's 95 Crowd is shared with it); Tortoise, Iron Pudding, Compost and now Duchess Drizzle keep Stamina (so Rain Delay switches to her best stat); Goliath keeps Crowd. Turbo Tortoise is still the slowest (30). Names, gimmicks, portraits and every special's idea are unchanged.
5. **Simulator realism:** Curious Cat now actually peeks in the simulation (half the time, at a random rival, then picks the stat that beats them by most). It used to get no value at all. Players use a special only when they can afford its cost.

How it was tuned: an automated search moved stats in small steps against the bands, with a controller holding the chooser near 60% at each room size. It was finished by hand, checking each change on several seeds. In rooms of four or more, holding the top value of a stat is nearly decisive, so cards near the cap are sensitive: one point can move a card several percentage points. Treat these numbers as a good starting point, not a final answer. The game still needs a real playtest.

### Card by card

Stats are Power/Speed/Agility/Stamina/Crowd. Rates are at 2 / 4 / 8 players (before: 100,000 bouts; after: 300,000).

| Wrestler | Stats before | Stats after | Win rate before | Win rate after |
| --- | --- | --- | --- | --- |
| Granite Gran | 92/45/50/83/80 | 95/55/48/89/63 | 41 / 34 / 26 | 48.2 / 42.5 / 38.4 |
| The Polite Yeti | 92/55/45/85/73 | 95/61/36/79/79 | 43 / 39 / 35 | 45.8 / 44.5 / 40.6 |
| Dot Dynamo | 50/90/92/58/60 | 47/91/91/60/61 | 64 / 69 / 61 | 54.7 / 42.6 / 39.5 |
| Marmalade Max | 45/82/90/58/75 | 31/90/94/55/80 | 42 / 28 / 19 | 50.8 / 45.7 / 44.0 |
| Turbo Tortoise | 85/30/60/99/76 | 86/30/65/89/80 | 53 / 62 / 70 | 50.0 / 45.2 / 47.9 |
| The Masked Librarian | 55/70/88/62/75 | 60/92/93/48/57 | 40 / 24 / 10 | 47.1 / 42.8 / 42.4 |
| Glitter Goliath | 90/50/45/66/99 | 94/43/57/62/94 | 70 / 96 / 111 | 52.1 / 51.8 / 50.4 |
| Neon Nightjar | 48/88/92/52/70 | 50/88/92/48/72 | 52 / 55 / 58 | 49.2 / 45.1 / 44.3 |
| Hailstorm Hattie | 72/91/70/57/60 | 88/95/79/40/48 | 44 / 35 / 27 | 51.0 / 50.4 / 38.8 |
| Iron Pudding | 85/40/55/99/71 | 86/31/66/92/75 | 51 / 56 / 65 | 46.9 / 56.5 / 44.6 |
| Jetpack Juno | 52/93/78/60/67 | 42/92/85/49/82 | 49 / 44 / 36 | 45.6 / 48.6 / 37.9 |
| Banjo the Bouncer | 94/62/47/77/70 | 93/59/48/84/66 | 53 / 55 / 53 | 49.9 / 43.5 / 43.5 |
| Captain Compost | 70/65/65/90/60 | 77/62/69/90/52 | 47 / 45 / 42 | 50.8 / 50.5 / 41.9 |
| Pixel Pirate | 58/92/75/55/70 | 36/95/91/33/95 | 42 / 31 / 22 | 44.4 / 46.0 / 49.8 |
| Duchess Drizzle | 60/72/70/68/80 | 50/65/70/89/76 | 46 / 30 / 12 | 44.6 / 43.7 / 37.7 |
| Professor Pretzel | 55/72/94/64/65 | 53/75/93/63/66 | 54 / 62 / 73 | 46.5 / 47.1 / 47.1 |
| Thunderwool | 92/72/50/76/60 | 94/89/45/67/55 | 47 / 41 / 31 | 52.8 / 43.3 / 43.9 |
| Kettlebell Kai | 93/72/62/63/60 | 86/69/57/81/57 | 53 / 56 / 53 | 49.6 / 46.9 / 43.3 |
| Moonbeam Mabel | 45/80/92/58/75 | 46/89/94/44/77 | 45 / 45 / 40 | 46.1 / 49.6 / 40.2 |
| Sir Scone | 62/88/58/54/88 | 61/90/67/37/95 | 36 / 23 / 20 | 46.2 / 44.2 / 41.1 |

Across the roster each stat now averages Power 68.5, Speed 73.0, Agility 72.0, Stamina 65.0, Crowd 71.5.

The engine test `balance: every card stays in the target band…` checks the bands and chooser rates at 100,000 bouts, allowing one point for sampling. It fails if a future stat edit pushes a card out.

## Art note — first pass for owner review

The 20 portraits, card frame, stat icons, ring, cover and phone art are **original, code-drawn cartoon SVG** created for this game (`public/slam-deck-art.js`, `public/show-scenes.js`), rasterised to WebP by `scripts/build-slam-deck-art.mjs`. They are a **first pass for the owner to review**, not final art: consistent and readable at TV and phone sizes, but simple. No third-party art pack is used. The display font is Bowlby One (SIL Open Font License, licence file alongside it), recorded in [BRANDING_ASSETS.md](BRANDING_ASSETS.md).

## Audio and films

- Reuses the existing `bell.mp3` (new bout) and `card-slide.mp3` (reveal). No new sound files.
- **No narrator voice, theme, sting or guide film was recorded.** Narration, duo and guide scripts exist as text only. `awaitingRecording` in `public/game-media.js` lists `slamdeck`, so the app falls back to captions and the illustrated guide, and the media tests check this explicitly. Do not describe Turnbuckle Tussle audio as shipped until recordings exist.

## TV and phone presentation

- TV: bright ring with the question, then the strike order, the chosen stat call and a reveal that lines up every bout card with the step-by-step arithmetic chips; a clash animation and card-count scoreboard with Signature charge pips. Reduced motion removes the flips, slides and clash. At 1280×720 everything fits on one screen for 2–8 players (seven or eight cards in two rows of four). D-pad focus reaches **Next bell** with a visible outline.
- Phone: one current action at a time: your card, then four answer buttons, then five stat buttons (chooser only), then the Signature button, then the result. Works at 320 px portrait and phone landscape.

## Tests and checks run (13 December 2026)

| Check | Result |
| --- | --- |
| `npm test` baseline on clean `origin/main` 6941396 | 1774 tests, 1772 pass, 2 fail (`idle room expires…`, `wayoff restored reveal clocks…`: timing flakes under load) |
| `npm test` with Turnbuckle Tussle before the rebalance | 1798 tests, 1798 pass, 0 fail. An earlier run under heavier load had 3 timing failures (`idle room expires…`, a baseline flake; `a player who leaves for good mid-phase…` and `Floor Time preserves a paused second speech…`, which passed 9/9 when re-run on their own) |
| `npm test` after the rebalance, rebased onto `origin/main` a3355d5 | **1800 tests, 1800 pass, 0 fail** |
| `test/slam-deck-game.test.js`, `test/slam-deck-http.test.js` | 23/23 pass (20 engine, including the balance band and three-player ringside regression; 3 HTTP) |
| `scripts/slam-deck-browser.mjs` (after the rebalance) | Pass: three players to the end of a 15-bout match (phones 320×568 portrait, 568×320 landscape, 375×667 reduced motion; Fire TV 1280×720 with D-pad), privacy and fit checks, the "3 from the bout + 2 from ringside" note and ring-edge notes, then an eight-player reveal fit check. A new check swaps all 20 wrestlers into a revealed card at 3 and 8 cards and fails if a name breaks mid-word or spills past its card (proved by forcing an oversized title). A probe found "Thunderwool" breaking mid-word in a five-card reveal; five-card reveals now stack the portrait above the name, like six to eight |
| `scripts/tv-all-modes-browser.mjs`, filtered locally to Turnbuckle Tussle | Pass at TV 1280×720, 1920×1080 and phone 390×844 |
| Other browser suites against a local server (before the rebalance; the rebalance did not touch the launcher, guide or carousel): `launcher`, `tv-home-remote`, `game-guide`, `lobby-picker`, `carousel-info`, `play-controls`, `card-table` | All pass (31 game previews, 31 guides, 32 home/carousel tiles) |

Count-asserting tests were updated deliberately: `test/bank-discovery.test.js`, `test/elevenlabs-batch.test.js`, `test/show-scenes.test.js`, `test/duo-hosts.test.js`, `test/learning-media.test.js` and `test/captain-controls.test.js`.

## Known limits and gaps

- **Not playtested.** Timings (8 s bell, 6 s choose, 5 s Signature, 7 s reveal) are provisional.
- Balance meets the targets in simulation only (above); the ring-size edge is a rule change awaiting the owner's approval, and the simulated players use specials at random, half the time.
- Belt match, Tag teams, bots and a pause control were not built.
- No recorded voice, theme, sting or film.
- Art is first pass; official register searches for the name are outstanding.
- The 250 ms band uses server receipt time, so a player on a slow connection is at a disadvantage outside the band; Relaxed bell is the mitigation.
