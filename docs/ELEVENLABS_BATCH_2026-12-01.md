# ElevenLabs batch, 1 December 2026

**Owner direction (1 December 2026):** use the remaining ElevenLabs Creator credits before the membership lapses, with as much detail and as many of the plan's features as possible. The owner approved the spend. Everything here is pre-recorded: there is still no runtime AI, captions show the exact words, nothing overlaps (every line goes through the existing single narration channel and is skipped if someone is already talking), no line holds up a timer, phones stay silent, sound stays opt-in on the TV, and every game remains fully playable with sound off.

**Status:** recorded, mastered, wired and tested on the local branch `work/elevenlabs-batch` (from `main` 12c2a0a). Not pushed, not reviewed, not merged and not deployed. Nobody has listened to any of it on a real TV: listening was not possible in this session, so every take is checked only by the API's line timings and by the mastering ledger.

## What was made

| Feature (ElevenLabs API) | What | Where it plays |
|---|---|---|
| Text to dialogue, `eleven_v3`, audio tags | 653 new host takes in the established voices (Max, Poppy, Baz, Clive, Vince, Count Vesper); 3 card-game intros; 4 guides; 3 skip quips | TV only, Sound on, through `sayReaction` and the existing narration queue, with exact captions |
| Text to speech, `eleven_v3` | 515 Floor Time clips (152 family prompts and every choice) | TV "Read questions", Floor Time |
| Text to speech, `eleven_v3` | 1,634 party-prompt clips: Same Page, Top Answers, Rare Find, Punchline Party, Fill the Blank, More or Less (questions and answers) | TV "Read questions" for those games |
| Sound effects (`/v1/sound-generation`) | 25 game-specific effects and 3 title stings | TV only, Sound on (`gameSfxFor` in `public/moment-calls.js`) |
| Music (`/v1/music`) | 45-second themes for Bank, Relic Riot and Colour Circuit | Carousel and quietly under the game, as for every other game |

Poppy's takes (any take with a Poppy line, and every clip she reads) were recorded at `--stability=1` (robust), as asked, so her accent holds. Max and the guests kept the default 0.5 so they keep their established delivery. No voice was cloned or designed; no new voices were added.

## How it is wired

- **Lines:** `public/host-calls-2026-12-01.js` holds every new line. `public/duo-scripts.js` appends them to the existing pools, so every existing recording key keeps its number (`react-<pool>-<kind>-<n>`), and the new pools are registered for recording automatically (`reactionTakes`).
- **Triggers:** `momentFor` in `public/moment-calls.js` (pure, tested) decides the new Max-and-Poppy calls: pause and resume; finale (one per game without its own finishing call); kick-off (after the title sting, for games without an opening call); last round; and new game pools for Shade, Don't Look!, Grid Gambit, More or Less, Floor Time, Bank, Relic Riot and Colour Circuit. `public/app.js` adds Baz and Clive's opening and final bell in Knockout and the joint-closest call in So Close and Way Off. Everything else (more variants) uses triggers that already existed.
- **Privacy:** every new trigger reads only what the TV already shows: revealed results and counts, accepted card events (Bank and the card tables are called once per server revision, never from a hand), round numbers and the pause flag. No line names a player, reads anything a player typed, or speaks during a describer's turn in Don't Look!. Finale lines never say who won. Card events are only those in the public view.
- **Effects:** `gameSfxFor(before, next)` in `public/moment-calls.js` returns the effects owed for a state change; `soundMoments` in `public/app.js` plays them (host only, Sound on) and warms each game's set when it starts.
- **Read-aloud clips:** `public/debate-recordings.js` now merges `public/debate-recordings-2026-12-01.js` (the exact recorded wording). `public/prompt-recordings.js` finds a party-prompt clip by an FNV-1a hash of the game and the exact prompt; an edited or new prompt, and every After Hours prompt, falls back to the device voice. Bluff and Hot Potato prompts are still never read.
- **Themes and stings:** `themedShowIds` in `public/game-media.js` gives Bank, Relic Riot and Colour Circuit their own theme and title sting without claiming a film. Their guides now say "captions and recorded hosts", as do More or Less's.
- **Mastering:** `scripts/master-audio.mjs` (duo ×1.08 tempo to −15 LUFS, effects −14, music −20) now also masters the read-aloud folders `debate/` and `prompts/` to −16 LUFS at natural pace. That pass also levelled the 36 hand-recorded Floor Time clips, which were never mastered before.
- **Scripts:** `scripts/generate-duo-voices.mjs` (unchanged), new `scripts/generate-debate-clips.mjs` and `scripts/generate-prompt-clips.mjs`, and new prompts in `scripts/generate-sfx.mjs` and `scripts/generate-game-music.mjs`. Every asset is listed in `docs/BRANDING_ASSETS.md`.

## Audit: where the show was silent or repetitive

Before this batch, 343 takes were recorded. Every game had an introduction except Bank, Relic Riot and Colour Circuit; every game had a guide except those three and More or Less (retired after its rule change). Reaction calls existed for the quiz rounds, Knockout, Quiz Race, Bloodmoon, Board Race, Way Off, Catch Up, the closest-number reveal, Showdown's captains and the party games, mostly with two to five variants. **Silent:** Shade, Don't Look!, Grid Gambit, More or Less, Floor Time, Bank, Relic Riot and Colour Circuit had no in-game calls at all; no game had a finale line, a pause line, or a kick-off or last-round call outside a few party games; Knockout had no opening or final bell; the three card games had no theme, sting or effects. After this batch there are 1,006 recorded takes. The table counts reaction takes a game can hear (shared quiz pools and the pause pool count for each game that uses them).

| Game | Intro | Guide | Reaction takes before | After | Moments added or deepened (variants before→after) |
|---|---|---|---|---|---|
| Classic Quiz | yes → yes | yes → yes | 35 | 85 | quiz everybody 5→10, quiz final 4→7, finale 0→5, quiz halfway 4→7, kickoff 0→5, quiz knockedout 4→7, quiz noanswers 4→7, quiz nobody 5→10, quiz onlyone 5→10, paused 0→5, resumed 0→5, quiz streak 4→7 |
| Spin the Wheel | yes → yes | yes → yes | 39 | 91 | quiz everybody 5→10, quiz final 4→7, finale 0→5, quiz halfway 4→7, kickoff 0→5, quiz knockedout 4→7, quiz noanswers 4→7, quiz nobody 5→10, quiz onlyone 5→10, paused 0→5, resumed 0→5, quiz streak 4→7, spin 4→6 |
| Board Race | yes → yes | yes → yes | 51 | 103 | corner 3→4, fifty 2→4, finish 2→4, half 2→4, junction 3→4, points 2→4, skip 2→4, quiz everybody 5→10, quiz final 4→7, quiz halfway 4→7, quiz knockedout 4→7, quiz noanswers 4→7, quiz nobody 5→10, quiz onlyone 5→10, paused 0→5, resumed 0→5, quiz streak 4→7 |
| Dice Rally | yes → yes | yes → yes | 41 | 97 | double 2→4, single 2→4, triple 2→4, quiz everybody 5→10, quiz final 4→7, finale 0→5, quiz halfway 4→7, kickoff 0→5, quiz knockedout 4→7, quiz noanswers 4→7, quiz nobody 5→10, quiz onlyone 5→10, paused 0→5, resumed 0→5, quiz streak 4→7 |
| Knockout | yes → yes | yes → yes | 17 | 53 | decider 1→3, everybody 2→4, firstround 2→3, halfway 1→3, knockedout 3→5, levelup 2→4, noanswers 1→3, nobody 2→4, onlyone 1→4, opening 0→3, streak 1→3, winner 0→3, paused 0→5, resumed 0→5 |
| Punchline Party | yes → yes | yes → yes | 13 | 40 | finale 0→5, final 2→4, landslide 2→4, tie 2→4, vote 3→4, votes 2→5, write 2→4, paused 0→5, resumed 0→5 |
| Fill the Blank | yes → yes | yes → yes | 13 | 40 | finale 0→5, final 2→4, landslide 2→4, tie 2→4, vote 3→4, votes 2→5, write 2→4, paused 0→5, resumed 0→5 |
| Fork in the Tracks | yes → yes | yes → yes | 8 | 36 | finale 0→5, last 0→5, paused 0→5, resumed 0→5, judge 2→4, lever 2→4, sabotage 2→4, start 2→4 |
| Spot the Bluff | yes → yes | yes → yes | 9 | 39 | caught 2→5, escaped 2→5, vote 3→5, write 2→4, finale 0→5, last 0→5, paused 0→5, resumed 0→5 |
| Bloodmoon | yes → yes | yes → yes | 34 | 64 | bitten 4→6, caught 3→5, day 4→8, night 5→9, nobody 2→4, onevampire 1→3, roles 2→4, safe 3→5, vampires 2→4, village 2→4, vote 3→7, wrong 3→5 |
| Hot Potato | yes → yes | yes → yes | 12 | 31 | paused 0→5, resumed 0→5, burned 3→6, minute 3→5, start 3→5, twenty 3→5 |
| Quiz Race | yes → yes | yes → yes | 24 | 55 | paused 0→5, resumed 0→5, blocked 2→4, boost 2→4, close 2→4, finish 2→4, fire 2→4, lead 3→5, miss 2→4, ram 3→4, sprint 2→4, start 2→4, turbo 2→4 |
| Team Showdown | yes → yes | yes → yes | 66 | 120 | quiz everybody 5→10, quiz final 4→7, finale 0→5, quiz halfway 4→7, kickoff 0→5, quiz knockedout 4→7, quiz noanswers 4→7, quiz nobody 5→10, quiz onlyone 5→10, paused 0→5, resumed 0→5, lead 2→4, level 2→4, quiz streak 4→7 |
| Same Page | yes → yes | yes → yes | 9 | 38 | finale 0→5, last 0→5, paused 0→5, resumed 0→5, all 2→5, big 2→4, none 2→5, write 3→4 |
| Spotlight Wheel | yes → yes | yes → yes | 10 | 42 | finale 0→5, last 0→5, paused 0→5, resumed 0→5, contestant 2→4, expert 2→4, over 2→4, right 2→5, wrong 2→5 |
| Brain Ladder | yes → yes | yes → yes | 12 | 39 | allright 2→4, last 2→4, level 2→4, nobody 2→4, out 2→4, top 2→4, finale 0→5, paused 0→5, resumed 0→5 |
| Top Answers | yes → yes | yes → yes | 10 | 41 | finale 0→5, last 0→5, paused 0→5, resumed 0→5, clear 2→5, guess 2→4, poll 2→4, tie 2→4, unanimous 2→4 |
| Rare Find | yes → yes | yes → yes | 9 | 36 | finale 0→5, last 0→5, paused 0→5, resumed 0→5, review 3→4, shared 2→4, unique 2→4, write 2→4 |
| So Close | yes → yes | yes → yes | 37 | 92 | closest exact 2→4, closest tie 0→3, quiz everybody 5→10, quiz final 4→7, finale 0→5, quiz halfway 4→7, kickoff 0→5, quiz knockedout 4→7, quiz noanswers 4→7, quiz nobody 5→10, quiz onlyone 5→10, paused 0→5, resumed 0→5, quiz streak 4→7 |
| Way Off | yes → yes | yes → yes | 45 | 103 | closest exact 2→4, closest tie 0→3, quiz everybody 5→10, quiz final 4→7, quiz halfway 4→7, kickoff 0→5, quiz knockedout 4→7, quiz noanswers 4→7, quiz nobody 5→10, quiz onlyone 5→10, paused 0→5, resumed 0→5, quiz streak 4→7, finaltwo 3→5, out 3→7, winner 2→4 |
| Catch Up | yes → yes | yes → yes | 7 | 35 | caught 2→5, escaped 2→5, target 3→5, finale 0→5, kickoff 0→5, paused 0→5, resumed 0→5 |
| Shade | yes → yes | yes → yes | 0 | 40 | finale 0→5, last 0→5, paused 0→5, resumed 0→5, bullseye 0→5, clue 0→3, final 0→4, miles 0→4, near 0→4 |
| Don’t Look! | yes → yes | yes → yes | 0 | 40 | finale 0→5, last 0→5, act 0→4, blank 0→4, both 0→4, haul 0→4, speak 0→4, paused 0→5, resumed 0→5 |
| Sketch Sprint | yes → yes | yes → yes | 8 | 37 | finale 0→5, last 0→5, paused 0→5, resumed 0→5, cracked 2→4, draw 2→4, first 2→5, nobody 2→4 |
| More or Less | yes → yes | no → yes | 0 | 44 | finale 0→5, last 0→5, allright 0→4, lastone 0→4, open 0→4, out 0→4, reprieve 0→4, shared 0→4, paused 0→5, resumed 0→5 |
| Grid Gambit | yes → yes | yes → yes | 0 | 44 | finale 0→5, big 0→3, right 0→6, timeout 0→4, wrong 0→6, kickoff 0→5, last 0→5, paused 0→5, resumed 0→5 |
| Floor Time | yes → yes | yes → yes | 0 | 49 | finale 0→5, close 0→4, landslide 0→4, second 0→4, tie 0→4, verdict 0→4, vote 0→4, kickoff 0→5, last 0→5, paused 0→5, resumed 0→5 |
| Bank | no → yes | no → yes | 0 | 49 | banked 0→6, bust 0→7, joker 0→7, streak 0→5, stretch 0→4, finale 0→5, kickoff 0→5, paused 0→5, resumed 0→5 |
| Relic Riot | no → yes | no → yes | 0 | 28 | finale 0→5, paused 0→5, resumed 0→5, down 0→5, start 0→4, storm 0→4 |
| Colour Circuit | no → yes | no → yes | 0 | 28 | lastcard 0→5, start 0→4, surge 0→4, finale 0→5, paused 0→5, resumed 0→5 |

Welcome: welcome and welcome-back recorded before and after; skip quips 3 → 6.
Totals: 343 recorded takes before, 1006 after.

The lobby keeps its house music and the existing welcome; the welcome gained three more skip quips. The finale music and fanfare are unchanged; each game now adds one spoken finale line (Board Race, Way Off, Bloodmoon, Quiz Race, Hot Potato and Knockout keep their own finishing calls).

## Every new or deepened pool

The full text of every line is in `public/host-calls-2026-12-01.js`; the recording key is the pool name plus the variant number. Speakers: Max and Poppy unless shown.

| Pool (`react-…`) | Variants before → after | New lines spoken by | Trigger | Example new line |
|---|---|---|---|---|
| `react-bank-banked` | 0 → 6 | Max, Poppy | Bank, once per accepted card action: Joker, banked, a lost run of 2+, a run of four, entering the final stretch | Banked! Safe from a wrong call, at least. |
| `react-bank-bust` | 0 → 7 | Max, Poppy | Bank, once per accepted card action: Joker, banked, a lost run of 2+, a run of four, entering the final stretch | Oof! The run is gone. |
| `react-bank-joker` | 0 → 7 | Poppy, Max | Bank, once per accepted card action: Joker, banked, a lost run of 2+, a run of four, entering the final stretch | The Joker! Bank and run, all gone! |
| `react-bank-streak` | 0 → 5 | Poppy, Max | Bank, once per accepted card action: Joker, banked, a lost run of 2+, a run of four, entering the final stretch | Four in a row! Bank it or push on? |
| `react-bank-stretch` | 0 → 4 | Max, Poppy | Bank, once per accepted card action: Joker, banked, a lost run of 2+, a run of four, entering the final stretch | Past the last bank! Now they have to push on. |
| `react-bluff-caught` | 2 → 5 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Caught red-handed! Nice detective work. |
| `react-bluff-escaped` | 2 → 5 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Fooled you all! What a performance. |
| `react-bluff-vote` | 3 → 5 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Somebody is fibbing. Who could it be? |
| `react-bluff-write` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | One of you is in the dark. Act natural. |
| `react-board-corner` | 3 → 4 | Max | Board Race (`showCommentary`): corner reward, junction, power-ups, finish | Corner square! Power-up collected. |
| `react-board-fifty` | 2 → 4 | Max, Poppy | Board Race (`showCommentary`): corner reward, junction, power-ups, finish | Fifty-fifty. Two answers gone. No pressure now. |
| `react-board-finish` | 2 → 4 | Max, Poppy | Board Race (`showCommentary`): corner reward, junction, power-ups, finish | Into the centre! That's the race won! |
| `react-board-half` | 2 → 4 | Max, Poppy | Board Race (`showCommentary`): corner reward, junction, power-ups, finish | Half points dropped on a rival. Cheeky! |
| `react-board-junction` | 3 → 4 | Poppy | Board Race (`showCommentary`): corner reward, junction, power-ups, finish | Left or right? The junction awaits. |
| `react-board-points` | 2 → 4 | Poppy, Max | Board Race (`showCommentary`): corner reward, junction, power-ups, finish | Double points armed. Get this one right and it really counts. |
| `react-board-skip` | 2 → 4 | Poppy, Max | Board Race (`showCommentary`): corner reward, junction, power-ups, finish | Swapped! A brand new question coming up. |
| `react-brain-allright` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Everyone solved it! Big brains. |
| `react-brain-last` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | One climber left! Can they reach the top? |
| `react-brain-level` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | First puzzle. Think it through. |
| `react-brain-nobody` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Nobody cracked that one. Tough puzzle. |
| `react-brain-out` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Out of lives. Off the ladder they go. |
| `react-brain-top` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | The top rung. The hardest one yet. |
| `react-catch-caught` | 2 → 5 | Max, Poppy | Catch Up: target set, caught, escaped | Gotcha! The chasers reel them in! |
| `react-catch-escaped` | 2 → 5 | Poppy, Max | Catch Up: target set, caught, escaped | They made it! The chasers fall short. |
| `react-catch-target` | 3 → 5 | Max, Poppy | Catch Up: target set, caught, escaped | There's the target. Chasers, go and get it. |
| `react-circuit-lastcard` | 0 → 5 | Max, Poppy | Colour Circuit: game start, a player down to one card, a Surge (+4) | Last card! Somebody is one away. |
| `react-circuit-start` | 0 → 4 | Poppy, Max | Colour Circuit: game start, a player down to one card, a Surge (+4) | Cards are dealt! Match that centre card. |
| `react-circuit-surge` | 0 → 4 | Poppy, Max | Colour Circuit: game start, a player down to one card, a Surge (+4) | A Surge! Four extra cards. Ouch! |
| `react-close-exact` | 2 → 4 | Max, Poppy | So Close and Way Off reveal: exact guess, or joint closest (new) | Exactly right! Not a single digit out. |
| `react-close-tie` | 0 → 3 | Poppy, Max | So Close and Way Off reveal: exact guess, or joint closest (new) | Joint closest! Nobody could split those guesses. |
| `react-count-bitten` | 4 → 6 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | The bell tolls at dawn. One door did not open this morning. |
| `react-count-caught` | 3 → 5 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | The village chose well. One creature of the night is gone. |
| `react-count-day` | 4 → 8 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | The fog lifts. Speak your suspicions, Hollowmere. |
| `react-count-night` | 5 → 9 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | Close your eyes, Hollowmere. Something stirs among the rooftops. |
| `react-count-nobody` | 2 → 4 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | Arguments, but no agreement. Everyone stays. For now. |
| `react-count-onevampire` | 1 → 3 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | Only one vampire left. It is very, very careful now. |
| `react-count-roles` | 2 → 4 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | A card for each of you. Read it. Then hide it in your heart. |
| `react-count-safe` | 3 → 5 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | Every door opens at dawn. How very disappointing. |
| `react-count-vampires` | 2 → 4 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | Hollowmere falls. Sleep tight, if you can. |
| `react-count-village` | 2 → 4 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | Hollowmere is free. The dawn is yours, villagers. |
| `react-count-vote` | 3 → 7 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | The square is full. Point your finger, on your phone. |
| `react-count-wrong` | 3 → 5 | Count Vesper | Bloodmoon public beats (`bloodmoonBeat`): roles, night, dawn bitten/safe, day, vote, verdict caught/wrong/nobody, one vampire left, village or vampires win | Oh dear. An honest soul, sent packing. |
| `react-dice-double` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Doubled! Make it count. |
| `react-dice-single` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | A single. Nice and gentle. |
| `react-dice-triple` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Triple! This question is worth a lot. |
| `react-everybody` | 5 → 10 | Max, Poppy | quiz reveal or question (`reactionFor` in `show-moments.js`): nobody/everybody/only one right, a three-in-a-row streak, no answers, last question, halfway, a knockout | Clean sweep! Not a single slip. |
| `react-final` | 4 → 7 | Max, Poppy | quiz reveal or question (`reactionFor` in `show-moments.js`): nobody/everybody/only one right, a three-in-a-row streak, no answers, last question, halfway, a knockout | Final question. Deep breaths, everybody. |
| `react-finale-bank` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | The target is reached! That's the game of Bank. |
| `react-finale-bluff` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | Every bluff exposed. Or was it? Final scores! |
| `react-finale-brain` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | The climbing is over. Brains all round! Final scores. |
| `react-finale-cards` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | Every blank filled. Some of them... interestingly. |
| `react-finale-catchup` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | What a chase! Let's see the final result. |
| `react-finale-classic` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | That's the final whistle on the quiz! Let's see the scores. |
| `react-finale-colourcircuit` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | Circuit complete! That's the game. |
| `react-finale-debate` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | The floor is closed. What a lot of persuasive talk! |
| `react-finale-dice` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | The dice are back in the box. Final scores, please! |
| `react-finale-dontlook` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | You can all look now! That's the game. |
| `react-finale-gridgambit` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | That's the grid done! Let's see the final scores. |
| `react-finale-moreless` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | That's the last comparison. Here are the final results. |
| `react-finale-punchline` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | That's the last laugh. Let's see the funniest person here. |
| `react-finale-rare` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | The treasure hunt is over. Let's count the gems. |
| `react-finale-relicriot` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | The dust settles in the Moonmoss Arena! |
| `react-finale-samepage` | 0 → 5 | Poppy, Max | the game enters `finished` (games without their own finishing call); never names the winner | What a lot of like minds. Let's see the final scores. |
| `react-finale-shade` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | The last colour is found. What a palette! |
| `react-finale-showdown` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | Full time in the Showdown! Which team takes it? |
| `react-finale-sketch` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | Pencils down, artists! That's the last drawing. |
| `react-finale-soclose` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | That's the last number. Who was closest all game? |
| `react-finale-spotlight` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | The spotlight dims. Let's see how everyone did. |
| `react-finale-topanswers` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | Survey complete! Who knows this room best? |
| `react-finale-tracks` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | The trolley has finally stopped. Phew. |
| `react-finale-wheel` | 0 → 5 | Max, Poppy | the game enters `finished` (games without their own finishing call); never names the winner | The wheel has stopped for good. Let's see who it favoured. |
| `react-floor-close` | 0 → 4 | Poppy, Max | Floor Time: second speaker, vote, verdict (tie, landslide, one-vote win, clear win) | Won by a single vote! Close one. |
| `react-floor-landslide` | 0 → 4 | Poppy, Max | Floor Time: second speaker, vote, verdict (tie, landslide, one-vote win, clear win) | A unanimous verdict! What a speech. |
| `react-floor-second` | 0 → 4 | Poppy, Max | Floor Time: second speaker, vote, verdict (tie, landslide, one-vote win, clear win) | Thank you! Over to our second speaker. |
| `react-floor-tie` | 0 → 4 | Max, Poppy | Floor Time: second speaker, vote, verdict (tie, landslide, one-vote win, clear win) | A dead heat! The room is split. |
| `react-floor-verdict` | 0 → 4 | Max, Poppy | Floor Time: second speaker, vote, verdict (tie, landslide, one-vote win, clear win) | The audience has spoken. Points to the winner. |
| `react-floor-vote` | 0 → 4 | Max, Poppy | Floor Time: second speaker, vote, verdict (tie, landslide, one-vote win, clear win) | Both sides heard. Audience, vote on your phone. |
| `react-funny-final` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Final round! Double points for every vote. |
| `react-funny-landslide` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Every vote! That one brought the house down. |
| `react-funny-tie` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Tied! Equally funny. Or equally daft. |
| `react-funny-vote` | 3 → 4 | Max | existing trigger in `momentFor` (unchanged) | Read them all. Then vote for the best. |
| `react-funny-votes` | 2 → 5 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Votes counted! Let's meet the writers. |
| `react-funny-write` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Write something funny. Or at least something. |
| `react-grid-big` | 0 → 3 | Poppy, Max | Grid Gambit: a level-6 tile opens (big); reveal of a level 4–6 tile (right, wrong); a timed-out tile | The top tile! Six hundred points on the line. |
| `react-grid-right` | 0 → 6 | Max, Poppy | Grid Gambit: a level-6 tile opens (big); reveal of a level 4–6 tile (right, wrong); a timed-out tile | Correct! Big points on the board. |
| `react-grid-timeout` | 0 → 4 | Max, Poppy | Grid Gambit: a level-6 tile opens (big); reveal of a level 4–6 tile (right, wrong); a timed-out tile | Out of time! That tile goes unanswered. |
| `react-grid-wrong` | 0 → 6 | Poppy, Max | Grid Gambit: a level-6 tile opens (big); reveal of a level 4–6 tile (right, wrong); a timed-out tile | Oh, not this time. That was a tough tile. |
| `react-halfway` | 4 → 7 | Max, Poppy | quiz reveal or question (`reactionFor` in `show-moments.js`): nobody/everybody/only one right, a three-in-a-row streak, no answers, last question, halfway, a knockout | We're halfway there. The second half starts now. |
| `react-kickoff-bank` | 0 → 5 | Max, Poppy | the game leaves the lobby, after the title sting (games without an opening call) | Cards shuffled. Let's play Bank! |
| `react-kickoff-catchup` | 0 → 5 | Poppy, Max | the game leaves the lobby, after the title sting (games without an opening call) | Let the chase begin! |
| `react-kickoff-classic` | 0 → 5 | Max, Poppy | the game leaves the lobby, after the title sting (games without an opening call) | Phones at the ready. Here comes question one! |
| `react-kickoff-debate` | 0 → 5 | Poppy, Max | the game leaves the lobby, after the title sting (games without an opening call) | The floor is open! Speakers, get ready. |
| `react-kickoff-dice` | 0 → 5 | Max, Poppy | the game leaves the lobby, after the title sting (games without an opening call) | Let's roll! Big numbers, big points. |
| `react-kickoff-gridgambit` | 0 → 5 | Max, Poppy | the game leaves the lobby, after the title sting (games without an opening call) | The grid is set. Pick your first tile! |
| `react-kickoff-showdown` | 0 → 5 | Poppy, Max | the game leaves the lobby, after the title sting (games without an opening call) | Teams, it's showtime! Every answer counts. |
| `react-kickoff-soclose` | 0 → 5 | Poppy, Max | the game leaves the lobby, after the title sting (games without an opening call) | Get your best guess ready. Closest wins! |
| `react-kickoff-wayoff` | 0 → 5 | Max, Poppy | the game leaves the lobby, after the title sting (games without an opening call) | Stay close, stay in. Way off, and you're out! |
| `react-kickoff-wheel` | 0 → 5 | Poppy, Max | the game leaves the lobby, after the title sting (games without an opening call) | Time to spin! Let's see where we start. |
| `react-knockedout` | 4 → 7 | Poppy, Max | quiz reveal or question (`reactionFor` in `show-moments.js`): nobody/everybody/only one right, a three-in-a-row streak, no answers, last question, halfway, a knockout | Out of hearts, I'm afraid. Brilliant effort, though. |
| `react-ko-decider` | 1 → 3 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Here we go. The decider. Closest guess takes the lot. |
| `react-ko-everybody` | 2 → 4 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Not a glove laid on anyone! Everybody through! |
| `react-ko-firstround` | 2 → 3 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Over already! Three questions and the bout is done! |
| `react-ko-halfway` | 1 → 3 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Halfway through the fight, and what a fight it is! |
| `react-ko-knockedout` | 3 → 5 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Timber! Down they go! |
| `react-ko-levelup` | 2 → 4 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Up a level! The questions are throwing harder punches now! |
| `react-ko-noanswers` | 1 → 3 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Nobody laid a glove on that question! |
| `react-ko-nobody` | 2 → 4 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Wiped out! Every one of them caught cold! |
| `react-ko-onlyone` | 1 → 4 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | One right answer, and the rest are on the canvas! |
| `react-ko-opening` | 0 → 3 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Ding ding! Round one, and we are under way! |
| `react-ko-streak` | 1 → 3 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Three clean hits in a row! What a combination! |
| `react-ko-winner` | 0 → 3 | Baz, Clive | Knockout reveal and question beats (`reactionFor`); `opening` when the game leaves the lobby; `winner` at the final bell (`showCommentary`) | Still standing at the final bell! We have our champion! |
| `react-last-bluff` | 0 → 5 | Poppy, Max | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Last round. One more bluffer to catch. |
| `react-last-debate` | 0 → 5 | Max, Poppy | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Our final debate. Speakers, make it your best. |
| `react-last-dontlook` | 0 → 5 | Poppy, Max | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Last turn! Make every word count. |
| `react-last-gridgambit` | 0 → 5 | Max, Poppy | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Last tile on the board! |
| `react-last-moreless` | 0 → 5 | Poppy, Max | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Final question! Which way will it go? |
| `react-last-rare` | 0 → 5 | Poppy, Max | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Last round. Find something nobody else will. |
| `react-last-samepage` | 0 → 5 | Poppy, Max | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Last round! Think like the room one more time. |
| `react-last-shade` | 0 → 5 | Poppy, Max | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Last round! One more colour to find. |
| `react-last-sketch` | 0 → 5 | Max, Poppy | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Last drawing! Make it a good one. |
| `react-last-spotlight` | 0 → 5 | Max, Poppy | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Our final contestant steps into the spotlight. |
| `react-last-topanswers` | 0 → 5 | Max, Poppy | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Last poll! Make it count. |
| `react-last-tracks` | 0 → 5 | Max, Poppy | the last round opens (`total > 2`); Don't Look! on the last turn; Grid Gambit with one tile left | Last trolley of the game! Defend your track. |
| `react-look-act` | 0 → 4 | Max, Poppy | Don't Look! between turns only: each new round's rule (speak, act, both); a turn result of six or more (haul) or none (blank) | Actions only now! Not a single word, not a peep. |
| `react-look-blank` | 0 → 4 | Poppy, Max | Don't Look! between turns only: each new round's rule (speak, act, both); a turn result of six or more (haul) or none (blank) | Not a single word! Tough crowd. |
| `react-look-both` | 0 → 4 | Poppy, Max | Don't Look! between turns only: each new round's rule (speak, act, both); a turn result of six or more (haul) or none (blank) | Anything goes! Talk, act, make the noises. |
| `react-look-haul` | 0 → 4 | Max, Poppy | Don't Look! between turns only: each new round's rule (speak, act, both); a turn result of six or more (haul) or none (blank) | What a haul! That team was flying. |
| `react-look-speak` | 0 → 4 | Poppy, Max | Don't Look! between turns only: each new round's rule (speak, act, both); a turn result of six or more (haul) or none (blank) | Words only this round! Hands still, describers. |
| `react-moreless-allright` | 0 → 4 | Poppy, Max | More or Less: first question; reveal (reprieve, shared finish, last one standing, everyone right, players out in elimination) | Everyone got it! Too easy? |
| `react-moreless-lastone` | 0 → 4 | Max, Poppy | More or Less: first question; reveal (reprieve, shared finish, last one standing, everyone right, players out in elimination) | Only one left standing! What a call. |
| `react-moreless-open` | 0 → 4 | Max, Poppy | More or Less: first question; reveal (reprieve, shared finish, last one standing, everyone right, players out in elimination) | Two answers. Which is more, and which is less? |
| `react-moreless-out` | 0 → 4 | Max, Poppy | More or Less: first question; reveal (reprieve, shared finish, last one standing, everyone right, players out in elimination) | Wrong side, I'm afraid. A few of you are watching now. |
| `react-moreless-reprieve` | 0 → 4 | Poppy, Max | More or Less: first question; reveal (reprieve, shared finish, last one standing, everyone right, players out in elimination) | Everyone missed, so everyone stays in! Lucky escape. |
| `react-moreless-shared` | 0 → 4 | Poppy, Max | More or Less: first question; reveal (reprieve, shared finish, last one standing, everyone right, players out in elimination) | The survivors share the win! Lovely. |
| `react-noanswers` | 4 → 7 | Poppy, Max | quiz reveal or question (`reactionFor` in `show-moments.js`): nobody/everybody/only one right, a three-in-a-row streak, no answers, last question, halfway, a knockout | Not one answer? Did everyone nod off? |
| `react-nobody` | 5 → 10 | Poppy, Max | quiz reveal or question (`reactionFor` in `show-moments.js`): nobody/everybody/only one right, a three-in-a-row streak, no answers, last question, halfway, a knockout | Well, that one went over everybody's head. |
| `react-onlyone` | 5 → 10 | Poppy, Max | quiz reveal or question (`reactionFor` in `show-moments.js`): nobody/everybody/only one right, a three-in-a-row streak, no answers, last question, halfway, a knockout | One right answer! Somebody knows something the rest of you don't. |
| `react-pause-paused` | 0 → 5 | Max, Poppy | the captain or host pauses or resumes (not in the lobby, the finale or Bloodmoon) | Paused! Perfect time to put the kettle on. |
| `react-pause-resumed` | 0 → 5 | Poppy, Max | the captain or host pauses or resumes (not in the lobby, the finale or Bloodmoon) | And we're back! Eyes on the screen. |
| `react-potato-burned` | 3 → 6 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Too hot to handle! Burned! |
| `react-potato-minute` | 3 → 5 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Sixty seconds on the clock. Keep it moving! |
| `react-potato-start` | 3 → 5 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Hot potato incoming! Answer quick to pass it on. |
| `react-potato-twenty` | 3 → 5 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Twenty seconds! Who's going to be left holding it? |
| `react-race-blocked` | 2 → 4 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Bounced off the shield! Not today! |
| `react-race-boost` | 2 → 4 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Whoosh! Turbo time! |
| `react-race-close` | 2 → 4 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Side by side at the front! Neither will give an inch! |
| `react-race-finish` | 2 → 4 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Across the line! What a finish! |
| `react-race-fire` | 2 → 4 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Smoking hot! Five right on the trot! |
| `react-race-lead` | 3 → 5 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Into the lead! What a move that is! |
| `react-race-miss` | 2 → 4 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Swing and a miss! The road was empty! |
| `react-race-ram` | 3 → 4 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Bonk! Right in the rear bumper! |
| `react-race-sprint` | 2 → 4 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Last stretch! Give it everything! |
| `react-race-start` | 2 → 4 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Green light! Foot down, everyone! |
| `react-race-turbo` | 2 → 4 | Vince | Quiz Race events (`raceCommentary`): start, lead change, close racing, ram, boost, miss, fire, shield, turbo, final sprint, finish | Three on the spin, and the turbo is charged! |
| `react-rare-review` | 3 → 4 | Poppy | existing trigger in `momentFor` (unchanged) | Hmm, some interesting answers. Let's check. |
| `react-rare-shared` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | All great minds this time. Nothing rare. |
| `react-rare-unique` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | A rare find! Nobody else thought of it. |
| `react-rare-write` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Think different. Think rare. |
| `react-relic-down` | 0 → 5 | Poppy, Max | Relic Riot: game start, a hero eliminated, the storm's first lap | A hero falls! Out of the arena. |
| `react-relic-start` | 0 → 4 | Max, Poppy | Relic Riot: game start, a hero eliminated, the storm's first lap | The Moonmoss Arena is open! Heroes, to your phones. |
| `react-relic-storm` | 0 → 4 | Max, Poppy | Relic Riot: game start, a hero eliminated, the storm's first lap | The storm has arrived! Everyone takes a hit now. |
| `react-samepage-all` | 2 → 5 | Poppy, Max | existing trigger in `momentFor` (unchanged) | All the same! Are you sharing a brain? |
| `react-samepage-big` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | A big crowd agreed on that one! |
| `react-samepage-none` | 2 → 5 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Everybody different! Not a match in the house. |
| `react-samepage-write` | 3 → 4 | Max | existing trigger in `momentFor` (unchanged) | Great minds think alike. Prove it. |
| `react-shade-bullseye` | 0 → 5 | Poppy, Max | Shade: first clue of the first round; third clue; reveal (bullseye, near, miles) | Bang on the colour! What an eye! |
| `react-shade-clue` | 0 → 3 | Poppy, Max | Shade: first clue of the first round; third clue; reveal (bullseye, near, miles) | One clue, one colour. Where on earth is it hiding? |
| `react-shade-final` | 0 → 4 | Max, Poppy | Shade: first clue of the first round; third clue; reveal (bullseye, near, miles) | Third and final clue. Last chance to get close. |
| `react-shade-miles` | 0 → 4 | Poppy, Max | Shade: first clue of the first round; third clue; reveal (bullseye, near, miles) | Miles away! Was that clue a bit cryptic? |
| `react-shade-near` | 0 → 4 | Max, Poppy | Shade: first clue of the first round; third clue; reveal (bullseye, near, miles) | Close! Some lovely guesses around the target. |
| `react-showdown-lead` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | New leaders! The tables have turned. |
| `react-showdown-level` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | All square! Nothing between the teams. |
| `react-sketch-cracked` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Everyone got it early! Lovely drawing. |
| `react-sketch-draw` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Artist, off you go! Everyone else, guess away. |
| `react-sketch-first` | 2 → 5 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Got it! First correct guess. |
| `react-sketch-nobody` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Nobody guessed it! Abstract art, perhaps? |
| `react-spotlight-contestant` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Step into the light. It's your turn. |
| `react-spotlight-expert` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Here's the expert. Let's hear that advice. |
| `react-spotlight-over` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | The advice is given. Do you trust it? |
| `react-spotlight-right` | 2 → 5 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Correct! The spotlight shines on you. |
| `react-spotlight-wrong` | 2 → 5 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Not quite. Was it the advice, or the instinct? |
| `react-streak` | 4 → 7 | Max, Poppy | quiz reveal or question (`reactionFor` in `show-moments.js`): nobody/everybody/only one right, a three-in-a-row streak, no answers, last question, halfway, a knockout | Three on the bounce! Somebody is warming up nicely. |
| `react-top-clear` | 2 → 5 | Max, Poppy | existing trigger in `momentFor` (unchanged) | There's the room's favourite! |
| `react-top-guess` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Now guess the room's top answer. |
| `react-top-poll` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Pick your favourite. Be honest now. |
| `react-top-tie` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Joint top answers! The room is split. |
| `react-top-unanimous` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Unanimous! Everyone picked the same. |
| `react-tracks-judge` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | The Driver has the lever. Make your case! |
| `react-tracks-lever` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Lever pulled! The trolley has chosen its path. |
| `react-tracks-sabotage` | 2 → 4 | Poppy, Max | existing trigger in `momentFor` (unchanged) | Sabotage time! Make the other track look tempting. |
| `react-tracks-start` | 2 → 4 | Max, Poppy | existing trigger in `momentFor` (unchanged) | The trolley is loose! Defend your track. |
| `react-wayoff-finaltwo` | 3 → 5 | Poppy, Max | Way Off: a player out, final two, winner | Two players left. The closer guess survives. |
| `react-wayoff-out` | 3 → 7 | Poppy, Max | Way Off: a player out, final two, winner | Furthest from the answer. That's the end of the road. |
| `react-wayoff-winner` | 2 → 4 | Poppy, Max | Way Off: a player out, final two, winner | Never way off when it mattered. Our winner! |
| `react-wheel-spin` | 4 → 6 | Max, Poppy | existing trigger in `momentFor` (unchanged) | Spin it! Where will it stop? |

## Sound effects and music added

| Asset | Where it plays |
|---|---|
| `bank-coins`, `bank-joker`, `bank-bust` | Bank: on Bank, on a Joker, on a wrong call or equal pair |
| `relic-hit`, `relic-shield`, `relic-heal`, `relic-storm`, `relic-down` | Relic Riot: damage, a blocked attack or protection gained, healing, each storm lap, a hero eliminated |
| `circuit-play`, `circuit-turn`, `circuit-surge`, `circuit-last` | Colour Circuit: a card played (Turnaround and Surge have their own), a last-card alert |
| `shade-drop`, `shade-reveal` | Shade: a guess placed on the board, the reveal |
| `look-correct`, `look-buzzer` | Don't Look!: each correct word, time up |
| `grid-flip` | Grid Gambit: a tile opens |
| `blood-night`, `blood-dawn`, `blood-banish` | Bloodmoon: nightfall, dawn, a banishment (quiet, under Count Vesper) |
| `wayoff-drop` | Way Off: a player goes out |
| `catch-caught` | Catch Up: the chasers catch the target |
| `debate-gavel` | Floor Time: the verdict |
| `sketch-ding` | Sketch Sprint: each correct guess |
| `bluff-unmask` | Spot the Bluff: the unmasking (only once the server sends the result) |
| `sting-bank`, `sting-relicriot`, `sting-colourcircuit` | Title stings for the three card games (they used a procedural note before) |
| `music/game-bank`, `game-relicriot`, `game-colourcircuit` | Each card game's own 45-second theme (they used the house music before) |

Prompts, durations and licence are in `docs/BRANDING_ASSETS.md` and `scripts/generate-sfx.mjs` / `scripts/generate-game-music.mjs`.

## Read-aloud recordings added

With "Read questions" on (TV only, Sound on), these now play a recorded host instead of the device voice. A clip only plays while the live text exactly matches what was recorded.

| Game | Recorded | Reader |
|---|---|---|
| Floor Time | all 152 family prompts not already recorded, with every choice (515 clips; the 6 hand-recorded prompts were kept) | Max and Poppy, alternating by prompt |
| Same Page | 302 / 302 family prompts | Max and Poppy, alternating |
| Top Answers | 302 / 302 family prompts | Max and Poppy, alternating |
| Rare Find | 78 / 78 prompts | Max and Poppy, alternating |
| Punchline Party | 312 / 312 family prompts | Max and Poppy, alternating |
| Fill the Blank | 303 / 303 family prompts (a blank is read as "blank") | Max and Poppy, alternating |
| More or Less | 62 / 62 questions and all 119 answers (all three parts or none) | Max (it is his show) |
| So Close and Way Off | 84 / 84 dedicated measurement questions | Max and Poppy, alternating |
| Brain Ladder | 72 puzzles on rungs 1 and 2, the ones every climb starts with (a lone "?" in a sequence is read as "blank") | Max and Poppy, alternating |

After Hours prompts, Spot the Bluff and Hot Potato are never recorded or read from these clips.

## Credit ledger

Balances are from `GET /v1/user/subscription` (Creator tier, 127,048 characters a month, resets 26 December 2026). ElevenLabs billed `eleven_v3` text-to-dialogue and text-to-speech at well under one credit per script character (about 0.45–0.5 in practice), so the batch fitted far more than the script count suggests. Each row is the measured change in the balance between checkpoints; the first prompt run stopped on a dropped connection after about 400 clips and was resumed, which is why one row spans two jobs. Effects cost almost nothing on this plan; the 45-second theme cost about 600.

| Batch | Script characters | Credits used | Left afterwards |
|---|---|---|---|
| Start of session | | | **68,387** |
| Cost probe: one Bank effect and the Bank theme (45 s) | 1 effect, 1 track | 637 | 67,750 |
| First pass: 434 host takes (pool variants, new game pools, finales, pauses, card-game intros, four guides, three skip quips); 515 Floor Time clips; 27 more effects and stings; Relic Riot and Colour Circuit themes | 27,699 + 21,031 | 22,936 | 44,814 |
| Second and third passes (201 takes: kick-offs, last rounds, Knockout's opening bell, more variants); Same Page prompts and the first 94 Top Answers prompts | 15,720 + about 18,400 | 10,121 | 34,693 |
| Rest of Top Answers; Rare Find | 14,879 | 8,864 | 25,829 |
| More or Less questions and answers | 5,200 | 2,125 | 23,704 |
| Punchline Party | 18,164 | 8,682 | 15,022 |
| Fill the Blank | 15,928 | 6,758 | 8,264 |
| So Close and Way Off measurements | 5,761 | 2,793 | 5,471 |
| Fourth pass (28 takes) | 1,424 | 627 | 4,844 |
| Brain Ladder rungs 1 and 2 | 4,082 | 1,803 | **3,041** |
| **Total** | about 148,000 | **65,346** | **3,041** |

About 3,000 credits remain for retakes, a little above the 2,000 reserve asked for.

## Left unrecorded, and known limits

- **Not listened to.** No take was heard on a real TV. Each take was accepted on the API's line timings and mastering measurements only. Three new takes' final captions were held to the end of the master because the take had a long tail. Please listen to a sample of each pool before relying on it, especially Poppy's accent (all her lines used the robust setting).
- **No After Hours set.** All new host lines are family-safe; no separate 18+ variants were written.
- **Prompt banks not recorded:** classic quiz and other question banks (thousands of questions), Grid Gambit's 1,088 tile questions, Brain Ladder rungs 3–10 (288 puzzles), After Hours prompts in every game, and any prompt added after this batch (they fall back to the device voice). Content workers editing banks today will add prompts that have no clip until a later batch.
- **Floor Time second speaker:** the "over to our second speaker" line plays as that speaker's timer starts. It is short, but the first playtest should check that it does not talk over them; if it does, drop the `second` call in `momentFor`.
- **Counts that drive calls are judgement calls:** Don't Look! "haul" at six or more words, Bank "bust" only for a lost run of two or more, Grid Gambit verdicts only on level 4–6 tiles. Tune after a playtest.
- **Mastering changed 36 existing files:** the hand-recorded Floor Time clips were levelled to −16 LUFS along with the new ones.
- **Not merged, not deployed.** The branch is local only, as asked.

## Tests

New: `test/elevenlabs-batch.test.js` (every reaction key has a recording, timings and a mastered master; every pool kind has a trigger in the TV code; trigger behaviour for pauses, finales, kick-offs, last rounds and each new game pool; card-game calls once per revision; effects exist, are mastered, are in BRANDING_ASSETS and follow public events; read-aloud clips exist, are mastered, match exact wording and are never used for After Hours). Updated, not weakened: `test/duo-hosts.test.js`, `test/bank-discovery.test.js`, `test/learning-media.test.js` and `test/show-scenes.test.js` now require the card-game intros, guides, themes and stings and the recorded More or Less guide that previously had to be absent.
