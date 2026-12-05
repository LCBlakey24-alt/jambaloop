# Fair to absent players — 5 December 2026

Owner-approved batch: make Jambaloop fairer to a player whose phone sleeps or drops, and fix two phone typing
problems. Branch `work/fair-absent` (from `claude/marvel-race-continuation-ejnw29`). **Reviewed and tested locally
only: not pushed, not in a PR, not deployed.** No question content and no `factsCheckedOn` change.

## How "away during a question" is decided

`room-presence.js` keeps `room.questionPresence`, a Set of player keys:

- seeded with the players whose live stream is open when the question opens (`watchQuestionPresence`);
- added to whenever the player makes any request or opens a stream (`touchPlayer`, `trackConnection`);
- **the 18-second reconnect grace does not count as being present** — a phone that fell asleep just before the
  question and never came back during it is away.

`presentDuringQuestion(room, key)` is true for a live stream, a key in the Set, or when no Set exists (a room sealed
by an older server counts everyone as present, so nothing changes on a mid-deploy handover). The Set is plain data
and travels in the sealed TV-held copy; a replacement question after a handover keeps it. It was not built on
`lastSeen`, because `reviveRoom` refreshes every player's `lastSeen` after a deploy.

## 1. One free miss for a sleeping phone

**Rule:** in Knockout (hearts), Brain Ladder (lives), Way Off and More or Less, a player who was away for the whole
question *and* did not answer loses nothing the first time in a game (`spendFreeMiss`, `player.freeMissUsed`,
`freeMissAt`). After that, normal rules. Connected at any point during the question, or answered: no free miss.
More or Less spares a non-voter only when somebody was right (when everyone is wrong the round is already shared).
Knockout applies it before the decider's `lives = 1`, so a spared player keeps their hearts. Brain Ladder resets the
spared player's streak. Reset with the game (`resetPlayer`).

**Shown honestly:** the TV says "Away — free miss used: Name"; the player's own phone says the same about them.
The Knockout ladder tags the rung "· away". Other phones see neither the flag nor the step (`publicPlayer` strips
both). Views: `public/free-miss-view.js`, `public/fair-absent.css`.

**Tests:** `test/fair-absent-free-miss.test.js` (engine rules, Knockout hearts and decider, Way Off, Brain Ladder,
More or Less, privacy, and a sealed handover mid-question that keeps the presence record and a used free miss).
Existing tests that encoded "absent loses a life" were updated to make the missing player present, or to expect the
free miss: `knockout-ladder`, `more-less`, `reliability-quiz`, `reliability-quiz-turns`, `way-off`, `survival-ranks`.

## 2. Spotlight Wheel

**Rule:** experts are drawn only from connected non-contestants (falling back to everyone if nobody is). An absent
contestant's turn is skipped automatically at the start of the turn, and also while the turn is waiting
(`spotlightWhenReady`, wired into the presence tick through `advancePartyWhenReady`) — no TV press, no score change.
A skip needs someone else to be here, so a whole room dropping does not burn through the turns. A returning player is
back in the expert draw at once. Skipped turns are listed on the ready screen ("Away — turn skipped").
**Tests:** `test/fair-absent-spotlight.test.js`.

## 3. Team averages

**Rule:** Classic teams, Team Showdown (shared questions) and Board Race divide a team's tally by the members who were
present during the question or who answered (`team.roundPresent`); a team with nobody present scores 0. Still scored
once per question, in the same place, deterministically. Knockout teams keep dividing by the full team size: a
knocked-out member is out of play, not away, and Game Night's team stars depend on it.
**Tests:** `test/fair-absent-teams.test.js` (averages, nobody present, exactly once, Showdown).

## 4. Catch Up

**Rule:** a seated player not on a side (their phone was asleep when sides were picked) joins a side on their first
request during ready, leg or result: the side with fewer members still seated, then the side with fewer wins, then
fewer right answers, then random (`seatCatchUpArrival`, `catchUpSideFor`). **Sides do not rebalance when someone
leaves** — moving a player mid-match would hand them the other side's score history; the host can restart.
**Tests:** `test/fair-absent-catch-up.test.js`.

## 5. Shade

**Rule:** `holdWhileShortHanded`, as in Hot Potato. At the reveal, if no remaining clue-giver is here or fewer than
two seated players are here, the first Next holds and the TV says who it is waiting for; a phone coming back lets the
round start; a deliberate second press three or more seconds later ends the match on the scores so far. Shared helper
`holdUnlessReady` in `room-presence.js`. **Tests:** `test/fair-absent-shade.test.js`; `party-social-audit` updated.

## 6. Typing while others reply

**Rule:** in Spot the Bluff, Punchline Party, Same Page and Rare Find, while answers are open, a phone's redraw check
leaves out the reply counts (`withoutReplyCounts`), and the "N of M players have answered" line is updated in place
(`public/typing-progress.js`). The TV is unchanged. **Tests:** `test/fair-absent-typing.test.js`; real browser,
`scripts/typing-while-others-reply-browser.mjs` at 320px and 390px: the text box stays the same DOM node, focused,
with text and caret intact through two other replies; no sideways scroll. It fails without the fix.

## 7. Unsent reply survives a reload

**Rule:** `partyReply` is kept in this tab's `sessionStorage` under `jambaloop-reply-draft`, keyed by room, game,
round and a hash of the prompt (not its text). Restored on reload; cleared when sent, when the reply is already in,
or when the round or prompt no longer matches. Every storage access is in try/catch; blocked storage just means the
reply lives in memory as before. Never sent anywhere. **Tests:** unit tests for the key; the browser script checks
restore after reload, clear on send (320px), clear when the round moves on (390px), and storage blocked entirely.

## What is left

- Catch Up sides do not rebalance when someone leaves (by design, above).
- The team averaging also applies to Wheel and Dice teams and to private-question Showdown, since they share the
  same scoring path; Board Race's `team.correct` count still uses the full team size.
- A phone that sleeps with a half-open connection still counts as present until the stream closes.
- A player with no live stream is only recorded as present on their first request during the question.
- A Spotlight turn skipped mid-turn forfeits the expert's possible 40 points for that turn.
- In the Knockout decider a free miss means the decider is replayed rather than settled.
- As with Hot Potato, the hold is only cleared by a Next pressed while the room is ready: if a phone comes back and
  drops again before anyone presses, the next press (three or more seconds after the first) ends the match at once.
  Shade now shares that.
- None of this has had a real-group playtest.
