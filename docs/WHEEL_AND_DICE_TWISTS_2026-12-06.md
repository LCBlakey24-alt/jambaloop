# Spin the Wheel and Dice Rally: a rule of their own (6 December 2026)

**Status:** built and tested on branch `work/wheel-dice` (from `claude/marvel-race-continuation-ejnw29`). It has not been pushed, reviewed, merged or deployed, and no real group has played it yet.

**Owner decisions, 6 December 2026 (follow-up).** The owner confirmed that these stay as they are:

- the Dice Rally ride odds (6 or under ×0, 7–10 ×2, 11–12 ×3; bank ×1);
- the twist frequency: each of the four twists once in every four spins;
- Danger costs the full base points for a wrong answer.

The owner also asked for a **Pass** button on Danger questions. It is built on branch `work/owner-followups` (see "Pass on Danger" below); not pushed, reviewed, merged or deployed.

## Why

The owner said on 6 December that Spin the Wheel (`wheel`) and Dice Rally (`dice`) feel like Classic Quiz. Each was Classic Quiz with something in front: a category spin, or a roll that multiplied everyone's points. The owner approved one distinctive mechanic for each game. Each mechanic had to be explainable in one TV sentence, keep the mode ID, 3D scenes, art and quick start, and stay fair to absent players.

Against the uniqueness gate in `docs/GAME_EXPANSION_ROADMAP_2026.md`, the two games now go in different directions:

- **Spin the Wheel is public rule-chaos.** Everybody sees the same twist, and it changes how this one question scores.
- **Dice Rally is private risk.** Each player makes a secret decision before the roll, and the roll decides who was brave and who was foolish.

Neither game copies a mechanic from another Jambaloop game. Hot Potato, Spot the Bluff, So Close and Catch Up all work differently.

## The rules

### Spin the Wheel: twists

> Every spin lands on a topic and a twist: Double points, Steal from the leader, Danger where a wrong answer costs points, or a Straight question.

| Twist | What it does |
| --- | --- |
| Double (×2) | Every right answer scores double. |
| Steal | The fastest right answer also takes the base points from the leader, or as much as the leader has. The leader is the highest scorer who is here (present this question). Nobody is robbed below zero. |
| Danger | A wrong answer loses the base points. A Pass or no answer costs nothing, and no score goes below zero. |
| Straight | No twist. |

- Twists come from a bag holding one of each, so every four spins show each twist once.
- The first question is never Steal or Danger, because nobody has points yet.
- A closest-number (estimate) question is never Danger, because it has no wrong answer.
- The server draws the twist when the wheel is spun, and it is public. The TV lists all four twists while the wheel waits. The twist card appears on the TV and every phone as the wheel lands, and stays during the question.
- After the reveal, the TV says what Steal or Danger did. Each phone sees only its own outcome line, such as "you stole 1,000", "1,000 was taken from you" or "that wrong answer cost you 1,000".
- **Teams.** Steal moves points between team scores: the fastest right answer's team takes from the leading rival team that has someone here. Danger's losses go into the team average like any other points.

### Dice Rally: bank or ride

> Before each roll, privately bank a safe ×1 or ride the dice: 7–10 doubles your points, 11–12 trebles them, 6 or under scores nothing.

- **Before the roll.** The phone's one action is two big buttons, Bank and Ride. A player can change their mind until the captain or host rolls.
- **The TV** shows only how many players have chosen. It never shows who chose what.
- **Undecided or absent players bank** (×1).
- **After the roll,** each phone shows only its own stake: "Banked · ×1", "Riding · ×2/×3" or "Bust · ×0". The TV shows "Riders ×N · bankers ×1".
- **Riders are named only after the reveal,** on the TV only, with a tick or cross each. The list is capped at 12 names plus "+N more". When score checkpoints hide scores, the points are left out.
- **The maths.** Ride pays ×3 with probability 3/36, ×2 with 18/36 and ×0 with 15/36. Its expected value is ×1.25 against bank's ×1. It is a mild edge with a 42% chance of nothing, so riding is a real gamble, and trailing players have a reason to take it.
- **Teams.** Each player stakes for themselves, and the team averages over the members who are here, as before.

## Classic rules setting

The host setup has a **Rules** field for these two games:

- "Twists" (the default) or "Classic · the wheel picks the topic only" for Spin the Wheel.
- "Bank or ride" (the default) or "Classic · the roll multiplies everyone" for Dice Rally.

It is stored as `classicRules` and saved with Game Night settings. A non-boolean value is rejected for these games and dropped for others. Under classic rules both games play exactly as before (2–6 ×1, 7–10 ×2, 11–12 ×3 for everyone), the lobby shows the classic steps, and there is no choice or twist.

## Fairness, privacy and timing

- **Fair to absent players.** These rules mirror `docs/FAIR_TO_ABSENT_PLAYERS_2026-12-05.md`:
  - Steal only robs players who answered or were present during the question, and only rival teams with someone present.
  - Danger only charges a wrong answer, never a missing one.
  - An absent dice player banks.
- **Privacy.**
  - The server never sends a dice choice to the TV or another phone before the reveal. The choice is in `state.twist.own`, for the player's own key only.
  - Steal's victim key stays on the server.
  - While score checkpoints hide scores, Steal names nobody and a phone is not told it was robbed. Points are added up in secret in the usual way.
- **Server-authoritative scoring, exactly once.** The stake and the Double are applied when the answer is scored (`answerValue` in `public/scoring.js`). Steal, Danger and the rider list are worked out once in `reveal()`.
- **No new timers.** The roll timer already in `resumeTimers` covers both games. The new room fields (`twistBag`, `diceChoices` as a Map, `twistResult`) are plain data and survive a sealed handover.
- **Choice endpoint.** `POST /api/rooms/:code/dice-choice` with `{game, index, choice}`:
  - It works only for players, only in Dice Rally with twists, and only in the ready phase of the current turn.
  - Stale or late requests get 409 ("The dice have already been rolled.").
  - A repeated choice changes nothing and publishes nothing.
- **Pass on Danger** (owner follow-up, 6 December 2026). See the next section.

## Pass on Danger

> Not sure on a Danger question? Pass: it scores nothing and loses nothing.

- **Where.** Only a Spin the Wheel Danger question with twist rules (`canPass` in `public/quiz-twists.js`). Classic rules, Double, Steal, Straight and every other game have no Pass, and the server refuses one with 409 ("Pass is only for Danger questions.").
- **The phone.** A full-width **Pass** button sits under the answers (at least 44px tall; its note is hidden on short landscape phones). After a pass it reads "Passed ✓" and the phone says "You passed. Tap an answer to play instead." After an answer the button goes: the answer is locked in.
- **Changing your mind.** While answers are open a pass can become an answer (timed from its own tap, so a late answer earns a smaller speed bonus). An answer still locks in on its first tap, as in every quiz, so it can never become a pass (decided 6 December, closing an answer → pass → new answer route to changing an answer).
- **Counts as answered.** A pass is stored in `room.answers` as `{ pass: true, elapsed, points: 0 }`, so the response count, the TV's lock-ins and the automatic reveal treat it exactly like an answer. Swapping keeps the player's place in the TV's lock-in order (Map insertion order), so nothing on the TV moves when somebody changes their mind.
- **Scoring, exactly once.** `reveal()` skips a pass when it marks right answers, `scoreDanger` charges only wrong answers (a pass is counted in `passed`), and the player's round is recorded as skipped: not a miss, not a time, and it ends a streak. Absent players still cost nothing.
- **Privacy.** Before the reveal only the passing phone is told (`state.twist.passed`, its own key only). The TV and other phones see a lock-in and a count, the same as for an answer. After the reveal the TV marks the pass with a grey "–" on its lock-in stamp and says "N players passed" in the Danger summary; the phone says "You passed: nothing won, nothing lost."
- **Endpoint.** `POST /api/rooms/:code/pass` with `{game, index, questionVersion}`: players only, only while the question is open and not paused. A stale request (another game, question or card version, or after the reveal) gets 409 ("This question has closed."). A repeated pass changes nothing and publishes nothing.
- **Sealed handover.** No new room field and no timer: a pass is a plain object in the existing answers Map, so it survives a handover mid-question and can still be swapped afterwards.
- **Words.** The Danger rule (`wheelTwists`), the twist card ("Not sure? Pass: it costs nothing."), How to play and the practice demo (`public/learning.js`), the launcher steps (`public/home-launcher.js`), the guide script's Danger line (`public/guide-scripts.js`) and its guide scene ("NOT SURE? PASS", `public/guide-show.js`) all mention Pass.
- **Recordings.** No new audio (no ElevenLabs credits). `guide-wheel` and the wheel film were already muted in `public/outdated-recordings.js` and stay muted; the device voice reads the current script. Two moment calls would be untrue after a pass ("a clean sweep... of wrong answers", "that one fooled the lot of you"), and one was already untrue on any Danger question ("a guess costs nothing"). Rather than mute those takes for every game, `reactionFor` in `public/show-moments.js` makes no "nobody got it" call on a Danger round where someone passed, and no "no answers" call on a Danger round.
- **Tests.** `test/danger-pass.test.js` (8 tests; the words and calls are the eighth): the rule, Danger never charging a pass, what each screen may see, a real-server round where a pass counts towards the automatic reveal, scores 0, stays private and can be swapped both ways, stale and duplicate requests, everyone passing, classic rules, and a sealed handover mid-question. `scripts/wheel-twists-browser.mjs` checks the button appears only on Danger, fits and can be tapped at 320×568, 390×844 and 844×390, and that only the TV says who passed after the reveal.

## Descriptions, guides and recordings

- **Updated text:**
  - Tile text in `public/game-config.js`.
  - Carousel lines.
  - Launcher steps.
  - How to play and practice demos in `public/learning.js`.
  - Device narration text.
  - 8-line guide scripts with new guide scenes: `twists`, `steal`, `danger`, `bankride`, `ride` and `bust` in `public/guide-show.js`.
  - Lobby notes.
  - Moment calls: "single" plays only under classic rules.
- **Muted in `public/outdated-recordings.js`.** These now describe the old rules: `guide-wheel`, `guide-dice` and the Dice Rally short introduction (`dice`), plus both game-guide films (`wheel`, `dice`).
  - The films' old captions and timings are kept in `withdrawnFilmCaptions` for the caption checks and are never shown.
  - A muted introduction is read by the device voice from the new text. Captions and text always remain.
  - Spin the Wheel's short introduction ("we spin for a brand new category") is still true and still plays.
- **No new audio was recorded** (no ElevenLabs credits). Re-record the three takes and recut the two films against the new scripts, then remove those keys from the lists.

## Tests

- **`test/wheel-dice-twists.test.js`** (12 tests): the twist rules and drawing; the ride stakes; points; Danger and Steal; what each screen may see.
  - **Real-server Dice Rally:** privacy before the reveal, scoring once, absent and undecided players banking, stale and duplicate choices, classic rules, and teams.
  - **Real-server Spin the Wheel:** Straight, Steal, Danger and Double each scored once, absent players never robbed or charged, Steal anonymous while scores are hidden, and classic rules.
  - **Sealed handover:** a handover in the middle of each game, with dice choices kept before the roll and the wheel twist kept mid-question.
- **Test-only hooks:** `TEST_DICE_ROLLS` (for example `3-4,1-2,6-6`) and `TEST_WHEEL_TWISTS` (for example `double,straight,steal,danger`) fix outcomes by question index. They are inactive unless set.
- **`scripts/dice-ride-browser.mjs`:** a TV and three phones play a whole five-round game through the real buttons.
  - Phone sizes: 320×568 captain, 390×844 with reduced motion, and 844×390. The captain is also checked at 568×320.
  - It checks that the choice and Roll button fit without scrolling, that there is no sideways scroll, that the TV counts but never names choices, that the stake lines are correct, and that the rider list appears on the TV only after the reveal. It finishes on a 1920×1080 TV.
- **`scripts/wheel-twists-browser.mjs`:** the same set-up for Spin the Wheel. Run the server with `TEST_WHEEL_TWISTS=double,straight,steal,danger,steal`.
  - It checks the four-twist legend on the TV, that the captain's spin fits at all four sizes, that the twist card is on every screen with no landing animation under reduced motion, that the Steal and Danger summaries are on the TV only, and that at most one phone is told it stole.
- **Existing scripts rerun and passing:** `wheel-controller-browser`, `short-phone-browser`, `screen-phases-browser` (wheel and dice at five sizes), `device-graphics-browser`, `stale-game-inputs-browser` and `launcher-browser`.
  - `wheel-controller-browser` first failed at 568×320 because the new ready title wrapped to three lines. The title is now "Spin for a twist".
  - The 568×320 check also led to compact ride buttons on the shortest landscape phones.
- **Full `npm test`** passes: 1,445 tests, 0 failing.

## What only a real group can judge

- **Ride balance.** The owner confirmed the odds on 6 December. A real group can still tell us whether leaders simply bank every time.
- **Twist frequency.** Confirmed by the owner on 6 December: one of each per four spins.
- **Danger's cost.** Confirmed by the owner on 6 December: the full base points. Pass is the safe way out.
- **Pacing before the roll.** Does the choice slow the captain down, or does the room wait for everyone? There is no timer on the choice by design.
- **Team Steal.** Does Steal moving only team scores feel clear on the TV?
- **Pass on Danger.** Built on 6 December; whether groups pass too often (making Danger tame) needs a real game.
