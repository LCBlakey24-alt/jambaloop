# Phone controller playtest

## Shade

The phone opens on a 5 × 5 patch of the same 30 × 16 colour sheet as the TV. Drag a patch or tap the spectrum to move it. Larger screens can also zoom out to 7 × 7. Tap a colour, compare the preview chip with the intended square, then press **Place guess**. Dragging and moving the lens stay on the phone. Keyboard users can move with the arrow keys, select with Enter or Space, then Tab to confirmation.

Check a timed game on the smallest phone with the clue giver as captain. Only the giver should see **Your secret colour** and its neighbouring samples. Say one word, keep the phone private, and check that the next word clears any unconfirmed preview. Rotate mid-pick and verify the coordinate and selected colour stay paired. Test the extremes A1 and P30 and an already used square. Watch for subtle colour shifts from night mode or display settings.

## Number rounds

Try a custom Classic Quiz estimate with a correct answer of −10. Enter 10 and tap **±** on a numeric keyboard without a minus key. Check that the wheel, TV preview and locked answer agree, including after a refresh. Confirm that another phone cannot see the guess. Check the 5-, 10- and 15-question estimate-only Wheel settings. Each full cycle includes Double, Steal and Straight, without Danger. In Way Off the furthest guess is at risk regardless of quiz scoring settings.

## Optional device controls for a future prototype

These are ideas for a separate playtest. This update requests no new permissions.

1. **Shake to roll.** Try a small deliberate shake during the active Board Race turn. Detect one gesture locally, disable further input until the server acknowledges it and keep the Roll button. Send exactly the same action as a tap. The server still determines the die.
2. **Tilt to steer.** Try a short practice course. Calibrate neutral in a comfortable grip, ignore small movements around neutral and map the screen orientation to left and right. Reset on rotation or focus loss. Send bounded steering commands and keep equivalent touch controls. Leave the existing gravity-only Marble Race alone.
3. **Personal sounds.** A player can optionally tap to enable a short private cue. Include matching text and keep phones silent by default. Avoid sounds that could give away a hidden role.
4. **Clap input.** Consider a brief opt-in local detector for a party-game action. TV sound, distance and automatic gain can distort loudness, making it a poor score. Use a visible listening indicator and stop the microphone promptly. Keep audio on the device and allow a tap instead.

Test over HTTPS on Safari and Android Chrome. Ask on a player gesture, handle refusal and missing sensors, and turn off listeners and audio tracks between turns. The phone sends ordinary game actions, so the Fire TV can stay the display. The browser APIs are documented in [orientation](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static), [motion](https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent/requestPermission_static), [microphone access](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) and [local audio analysis](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/getFloatTimeDomainData).
