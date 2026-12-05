# Reliability and code-sweep fixes (5 December 2026)

This brings the connection-reliability and code-sweep fixes written on 1–2 December onto current `main` (`9575cf0`, PR #208). They were never released, because `main` moved on with the artwork and show-motion work in PRs #201–#208. It contains bug fixes and their tests only: no rules, scoring, content, artwork or audio change.

Detailed records:

- [Code sweep](CODE_SWEEP_2026-12-01.md)
- Connection reliability: [quiz games](CONNECTION_RELIABILITY_2026-12-01_QUIZ.md) · [party games](CONNECTION_RELIABILITY_2026-12-01_PARTY.md) · [cards, racing and rooms](CONNECTION_RELIABILITY_2026-12-01_ROOMS.md)

## Fixed

Each fix has a regression test that failed before it.

| Area | Fault | Fix |
|---|---|---|
| Every game, after a server crash | The restored room looked older than what screens had already seen, so they ignored every update and froze until reloaded | A restored room's revision jumps forward |
| Every game, joining | A join whose reply was lost was retried and told "That nickname is taken", leaving an empty seat that Bank, Relic Riot and Colour Circuit dealt cards to | The phone sends an id with each join, and a retry gets its seat back |
| Classic, Wheel, Board, Dice, Knockout, Showdown | After a restore, answers to an untimed question were timed slower by the whole time away, which could flip a speed tie-break | The time away is not counted |
| Brain Ladder | If the only player still to answer left for good, the puzzle never closed | It closes on presence |
| Hot Potato | With fewer than two phones connected at the break, Next was refused every time and the room was stuck | A second press after three seconds ends the match on the catches so far |
| Spot the Bluff, Sketch Sprint | The "waiting for phones" notice stayed up after the phone came back | It clears |
| Phones with cookies or site data blocked | The app threw while loading and showed only the static shell | It loads and plays |
| TV and phones | An update a screen could not draw was treated as a network failure: "Reconnecting", with nothing logged | It is reported and the stream carries on |
| TV, Sound on | The voice channel could stay "talking" for good after a stalled take or a silent device voice | An eight-second stall watch and a once-only line guard |
| Server | Replies advertised Express; `nosniff` was sent only on photos; `/privacy` and `/support` could 404 from a dot-directory checkout | Fixed |

## Checked and found sound

- Malformed requests against all 30 games caused no server faults (`scripts/route-fuzz.mjs`).
- Hostile names and replies were never rendered as markup on the TV or a phone (`scripts/hostile-text-browser.mjs`).
- No listener, interval or node growth over four games.
- No audio is requested with Sound off.
- Every phase timer re-arms after a mid-step restore in the quiz, party and card games.

## Not in this release

- **Transitions and four-game redesign:** both were written on 2 December and overlap the artwork and motion now on `main` (PRs #204–#208). They are set aside on this branch's history and will be compared screen by screen, keeping only what `main` lacks.
- **Still in progress:** the Relic Riot 12-player expansion, the real-screen checks for the party and card games, and the full fact-check.

## Owner decisions

These are listed in the three reliability records and are not changed here:

- Whether the captain may pass a card-game turn while the TV is away.
- What happens to the captain role when the captain leaves.
- Whether a room can move to another TV.
- Whether a game can be ended early.
- Shade ending at once when the last clue-giver is asleep.

## Verification

- **Tests:** `npm test` on this branch after merging `main`.
- **Browser checks:** against a local server, listed in the pull request.
- **CI, merge and Render:** recorded in the pull request.

## Needs real devices

- A phone that vanishes without closing its connection (locked screen, Wi-Fi to mobile data) may count as connected for minutes.
- A real Render deploy or crash mid-game.
- Whether a refreshed TV replays a reveal animation.
