# Phone controller playtest

## Shade

The phone opens on a 5 × 5 patch of the same 30 × 16 colour sheet as the TV. Drag a patch or tap the spectrum to move it. Larger screens can also zoom out to 7 × 7. Tap a colour, compare the preview chip with the intended square, then press **Place guess**. Dragging and moving the lens stay on the phone. Keyboard users can move with the arrow keys, select with Enter or Space, then Tab to confirmation.

Check a timed game on the smallest phone with the clue giver as captain. Only the giver should see **Your secret colour** and its neighbouring samples. Say one word, keep the phone private, and check that the next word clears any unconfirmed preview. Rotate mid-pick and verify the coordinate and selected colour stay paired. Test the extremes A1 and P30 and an already used square. Watch for subtle colour shifts from night mode or display settings.

## Number rounds

Try a custom Classic Quiz estimate with a correct answer of −10. Enter 10 and tap **±** on a numeric keyboard without a minus key. Check that the wheel, TV preview and locked answer agree, including after a refresh. Confirm that another phone cannot see the guess. Check the 5-, 10- and 15-question estimate-only Wheel settings. Each full cycle includes Double, Steal and Straight, without Danger. In Way Off the furthest guess is at risk regardless of quiz scoring settings.

## Optional phone inputs

The ordinary buttons work without sensors. Use a secure connection for real phones. Sensor samples stay on the phone. No reading should be requested before a player taps the opt-in button. Try allowing it, denying it and returning to the page after the phone sleeps.

1. **Board Race and Dice Rally.** When Roll appears, tap Shake. Give one small shake while holding the phone securely. Check for a single server roll. Test Cancel, a tap instead and an idle phone for ten seconds. Never throw a phone.
2. **Quiz Race and Symbol Dash.** Once racing starts, hold the phone comfortably, tap Tilt and tip to either side. Left, centre and right change the driving line in the seat view, TV and replay. Answers and powers still govern speed. The two paddles work with no sensor. Tap a selected side again to centre. Rotate or lock the phone to stop tilt, then tap Tilt again to recalibrate.
3. **Bank.** Swipe the active card up for Higher or down for Lower. An opening Joker must keep the existing controls. Banking and replacing still require an explicit choice.
4. **Hot Potato.** Flick up on your chosen answer or tap it. A miss never hands over the potato. The server checks the answer and the current holder.
5. **Turnbuckle Tussle.** Try the optional Shake button on a signature. In Main Event, the label names the available finisher or signature. Check the move, target and lock state. A motion prompt cannot extend the turn.
6. **Game Night.** Complete two individual events with different winners. Compare the same pair across both events and download the poster on a phone. Check ties, unplaced players and excluded team results.

Test physical phones on Safari and Chrome with a TV on the same Wi-Fi. The automated runs use simulated events. Check the smallest screen and both orientations and watch for accidental motion while passing the phone. The TV stays the display. See [orientation](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static) and [motion](https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent/requestPermission_static).

## Browser rehearsals

With a local server running on port 32000, set CHROME_BIN to the Chromium executable. Run the following scripts from the repository root.

```sh
node scripts/handset-input-browser.mjs
node scripts/race-steering-browser.mjs
node scripts/race-driver-browser.mjs
node scripts/game-night-poster-browser.mjs
```
