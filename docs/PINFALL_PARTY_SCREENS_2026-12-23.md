# Pinfall Party: new screens, still 3D (23 December 2026)

The owner, 23 December 2026: "let's keep the 3D bowler, because I think that'll work best, having it as a 3D bowler."
Bowling is the one exception to "remove all 3D elements". On `claude/pinfall-flat`; **not merged, not deployed and still
Coming Soon** until the owner has seen it. Not yet played by a real group, or on a real phone or Fire TV Stick.

## What players see

- **TV:** the 3D lane fills the screen between the same curtain and floor as the other games. Over it: who is bowling
  (their mascot, ringed in the colour of their ball), a short score list and the call ("STRIKE!", "7 PINS"). The big
  empty scorecard, "Up next", the minimap and the hanging scoreboard have gone. The pins look a third bigger while
  somebody aims.
- **Scores** count every pin at once. A strike or spare used to leave a 0 on the board until its bonus was known.
- **Phone, your ball:** a big picture of the lane with your line on it, one instruction, the power bar, one large Stop
  button and the four ways to throw. Each page fits one screen, upright or sideways.
- **Phone, watching:** whose ball it is with their mascot, your score and your frames.
- **Finish:** the podium builds up from last to first like the other games, then the results. Classic shows the full
  scorecards, best first, for up to eight.

## Sound and movement

- **Real recordings** of a bowling alley take over from the made-up noise: the release and roll, the crash, pins
  knocking pins, a lone pin, the gutter. All CC0 from Freesound; sources in `docs/BRANDING_ASSETS.md`. The first crash
  is as big as the throw, the rumble stops as the ball lands, and the room cheers a strike or a winning ball
  (`public/bowling-sound.js`). Checked by measurement and by test, not yet by ear on a television.
- **Pins jump, twist and roll** when they are hit hard, and only tip over when they are nudged (`pinTumble` in
  `public/strike-render.js`). This is the picture only: which pins fall, and where they stop, is still the server's.

## Free things looked at and not used

- **Rapier**, a free physics engine (Apache 2.0) that gives the same answer on every machine. The lab in #336 already
  tried it: every throw settled, at about 22 ms each, but a perfectly timed ball struck only 6 times in 55. It would need
  balancing before it could decide a score, and it handles ten pins, not a hundred. Worth another look for Classic only.
- **Poly Haven and ambientCG** wood and floor pictures (CC0): the lane is drawn in code already, which is lighter on a
  TV stick.
- **Ready-made pin and ball models:** none found with a licence that could be confirmed. Ours follow the real outline.

## Fairer when everyone throws at once

Pin Storm gives a pin, and the chain it starts, to the ball that got there first. Simulated, 40 throws of
random aim and power each:

| Players | Well timed, before | Poorly timed, before | Well timed, now | Poorly timed, now |
| --- | --- | --- | --- | --- |
| 8 | 10.1 pins | 8.8 pins | 18.1 pins | 4.6 pins |
| 16 | 1.6 pins | 7.2 pins | 10.4 pins | 2.8 pins |
| 30 | 2.0 pins | 3.3 pins | 4.9 pins | 2.0 pins |

- A ball thrown too hard was also the fastest, so bad timing won. In Pin Storm and Last Pin Standing nothing is now
  faster than a well-timed ball (`VOLLEY_RUSH`). Classic and Final Pin are unchanged.
- The giant triangle is now a wall of about a hundred pins across the lane, so every start spot faces some. At 16
  players about 7 bowlers a throw score nothing, down from 11.

## How it works

- `strike` is on the shared stage (`public/live-art/stage.css`) and in `sharedFinales`; `strikeFinish` in
  `strike-room.js` gives each bowler's result in words ("54 pins", "2 rounds").
- `public/strike-alley.js` is the 3D lane. The lane's box never changes size, and a new size is drawn again at once, so
  it no longer flashes black after a throw.
- `public/bowl-lane.js` draws a flat lane where 3D cannot run: no WebGL, reduced motion, or a TV stick that manages
  fewer than about nine pictures a second through most of a throw.

## Found while checking

- Computer players had no label where everyone throws at once. The results now say which players are the computer's.
- The bottom of letters such as y and g was trimmed in the bowler's name on the TV.
- Rare Find (already open): approving or rejecting the next answer before the last one had been sent lost the second
  press. Each now waits its turn. `scripts/rare-find-browser.mjs` presses all three on a slow connection.

## Opening it

`strike` is in `openGameIds` on this branch, with lines for Loop, the game counts and the store words, so merging it
opens the game. **Do not merge until the owner has said so.**
