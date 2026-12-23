# Hot Potato and Spot the Bluff — Party Games 2.0 phase 2 (6 December 2026)

Branch `work/potato-bluff`, from `claude/marvel-race-continuation-ejnw29` at `ede64d9`. This finishes
[issue #40](https://github.com/LCBlakey24-alt/jambaloop/issues/40). **Status (updated 13 December 2026):** merged and deployed through #215
(the owner follow-ups through #216). The original status said built locally, not pushed or merged. No real-device or real-group playtest. No audio recorded or muted.
No `factsCheckedOn` change (Bluff prompts are not facts).

**Owner decisions, 6 December 2026 (follow-up).** The owner confirmed that **the bluffer's own vote is not
counted** (decision 1 in section 6 stays as built). For big groups (decisions 2 and 3) the owner chose a lobby
suggestion rather than new rules; it is built on branch `work/owner-followups` (not pushed, reviewed, merged or
deployed):

- When 8 or more players are seated, the host's and captain's settings show one short line under the length
  setting. Spot the Bluff: "With 8 or more, 5 or 7 rounds give more people a turn as the bluffer", with a
  **Use 5 rounds** button. Hot Potato: "With 8 or more, a 5-potato match spreads the catches out", with a
  **Use 5 potatoes** button.
- Nothing changes until the button is tapped (it sets the select; Save still applies it). Defaults are unchanged.
  The line goes once the setting is 5 or more, and never shows for 7 or fewer, for other games, or in the new-room
  dialog before anyone is seated. Queued Game Night entries use the room's group size.
- Code: `public/app.js` (setup form), style in `public/presentation.css` (button at least 44px). Checked by
  `scripts/big-group-tips-browser.mjs`: the captain's phone at 320×568 and the TV at 1280×720 and 1920×1080, the line
  and button fit with no sideways scroll, one tap sets 5, Save keeps it, gone at 5 or 7, absent with 7 players.

Hot Potato and Spot the Bluff are in separate commits, so they can go into separate PRs as #40 asks. The new
playthrough script (`scripts/potato-bluff-pacing-browser.mjs`) is in the Hot Potato commit and covers both games.

## 1. Audit of every #40 bullet

"Before" is the state of `ede64d9`. Most of #40 had already been built in later rounds of work.

### Hot Potato

| #40 bullet | Before | Evidence | Now |
| --- | --- | --- | --- |
| 1/3/5-potato presets with a 60/120/180-second clock (five minutes is the standard since 22 December 2026) | **Done** (also 90 seconds and untimed practice) | `server.js` settings check; lobby form in `public/app.js`; `test/legacy-party-recovery.test.js` "settings … accept only supported match lengths and clocks"; `scripts/potato-match-browser.mjs` | Unchanged |
| Cumulative catches | **Done** | `expireParty` adds one catch to the holder; `test/potato-match.test.js` "five potatoes …" | Unchanged |
| Least-caught winner or tie, never a lone loser as the result | **Done** | `rankings`/`finishRanks` in `server.js` (`byCatches`, shared places); browser run shows "Shared victory!", "You share first place!" and shared stars | Unchanged; final screen now also says who was caught last |
| Fair holder rotation | **Partly** | Starts and passes go to the least-used connected seat (`nextHolder`). Playthrough: the player caught at the end of a potato could be handed the next one straight away | **Built:** the caught player is passed over for the next start when anyone else is equally due |
| Reconnect-safe timer and rescue; no duplicate expiry or points | **Done** | Deadline re-armed by `resumeTimers` (`test/reliability-party-handover.test.js` "Hot Potato, mid-potato"); rescue only after the 18 s grace, TV or covering captain (`test/stuck-rooms-cover.test.js`, `scripts/legacy-party-browser.mjs`); break hold (`test/reliability-party.test.js`); phase-guarded expiry | Unchanged; new tests pin a sleeping holder being caught once and a rescued potato counting against its new holder |
| Clear countdown, next potato, catches and standings on phone and TV | **Partly** | Countdown clear on both. TV standings only at the break; during play the circle showed no catches. Phones showed only "You have N catches". The break never said what came next. With 8 players the tied names were folded into a `<details>` the TV cannot open | **Built:** see section 3 |

Added 22 December 2026 (creator's request): **How to pass** can be **Find the symbol** instead of questions, and the TV music speeds up and climbs as each potato's time runs out. The server deals the grid, checks the tap against the holder and step, enforces the 1.5-second freeze after a wrong tap, and never sends which square is right (`party-games.js`; `test/potato-symbols.test.js`, `test/potato-symbols-http.test.js`, `test/music-pace.test.js`, `scripts/potato-symbols-browser.mjs`). Not yet played by a real group.

### Spot the Bluff

| #40 bullet | Before | Evidence | Now |
| --- | --- | --- | --- |
| Keep 3/5/7 rounds and rotating hidden roles | **Done** | `questionCounts`; `test/spot-the-bluff.test.js` "3/5/7 options"; rotation queue carried into a rematch (`test/party-social-audit.test.js`) | Unchanged |
| Discussion phase or optional timer, without leaking the prompt | **Done** | `bluffDiscussion` setting and the optional discussion timer (`public/play-controls.js`); "discussion is optional, survives refresh…" and "without discussion, the bluffer and TV still cannot see the prompt" | Unchanged |
| Fresh bank of original family-safe prompts | **Needed** (425) | — | **Built:** 145 new, 425 → **570** (section 4) |
| Short answers, fair normalisation | **Partly** | Replies were only trimmed. A phone's Enter key put a line break in the reply, and the server's safety check refused it as a control character | **Built:** tidying and the Enter fix (section 4) |
| Vote anonymity | **Done** | The bluffer writes and votes like everyone, so the who-has-voted wall gives nothing away; the count comes before the name (`test/reliability-party-live.test.js`) | Kept: the bluffer still votes, as cover |
| Tie escapes | **Reviewed, changed** | A tie on most votes lets the bluffer escape, and the bluffer's own vote counted. 8-player playthrough: 4 of 7 voters spotted the bluffer, the bluffer's vote tied it 4–4, and they escaped with the maximum 250 while each spotter got 100 | **Built:** the bluffer's ballot is not counted (owner decision 1) |
| Correct-detection points | **Done** | +100 per correct voter, worked out at the vote, added once at the unmasking ("polls and duplicate advances at the unmask deadline …") | Unchanged; no escape bonus when only the bluffer voted |
| Rerun recovery | **Done** | Rematch keeps the rotation; sealed handover during the count; TV refresh during the count; short-handed hold | Unchanged |

### Quality gates

| Gate | Result |
| --- | --- |
| One focused PR per game | Separate commits per game on one branch; split when opening PRs |
| Server-authoritative scores and private state tests | Yes: `test/potato-pacing.test.js`, `test/bluff-pacing.test.js`, `test/bluff-prompts-v8.test.js` |
| End-to-end 390px phone and 720p/1080p TV | Yes, plus 320px phones (section 5) |
| Fast and slow networks, disconnected holders, returning players | Disconnected holders and returning phones: existing grace, handover and cover tests plus the new rescue test. Slow real networks: not tested (no real devices) |

## 2. Playthroughs and the pacing problems found

`scripts/potato-bluff-pacing-browser.mjs` plays a three-potato, one-minute match and a three-round Bluff with table
talk, at 4 and at 8 players: a real TV page (1280×720, then 1920×1080 from the second potato or round), a real 390×844
phone and a real 320×568 phone, the other seats over HTTP with live streams open. The server runs on port 32033 with a
clock the script moves on, so a potato does not take a real minute. It checks no sideways scrolling, the prompt never
on the TV, and no page errors; it logs what each screen says at every step and saves screenshots to
`browser-screenshots/pacing/`.

| Game | Problem seen | Fix |
| --- | --- | --- |
| Hot Potato | During a potato the TV circle showed names only: in a match nobody could see the standings until the break | Catch badge on each seat (match only) and "fewest catches wins" under the holder line |
| Hot Potato | The break said "Potato 1 of 3" (the one just played) and never what came next | "Next: potato 2 of 3 · 1 minute" on TV and phones |
| Hot Potato | At 8 players the TV folded seven tied names into "Player 2, Player 3, Player 4 and 4 more", which a TV remote cannot open | All names written out up to twelve per total; only a bigger crowd folds |
| Hot Potato | Phones said "You have 0 catches" with no idea of place | "You’re joint 1st of 8" at the break, at the end and while someone else holds the potato (never on the holder's question screen) |
| Hot Potato | The final screen went straight to the winner; the last catch, the climax of the match, was not mentioned | "Last potato: X got caught." |
| Hot Potato | The player caught could start the next potato too | Passed over for the start when someone else is equally due |
| Hot Potato | 3 potatoes with 8 players: at least 5 players share first | Not changed: owner decision 3 |
| Spot the Bluff | The bluffer's own vote could tie the room's verdict (above) | Ballot is cover, not counted; the count says "Every vote but the bluffer’s own is counted." |
| Spot the Bluff | 720p TV with 5–8 replies: the MOST SUSPECTED / THE BLUFF tag squeezed the name to "Pla…"; at 1080p the tag wrapped and, with long replies, pushed the unmasking off the screen (`screen-phases-party-browser` failure) | Tag sits on the card's top edge at every TV size with four or more replies |
| Spot the Bluff | A reply typed with Enter on a phone was refused ("Use plain text without control characters") | Line breaks and tabs become spaces in every party answer before the safety check |
| Spot the Bluff | 3 rounds with 8 players: 5 never bluff, and the bluffer role is worth up to 250 against 100 | Not changed: owner decision 2 |

No dead waits were found beyond the deliberate five-second count before the unmasking. Writing and voting close as
soon as every connected player who can answer has answered; the host can always move on.

## 3. Hot Potato changes

- `party-games.js` `nextHolder(keys, counts, avoid)`: among the seats with the fewest starts, the player just caught
  is left out if anyone else is due. Start fairness still comes first (with two players the other one starts, caught
  or not). Plain data only; no new timer.
- `public/potato-stage.js`: `potatoStanding` / `standingLine` ("You’re joint 1st of 8", correct ordinals) and the
  seat catch badges; `public/potato-stage.css` styles them.
- `public/party-views.js`: the break/final story line, the unfolded tied names, the phone standings line.

## 4. Spot the Bluff changes

- **Bluffer's ballot is cover.** `advanceBluff` builds the totals, verdict and suspects from every ballot except the
  bluffer's. The bluffer still has to vote, so the response target and who-has-voted wall are unchanged. Escape needs
  at least one counted vote. Fooled count and spotter points were already independent of the bluffer's ballot.
- **Reply tidying** (`bluffReply`): NFKC, invisible format characters removed, runs of spaces collapsed, trimmed, one
  closing full stop dropped ("..." stays), first lower-case letter raised. The 1–100 length check runs on the tidied
  text. Purpose: how someone types (capitals, full stops, a pasted zero-width character) should not mark out a writer.
- **Enter key:** the `/party` route turns line breaks and tabs into spaces before `textSafetyIssue`. Every party
  answer is one line (Bluff, Punchline Party, Fill the Blank, Same Page, Rare Find, Sketch Sprint guesses).
- **Prompts:** `bluff-prompts-v8.js`, 145 original family prompts grouped by the hint the bluffer sees. Every hint
  shape gets new prompts and the thin ones most: moments 4 → 15, things that happen 7 → 17, names and titles 8 → 18,
  everyday life 7 → 15, creatures 12 → 22, jobs 12 → 20. Family total **570** (was 425); After Hours unchanged.
  Checked: no exact or normalised repeat of any older family or After Hours prompt or history id, a word-overlap
  review against all 425 + After Hours (every pair at 0.55 or more reworded), safety filter, at most 80 characters,
  one-thing questions only. The lobby's family "prompts updated" date for Bluff is now 6 December
  (`public/content-updates.js`).
- **Text:** How to play (`public/app.js`), the practice explainer (`public/learning.js`), the final screen and
  `docs/SPOT_THE_BLUFF_GAME_RULES.md` say the bluffer's own vote is not counted and give the 150 cap. No recorded line
  became untrue (the guide says "everyone votes", which is still so), so nothing was added to
  `public/outdated-recordings.js`.

## 5. Tests

New:

- `test/potato-pacing.test.js` (9): caught player never starts the next potato when someone else is due (60 random
  runs); a fair start still wins with two players; seat badges and phone standings; no badges in a single potato;
  break "Next" line and all tied names; final "Last potato"; 90-second wording; ordinals; a sleeping holder caught
  once and a rescued potato counted against the new holder, with a second rescue press refused; sealed handover at the
  break.
- `test/bluff-pacing.test.js` (8): the 8-player majority case is now caught; a genuine tie still escapes; only-the-
  bluffer-voted gives no escape bonus; the count shows only counted votes and names nobody, points land once at the
  unmasking and the next press adds nothing; the bluffer still votes and the who-has-voted wall is unchanged;
  reply tidying cases; length checked after tidying; a reply with line breaks over real HTTP.
- `test/bluff-prompts-v8.test.js` (5): count, ids, no repeats, safety and shape, hint mapping, privacy in a real round.

Updated to the new rule (each now documents it): `test/spot-the-bluff.test.js` (the staged-reveal case was exactly
the bluffer-tie case: now caught, +50; the 5-round test sums 3 counted votes, not 4),
`test/reliability-party-live.test.js` (the per-reply count is checked against each first vote minus the bluffer's),
`test/family-depth.test.js` (Bluff floor 425 → 570), `test/content-updates.test.js`.

Browser, against a server on port 32033 (Chromium):

- `scripts/potato-bluff-pacing-browser.mjs` at 4 and 8 players: PASS.
- `scripts/screen-phases-party-browser.mjs bluff potato potato-match` (1280×720, 1920×1080, 320×568, phone landscape):
  PASS (bluff three times in a row after the tag fix).
- `scripts/bluff-browser.mjs`, `scripts/legacy-party-browser.mjs` (Hot Potato grace and rescue),
  `scripts/typing-while-others-reply-browser.mjs`, `scripts/stuck-rooms-browser.mjs`, `scripts/party-reconnect-browser.mjs`: PASS.
- `scripts/potato-match-browser.mjs` (spawns its own server on an OS-chosen port): PASS.

`npm test`: 1455 tests, 1455 pass, 0 fail (baseline at `ede64d9`: 1433, all pass).

## 6. Decisions for the owner

1. **The bluffer's own vote is not counted** (changed). It fixes "most of the room spotted the bluffer and they still
   escaped with the most points", but it is a scoring rule. To undo it, count every ballot again in `advanceBluff`
   (`party-games.js`, the loop that builds `totals`) and restore the 3-player expectations in the three tests named
   in section 5.
2. **Bluffer value in big rooms.** With 3 rounds and 8 players, five players never bluff, and a bluffer round is
   worth up to 250 against 100 for a correct voter, so bluffers usually win. Options: a "one round per player"
   length, or a lower cap. Not changed (#40 says keep 3/5/7).
3. **Many-way shared wins in Hot Potato.** Three potatoes with eight players means at least five share first. Options:
   suggest five potatoes for six or more players in the lobby, or a tie-break (for example least total time holding
   the potato). Not changed: the issue asks for a least-caught winner or tie.
4. **Reply tidying raises the first letter** ("iPhone" becomes "IPhone") and drops one closing full stop. Say if you
   would rather keep replies exactly as typed apart from spacing.
5. **Unchanged, still open from earlier records:** a sleeping holder can be caught (the clock runs, the rescue is
   the TV's or covering captain's choice after the grace); the host call "Nobody spotted the bluffer" can play on an
   escape where somebody did spot them.

## 7. Issue #40 close-out

Every Hot Potato and Spot the Bluff bullet in #40 is now done on this branch, with the evidence above; the quality
gates are met except real slow-network devices and a real group, which no automated run can stand in for. #40 can be
closed when these commits are reviewed, merged and deployed. Nothing was posted on GitHub.

`npm test` on the code of the final commit: 1455 pass, 0 fail.
