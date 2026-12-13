# Slam Deck build record — 13 December 2026

**Status: built on branch `claude/slam-deck` only.** Not merged, not deployed, **not playtested with a real group**. The owner approved the build on 13 December 2026 from [the brief](BRIEF_SLAM_DECK_2026-12-13.md). "Slam Deck" is still a working title and needs a name-clearance check before any public release.

Slam Deck (`slamdeck`) is an original wrestling stat-card trivia game for 2–8 players. Each player holds a secret pile of cartoon wrestler cards. A quick-fire bell question goes to everyone; the fastest correct answer picks the stat; Signature moves twist the bout; the highest stat takes every card in the bout.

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
| Tests | `test/slam-deck-game.test.js` (18), `test/slam-deck-http.test.js` (3), `scripts/slam-deck-browser.mjs` (CI: launcher-browser Cards suite) |

### Rules as implemented

- **Card grab** (the only format; winner takes the cards). **Timed match** default: 15 bouts, most cards wins, equal counts share a place. **Title match** option: play on until one player holds every card.
- **Deal:** 20 cards for 2–4 players, 40 (two copies of the roster) for 5–8, dealt evenly face down with the remainder to the ringside pile. Shuffles use `node:crypto`.
- **Bell:** one four-option question to everyone, 8 seconds. Correct answers rank by **server receipt time**; answers within a **250 ms band** of the leader rank by fewer cards, then a seat order shuffled at the start. A wrong answer stuns that wrestler −10 for the bout. No answer has no effect. The bell closes early once every present player has answered.
- **Nobody right:** the last bout's winner chooses; on the first bout a random seat does. A chooser who does not pick in 6 seconds (or is away) gets their card's highest stat.
- **Signature window (5 s):** offered only to players whose current card's special can apply to this bout and who hold a charge. Choices stay hidden until the reveal.
- **Charges:** start at 1, +1 for every 3 correct answers, maximum 2. Charges are deducted at the reveal; a special cancelled by Shh! still spends its charge.
- **Resolution order:** Shh! → stat changes (earliest striker's applies) → reversals (Slow and Steady) → bonuses, penalties and stun → compare → result effects (Wobble, Cuppa Break, Loot Drop, Jam Tomorrow).
- **Ties:** After You wins a tie; otherwise the earliest striker. A tie with no correct answers is a **stand-off**: the bout cards go to the ringside pile, which the next winner also takes.
- **Won cards** go to the bottom of the winner's pile in a server-shuffled order.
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
6. Roster kept **exactly as written in the brief** (names, stats, specials). See balance below.
7. Pinned players watch; no comeback rule.
8. Cap at 8; no Tag teams.
9. Relaxed bell included.
10. Art: first-pass code-drawn SVG (below).
11. Name: still "Slam Deck" (working title).

Further interpretation choices: Jam Tomorrow gains its charge on a loss (net +1 after spending); a stand-off counts as a loss for result effects; a reversal also inverts bonuses and penalties for the comparison; Curious Cat peeks during the choose step (only the chooser's phone sees the rival card), spends its charge at the reveal and cannot be cancelled by Shh! because it has already happened; the TV host's Next skips the rest of a reveal; quick-start difficulty is mixed; no bots and no pause control.

## Privacy and authority

- Each phone receives only its own **top card**, charges and step. The TV and other phones get a whitelist public view: card counts, charges count, step, strike order after the bell, and cards only once revealed.
- The question's correct answer stays on the server until the bout reveal. Signature choices are hidden until the reveal. Nothing private is logged.
- Answers, choices and Signature actions carry a bout id and an action id; stale bouts, duplicate or reused action ids, answers after the bell, a second answer and a non-chooser's choice are refused.
- Room state is plain data (`room.slam`). The single timer lives in `TRANSIENT` (`slamTimer`), shifted in `reviveRoom` and re-armed by `armSlam` in `resumeTimers`, so a sealed handover mid-bell keeps the bout, answers and clock (tested).

## Balance results

`node scripts/slam-deck-balance.mjs` (100,000 simulated bouts per row; "card win rate" is normalised to a two-player scale, so 50% is fair):

| Simulation | Card win-rate range | Chooser wins decided bouts | Stand-offs |
| --- | --- | --- | --- |
| Stats only, 2 players | 36.4% (Masked Librarian) – 62.5% (Professor Pretzel) | 92.1% | 0% |
| Full rules, 2 players | 36.2% (Sir Scone) – 69.7% (Glitter Goliath) | 82.9% | 2.7% |
| Full rules, 4 players | 23.1% (Sir Scone) – 96.3% (Glitter Goliath) | 59.5% | 7.1% |
| Full rules, 8 players | 10.0% (Masked Librarian) – 111.2% (Glitter Goliath) | 38.0% | 13.6% |

The stats-only row reproduces the brief's own 36–64% estimate. **The roster does not yet meet the brief's targets** (every card 42–58%; chooser 55–65%):

- The specials that change the bout stat to the card's own peak (Crowd Roar on Glitter Goliath's 99 Crowd, Ramp Rocket on Dot Dynamo's 92 Agility) dominate, more so as rooms grow, because one stat change overrides everyone else's choice.
- Flat all-rounders (Sir Scone, The Masked Librarian, Duchess Drizzle, Marmalade Max) sit lowest; their specials do not lift them enough.
- In two-player games the chooser wins too often (83%), so the bell question is close to decisive. In four-player games it is in range.

Recommended next step (owner decision, not done here): adjust stats within the 350 budget first, as the brief says, starting with lowering Glitter Goliath's Crowd and Dot Dynamo's Agility and raising the all-rounders' peaks; then re-run the script. The 18th engine test is a loose regression probe on these numbers, not a balance target.

## Art note — first pass for owner review

The 20 portraits, card frame, stat icons, ring, cover and phone art are **original, code-drawn cartoon SVG** created for this game (`public/slam-deck-art.js`, `public/show-scenes.js`), rasterised to WebP by `scripts/build-slam-deck-art.mjs`. They are a **first pass for the owner to review**, not final art: consistent and readable at TV and phone sizes, but simple. No third-party art pack is used. The display font is Bowlby One (SIL Open Font License, licence file alongside it), recorded in [BRANDING_ASSETS.md](BRANDING_ASSETS.md).

## Audio and films

- Reuses the existing `bell.mp3` (new bout) and `card-slide.mp3` (reveal). No new sound files.
- **No narrator voice, theme, sting or guide film was recorded.** Narration, duo and guide scripts exist as text only. `awaitingRecording` in `public/game-media.js` lists `slamdeck`, so the app falls back to captions and the illustrated guide, and the media tests check this explicitly. Do not describe Slam Deck audio as shipped until recordings exist.

## TV and phone presentation

- TV: bright ring with the question, then the strike order, the chosen stat call and a reveal that lines up every bout card with the step-by-step arithmetic chips; a clash animation and card-count scoreboard with Signature charge pips. Reduced motion removes the flips, slides and clash. At 1280×720 everything fits on one screen for 2–8 players (seven or eight cards in two rows of four). D-pad focus reaches **Next bell** with a visible outline.
- Phone: one current action at a time: your card, then four answer buttons, then five stat buttons (chooser only), then the Signature button, then the result. Works at 320 px portrait and phone landscape.

## Tests and checks run (13 December 2026)

| Check | Result |
| --- | --- |
| `npm test` baseline on clean `origin/main` 6941396 | 1774 tests, 1772 pass, 2 fail (`idle room expires…`, `wayoff restored reveal clocks…`: timing flakes under load) |
| `npm test` with Slam Deck (final run on the committed tree) | **1798 tests, 1798 pass, 0 fail.** An earlier run under heavier load had 3 timing failures (`idle room expires…`, a baseline flake; `a player who leaves for good mid-phase…` and `Floor Time preserves a paused second speech…`, which passed 9/9 when re-run on their own) |
| `test/slam-deck-game.test.js`, `test/slam-deck-http.test.js` | 21/21 pass |
| `scripts/slam-deck-browser.mjs` | Pass: three players to the end of a 15-bout match (phones 320×568 portrait, 568×320 landscape, 375×667 reduced motion; Fire TV 1280×720 with D-pad), privacy and fit checks, then an eight-player reveal fit check |
| `scripts/tv-all-modes-browser.mjs`, filtered locally to Slam Deck | Pass at TV 1280×720, 1920×1080 and phone 390×844 |
| Other browser suites against a local server: `launcher`, `tv-home-remote`, `game-guide`, `lobby-picker`, `carousel-info`, `play-controls`, `card-table` | All pass (31 game previews, 31 guides, 32 home/carousel tiles) |

Count-asserting tests were updated deliberately: `test/bank-discovery.test.js`, `test/elevenlabs-batch.test.js`, `test/show-scenes.test.js`, `test/duo-hosts.test.js`, `test/learning-media.test.js` and `test/captain-controls.test.js`.

## Known limits and gaps

- **Not playtested.** Timings (8 s bell, 6 s choose, 5 s Signature, 7 s reveal) are provisional.
- Balance misses the brief's targets (above).
- Belt match, Tag teams, bots and a pause control were not built.
- No recorded voice, theme, sting or film.
- Art is first pass; name clearance outstanding.
- The 250 ms band uses server receipt time, so a player on a slow connection is at a disadvantage outside the band; Relaxed bell is the mitigation.
