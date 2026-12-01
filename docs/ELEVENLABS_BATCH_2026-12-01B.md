# ElevenLabs batch B, 1 December 2026

**Owner direction (1 December 2026):** "Let's keep adding more lines, more dialogue and more questions, as well as better quality of the site", and use the ElevenLabs subscription fully while it lasts. This second batch of the day spends most of what was left after [the first batch](ELEVENLABS_BATCH_2026-12-01.md) on the calls a normal game night repeats most, and stages the next big batch for when the allowance resets on 26 December 2026 ([the staged plan](ELEVENLABS_STAGED_2026-12-26.md)).

Same rules as every host line: pre-recorded only (no runtime AI); captions show the exact words; one narration channel, so nothing overlaps; no line holds up a timer; TV only, Sound on, phones silent; every game stays fully playable with sound off; no line names a player, reads anything a player typed or hints at anything before its public reveal; original copy in British English; no real people, no impressions.

**Status:** recorded, mastered, wired and tested on the local branch `work/voice-b` (from `main` a0295b3). Not pushed, not reviewed, not merged, not deployed. Nobody has listened to the takes: each was accepted on the API's line timings and the mastering measurements only.

## What was recorded now: 107 takes

`public/host-calls-2026-12-01b.js` holds the lines (`fifthPass`, `sixthPass`); `public/duo-scripts.js` appends them after the existing variants, so every earlier recording key keeps its number. The triggers are unchanged: each pool below already had one (`momentFor` in `public/moment-calls.js`, `reactionFor` in `public/show-moments.js`, `raceCommentary` and `showCommentary` in `public/app.js`). Takes with a Poppy line were recorded at `--stability=1` so her British accent holds; Max and Vince kept 0.5, as before.

### How the pools were chosen

`sayReaction` rotates through a pool in order for the whole night, so a line repeats once a trigger has fired more times than the pool has variants. The table models a normal night (two quiz-style games, two or three party games, one Bank or race), with defaults from the game settings. A ratio above 1 means the room hears a repeat inside a single game.

| Trigger (pool) | Fires per game (typical) | Variants before | Plays per variant per game, before → after |
|---|---|---|---|
| Bank: a player banks (`bank-banked`) | about 15 (six players to 30) | 6 | 2.5 → 1.4 |
| Sketch Sprint: first correct guess, every turn (`sketch-first`) | about 12 | 5 | 2.4 → 1.3 |
| Punchline Party and Fill the Blank: vote opens, every round (`funny-vote`, one pool for both games) | 8 per game, 16 if both are played | 4 | 2.0 → 1.0 |
| Top Answers: guess phase, every round (`top-guess`) | 8 | 4 | 2.0 → 1.1 |
| Rare Find: review, every round (`rare-review`) | 8 | 4 | 2.0 → 1.1 |
| Quiz reveals shared by eight quiz games (`everybody`, `streak`) | about 15 and 9 over a night | 10, 7 | 1.5 / 1.3 → 1.1 / 0.9 |
| Quiz Race: ram, boost, lead change (5 to 9 s apart) | about 6 each | 4, 4, 5 | 1.5 / 1.5 / 1.2 → 0.9 / 0.9 / 0.9 |
| Fork in the Tracks: sabotage, judge, lever, every round | about 6 each | 4 | 1.5 → 1.0 |
| Spotlight Wheel: advice given, every turn (`spotlight-over`) | about 6 | 4 | 1.5 → 1.0 |
| Floor Time: second speaker, vote, every debate | about 6 | 4 | 1.5 → 1.0 |
| Shade: third clue, every round (`shade-final`) | about 6 | 4 | 1.5 → 1.0 |
| Bank: a lost run (`bank-bust`), a run of four (`bank-streak`) | about 8, 5 | 7, 5 | 1.1 / 1.0 → 0.8 / 0.7 |
| Board Race corner; Spin the Wheel spin; Dice Rally doubles and triples; More or Less out; Colour Circuit last card | 4 to 7 | 4 to 6 | about 1.2 → 0.9 |
| Every-round reveals in Spot the Bluff, Same Page, Top Answers, Spotlight, Shade, Floor Time, Punchline | 2 to 6 per outcome | 4 to 5 | about 1.0 → 0.8 |

Once-a-game pools (kick-offs, finales, last rounds, halfway, final question, pauses) have five to ten variants and are heard once per game, so they were left for the staged batch.

### Every pool deepened

| Pool | Variants before → after | Spoken by | Example new line |
|---|---|---|---|
| `react-bank-banked` | 6 → 11 | Poppy, Max | Banked! Those points aren't going anywhere. |
| `react-bank-bust` | 7 → 10 | Poppy, Max | Oh no! That whole run slips away. |
| `react-bank-streak` | 5 → 7 | Max, Poppy | Four correct calls. The bank is calling! |
| `react-bluff-vote` | 5 → 7 | Max, Poppy | One of these answers is a fib. Spot it. |
| `react-board-corner` | 4 → 6 | Poppy, Max | Right on the corner! Enjoy that power-up. |
| `react-board-junction` | 4 → 6 | Max, Poppy | A fork in the road. Which way, team? |
| `react-brain-out` | 4 → 6 | Max, Poppy | Out of lives, and off the ladder. |
| `react-circuit-lastcard` | 5 → 7 | Poppy, Max | Last card! Everybody watch out. |
| `react-dice-double` | 4 → 5 | Poppy | Double points! It's worth twice as much. |
| `react-dice-triple` | 4 → 5 | Max | Triple points! Get this right and it counts three times. |
| `react-everybody` | 10 → 14 | Max, Poppy | All of you! I may have to start writing harder questions. |
| `react-floor-close` | 4 → 5 | Max | One vote in it! That could have gone either way. |
| `react-floor-second` | 4 → 6 | Max, Poppy | Thank you. Now, the case for the other side. |
| `react-floor-tie` | 4 → 5 | Poppy | Level! The room is perfectly split. |
| `react-floor-verdict` | 4 → 5 | Poppy | The votes are in. A clear winner this time! |
| `react-floor-vote` | 4 → 6 | Poppy, Max | Both speeches done. Who won you over? |
| `react-funny-landslide` | 4 → 6 | Poppy, Max | Every single vote! What a line. |
| `react-funny-tie` | 4 → 6 | Max, Poppy | A dead heat! The room really could not decide. |
| `react-funny-vote` | 4 → 8 | Poppy, Max | Everyone's in! Read them, then vote for the funniest. |
| `react-funny-votes` | 5 → 8 | Max, Poppy | The votes are counted! Let's see who wrote them. |
| `react-grid-right` | 6 → 7 | Poppy | Correct! What a brave pick. |
| `react-grid-wrong` | 6 → 7 | Max | Oh, wrong answer. A tough tile, that one. |
| `react-look-blank` | 4 → 5 | Max | Nothing on the board this time. Tricky cards. |
| `react-look-haul` | 4 → 5 | Poppy | What a turn! So many words. |
| `react-moreless-out` | 4 → 6 | Poppy, Max | Wrong side for a few of you. Off to the sidelines. |
| `react-nobody` | 10 → 12 | Max, Poppy | Not a soul. I'll let the answer speak for itself. |
| `react-onlyone` | 10 → 12 | Max, Poppy | One correct answer out of the lot. Very nice. |
| `react-potato-burned` | 6 → 7 | Max | Time! Somebody is left holding a very hot potato. |
| `react-race-boost` | 4 → 7 | Vince | Boost! They are absolutely flying now! |
| `react-race-close` | 4 → 5 | Vince | Bumper to bumper at the front! Who will blink first? |
| `react-race-fire` | 4 → 5 | Vince | Five on the spin! This kart is burning up the track! |
| `react-race-lead` | 5 → 7 | Vince | Swapping places at the front! What a race! |
| `react-race-miss` | 4 → 5 | Vince | Missed! That nudge went nowhere. |
| `react-race-ram` | 4 → 7 | Vince | Bang! They've given them a nudge! |
| `react-rare-review` | 4 → 7 | Max, Poppy | One or two answers need a quick look. |
| `react-rare-unique` | 4 → 6 | Poppy, Max | Nobody else had that one! A true rare find. |
| `react-relic-down` | 5 → 6 | Max | A hero is out! The arena gets smaller. |
| `react-samepage-big` | 4 → 6 | Poppy, Max | A big group thinking alike. Lovely! |
| `react-samepage-none` | 5 → 6 | Poppy | Not one match! Every answer different. |
| `react-shade-final` | 4 → 6 | Poppy, Max | One last clue. Where will you place your final guess? |
| `react-shade-miles` | 4 → 5 | Max | Nowhere near! That shade was hiding well. |
| `react-shade-near` | 4 → 6 | Max, Poppy | Close! A few guesses right around it. |
| `react-sketch-first` | 5 → 9 | Poppy, Max | There's the first right guess! Keep at it, everyone. |
| `react-sketch-nobody` | 4 → 5 | Poppy | Nobody guessed it! A true mystery drawing. |
| `react-spotlight-over` | 4 → 6 | Poppy, Max | The advice is in. Now it is all on you, contestant. |
| `react-spotlight-right` | 5 → 7 | Max, Poppy | Correct! The spotlight suits you. |
| `react-spotlight-wrong` | 5 → 7 | Poppy, Max | Not this time. A tricky one, that. |
| `react-streak` | 7 → 10 | Poppy, Max | Three right in a row! Somebody is in the zone. |
| `react-top-clear` | 5 → 7 | Max, Poppy | There's the room's top answer! Who saw it coming? |
| `react-top-guess` | 4 → 7 | Max, Poppy | The poll is in. Now, what did most of the room pick? |
| `react-tracks-judge` | 4 → 6 | Poppy, Max | Driver, the lever is yours. Listen carefully. |
| `react-tracks-lever` | 4 → 6 | Max, Poppy | The lever moves! The trolley rolls on. |
| `react-tracks-sabotage` | 4 → 6 | Max, Poppy | Your turn to cause trouble on the other track. |
| `react-wheel-spin` | 6 → 8 | Max, Poppy | Round she goes. No peeking! |

Mastering: `scripts/master-audio.mjs` mastered all 107 (duo ×1.08 tempo to −15 LUFS, captions rescaled to the faster take). No take ended more than 0.6 s after its last caption.

## After Hours host lines: the selection change (implemented now)

An After Hours room should hear grown-up host lines, and a Family room never should. This is now in place, with no adult take recorded yet:

- `hostPoolFor(state, game, kind)` in `public/duo-scripts.js` picks the pool for every `momentFor` moment. It returns the adult pool (`react-ah-<game>-<kind>-<n>`) only when `state.afterDark === true`, the mode is one of the six `afterHoursModes`, and that moment has recorded adult lines; otherwise it returns the family pool. `showCommentary` in `public/app.js` now goes through it.
- Recorded adult lines live in `afterHoursCalls`, which is built only from `public/host-calls-2026-12-26.js` (written by the recorder after each take lands). It is empty today, so every After Hours room still hears the existing family lines.
- Read-aloud: `public/prompt-recordings.js` gains clip names `ah-punchline`, `ah-cards`, `ah-samepage`, `ah-debate` and `ah-debate-option`. `publicPrompt` looks an After Hours prompt up only under those names, and a family prompt only under the family names, so neither room can play the other's recording. None is recorded, so After Hours prompts are still read by the device voice. Spot the Bluff and Fork in the Tracks prompts are still never read.

## Credit ledger

Balances from `GET /v1/user/subscription` (Creator tier, 127,048 a month, resets 26 December 2026 at 08:47 UTC).

| Step | Takes | Script characters | Credits used | Left afterwards |
|---|---|---|---|---|
| Start of this batch | | | | **3,041** |
| Fifth pass, Max and Vince only (stability 0.5) | 40 | 2,110 | 668 | 2,373 |
| Fifth pass, takes with Poppy (stability 1) | 32 | 1,703 | 636 | 1,737 |
| Sixth pass, Max and Vince only (stability 0.5) | 19 | 1,004 | 373 | 1,364 |
| Sixth pass, takes with Poppy (stability 1) | 16 | 785 | 663 | 701 |
| Late billing that appeared after the last run | | | 124 | **577** |
| **Total** | **107** | **5,602** | **2,464** | **577** |

**The reserve fell short of the 1,000 asked for: 577 credits remain.** The balance endpoint lags behind the recordings, so the first run looked like 0.32 credits per character; the second pass was sized on that rate, and the true average came out at 0.44 (in line with the first batch's 0.45). About 577 credits cover roughly 1,200 characters of retakes, about 20 short takes. For the 26 December batch, the plan budgets at 0.5 credits per character and re-reads the balance a few minutes after each run.

## Known limits

- **Not listened to.** Please listen to a sample of each deepened pool on a real TV, Poppy's especially.
- **Pools still thin for heavy nights:** Bank's Joker (7) and bust (10) and Quiz Race's calls hold up for one game, but a long Bank session will still repeat. The staged batch adds two to three more to every pool.
- **Family prompts added since the first batch** (about 400 by today's count, as content workers add more) have no clip and use the device voice until the staged top-up runs.

## Tests

New: `test/voice-batch-b.test.js`: the 107 takes are recorded, mastered and in their pools without renumbering earlier keys; the staged file is marked NOT RECORDED and no runtime file (anything in `public/` or the server's root modules) loads it; a staged line can only be in a live pool if its mp3 and timings exist; staged lines are clean, short, original to their pool, in the right voices, and family lines are family-safe; the staged batch covers every pool and is about 120,000 characters with its read-aloud decks; the After Hours pools match the moments the six After Hours games reach; `hostPoolFor` gives adult lines only to an After Hours room in an After Hours game and falls back to the family pool; After Hours read-aloud clips and family clips never cross; the plan names its commands. The existing `test/elevenlabs-batch.test.js` and `test/duo-hosts.test.js` pass unchanged, and the full `npm test` passes.
