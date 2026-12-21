# Motion Lab

Choose **Motion Lab** below the Join form on a phone, or open `/motion-lab/`. Choose one to six people and a challenge. A player picks their controls before each 15-second turn. Pass the phone when the next player appears. Everyone gets the same course in that contest. Ties share a rank. Play again draws a fresh seed.

This is a local playtest on one device. It adds no room, TV, saved history, analytics or Game Night stars. Refreshing or leaving clears the scores. The ordinary multiplayer games and the separate Marble Race keep their own rules.

| Trial | What counts | Choices |
| --- | --- | --- |
| Steady Hands | Ten points per second inside the centre, rounded down at the finish | Hold an arrow or tilt against the drift |
| Shake Off | One action per beat, one point inside the bright window | Tap or gently shake with a secure grip |
| Dodgeball | One point per avoided ball and one per gold hit | Tap or tilt to steer, then Throw or swipe up |
| Sound Check | One action per beat, one point inside the bright window | Tap or allow local sound detection and clap |
| Turbo Tilt | One point for each gate crossed in the correct lane | Tap a lane or tilt |
| Marble Slalom | One point per hoop, allowing for inertia | Tap a lane or tilt early |

## Access and data

- Touch works on its own. Arrow keys steer. Down centres the vehicle. Enter or Space activates a focused button. The canvas uses the site's own fonts, line drawings and shapes. Reduced motion stops the decorative movement. The steering and timing cues still move.
- The first valid tilt reading sets the centre. Steering manually takes over until the next trial. Rotation cancels motion input. A missed permission prompt or unavailable device leaves the buttons usable.
- Use HTTPS or localhost. Microphone access requires an explicit choice on each Sound Check turn. The browser may remember the OS permission. Audio goes to a local level analyser without a speaker connection or recording. A loud transient in a noisy room can count as a clap. Use touch for a quieter or more controlled comparison.
- Stop, leaving the page, hiding the trial or finishing releases sensors and microphone tracks. Late permission grants release the stream too. Optional tones and short vibration pulses start off. Vibration availability varies by browser.
- Keep hold of the device. The games never ask a player to throw their phone.

## Verification

With the local server listening on port 32000 and CHROME_BIN set, run:

```sh
node --test test/motion-lab.test.js test/handset-input.test.js test/phone-home.test.js
node scripts/motion-lab-browser.mjs
node scripts/phone-home-browser.mjs
```

The browser exercise runs the menu, instructions, active controls and scores for all six trials at 320 × 568, 390 × 844, 568 × 320, 844 × 390 and 1024 × 768. It checks permission refusal, late grants, a six-way tie, replay and local-only actions. The sensor and microphone are simulated. Verify on real Safari and Android Chrome before any wider rollout. Compare tap and sensor scoring, background noise and false positives. Try interrupting an active turn by locking the phone or leaving the browser. Confirm the OS microphone indicator clears.
