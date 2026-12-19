# Turnbuckle Tussle for big groups (19 December 2026)

**Status:** built and tested on branch `claude/big-groups-turnbuckle`. Not merged, not deployed, and not yet played by a
real big group. Treat the timings and the vote rule as provisional until a group of 20 or more has tried it.

## What the owner asked

"Every game should allow a large amount of people." For Turnbuckle Tussle (mode `slamdeck`, both Classic and the Main
Event 3D wrestling show) the target was ideally 30 players and at least 20, with everyone taking a real part, the match
fair and fun, and the length sensible. The Tournament stays at eight bracket slots. The Fire TV must stay smooth (about
100 draw calls and 48 MB of textures).

## What was chosen: stables

- **Up to 8 players:** nothing changes. Everyone has their own wrestler (Main Event) or pile (Classic).
- **9 to 30 players:** the server deals everyone at random into **eight stables**. It shuffles everyone, then deals
  them round the table, so stable sizes never differ by more than one. At 30 players that is six stables of four and
  two of three; at 20, four of three and four of two; at 9, one pair and seven solos.
- Each stable shares **one wrestler** in every Main Event match type (Standard, Tag Team, Battle Royal, Gauntlet,
  Tournament), and **one pile** in Classic. The engines still see at most eight players. The room adapters turn each
  stable's private votes into that player's single command, so every engine rule, timer, privacy filter and
  exactly-once receipt applies unchanged.
- The Tournament keeps its **eight bracket slots**. A stable fills each slot.
- Stables have plain colour names (Purple, Orange, Silver, Teal, Pink, Bronze, Lime, Navy), so no name echoes a real
  wrestling stable.

Why not the alternatives:

- **More wrestlers in the ring:** the 3D ring is drawn for eight. At eight wrestlers it already uses 81–85 of the 100
  draw-call budget. The house offers only eight wrestlers to pick from, and copies would muddle the show.
- **Taking turns with a phone (hot seat):** most players would sit idle for long stretches.
- **Spectators who only predict:** that is not a real part in the match.

With stables, everyone votes on every choice their wrestler makes. Players who are out of a Battle Royal or Gauntlet
still have something to do (see the crowd, below).

## The vote rule (the same in both formats)

- One vote each, and it is private. Only the voter's own phone sees what they voted. The TV and the other phones see
  only how many have voted ("2 of 4 voted").
- The choice with the most votes wins. A tie goes to the **stable captain's** choice if it is one of the tied ones,
  otherwise to the tied choice voted for first. The captain is the stable's first member in the random draw. Their
  phone says "captain: you break a tied vote". The captain cannot outvote a plurality.
- A vote is **settled** as soon as it cannot change: every counted member has voted, or one choice has more than half
  of the counted members. A member counts while their phone is connected or has been seen in the last 5 seconds, or
  once they have voted. An away member therefore never holds their stable up.
- **When the clock runs out**, a stable with votes plays its leading choice. A stable with no votes gets the game's
  usual timeout: autopilot in the Main Event, and the Classic defaults.
- **Extra time to agree (Main Event only):** stables get +5 s for a pick, a turn and a round, and +2 s for Brace or
  Counter. The extra time applies only in stable matches.
- **Main Event specifics:** a pack-wheel spin needs no vote; the first member to tap opens the stable's pack. Tournament
  ringside calls are voted the same way, once per bout. The server settles any open call votes before a bout's first
  lap closes the calls.
- **Classic specifics:** the bell answer is the plurality of the members' answers. It counts at the members' **average**
  answer time, so a bigger stable gains no clock advantage, and it waits for every counted member (or the bell). The
  stat choice and the Signature are majority votes as above. Curious Cat's peek is not a vote: the first member to tap
  it peeks, and the whole stable sees the card. The TV can withdraw a stable only when every member is long away.

### Why a captain breaks ties

The first rule tried sent a tie to the first vote. In the simulation, a split stable then flipped between plans from
turn to turn and did worse. A stable of two fell to **0.65** of an even share in a 9-player Tournament, and pairs fell
to 0.88 against stables of three at 20 players. When the same member breaks every tie, both figures are within noise of
even: **0.96 and 1.05**. The rows "tie to the first vote (no captain)" in the table below keep this comparison on
record.

## The crowd (Battle Royal and Gauntlet, any size)

Players whose wrestler has gone over the top rope get a **Cheer from the crowd** screen. They cheer once a round for a
wrestler still in the ring. At the end of the round, the clear favourite (the most cheers; a tie means no favourite)
gets **+1 momentum** before the D100 order is rolled. The TV shows a short "crowd" beat (1.3 s). The TV and the phones
see only the number of cheers, never who cheered for whom. This also applies to individual matches of 3–8 players,
because a knocked-out player had nothing to do before. The engine's rules version is now `main-event-2026-12-19`.

## New limits

| Where | Before | Now |
| --- | --- | --- |
| Turnbuckle Tussle room (`playerRange`, lobby, tile) | 2–8 | **2–30** (stables from 9) |
| Main Event · Free-for-all | 2–8 | 2–30 |
| Main Event · Tag Team (two teams) | 4–8 | 4–30 (4 v 4 stables from 9) |
| Main Event · Tag Team in pairs | 6 or 8 | 6, 8 or 9–30 (four pairs of stables) |
| Main Event · Battle Royal / Gauntlet | 3–8 | 3–30 ("best for big groups" in the match list) |
| Main Event · Tournament | 4–8 | 4–30, **still eight bracket slots** |
| Classic | 2–8 | 2–30 |

A 31st player is refused when they try to join. The lobby text, setup labels, scoring notes, the learning blurb, the
lobby summary line, the narration and guide scripts (not recorded; no Turnbuckle audio exists) and the README now say
2–30.

## Fairness

`node scripts/main-event-sim.mjs --stables` (seed 20261219, 2000 matches a row). Each member has their own strategy,
drawn at random, so every member has the same expected skill. Stable sizes are dealt at random each match. 1.00 is an
even share. With 2000 matches, a single stable of two (9 players) has a standard error of about ±0.06, and groups of
four or more about ±0.03.

| Row | Stable sizes | Minutes mean (p10–p90) | By stable size | By place (slot, entry or seat) |
| --- | --- | --- | --- | --- |
| Battle Royal, 9 | 2/1×7 | 5.9 (5.5–6.2) | 1: 1.01 · 2: 0.94 | 0.88–1.07 |
| Battle Royal, 20 | 3×4/2×4 | 5.9 (5.5–6.2) | 3: 1.06 · 2: 0.94 | 0.89–1.09 |
| Battle Royal, 30 | 4×6/3×2 | 5.8 (5.5–6.2) | 4: 1.02 · 3: 0.95 | 0.86–1.13 |
| Gauntlet, 9 | 2/1×7 | 10.4 (9.8–11.0) | 2: 1.08 · 1: 0.99 | 0.92–1.08 |
| Gauntlet, 20 | 3×4/2×4 | 10.3 (9.7–10.8) | 3: 1.00 · 2: 1.00 | 0.83–1.14 |
| Gauntlet, 30 | 4×6/3×2 | 10.1 (9.6–10.7) | 4: 1.01 · 3: 0.98 | 0.91–1.24 |
| Tournament, 9 | 2/1×7 | 15.0 (14.4–15.7) | 1: 1.01 · 2: 0.96 | eight singles slots |
| Tournament, 20 | 3×4/2×4 | 15.0 (14.4–15.6) | 2: 1.05 · 3: 0.95 | eight singles slots |
| Tournament, 30 | 4×6/3×2 | 14.9 (14.4–15.4) | 4: 1.00 · 3: 0.99 | eight singles slots |
| Free-for-all, 30 | 4×6/3×2 | 12.2 (11.7–12.6) | 3: 1.08 · 4: 0.97 | 0.92–1.14 |
| Tag Team 4 v 4, 30 | 4×6/3×2 | 8.4 (7.4–9.4) | 3: 1.03 · 4: 0.99 | team 1 0.88, team 2 1.12 |
| Tag Team, four pairs, 30 | 4×6/3×2 | 10.1 (9.3–10.9) | 3: 1.02 · 4: 0.99 | 0.86–1.27 |
| Tournament, 9, tie to first vote (no captain) | 2/1×7 | 15.0 | 1: 1.05 · **2: 0.65** | – |
| Tournament, 20, tie to first vote (no captain) | 3×4/2×4 | 15.0 | 3: 1.12 · **2: 0.88** | – |

The by-place spreads are the same size as the individual 8-player rows in
[the match-types record](MAIN_EVENT_MATCH_TYPES_2026-12-17.md). The draw is a fair shuffle (a unit test checks the first
joiner lands in each stable 1/8 of the time), so joining early or late changes nothing. Stable sizes are not tied to
seats, and size has no lasting effect: every gap is within about 0.08 of even.

**The crowd** (8 individual players, the same seeds as the "crowd off" baseline):

| Row | Minutes | By place |
| --- | --- | --- |
| Battle Royal, crowd off | 5.0 (4.7–5.3) | 0.95–1.04 |
| Battle Royal, random cheers | 5.1 (4.8–5.4) · 5.0 pops a match | 0.91–1.08 |
| Battle Royal, everyone backs the leader | 5.2 (4.8–5.5) · 7.7 pops | 0.88–1.12 |
| Gauntlet, crowd off | 8.9 (8.4–9.5) | 0.83–1.13 |
| Gauntlet, random cheers | 9.1 (8.6–9.6) · 9.2 pops | 0.86–1.16 |
| Gauntlet, everyone backs the leader | 9.2 (8.7–9.7) · 14.2 pops | 0.87–1.15 |

One momentum point a round does not tilt places, even when the whole crowd backs the leader.

**Classic bell** (`node scripts/slam-deck-balance.mjs --stables`, 200,000 bouts a row). Each member is right 60% of the
time, wrong 25% and silent 15%, answering at a uniform time within 4 s. "Chooses" is the share of stat choices; 1.00 is
an even eighth.

| Players | Bigger stables | Smaller stables |
| --- | --- | --- |
| 9 | 2: chooses 0.93, right 69% | 1: chooses 1.01, right 60% |
| 12 | 2: 0.94, right 69% | 1: 1.06, right 60% |
| 20 | 3: 0.96, right 78% | 2: 1.04, right 69% |
| 25 | 4: 0.97, right 84% | 3: 1.00, right 78% |
| 30 | 4: 0.98, right 84% | 3: 1.06, right 78% |

A bigger stable is right more often, so it is stunned less, but it is slightly less often the fastest. The average
time pulls its answer towards the middle of the bell. The two effects roughly cancel. The average was chosen over "first
member to answer", which would hand a four-person stable four chances to be fastest.

## How long a match takes

Main Event clock model (half of each choice timer including the stables' extra seconds, plus the TV's show beats). The
8-player figures are from 17 December.

| Match | 8 individuals | 8 stables (9–30 players) |
| --- | --- | --- |
| Battle Royal | 5.0 min | 5.8–5.9 min |
| Gauntlet | 8.9 min | 10.1–10.4 min |
| Tournament | 12.7 min | 14.9–15.0 min |
| Free-for-all | about 11.3 min | 12.2 min |
| Tag Team 4 v 4 / four pairs | – | 8.4 / 10.1 min |

Classic is unchanged per bout (8-second bell, or 15 s relaxed; 15 bouts in a Timed match). A stable's answer waits for
its counted members, never past the bell. **The Battle Royal is the recommended big-group match:** it is the shortest,
everyone acts every round, and players who are knocked out cheer.

## Fire TV

Measured in Chrome with SwiftShader (`--use-angle=swiftshader`), Fire TV user agent, 1280×720, peak over the whole match:

| Run | Draw calls | Textures |
| --- | --- | --- |
| Battle Royal, 8 individuals | 82 | 40.7 MB |
| **Battle Royal, 30 players in 8 stables** | **82–83** (two runs) | **40.3–40.7 MB** |
| Standard ring, 8 individuals, 16 moves | 85 | 40.0 MB |
| **Standard ring, 24 players in 8 stables, 16 moves** | **83** | **40.0 MB** |

The ring still draws eight wrestlers, so stables add nothing to the 3D scene. The stable list is plain HTML on the pick
screens. In the ring, each nameplate shows its stable's colour name ("Purple"), the head chip reads "30 players ·
8 stables", and the status line counts the votes. The full list of members stays off the ring screen: putting it
there shrank the ring until its captions fell below the 16 px TV text floor at 1280×720.

## Privacy and room state

- Ballots stay on the server. No snapshot carries `voterId`, a ballot or another member's vote. Each phone sees only its
  own vote (`me.stable.vote`). The TV and the other phones see member names and the count of votes. HTTP tests check
  this on every pass of whole 30-, 24- and 20-player matches, and check that session keys never appear in snapshots or
  logs.
- Crowd cheers: each phone sees only its own cheer; everyone sees the count. The favourite stays private until the
  round plays.
- All new state is plain data: `room.mainEvent.stables` (seats, step votes, bout calls), `room.mainEvent.crowd` and
  `room.slamStables`. It travels inside the sealed handover, and a test restores a room mid-vote. **No new timers:**
  stables use the existing `mainEventTimer` and `slamTimer`, which `resumeTimers` already re-arms and `room-handover.js`
  already keeps out of the seal. `slamStables` is cleared with the other per-game fields when the room returns to the
  lobby.
- Computer players vote and cheer inside stables through the same authenticated route.

## Tests and checks

- `test/turnbuckle-stables.test.js` (new): the draw (sizes, plain data, fairness of the shuffle), plurality, the
  captain's tie-break, settling, and the engine's crowd command (one momentum, private until played, a tie gives none,
  only in Battle Royal and Gauntlet rounds).
- `test/main-event-big-group.test.js` (new, real server): 30 players fill eight stables and a 31st is refused; every
  match type opens with eight wrestlers; private votes, duplicates and second votes; majority settling; the clock
  playing a stable's leading vote and a silent stable's timeout; a whole 30-player Battle Royal with votes and cheers
  and every member placed; a 20-player Tournament with stable ringside calls; a sealed handover mid-vote; computer
  players in stables.
- `test/slam-deck-http.test.js`: the room caps at 30 (31st refused, eight piles of five); a whole 24-player Classic
  match with private votes, an answer that waits for every member, and every member ranked.
- `test/slam-deck-game.test.js`: a stable's answer counts at the average time, kept within the bell.
- `test/main-event-room.test.js`: the setup messages now give the new limits.
- Browser checks (run locally with Chromium/SwiftShader): `scripts/main-event-types-browser.mjs` has a fourth match: a
  30-player Battle Royal on the Fire TV. It checks the pick screen and the ring at 1280×720 and 1920×1080, three phones
  (320 px, short landscape, reduced motion) voting and cheering, the results and the phone finish. It passed with all
  four matches. `scripts/main-event-browser.mjs` has a 24-player stables run: a 320 px phone votes on a pick and a
  move, "Your vote is in" shows until the stable agrees, and the ring is measured. That run and the eight-seat run
  passed. The script's existing pack-wheel match (match 2) times out here waiting for an opened pack. It fails the same
  way on unchanged `origin/main` in this environment, so the failure predates this change.

## Open questions

- Play it with a real group of 20–30, ideally a Battle Royal first. Check that the vote pace feels right with the
  extra seconds, that people understand the captain, and that the cheer screen is fun rather than noise.
- The crowd also applies to small Battle Royals and Gauntlets. The simulation shows no effect on places, but it is a
  rules change that players have not yet tried.
- 30 is the room cap. The stable rule would allow more, but the phones' member lines, the TV results and the voting
  pace have been checked only up to 30.
