# Codex handoff, 29 November 2026

Read this file and `CLAUDE.md` first. The rest of the repository docs are dated: **current source, CI and the live Render deploy take precedence** over any document, this one included.

## 1. Where things stand

### Live on the site

The live site is https://jambaloop-family-test.onrender.com, running `main` at `8ffcdf2`. Check the `X-Jambaloop-Build` response header on any `/api/...` request to see which build is live. This build includes:

- **Merged PRs #159, #161, #85, #50 and #47** (via #162): the party welcome film, Marble Race's square art and film, the clearer game descriptions, and the next-wave and Bank design docs (planning only).
- **#164: rooms survive a deploy or restart.** The TV holds a sealed copy of its room (AES-256-GCM, key in `ROOM_SEAL_KEY`) and gives it back to the new server.
  - Read `docs/ROOM_HANDOVER_2026-11-29.md`.
  - Proven live: a TV and phone mid-question rode through a real Render deploy.
  - `ROOM_SEAL_KEY` is set on the Render service. Never print, commit or rotate it without the owner.
- **#165: Fire TV home remote.**
  - On the TV, left/right turn the game shelf only while a shelf tile or shelf arrow is highlighted. Everywhere else they move between buttons, so the Topics, My quizzes, Styles and How to play tabs and Host a party can be reached.
  - The remote's first press only shows the highlight.
  - Every game sits on the Jambaloop home background while browsing (`themeHome` in `public/game-carousel.js` applies one fixed `homeLook`). A game's own design starts once it is opened.

### On branch `claude/marvel-race-continuation-ejnw29`, not merged or deployed

This is the last commit on the branch. It is a work-in-progress commit: `npm test` and the browser checks were interrupted mid-run, so **run them before opening a PR**.

1. **One uniform explainer box under the shelf** (owner request).
   - `.carousel-info` is one fixed size for every game: `--info-height`, `width:min(1100px, 100vw - 48px)`, radius 18px.
   - Host a party, Full details and Voice guide sit in one line along the bottom.
   - Each game has three short steps in `shelfSteps` (`public/game-carousel.js`, at most 50 characters each). Full details keeps the long `launcherCopy` steps.
   - New tests: `scripts/carousel-info-browser.mjs` checks all 27 games at 1280×720 TV, 1920×1080, 1366×768 and 1024×768 for one box size, buttons in one line and nothing cut off; it passed locally. `test/shelf-steps.test.js`.
   - The new check is added to the CI Controllers suite list in `.github/workflows/launcher-browser.yml`.
2. **Bloodmoon is set in Hollowmere,** an original English fen village, replacing the borrowed "Transylvania" framing (owner request).
   - `public/bloodmoon-story.js` holds `village`, `villageStory` and `villageHook`.
   - TV headings now read "Welcome to Hollowmere" (with the story line during the deal), "Night falls on Hollowmere", "Hollowmere votes" and "Hollowmere is saved!".
   - The game description in `public/game-config.js` mentions Hollowmere.
   - `scripts/bloodmoon-browser.mjs` was updated for the new finale wording, and the 16-player 720p fit passed locally.
   - Story so far: a stranger moved into the manor above Hollowmere, and since then people vanish by night. Count Vesper, who "lives at the manor", narrates with a wink.
3. **New Bloodmoon home-page intro script** `bloodmoonVillageIntro` in `public/duo-scripts.js`. It is **written but not recorded**. `duoIntros.bloodmoon` still points at the old recording so its captions match.
4. **`scripts/generate-duo-voices.mjs` takes `--stability=1`,** which gives eleven_v3's most robust delivery so a voice keeps its own accent.

### Not merged, not reviewed

- **`feature/bloodmoon-village`** (a436e4c) and **`feature/tv-lite`** (d2ee2d5) have no PRs. Review `feature/bloodmoon-village` before doing more Bloodmoon setting work; it may overlap with Hollowmere. Do not merge either blindly.
- **`public/tv.apk` is still 1.1.** The Fire TV source is at versionCode 3 / 1.2, with renderer-crash recovery. Publishing it needs the owner's signing setup.

## 2. Owner's open requests, in order

### A. Finish and ship the branch above

- Run `npm ci`, `npm test`, then the browser checks: `carousel-info`, `launcher`, `lobby-picker`, `tv-home-remote`, `fire-tv`, `phone-home`, `game-guide`, `bloodmoon`, `bloodmoon-capacity-check` and `bloodmoon-glance`.
- Open a PR to `main`, wait for all CI, merge, then deploy (see section 4).

### B. Voices (ElevenLabs; the owner has approved spending credits, see section 3)

1. **Hot Potato: Poppy sounds Australian on the TV.**
   - The four in-game calls are Poppy's lines in `momentCalls.potato`: `react-potato-start-1`, `react-potato-minute-2`, `react-potato-twenty-1` and `react-potato-burned-2`.
   - Re-record them with `--redo --stability=1`.
   - Delete their `duo/<key>.mp3` entries from `public/audio/mastered.json`, then run `node scripts/master-audio.mjs`.
   - Then check every other Poppy take for accent drift. eleven_v3 dialogue can drift; re-record any doubtful ones the same way. Consider also re-doing `potato.mp3` and `guide-potato.mp3`.
2. **Bloodmoon home-page voice.**
   - The film (`guide-bloodmoon`) already uses Count Vesper's newer voice, `hosts.vesper.guideVoice` = `JBFqnCBsd6RMkjVDRZzb`, which the owner likes: professional, posh, dramatic.
   - The home intro (`duo/bloodmoon.mp3`) and all in-game calls (`react-count-*`, from `bloodmoonCalls`) still use the old echoey voice `5BZv9Z02hAMUmkkcd5Hj`. The owner dislikes it.
   - What to do:
     - Make the generator use the guide voice for **every** Vesper line. Currently it does so only for `guide-bloodmoon`.
     - Move `bloodmoonVillageIntro` into `duoIntros.bloodmoon` and record it.
     - Re-record all `react-count-*` takes. Optionally add Hollowmere to a few calls.
     - Master everything.
     - Update `docs/BRANDING_ASSETS.md`, which still says Vesper is the Romanian voice "Paul".
3. **Use the subscription fully** (owner's words: use as many credits as needed). Add more voiced lines everywhere they improve the show:
   - more in-game reactions per game;
   - more variety so lines rarely repeat;
   - new moments that are currently silent.
   - Keep the rules in section 3.

### C. Team Showdown: Max and Poppy as rival team captains (owner idea)

- Each host captains one team for the whole game, for example Max with team 1 and Poppy with team 2. With 3–4 teams, decide a sensible extension: guest hosts, or hosts back two teams each. Propose it in the PR.
- Each round, the round winner gets a point and the hosts react in character:
  - the winning captain celebrates ("Yes! We did it!");
  - the other is gracious or rueful ("Good try, team, we need to pull that one back");
  - lines vary by margin (landslide, narrow, tie) and by the running score (comeback, runaway lead, final round decider).
- Pre-record all reactions as dialogue takes with exact captions, following the existing `reactionTakes` / `duo-recordings.js` pattern. No runtime AI generation, no overlapping audio, and never block timers.
- The TV shows the captain on each team's panel. Phones stay silent by default.
- Read `public/team-play.js`, the showdown code in `server.js`, `react-showdown-*` in `duo-scripts.js` and how `sayReaction` / `momentCalls` are triggered in `public/app.js`.
- Add engine tests for which reaction is chosen, and a browser check.

### D. Content round across every game, with visible difficulty 1–6

- Add many more questions, prompts and answers for **every** game: trivia banks, party prompts, After Hours (18+) prompts where that game has them, Bloodmoon flavour and so on.
- Follow the content routine in `CLAUDE.md`:
  - re-check existing answers;
  - deepen the thinnest topics first (aim for 200 or more per topic; a test fails below 100);
  - no immediate repeats;
  - honest sources;
  - time-sensitive answers name their year or season.
- **Difficulty levels 1–6:**
  - review every question and put it at the right level, from 1 (easiest) to 6 (hardest);
  - keep a good spread of levels in every topic;
  - show the level on each question, on the TV and the phone, for example a small "Level 3" badge.
  - Check how difficulty is stored today (`difficulty-questions.js`, `questions.js`, the `difficulty` room setting, Knockout's six levels) and extend it rather than inventing a parallel system.
  - Add tests that every question has a level and every topic has a spread.
- Only move `factsCheckedOn` in `public/content-date.js` when a full review is written up as `docs/QUESTION_FACT_CHECK_<date>.md`.

### E. Videos

- Carry on with the game films and the party welcome film; see `scripts/show-films`, `scripts/build-*-film.py`, `scripts/welcome-film`, `public/videos/` and the `.vtt` captions.
- Bloodmoon's film can gain the Hollowmere opening if you re-record and rebuild it. Keep the film's current voice (George, `guideVoice`).
- Keep exact captions. Verify every rebuilt film with `scripts/film-library-browser.mjs` and `scripts/game-guide-browser.mjs`.

### F. Still on the list

- **Game-night playtest checklist** for the owner. Bloodmoon, Don't Look!, Shade, Catch Up and Way Off have never been played by a real group.
- **Hot Potato / Spot the Bluff pacing** (#40).
- **Marble Race rooms** are not kept across deploys yet. The marble pages do not take part in the room handover.

## 3. Rules that always apply

These are from `CLAUDE.md`; read it in full.

- **Small, reviewable PRs. Merge sequentially, never in parallel.**
  - Run `npm test` and the relevant `scripts/*-browser.mjs` checks before every PR.
  - Add a regression test for each bug fixed.
  - Don't rewrite tests to pass unless the owner changed the behaviour on purpose; say so in the PR when they did.
- **Privacy.** Roles, answers, ballots, hands, player keys and answer keys never reach other players' views, the TV's neutral state, logs or streams.
  - Exception: closest-number guesses show live on the TV (`liveGuesses`), host state only.
  - Room copies for the handover are sealed; keep it that way.
- **Room state must stay plain data** (Maps, Sets, arrays, objects, numbers, strings, JPEG Buffers). Any new room timer must be re-armed in `resumeTimers` in `server.js`. `test/room-handover.test.js` ("every game comes back mid-game") fails if a room's copy leaves anything out.
- **After Hours (18+)** stays off by default and is only for games with written After Hours prompts. It never applies to quizzes or Bloodmoon. The house rules are at the top of `after-hours.js` and `fork-after-dark.js`.
- **Original or properly licensed assets only.** Record any third-party pack in `docs/BRANDING_ASSETS.md` and prefer CC0.
- **ElevenLabs.** The owner has a paid Creator subscription and has said to use its credits generously for voice lines.
  - The proxy adds the API key: run scripts with `NODE_USE_ENV_PROXY=1`. Never put a key in code.
  - About 76,900 of 127,048 characters were left on 29 November; the allowance resets on 26 December 2026.
  - Recording pipeline:
    1. Edit the scripts in `public/duo-scripts.js` and `public/guide-scripts.js`.
    2. Run `node scripts/generate-duo-voices.mjs <keys> [--redo] [--stability=1]`. It writes `public/audio/duo/<key>.mp3` and the timings in `public/duo-recordings.js`.
    3. For re-recorded files, delete their entries from `public/audio/mastered.json`.
    4. Run `node scripts/master-audio.mjs`.
  - Captions follow the timings, so never change a recorded script's text without re-recording it.
  - Use `--dry-run` first to see the character count.
- **Voice cast** (`hosts` in `public/duo-scripts.js`):

  | Character | Role | Voice ID |
  | --- | --- | --- |
  | Max | presenter | `nrD2uNU2IUYtedZegcGx` |
  | Poppy | presenter | `V0cljQmo7wpx8LTdbqfJ` |
  | Baz | Knockout | `9rR45HW0vcBmpCbkc4m9` |
  | Clive | Knockout | `1TE7ou3jyxHsyRehUuMB` |
  | Vince | Quiz Race | `8oLiG8m8nM6NUEzIvzhz` |
  | Count Vesper | Bloodmoon | `JBFqnCBsd6RMkjVDRZzb` (use this; the old voice is `5BZv9Z02hAMUmkkcd5Hj`) |

  All of them are original characters, not impressions of real people.

## 4. How to deploy

- **Render service:** `jambaloop-family-test`, id `srv-dc1i92qfngtc73fo4dug`, workspace `tea-d7rp66bt6lks73frr23g`, free plan.
- **Deploys:** automatic deploy on merge has never fired, so trigger a manual deploy after merging. Then wait until `X-Jambaloop-Build` shows the new commit's first 12 characters, and smoke-test the live site.
- **Games in progress** survive a deploy when the TV stays open. Still avoid deploying during a family game night without warning the owner.
- **Never** turn on unrestricted network access, add paid services, or change `ROOM_SEAL_KEY` without the owner.

## 5. Testing quick reference

- **Node:** `npm ci && npm test`. 617 tests at last count, including `shelf-steps`.
- **Browser checks:**
  - start a server with `PORT=32000 node server.js`, then run `SITE=http://127.0.0.1:32000 CHROME_BIN=<chrome> node scripts/<name>.mjs`;
  - `scripts/room-restore-browser.mjs` starts its own servers;
  - CI groups are in `.github/workflows/launcher-browser.yml`.
- **Screenshots** go to `browser-screenshots/`, which git ignores.
