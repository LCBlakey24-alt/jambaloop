# Turnbuckle Tussle Main Event: stage 2 build record (17 December 2026)

Stage 1 ([build record](MAIN_EVENT_BUILD_2026-12-16.md)) built the engine and its simulation. Stage 2 makes Main
Event playable in a real room: the room adapter, the host settings, the TV ring, the phones, computer players, the
TV-only house collection, a fairer opening, and the tests.

**Status.** These are separate stages, and this record claims only the first three:

- built on branch `claude/main-event-stage2`;
- unit-tested and browser-tested locally;
- not pushed, merged or deployed;
- not played by a real group.

Main Event is labelled **new, not yet group-playtested** wherever a host can choose it.

## Where it lives

- **Library.** Main Event is a format inside the existing **Turnbuckle Tussle** tile (`slamdeck`), not a new
  game. There are no new tiles and `released-games.js` is unchanged.
- **Format choice.** In the Turnbuckle Tussle settings, **Format** offers:
  - *Classic · bell-question bouts* (the default, unchanged);
  - *Main Event · turn-based ring · new, not yet group-playtested*.
- **Scoring notes, lobby and Game Night text.** All three describe Main Event as new and not yet group-playtested.
  The Game Night summary reads, for example, "Main Event (new) · Free-for-all · 2–8 players · pick your wrestler ·
  turn-based, last one standing".
- **Title card.** The TV title card's strapline changes to "MAIN EVENT · TAKE TURNS. LAND THE FINISHER." The
  Classic strapline talks about the bell question, which Main Event does not have.

### Host settings

| Setting | Choices | Default |
| --- | --- | --- |
| Match | Free-for-all (2–8) or Tag Team (4–8) | Free-for-all |
| Teams | Two teams, or Pairs (6 or 8) | Two teams |
| Wrestlers | Pick, or Pack wheel | Pick |
| Timers | Standard (15 s turns) or Relaxed (25 s turns) | Standard |
| Brace or Counter (Defender reaction) | On or off | Off |
| Open every pack together | On or off (Pack wheel with 6 or more players) | Off |
| Announcer on the TV | On or off. The device's own speech voice; captions always show. ElevenLabs is never used. | Off |
| Ring bell on the TV | On or off. The bell is made in code. | Off |

Sound plays on the TV only. Phones stay silent.

## What was built

### Server

- **`main-event-room.js`** is the room adapter, in the `slam-room.js` pattern:
  - **Actions:** authenticated player actions (`POST /api/rooms/:code/main-event`), with the actor taken from the
    `x-game-key` and never from the body. Each action carries the engine's `gameId`, `turnId` and `actionId`
    receipts. A retry returns 204 and changes nothing; an old step gets 409.
  - **Timer:** one timer, `room.mainEventTimer`. It is listed in `TRANSIENT` in `room-handover.js`, re-armed in
    `resumeTimers` and shifted by the restore gap in `reviveRoom`.
  - **Plain data:** the match is plain data in `room.mainEvent` (`state`, `turnId`, `stepAt`, `showUntil`,
    `deadline`), so a sealed handover carries it.
  - **Show beat:** each step's deadline is the step's own time plus a *show beat* (`public/main-event-beats.js`).
    The beat is how long the TV needs to act out what just happened: 3.4 s for an attack, more for a Signature,
    Finisher or Prism pull, and never more than 9 s. Phones can act at once. The TV fits its animation into the
    beat.
  - **Away players:** when the acting phone's stream has been closed for 5 s (`AWAY_GRACE_MS`), its step is played
    on autopilot. The engine's timeout picks a random free wrestler, spins, or makes the autopilot move. Otherwise
    the step's clock does it.
  - **Late joiners:** a phone that joins mid-match waits in `room.waiting` and gets no match view until the next
    match.
  - **Captain:** the TV host or the captain can ring the bell after the roll-off, and can open every pack together.
    Withdrawing a player stays an engine host command; there is no button for it yet (see Open choices).
  - **Results:** finishing places feed the room's ranks and Game Night placings. In Tag Team each member gets their
    team's place.
  - **Snapshots:** `publicMainEvent` is the only projection. It is the engine's whitelist view plus presence, with:
    - the whole turn log removed (only the latest turn is sent);
    - unlocks and the house collection for the TV host only;
    - pending Contenders filtered out.
  - `MAIN_EVENT_TIME_SCALE` (0.05–1, default 1) shortens every clock, for the browser check only.
- **`main-event-strategy.js`** holds the simulation's four strategies (random, greedy, saver, avenger). They moved
  here from `scripts/main-event-sim.mjs`, so the simulation and the computer players run the same code.
- **Computer players** (`computer-room.js`, `computer-players.js` `mainEventMove`):
  - Bots pick a random free wrestler, spin, react, and attack or tag.
  - Each level plays one strategy: Easy plays *random*, Medium *avenger*, Hard *saver*.
  - A bot waits for the show beat, then the usual turn pause, and always acts before the clock.
  - Bots act only through `submitMainEvent`, with the same checks as a phone.
  - Bots read only their own phone's view and the public hit points and momentum.
- **`server.js`:** settings validation (`slamFormat`, `mainEventRules`), the start check (Tag Team needs 4 or more
  players, Pairs needs 6 or 8), the two routes, advance, the presence sweep, idle cleanup, restore and resume.

### TV (`public/main-event-view.js`, `main-event-ring.js`, `main-event-show.js`, `main-event.css`)

- **Pick board:** one card per wrestler. The house's trophies are marked, and gold or legend frames come from
  unlocks.
- **Pack wheel:** sealed packs show only their wrapper. The wrapper colour is random and says nothing about what is
  inside. An opened pack shows its wrestler and rarity, and a Foil or Prism pull gets a call-out and a reveal.
- **The 3D ring** (three.js from `/vendor`) acts out every event in `lastTurn.events`:
  - the D100 roll-off and the opening bell;
  - each named move with its animation class, damage and hit points;
  - momentum pips, Signature and Finisher moments;
  - tags, knockouts, the Final Bell and the winner.

  Plates showing name, wrestler, HP and momentum sit as a lower third over the ring's apron. The move caption sits
  above them.
- **Reduced motion:** the TV draws the settled still of each step (flat renderer).
- **No WebGL:** the same flat canvas renderer. A lost WebGL context also falls back to it.
- **Results:** a podium with HP left and knockouts, the house collection note ("Kept on this TV only"), and the
  usual replay buttons.
- **Portraits** are the existing code-drawn `portraitSvg` faces. No Canva, bought or AI art is used; the look
  test's `art/*.webp` files are not used anywhere.
- **The 12 Contenders** (`clearance:'pending'`) are never sent to a client: they are filtered from the pool, the
  unlocks and the house.

### Phone

The phone shows one current action:

- pick (a list of free wrestlers) or spin;
- then target, then move (each move shows its damage, and a disabled move says why);
- tag (Tag Team);
- Brace or Counter, only when that setting is on;
- otherwise a single waiting line.

A small clock counts down the step. The finish screen gives the phone's own place. A phone's view carries only its
own controls (`me`); the attacker alone sees the pending move during a reaction.

### House collection (`public/main-event-house.js`)

- **Storage:** one localStorage record on the TV (`jambaloop.mainEvent.collection`). Every read and write is in
  try/catch, and a blocked or damaged store plays as a new house.
- **No accounts:** there is no server storage and no login.
- **Round trip:** the TV sends its record from the lobby (`POST /main-event-house`, TV host only, not mid-match).
  The server checks it with `sanitiseHouse`. At the end of a match the server hands back the new record, and the
  TV saves it exactly once per `gameId`.
- **Unlock track:** unlocks come at 1, 3, 5, 10 and 20 matches. They add looks and choices only; pulled rares are
  kept as trophies, and in Pick a rare plays as standard.
- **Server memory:** the room keeps the house only in memory, so a room's second match carries on up the track
  even if the TV does not resend it. Later-track Contenders are dropped from what the TV stores while they are
  pending.

### Fire TV budget, measured

The figures below come from Chromium with the Fire TV user agent (low quality setting: antialias off, pixel ratio 1)
at 1280×720, in `scripts/main-event-browser.mjs`. Texture MB is the ring's own count of its canvas textures; draw
calls are three.js `renderer.info.render.calls` for one frame.

| Ring | Draw calls | Triangles | Textures | Texture MB |
| --- | --- | --- | --- | --- |
| 3 wrestlers, mid-match | 52 | 7,514 | 16 | 27.1 |
| 8 wrestlers, peak over 16 moves | 87 | 8,326 | 28 | 40.3 |
| Budget | about 100 | | | about 48 |

Before the posts, turnbuckle caps and pads were instanced (and the truss left out on the low setting), eight
wrestlers drew 100 calls. Each card face is drawn once at 512×768 and shared between steps. Per-step effects are
disposed when the next step arrives.

**Not checked:** a physical Fire TV Stick. The frame rate there is unknown.

## Turn order: the change and its numbers

**The rule added: the opening exchange.** In a Free-for-all of 3 or more, during the first lap each wrestler must
attack the next wrestler standing in turn order (`RULES.opening`, `openingTarget`). Any move may be used. From lap 2
targets are free.

Tag Team and two-player matches are unchanged. The TV status line ("Opening exchange: hit the next wrestler") and
the phone explain it, and the rules version is now `main-event-2026-12-17`.

**Why this rule.** Stage 1 found pile-on targeting: the first attacker makes someone else the weakest, so the first
attacker is the last to be targeted. The opening exchange spreads the first lap's damage evenly round the ring.

### Before and after

This is the full simulation: seed 20261216, 2,000 matches a row, 15 s a turn, using `node
scripts/main-event-sim.mjs`. "Mixed" means each seat draws one of the four strategies at random. "Greedy" means
every seat plays greedy: identical, nearly deterministic play that exaggerates turn order.

| Row | Measure | Before (stage 1, fixed order) | After (opening exchange) |
| --- | --- | --- | --- |
| Free-for-all, 3 | Turn order, mixed (first … last) | 1.34 / 0.82 / 0.84 | **1.17** / 1.06 / 0.77 |
| | Turn order, greedy | 1.44 / 0.77 / 0.78 | 1.38 / 0.81 / 0.81 |
| | Minutes, mean (p10–p90) | 4.9 (4.3–5.8) | 5.0 (4.3–5.8) |
| | Final Bell | 0.0% | 0.0% |
| | Wrestler spread, mixed | 1.23 … 0.80 | 1.36 … 0.78 |
| Free-for-all, 4 | Turn order, mixed | 1.27 / 0.92 / 0.93 / 0.88 | **1.14** / 1.01 / 0.97 / 0.89 |
| | Turn order, greedy | 1.30 / 0.84 / 0.92 / 0.94 | 1.33 / 0.88 / 0.85 / 0.94 |
| | Minutes, mean (p10–p90) | 9.2 (8.3–10.3) | 9.4 (8.5–10.3) |
| | Final Bell | 1.1% | 0.5% |
| | Wrestler spread, mixed | 1.17 … 0.71 | 1.28 … 0.78 |
| Free-for-all, 4, Brace or Counter on | Turn order, mixed | 1.25 / 0.93 / 0.87 / 0.95 | 0.99 / 0.97 / 1.03 / 1.01 |
| | Final Bell | 19.4% | 14.2% |
| Free-for-all, 5 to 8 | First place, mixed | 1.05 to 1.18 | 1.00 to 1.06 |
| Tag Team (all formats) | Unchanged rule | as stage 1 | as stage 1 (2 v 2 1.03 / 0.97) |

**The gate.** The brief allowed a change only if first place fell to about 1.15× or less, with a 4-player match at
8–14 minutes, the Final Bell rare and the wrestler spread holding. Against that gate:

- **4 players: met.** First place is 1.14 and a match lasts 9.4 minutes. Adding the TV's show beat (3.4 s an
  attack) to an average think gives roughly 7–11 minutes. The Final Bell rings in 0.5% of matches, and no wrestler
  is above 1.5×.
- **3 players: just above the gate.** First place is 1.17, down from 1.34. It is kept because it is the best rule
  tried that holds the spread.
- **Greedy-mirror caveat.** When every seat plays greedy, first place still wins about 1.33–1.38. In 3-player greedy
  mirrors some powerhouses almost never win (for example `tomasz-nowak` 0.08, a pending Contender who is not shown).
  This is a stress test of identical play, not expected group behaviour. A real group should check it.

**Other rules tried** (2,000 matches, mixed, first place):

| Rule | 3 players | 4 players | Why not |
| --- | --- | --- | --- |
| Fixed order (stage 1) | 1.34 | 1.30 | the problem |
| Snake order (reverses each lap) | 1.45 | 1.46 | worse |
| Rotating start each lap plus opening | 0.94 (seat max 1.14) | 0.85 (seat max 1.15) | moves the edge to another seat; harder to explain |
| Opening exchange, any move | **1.15–1.17** | **1.10–1.14** | **kept** |
| Opening exchange, basics only | similar | similar | high-flyers' spread worsened |

## Tests

| Check | Result |
| --- | --- |
| `test/main-event-room.test.js` (new, 9 tests) | pass |
| Engine and roster tests (`test/main-event-game.test.js`) | pass |
| Full `npm test` (with `CHROME_BIN=/opt/pw-browsers/chromium`) | 2,115 tests, 2,115 pass, 0 fail (12.4 minutes) |
| `scripts/main-event-browser.mjs` (new) | pass in about 5.3 minutes locally |
| `scripts/slam-deck-browser.mjs` (Classic, unchanged) | pass (15 bouts, the eight-player reveal, 300 layouts at each TV size) |
| `scripts/computer-players-browser.mjs` | pass |
| `scripts/tv-all-modes.mjs` (every game at both TV sizes) | pass (Turnbuckle Tussle Classic at 1280×720 and 1920×1080, and a phone) |

**`test/main-event-room.test.js`** runs through a real server. It covers:

- **Setup:** setup validation, and Tag Team refused below 4 players.
- **Privacy:** checked for the TV, the host and other phones. No session key, engine field, turn log or pending
  Contender appears in any snapshot. Sealed packs hide their wrestler. Unlocks and the house go to the TV only.
  Session keys do not appear in the server's logs.
- **Exactly-once:** a duplicate action returns 204 with no change, and a stale step gets 409. Nobody can act for
  another player, or without a key.
- **Timers:** the pick and spin clock, and the autopilot move on an idle turn.
- **Handover:** a sealed handover mid-pick keeps receipts and the clock, and re-arms the timer.
- **Late joiners:** a phone that joins mid-match watches and cannot act.
- **Computer players:** Easy, Medium and Hard bots finish a match with Brace or Counter on, and their choices come
  from the shared strategies.
- **House store:** exactly once per match, and safe with blocked and damaged storage.

**`scripts/main-event-browser.mjs`** waits for state and the TV's drawn markers. It never uses fixed sleeps. It
plays:

1. **Pick match, 3 phones, Fire TV with the 3D ring.** The phones are 320 px portrait, 568×320 landscape and a
   reduced-motion phone, and every step is tapped on the phone that owns it. It checks:
   - the text floor and no-scroll fit at 1280×720 and 1920×1080, on the pick board, the ring and the results;
   - no sideways scroll on phones;
   - that the house collection is saved on the TV only.
2. **Pack-wheel match with Brace or Counter on**, watched by two TVs: one with WebGL switched off, which must draw
   the flat ring, and one with reduced motion, which must draw the still.
3. **Eight seats on the Fire TV:** the heaviest ring, measured at its busiest, plus the fit check.

It fails on any page error, console error or missing asset. In CI it is its own group, **Main Event**, in
`.github/workflows/launcher-browser.yml`. Its paths are added to that file's filter. The other groups were already
near the 18-minute limit.

### Screenshots (`docs/main-event-stage2-2026-12-17/`)

- `tv-pick-board.jpg`: pick board, Fire TV 1280×720.
- `tv-ring-3d.jpg`: the 3D ring mid-match, 3 wrestlers, opening exchange.
- `tv-ring-eight.jpg`: eight wrestlers with a move caption.
- `tv-pack-wheel.jpg`: the pack wheel (no-WebGL TV) after the first pull.
- `tv-results.jpg`: results with the house collection note.
- `tv-reduced-results.jpg`: the reduced-motion TV's results.
- `phone-320-moves.jpg`: a 320 px phone choosing a move (damage on each, disabled specials explain why).
- `phone-landscape-finish.jpg`: the landscape phone's finish screen.

## Open owner choices

Where the owner direction did not settle a point, the conservative option was taken and is listed here.

1. **Bell-question order variant** (a quick question decides turn order instead of the D100). Not built: the D100
   roll-off and the opening exchange are the only order rules.
2. **Alternative special moves.** Not written; each wrestler has its stage 1 moves.
3. **The 12 Contenders** stay excluded until a name check is written up. They are in the simulation only.
4. **Withdraw button.** Skipped. The engine supports withdrawing a player (a host command); for now an absent
   player is played on autopilot after 5 s. A TV button would need a confirm step.
5. **Tag Team below 4 players** is refused at start with a clear message, rather than switched to Free-for-all
   silently.
6. **Captain at the roll-off.** The playing captain may press "Ring the bell" as well as the TV. This matches other
   games' captain controls. Say if it should be the TV only.
7. **Announcer lines** are short original captions read by the device voice, off by default. The announcer may need
   a real-group check on whether it talks over the room.
8. **Turn order for 3 players** is 1.17, just above the gate. Accept it, or try a further rule with a real group.
9. **Amazon's simulated-gambling wording** for the Pack wheel is still unchecked. It costs nothing, pays nothing
   and uses no real money, but the Appstore wording has not been reviewed.

## Rough edges

- The ring's move caption sits over the lower part of the cards for a moment with eight wrestlers. It clears when
  the beat ends.
- Eight-wrestler plates shorten names and wrestler names with an ellipsis at 1280×720.
- The pick board leaves empty space under a short second row.
- The no-WebGL and reduced-motion TVs share the flat renderer. Reduced motion shows the flat still, not a still of
  the 3D ring.
- Tag Team and the Pairs format are covered by unit tests and the simulation, not by the browser check.
- A real group has not played. Timings, the show beat lengths and the computer players' pace are provisional.
