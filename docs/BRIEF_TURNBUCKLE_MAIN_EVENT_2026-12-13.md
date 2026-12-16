# Turnbuckle Tussle: Main Event (brief, 13 December 2026)

**Status: brief and standalone look test only. Not approved for build. Not built into the game.** Nothing in the game engine, room flow, `released-games.js` or `public/game-config.js` changes. The look test lives in [`prototypes/turnbuckle-main-event/`](../prototypes/turnbuckle-main-event/README.md) and is not served by the Jambaloop server.

Written 13–16 December 2026 against `main` d685a0b. Turnbuckle Tussle (game id `slamdeck`, formerly "Slam Deck") is built on `origin/claude/new-games-integration` only, and is not on `main` or live. Read with [the original brief](BRIEF_SLAM_DECK_2026-12-13.md), [the build record](https://github.com/LCBlakey24-alt/jambaloop/blob/claude/new-games-integration/docs/SLAM_DECK_BUILD_2026-12-13.md) on that branch and [the name clearance report](NAME_CLEARANCE_2026-12-13.md).

## The owner's idea

Each player picks a wrestler card with a strong design. On the TV the cards come to life in a 3D ring and wrestle each other. Players choose who to attack and what kind of attack. A quick question could decide who hits first.

## One-sentence hook

Everyone picks one wrestler, a bell question sets the order of attack, then each player secretly chooses a target and a Strike, Grapple or High-flyer. The TV plays out the round as cards slamming, lifting and diving across the ring, until one wrestler is left standing.

## What it is, and is not

Main Event is a **second format inside Turnbuckle Tussle**, not a new game tile. It uses the same 20 wrestlers, the same bell question banks, the same receipt-time ordering and the same card frame. It takes the place of the brief's **Belt match**, which was never built because it "needs a health model and different reveal" (build record, decision 1). This brief is that health model and reveal.

Classic Turnbuckle Tussle stays as it is: a card grab where you hold a hidden pile, bouts compare one stat, and the winner takes the cards. In Main Event you keep **one** wrestler all match. Nothing changes hands, and the decision each round is who to hit and how.

## Core loop

1. **Pick.** Each phone shows the roster as a scroll of card faces. Players take turns in a seat order the server shuffles, and a wrestler can be picked once. A player who does not pick in 20 seconds gets a random free wrestler. With five or more players, the roster still has room: 20 wrestlers, 8 players at most.
2. **Bell (8 s).** One four-option question from the existing trivia banks, with the existing no-repeat history.
   - Correct answers attack first, in the order of **server receipt time**. Answers within the existing **250 ms band** are ordered by lower Grit first (the wrestler in trouble gets the help), then by higher Speed.
   - Wrong answers and no answers attack after every correct answer, ordered by Speed, then by a seat order shuffled at the start of the match.
   - A correct answer adds one **Signature** pip. A wrong answer does not hurt you; it only costs you the early slot and the pip.
3. **Choose (10 s).** Each phone shows one decision at a time: **target** (a row of rival portraits with their Grit), then **move** (three big buttons), then, if the meter is full, **Signature: use it now?** A player can change their mind until the timer ends. The TV shows only a tick for each wrestler who has locked in.
4. **Resolve.** The server works out the whole round at once and stores it as a list of beats. The TV plays the beats in order. Phones show what happened to their own wrestler.
5. **Knockout.** A wrestler at 0 Grit falls flat on the canvas. If they had not acted yet this round, they do not act. Last wrestler standing wins.
6. **Final Bell.** If more than one wrestler is still standing after round 10, the match ends. The most Grit left wins. Ties are broken by most damage dealt, then by a sudden-death bell question between the tied wrestlers.

### Moves and damage (first numbers, to be checked by simulation)

| Move | Stat it uses | Beats |
| --- | --- | --- |
| Strike | Power | Grapple (you hit them before they can get hold of you) |
| Grapple | Stamina | High-flyer (you catch them in the air) |
| High-flyer | Agility | Strike (you sail over the punch) |

- Every wrestler starts with **100 Grit**. The game says "Grit", never "health" or "HP".
- A normal hit does **6 + stat ÷ 8**, rounded (between 10 and 18 for the current roster).
- If your move beats the move your target chose this round, it is a **clean hit**: half as much again (15 to 27).
- If your target's move beats yours, your attack is **reversed**: you do no damage, lose 5 Grit, and your target gains a Signature pip.
- If both chose the same move, it is an even hit.
- **Mirror clash:** if two wrestlers target each other with the same move, the earlier one in the order lands an even hit and the later one's attack is cancelled.
- The other two stats still matter. **Speed** orders wrestlers who did not answer correctly, and breaks ties in the band. **Crowd** of 80 or more starts the match with one Signature pip.

These numbers mean a round of two people does about 25 to 45 Grit, and a two-player match lasts about five or six rounds. At eight players, being targeted by several rivals makes it shorter. The build must run a seeded simulation (the existing `scripts/slam-deck-balance.mjs` approach) before the numbers are fixed.

### Signature meter and specials

- The meter has three pips. You gain one for a correct bell answer and one for each reversal you cause. Using a Signature empties the meter.
- Each wrestler keeps the **name** of their classic special, so a card means the same wrestler in both formats, but the Main Event effect is new. Proposed:

| Wrestler | Signature | Main Event effect (proposal) |
| --- | --- | --- |
| Granite Gran | Cuppa Break | Skip your attack; recover 20 Grit |
| The Polite Yeti | After You | Act last this round, but every hit you land is clean |
| Dot Dynamo | Ramp Rocket | A High-flyer that cannot be reversed |
| Marmalade Max | Curious Cat | After the others lock in, see your target's move, then choose (only Max's phone sees it) |
| Turbo Tortoise | Slow and Steady | Take no damage this round; no attack |
| The Masked Librarian | Shh! | Cancel every other Signature this round |
| Glitter Goliath | Crowd Roar | Your hit is clean, and every rival loses one pip |
| Neon Nightjar | Night Flight | Your High-flyer hits two targets |
| Hailstorm Hattie | Cold Snap | 6 Grit off every rival; no other attack |
| Iron Pudding | Wobble | You cannot drop below 1 Grit this round |
| Jetpack Juno | Afterburner | Act first this round, whatever the bell said |
| Banjo the Bouncer | Not on the List | One rival's attack on you is turned away |
| Captain Compost | Second Wind | Recover a quarter of the Grit you have lost, then attack |
| Pixel Pirate | Loot Drop | Take up to two pips from your target |
| Duchess Drizzle | Rain Delay | No clean hits can land on you this round |
| Professor Pretzel | Knot Trick | If you act before your target, your Grapple cancels their attack |
| Thunderwool | Stampede | Strike every rival who targeted you |
| Kettlebell Kai | Tag Partner | Your hit cannot be reversed and does a quarter more (in Tag teams: both partners hit) |
| Moonbeam Mabel | Topsy-Turvy | The triangle runs backwards for everyone this round |
| Sir Scone | Jam Tomorrow | Dodge the first hit on you this round and gain a pip |

Resolution order for Signatures, so the server is predictable: Shh! first, then order changes (Afterburner, After You), then Topsy-Turvy, then the beats in order, with defensive effects (Slow and Steady, Wobble, Rain Delay, Not on the List, Jam Tomorrow) checked on each hit.

### Absent and slow players

- **Not answering the bell** puts you after the correct answers. It is not a penalty beyond that.
- **Not choosing**: the wrestler stays in the ring and does not attack. To stop an idle wrestler being a free target, it defends with a **stance** the server draws at random (seeded and stored when the choose step opens, and shown only in the reveal). So attacking an idle wrestler is still a guess.
- **Away players** (the existing presence grace): same as not choosing. After `longAway`, the TV host (or the captain while the TV is away) can **Withdraw** them; the wrestler leaves the ring and takes no placing.
- **Knocked-out players** can still answer the bell as **ringside** for fun, with no effect on the match by default (owner decision 6).

## Round length and match length

| Step | 2–4 players | 5–8 players |
| --- | --- | --- |
| Bell | 8 s (ends early when everyone has answered) | 8 s |
| Choose | 10 s | 10 s |
| Resolution | about 2.5 s an attack | about 1.6 s an attack, capped at about 15 s |
| Round summary | 3 s | 3 s |
| **Round** | **about 30 s** | **about 35–40 s** |

Matches should run 4 to 6 minutes. The existing **Relaxed bell** setting uses its 15-second bell and adds 5 seconds to choosing. The TV host's **Next** skips the rest of a resolution.

## Screens

**Phone, one action at a time** (the house rule):

1. Pick: a scroll of card faces, one big **Pick** button.
2. Bell: the question and four answer buttons.
3. Target: rival portraits with their Grit; knocked-out wrestlers are greyed and cannot be tapped.
4. Move: three large buttons, each with its icon, word and number (for example "Strike 95"). The triangle is printed under them.
5. Signature (only when full): **Use Cuppa Break** or **Save it**.
6. Watching: "Locked in: Grapple on Dot Dynamo". During the reveal: your Grit and what happened to you.

**TV**: the 3D ring with the cards, a name plate for each wrestler (portrait, Grit number and bar, Signature pips), the round number and order chips, a caption line for every beat, and the triangle legend. During Choose the TV shows only the locked-in ticks. Tested in the look test at 1280 × 720.

## Privacy and authority

- Targets, moves and Signature choices are **secret until the reveal**: each phone sees only its own; the TV and other phones see a locked-in tick. This is the same whitelist public-view pattern as classic Turnbuckle Tussle.
- The question's correct answer stays on the server until the bell closes.
- Curious Cat's peek goes only to that player's phone and is not logged.
- Choices carry a round id and an action id; stale, duplicate and late actions are refused (as in `slam-room.js`).
- **The server decides everything.** At the end of Choose it resolves the whole round into a stored list of beats: `{actor, target, move, targetMove, result: clean|even|reversed|cancelled|dodged, damage, signature, koAfter}`. The TV does not compute outcomes.
- **Deterministic animation.** The TV turns the beats into keyframes as a pure function of the beat list, the round seed and the clock. The look test is built this way: every frame is a function of time T, so it can be redrawn at any moment. A TV that reconnects mid-reveal jumps to the right beat at the right moment, and every viewer sees the same thing.
- The server knows how long the reveal will take (from the beat list) and schedules the next bell itself, so a slow TV cannot hold up the room.
- Room state stays plain data, and the round timer is re-armed in `resumeTimers` for the sealed handover, following `room.slam`.

## Look and feel

The look test shows the direction:

- A stylised arena: purple and pink crowd with camera-flash sparkles, four coloured lighting beams, and a blue-skirted ring with red, white and blue ropes on three sides (the front ropes are left out so they never cross a card face).
- Each wrestler is a thick trading card with a gold belt-plate frame, a large illustration, a red-to-pink name ribbon, three move numbers with icons and a Signature line. The card back is the shared Turnbuckle Tussle star.
- **Strike**: the attacker lunges and tilts into the target, an impact burst ("WHAM!"), the target is knocked back and wobbles, the camera shakes.
- **Grapple**: the attacker hops over, lifts the target sideways overhead and slams it flat on the canvas with dust rings ("SLAM!").
- **High-flyer**: the attacker runs to the ropes, the ropes bounce, then it flips through the air (showing its back) and lands on the target ("BOOM!").
- **Reversal**: the target sidesteps; the attacker stumbles and loses 5 Grit.
- **Knockout**: the card falls flat on its back and dims, a referee's count of 1, 2, 3, then the winner stands under a spotlight with confetti.

**Words and art.** All copy, wrestlers, move names and the arena are original. No real wrestlers, promotions, championships, catchphrases, entrance music, branded belts, or logos. "Main Event", "Strike", "Grapple" and "High-flyer" are generic terms.

**Art status (provisional).** Seven illustrated portraits exist (Granite Gran, The Polite Yeti, Dot Dynamo, Marmalade Max, Turbo Tortoise, The Masked Librarian, Thunderwool). They were made with Canva AI on the owner's account. **The licence wording has not been verified**, so they are used **only in the look test**, are not cleared for the game, and must not be wired into it until that check is done. The other **13 wrestlers have no illustration yet**: the look test draws them as a plain coloured card with their initials and "Art to come" (`?art=plain` shows this on every card). The game's existing code-drawn SVG portraits (`public/slam-deck-art.js` on the integration branch) remain the fallback.

**Voice.** Device voice only for now (the browser's speech synthesis reading the caption line, opt-in on the TV, phones silent). No ElevenLabs recordings for Main Event in this brief.

## Fire TV and performance budget

Measured in the look test (three.js 0.187 from the repository's own `node_modules`, no new dependency):

| Scene | Draw calls | Triangles | Textures |
| --- | --- | --- | --- |
| Two cards | 52 | 7,030 | 9 |
| Four cards | 55 | 7,036 | 9 |
| Two cards, reduced motion | 57 | 7,244 | 11 |

Budget for the build:

- At most about 100 draw calls and 15,000 triangles at eight cards.
- No real-time shadows (soft blob shadows under each card instead), three lights, fog for depth.
- Pixel ratio capped at 1.5, and 1 with antialiasing off on the **low** setting; low also caps painting at 30 frames a second.
- Card faces drawn once to a canvas at 512 × 768 and reused.
- Effects (bursts, dust, confetti) are pooled and instanced; nothing is created during a reveal.
- **Must add in the build:** automatic drop to low quality if the first two seconds average more than 40 ms a frame, and to the flat 2D view if WebGL is missing or the context is lost (the look test does the context-lost switch already).

**Frame rate.** In this environment Chromium draws WebGL in software (SwiftShader on 4 CPU cores), which managed about **6 to 7 frames a second** for the 3D ring at 1280 × 720 and **60 frames a second** for the flat 2D fallback. Software rendering says nothing useful about a real GPU. **A real Fire TV Stick has not been tested**, and that is the main open risk.

## Reduced motion, no WebGL, and accessibility

- **Reduced motion** (device setting, or a TV setting): the camera stays still, there is no shake, no flashes, no flying confetti. Each beat **cuts** between key poses (standing, hit, flat), and Grit bars jump instead of draining. The look test does this.
- **No WebGL** (or file opened from disk): a flat 2D canvas view with the same camera, the same cards, the same timings and the same overlay. The look test does this.
- The move is always shown by **icon, word and colour**, never colour alone. Grit is a number as well as a bar.
- Every beat has a caption ("The Polite Yeti · Grapple. Grapple catches Dot's High-flyer · clean hit −18"), marked `aria-live` for screen readers.
- Impact flashes stay well under three flashes a second.
- Phone buttons follow the existing 320 px and landscape rules; one action per screen.

## Player counts

- **2–4**: all cards in the ring, as in the look test (two at full size, four at 0.78 scale in two rows).
- **5–8** (**not prototyped**): proposal: the attacker and target step into the centre at full size while everyone else stands on the apron at about 0.55 scale, with name plates in two rows of four. This needs its own look test before the build.
- **Tag teams** (optional, later): pairs share a corner, either partner can be targeted, and a partner who is knocked out leaves the other alone. Owner decision 8.

## Uniqueness gate

**Closest titles:** classic Turnbuckle Tussle (same wrestlers and bell) and Relic Riot (a fight to be the last one standing).

**Against Relic Riot** (Grit, turns, action cards, storm):

- Relic Riot is **turn-based**: one player acts at a time with a **hand of action cards**, and a **storm** closes in. Main Event is **simultaneous and secret**: everyone commits to a target and a move at once, and the round plays out together. There is no hand, no deck, no drawing, no storm and no shrinking arena.
- The skill is **reading the room**: guessing what your target will choose (the triangle) and who is coming for you. In Relic Riot the skill is managing a hand over turns.
- Order comes from a **trivia bell**, which Relic Riot does not have.
- Damage comes from the **stats printed on the wrestler you picked**, so your pick changes your best move.
- **What we must not copy:** no shield or ward cards, no healing snack cards, no card hand, no storm or shrinking ring, no turn-by-turn action economy, no Moonmoss art or vocabulary, and no "health"/"HP" wording (we say Grit).

**Against classic Turnbuckle Tussle:** classic is a card grab with a hidden pile, one stat compared per bout, and cards changing hands. Main Event keeps one wrestler, reduces a shared Grit total, and adds targeting and the move triangle. It is a format of the same game, not a new tile.

**The ten gate questions in short:**

1. *Hook and action:* answer the bell, then pick a target and a move; watch the cards fight.
2. *Who sees what:* each phone sees its own choices; the TV sees ticks until the reveal; nobody sees the answer before the bell closes.
3. *Skill rewarded:* guessing a rival's move and choosing who to gang up on, under a quiz-set order.
4. *Win and size:* last wrestler standing, or most Grit after 10 rounds; 2–8 players; Tag teams optional later.
5. *Feel vs closest two:* see above.
6. *New game or mode:* a **format of Turnbuckle Tussle**, replacing the unbuilt Belt match. No new tile.
7. *Original assets:* the existing original roster, an original arena and card frame; illustrations provisional (licence unchecked).
8. *Content:* reuses the existing trivia banks and their fact-check routine; no new question content.
9. *Tests:* privacy (choices hidden), fairness (receipt-time band, seeded stances), reconnect mid-reveal, handover, reduced motion, no WebGL, 320 px phones.
10. *Repeat play:* 20 wrestlers with different stat shapes and specials, and the existing question banks.

## Build stages and honest estimate

| Stage | What | Rough size |
| --- | --- | --- |
| 0 | This brief and the look test | Done |
| 1 | Pure rules engine (pick, bell order, choose, resolve to beats, Grit, knockouts, Final Bell, whitelist views), room adapter reusing `slam-room.js`, phone screens, TV 3D ring with flat fallback, Main Event as a host setting. Tests: engine, privacy, HTTP, handover, browser. Specials limited to a few, or none | 4–6 working days, then a real-group playtest |
| 2 | All 20 Signatures, balance simulation, 5–8 player staging | 2–3 days |
| 3 | Tag teams, ringside answering, device voice lines | 2–3 days |
| Art | Licence check for the seven portraits; 13 more portraits in the same style | Owner and art time, outside the build |

Total: about two working weeks of build and review for Stages 1–3, plus playtests. The animation is the riskiest part on Fire TV; Stage 1 should be tried on a real Fire TV Stick before Stage 2 starts.

## Decisions for the owner

1. Approve Main Event as a **format inside Turnbuckle Tussle** (replacing the unbuilt Belt match), not a new tile?
2. The move triangle: **Strike > Grapple > High-flyer > Strike**, with stats Power, Stamina and Agility?
3. Starting Grit 100, damage 6 + stat ÷ 8, clean hits half as much again, reversals cost 5: accept as first numbers, to be tuned by simulation?
4. Round cap: **10 rounds, then Final Bell** (most Grit wins)?
5. Wrong or no answer: only moves you to the back and costs the pip (proposed), or also a small Grit penalty?
6. Knocked-out players: watch only, or answer **ringside** for fun with no effect (proposed), or win back a "kick-out" (one return at 10 Grit if they answer correctly, once a match)?
7. Wrestler pick: one of each wrestler per match (proposed), or allow duplicates?
8. Tag teams: build in Stage 3, or leave out?
9. Signatures: build all 20 in Stage 2, or ship Stage 1 with none?
10. Art: wait for the licence check and all 20 illustrations before release, or ship with the code-drawn SVG portraits and swap the illustrations in later?
11. 5–8 players: accept the "centre stage and apron" layout for a second look test?
12. Device voice reading captions on the TV, opt-in: yes for Stage 1?

## What was not checked

- A real Fire TV Stick, or any real GPU: the frame rate above is software rendering only.
- The balance numbers: no simulation has been run.
- The 5–8 player layout.
- The licence of the seven illustrations.
- A real group, and phone screens (none were built; this brief describes them).
