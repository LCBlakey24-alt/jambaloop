# Computer players (bots): brief

**13 December 2026 · owner request · documentation only**

## Status

**Update 13 December 2026: the owner approved phase 1 and it was built on the branch `claude/computer-players`; it has since been merged to `main` (PR #250). Not playtested.** See [the build record](COMPUTER_PLAYERS_BUILD_2026-12-13.md) for what was built, the decisions taken and the limits.

**Update 13 December 2026 (later): phase 2 is built on the branch `claude/computer-players-2` (stacked on phase 1; not merged, not deployed, not playtested)** for Spin the Wheel, Dice Rally, So Close, Way Off, More or Less, Brain Ladder and Grid Gambit. Marble Race grid filling is **not** built yet (see the build record). Phase 3 remains a proposal.

*Original status:* **Brief for owner approval. Not approved for build. Not built.** No bot code, setting or lobby control exists for the 30 registered games. (Marble Race's practice screen already races three computer marbles; that is a watch-only field, not a player who makes decisions.) This brief covers the owner's earlier request, "maybe we could have AI bots as well if someone wants to play solo".

**What "bot" means here:** a **rule-based computer player** written in plain JavaScript and run on the server. **No runtime AI, no language model, no paid service, no network call.** Bots follow fixed, tested rules with seeded randomness.

## One-line pitch

The host can add labelled computer players in the lobby so one person, or a small group, can play games that need more seats.

## Which games suit bots

A game suits bots when every bot decision can be made from structured data (answer options, numbers, cards, dice) with no free text, drawing, speaking, judging or social reading, and when a bot's presence does not distort what the game is meant to measure.

| Game (ID) | Verdict | Why, and how a bot plays |
| --- | --- | --- |
| Classic Quiz (`classic`) | **Phase 1** | Answers multiple-choice, true/false and ordering by the accuracy model below. Estimates: a guess around the answer with level-based error. |
| Knockout (`knockout`) | **Phase 1** | Same answering; loses lives like anyone. |
| Quiz Race (`quizrace`) | **Phase 1** | Answers each question after a think time; in the symbol race, taps the target after a level-based search time with occasional misses. |
| Board Race (`board`) | **Phase 1** | Answers; the server rolls the die as for anyone. Counts toward the 8 individual pieces. |
| Bank (`bank`) | **Phase 1** | Uses only Bank's public view (never the future deck): predicts higher on ranks 1–6, lower on 8–13, either on 7; banks by a level-based run threshold, and banks at the final banking opportunity (bank + run = target − 5) unless a rival is one turn from winning. |
| Colour Circuit (`colourcircuit`) | **Phase 1** | Sees only its own hand through the same private projection a phone gets; plays a legal card by simple priorities (action cards when a rival is low on cards, keep wilds late). |
| Spin the Wheel (`wheel`) | Phase 2 | Answers; on Steal targets the leader; on Danger passes when its confidence for that question level is low. |
| Dice Rally (`dice`) | Phase 2 | Answers; banks ×1 or rides the dice by a level-based risk policy and the score gap. |
| Brain Ladder (`brain`) | Phase 2 | Puzzles have a computed answer; accuracy by puzzle level, like questions. |
| More or Less (`moreless`) | Phase 2 | Picks more/less by the accuracy model within the strictly selected band. |
| Grid Gambit (`gridgambit`) | Phase 2 | Chooses a topic and square by risk policy (Easy low squares, Hard higher when behind), then answers. |
| So Close (`soclose`) / Way Off (`wayoff`) | Phase 2 | Guesses `answer × e^(N(0, σ))` with σ by bot level and question level, rounded to the input step; guesses arrive once at think time. Bot guesses appear in the host-only live guesses like anyone's. |
| Marble Race (lobby grid) | Phase 2 | Fills empty grid places with computer marbles. The race is watch-only, so a bot is just an entrant; grid slots are shuffled for everyone as now. |
| Relic Riot (`relicriot`) | Phase 3 | Feasible but larger: picks a hero, plays from its own private hand by simple priorities (attack the lowest-health reachable rival, heal or shield when low, respect the first-lap protection). Needs balance checks so bots do not distort hero win rates. |
| Rare Find (`rare`) | Phase 3 | Picks an accepted answer from the panel data (rarer ones at Hard). No typing. Check that it never reveals accepted answers to phones. |
| Hot Potato (`potato`) | Later, optional | Mechanically possible (a bot holder answers within its think time), but the fun is people passing under pressure; a bot's steady timing changes the clock's feel and the catch counts. Revisit after Phase 2 with a group's view. |
| Catch Up (`catchup`) | Later, as a computer side only | Any player on a side may answer and the first answer counts, so a bot on a human side would steal its teammates' answers. A whole computer side for a solo player or small group is possible later. |
| Team Showdown (`showdown`) | Later, as a computer team only | Team answers depend on discussion and the captain; a bot teammate cannot discuss. A computer-only team is possible later. |
| Spotlight Wheel (`spotlight`) | Not now | The expert's advice to a contestant is the social heart; a bot expert would just be a probability. |
| Top Answers (`topanswers`) | **Not suitable** | Its results must reflect genuine room choices; bot votes would make the "room results" fiction. |
| Punchline Party (`punchline`) | **Not suitable** | Writing jokes and voting on them needs humour and taste; bot entries would be filler and bot votes would distort results. |
| Fill the Blank (`cards`) | **Not suitable** | Choosing the funniest reply card and voting is taste; bot votes would decide human rounds. |
| Spot the Bluff (`bluff`) | **Not suitable** | Bluffing about a hidden prompt and reading people in discussion. |
| Bloodmoon (`bloodmoon`) | **Not suitable** | Hidden-role deduction through discussion; a bot cannot argue or be questioned, and bot votes would decide eliminations. |
| Sketch Sprint (`sketch`) | **Not suitable** | Drawing and guessing drawings. |
| Don't Look! (`dontlook`) | **Not suitable** | Spoken describing and guessing in teams. |
| Same Page (`samepage`) | **Not suitable** | Free-text answers matched against what others wrote. |
| Floor Time (`debate`) | **Not suitable** | Speaking for up to 60 seconds and private ballots on the speeches. |
| Shade (`shade`) | **Not suitable** | Clue-givers give word clues for colours; guessing depends on understanding a person's clue. |
| Fork in the Tracks (`tracks`) | **Not suitable** | Choosing cards to build a persuasive or funny track, then the Driver's judgement. |
| New: Pinfall Party, The Night Broker, Tumble Tray, Turnbuckle Tussle | Built bot-ready | Each brief has its own Bots section. |

## Difficulty model

Three levels per bot, chosen by the host: **Easy**, **Medium**, **Hard**.

**Accuracy by question level** (probability of choosing the correct option; levels 1–6 as in the trivia banks):

| Bot level | L1 | L2 | L3 | L4 | L5 | L6 |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 70% | 55% | 40% | 30% | 20% | 15% |
| Medium | 85% | 75% | 62% | 50% | 40% | 30% |
| Hard | 95% | 90% | 82% | 72% | 62% | 52% |

A wrong answer is chosen from the other options, weighted towards the closest distractor where the bank provides numeric distractors. Ordering questions: correct with that probability, otherwise one adjacent swap (or two for Easy). True/false uses the same table. Tune with real play.

**Think time:** reading time (`words ÷ 3.5` seconds) plus a level-based delay drawn from a log-normal (Easy about 4–8 s, Medium 3–6 s, Hard 2–4 s); never less than **1.8 seconds** after the question appeared on the TV, never after the deadline, and capped at 12 seconds when no timer runs. Bots never earn "fastest answer" awards or streak awards meant for people (they are excluded from awards; owner decision if a bot should show a streak).

**No early knowledge.** A bot's decision is made **at its own answer time**, not before: at that moment it reads the server's answer key and draws one random number against the accuracy table. Nothing about the bot's plan (time, correctness, choice) is stored in public state or sent to any client before the answer would be public anyway. The bot submits through the **same internal submit path** as a phone (same validation, receipts, exactly-once scoring).

**Card and board games:** bots use only the projection a phone in their seat would receive (for example Bank's `publicView`, Colour Circuit's own-hand view). Never the deck, other hands or engine internals. A unit test enforces this by giving bot logic only the projection object.

## Labelling

- Every bot has a **"Computer" badge** and a distinct robot avatar on the TV, phones, standings, results and the Game Night recap.
- Names come from a fixed original list (for example Bolt, Widget, Sprocket, Pixel, Gizmo, Rivet, Dynamo, Cog), never a real person's name; level is shown ("Sprocket · Medium").
- Screen-reader text includes "computer player".

## Adding and removing

- **Lobby only:** the TV host (or the captain) uses **Add computer player** and chooses a level; **Remove** next to each bot. Both reachable with the Fire TV D-pad.
- Bots never exceed the game's `maximumPlayers`; a lobby offers bots only in games that support them. Default cap: 7 bots per room (owner decision).
- Mid-game, bots stay until the game ends (no removal mid-round). Switching to a game that does not support bots sets them aside in the lobby; they rejoin when a supporting game starts.

## Minimum players and Game Night

- **Bots count toward a game's minimum** (so one person can play Bank or Colour Circuit), but **at least one human is always required**.
- **Bots never earn Game Night stars** and never appear in the Game Night ledger. Human placings for stars are computed among humans only.
- A game with exactly one human and only bots is recorded as **practice** for Game Night (the existing `practice` outcome), so nobody gains stars by beating bots alone.

## Privacy

- Bots run on the server and receive nothing a phone in their seat would not. Their internal plans are never sent to clients and never logged.
- A bot has no authentication key: its internal identifier uses a reserved prefix that the HTTP layer refuses, so no request can act as a bot.
- Bots add no personal data and no network traffic outside the room.

## Reconnects

- Bots are always present: presence grace, "away" banners, host pass and Withdraw never apply to them.
- **Restarts:** a bot's pending action is stored as plain data (`{due, kind}`), not as a timer. The process-only timer goes in `TRANSIENT` (`room-handover.js`), and `resumeTimers` re-arms it from `due`. After a sealed handover the bot acts at the same time it would have.

## Room state representation

- Bots live in `room.players` like people, with an extra plain field `computer: {level:'easy'|'medium'|'hard'}`, so existing engines that iterate players include them without per-game rewrites. Their Map keys use the reserved prefix.
- Bot plans: `room.computerPlans = Map(botKey → {due, kind, ref})` (plain data, sealed with the room).
- Seeded randomness per room (`seededRandom`-style generator stored as a number) so tests are reproducible; production seeds come from `node:crypto`.

## Testing approach

- Deterministic seeds and injected clocks; run many simulated games per supported mode.
- Assert: never acts before the question is visible plus the minimum; never after a deadline; accuracy within tolerance of the table over thousands of questions; exactly-once scoring with retries; only phone-equivalent projections reach bot logic; no bot plan in any public or phone state; bots excluded from Game Night stars and awards; one human plus bots marked practice; bots count toward minimum but cannot start a room alone; reserved keys refused at the HTTP boundary; sealed handover mid-think resumes on time.
- Browser checks: badge and avatar visible at 320px, landscape and TV 1280×720; add/remove reachable by D-pad.

## Phased plan

1. **Phase 1:** shared bot core (lobby controls, labelling, room representation, timers, Game Night exclusion) plus `classic`, `knockout`, `quizrace`, `board`, `bank`, `colourcircuit`.
2. **Phase 2:** `wheel`, `dice`, `brain`, `moreless`, `gridgambit`, `soclose`, `wayoff`, Marble Race grid filling; the four new games are built bot-ready.
3. **Phase 3:** `relicriot`, `rare`; consider a computer side in Catch Up and a computer team in Team Showdown; revisit Hot Potato with a group.
4. **Never (by design):** the social, creative and deduction games listed as not suitable.

Bots should come after the physical test night and need not block the new games: the shared core can land with Pinfall Party or separately.

## Risks and open questions for the owner

1. **Minimum players:** should bots count toward a game's minimum (proposed), with one human always required?
2. **Game Night:** practice outcome when one human plays only bots (proposed), or let that human earn stars?
3. **Cap:** up to 7 bots per room?
4. **Phase 1 list:** confirm Classic, Knockout, Quiz Race, Board Race, Bank, Colour Circuit.
5. **Awards:** exclude bots from fastest-answer and streak awards (proposed)?
6. **Accuracy table:** happy with the starting numbers, tuned after play?
7. **Names and look:** a fixed list of robot names and one robot avatar style?
8. **Captain:** may the captain add and remove bots, or only the TV host?

## Rough build size

**Medium** for the shared core plus Phase 1; each later game is **Small** to **Medium**.
