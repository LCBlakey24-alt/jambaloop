# Racing is Symbol Dash only (22 December 2026)

The owner prefers matching symbols to answering questions in the race. From this change Symbol Dash is the only race a new game can be. It replaces "Quiz Race" on every tile, menu, playlist, lobby and guide.

**Status:** built and tested on branch `claude/symbol-dash-only`, from `main` 575ae99. Not merged and not deployed. Not yet played by a real group.

## What players see

- The game is called **Symbol Dash** everywhere, with the line "Tap the matching symbol to power your kart round the track."
- Setup has no topic, no festive questions switch, no question format and no race type. It offers symbols on the phone, the symbol timer (on or off), time per symbol, race length, track theme and single race or league.
- **Up to 16 symbols at once.** Easy is 6, Medium 9, Hard 12 and the new Expert 16. Mixed starts at 6 and grows to 16. There are now 20 shapes: the new ones are a house, crown, cloud, drop, fish, flag, hourglass and mushroom. All were drawn for Jambaloop.
- **Nothing scrolls or moves.** The board takes exactly the space the rest of the screen leaves, so it keeps one size for the whole race. Every symbol is at least 44 px down to a 320×480 screen, and the three power buttons, Pass and the captain's Pause are always on the screen. A message such as "Your shield stopped…" now lies over the foot of the road view; before, a long name pushed the buttons down. `scripts/symbol-dash-compact-browser.mjs` measures 496 layouts in a real room, upright and sideways, with the longest names and messages.
- **A mistake says why the kart slows.** The phone shows "Wrong symbol: slowing down" or "Out of time: slowing down" for as long as the slowdown lasts.
- **Pass works.** With the timer off, tapping Pass in Symbol Dash did nothing, on `main` and on the live site: the phone could not tell which symbol was being passed and dropped the tap. It now counts, slows the kart a little and brings the next symbol. The browser check used to tap it without looking at the result.
- "Nudge" is now **Shove** in all wording. Boost, Shove, Shield, their counts and their effects have not changed.
- The default stays 4 seconds a symbol. The host can pick up to 120 seconds or turn the timer off. The 20-second question clock does not apply to racing.

## What was kept

- The mode id is still `quizrace` and settings still carry `raceStyle`, so old playlists, rooms and replays load.
- `offeredRaceSettings` in `public/play-controls.js` is the one place that turns an old race into Symbol Dash. It is used when a room is made, reconfigured or replayed, when a saved playlist entry is read, and when a restored room is still in its lobby.
- A timer the host chose is kept, including Off. A stored 20 or 12 seconds on a question race was that race's default, so it becomes 4. An old race saved with exactly 20 seconds on purpose cannot be told apart and also becomes 4.
- **A question race already running when its room was sealed finishes as it began**, with the same question on the phone and the same name on its result and replay. "Play again" is then Symbol Dash. That is why `quiz-race.js` still contains the question rules. A room copy lasts 20 minutes, so those rules can be removed in a later release.
- Classic Quiz and the other question games are untouched.

## Sound and guides

- Both recorded introductions and the recorded guide name the question race, so none of them plays. The device voice reads the current script. The files stay in the repository.
- The new introduction and guide are written for **one British male presenter** (Max), as the owner asked. Other games still have the two-host scripts until they are rewritten.
- Vince still calls the race. His recorded lines that count to three or five in a row, or talk about answers, are skipped because they are untrue here. Every kind of call still has at least one line.
- The film was already withdrawn. No audio was generated and no credits were spent.

## Still to do

- The Game Night trailer shows the words "Quiz Race" on one card for about two seconds (`scripts/game-night-trailer/stage.js`). The video has to be rendered again to change it.
- Record the new introduction and guide once voice spending is approved.
- Play it with real people and check whether Expert is fun or only hard, and whether bots (now 1.2 times slower above 12 symbols) are fair opponents.
- Race audio (engine, skids, collisions, victory) and the corner barriers in #335 are separate work.

## Tests

`test/symbol-dash-only.test.js` covers the conversion, old tabs, saved playlists, both kinds of restored room, the setup form, the wording, the skipped calls and the slow-down message. The race, launcher and phone browser checks were moved to the new format, and `scripts/symbol-dash-compact-browser.mjs` measures the largest grid on every phone shape.
