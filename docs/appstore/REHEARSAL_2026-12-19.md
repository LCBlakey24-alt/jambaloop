# Fire TV release rehearsal · 19 December 2026

**Development build only.** This branch integrates the controller and presentation work in drafts #289–292 with the large-room work on main at f16cc16. The web app in a built APK comes from its configured origin. A debug APK pointed at the default family-test service will show the web version deployed there, even when the wrapper contains these fixes.

## Evidence to repeat on a candidate

| Area | Reproduced | Regression coverage |
| --- | --- | --- |
| TV party room | Initials collided with names, QR extended outside the shelf panel, short phone shelf could overlap its label | `appstore-first-run-browser.mjs` checks the invitation, captain join and refresh, 29 other SSE seats, 30-player crew choice and Pinfall selection. Three TV/tablet and four phone sizes. |
| Group rules | At 30 people Tumble Tray returned 409 on Configure and Classic Pinfall returned 409 on Start | `test/night-settings.test.js` starts both games over HTTP. Fresh choices use four teams from 13 in Tumble Tray and Pin Storm from nine in Pinfall. Explicit saved rules stay intact, with incompatible entries flagged. |
| Results | A split Bloodmoon vote put Continue below the TV. Shade omitted 20 of 30 TV finalists and named a single tied winner | `bloodmoon-capacity-check.mjs`, `GAMES=shade node scripts/big-groups-browser.mjs`, `test/shade.test.js` |
| Pinfall | After resizing from 720p to 1080p, Last Pin Standing retained 16px player names until the next roll | `strike-crowd-browser.mjs` now measures at least 24px at 1080p in both 30-player variants. |
| Quiz Race | A full grid could draw racers off the 2D fallback. Geometry was recomputed on every update | `test/race-crowd-steering.test.js` checks steering, field layout, privacy and replay. Recheck actual frame delivery on hardware with WebGL enabled and disabled. |
| Rules and audio | The Quiz Race intro capped the field at 12. Individual instructions omitted shared decisions and large debates | `test/shared-seat-narration.test.js`, `game-guide-browser.mjs`. Alternate illustrated guides have captions. No new voice recordings. |
| Fire TV wrapper | Saved state retained unrelated query fields. Server error pages and delayed Back callbacks could leave the TV in the wrong state | Plain Java recovery checks, package checks and Android build workflow. Exercise remote focus on an installed build. |
| Store | Old home screenshot showed 31 games | `node scripts/check-appstore-listing.mjs` compares the listing with 34 room games plus Marble Race, native permissions and version, artwork headers and copy limits. It does not validate current Amazon policy. |

Run the browser scripts against a local disposable server. Install Playwright as pinned in the browser workflow. These tests create rooms. The invitation is checked against the server and the captain joins by the invitation route. It takes a physical camera to verify scanning from a sofa.

```sh
npm ci
npm test
npm install --no-save --package-lock=false playwright@1.56.1
export SITE=http://127.0.0.1:32000
export CHROME_BIN="$(command -v google-chrome || command -v chromium)"
PORT=32000 node server.js &
server_pid=$!
trap 'kill "$server_pid"' EXIT
curl --fail --silent --retry 12 --retry-connrefused --retry-delay 1 "$SITE/" >/dev/null
node scripts/appstore-first-run-browser.mjs
node scripts/tv-browse-legibility-browser.mjs
GAMES=spotlight,gridgambit,debate,shade node scripts/big-groups-browser.mjs
SIZES=30 node scripts/quiz-race-crowd-browser.mjs
node scripts/strike-crowd-browser.mjs
node scripts/game-guide-browser.mjs
```

## Go or hold

Keep submission on hold until the following evidence is attached to the release record.

- Confirm the target audience, mature prompts, data declarations, operator, working support contact, privacy URL and governing law. The [terms](../../public/terms.html) still flag an owner decision. Recheck the [submission pack](SUBMISSION_PACK_2026-12-13.md) against the current console.
- Record the exact APK version, signer, hash, device model, Fire OS version, production origin and web revision. Verify both a clean install and an update. Follow [native release checks](../../fire-tv-app/RELEASE.md). Recreate the store lobby capture using the approved public URL.
- From the sofa, host with just the remote. Join one real phone by camera and another by typing the code. Start a guide, skip, play to results, rematch and change games. Rotate and refresh the captain phone. Check touch controls without granting optional sensor or audio permissions.
- Disconnect Wi-Fi before opening, then restore and press OK. Repeat with a controlled server failure on a test origin. Check Back during loading, in a dialog and after retry. Verify the last safe screen and membership where supported. Never disrupt a live group for this test.
- Play a complete session on a lower-memory Stick. Record any stalls and lost focus during motion, the 3D race, result reveals and controller reconnection. Browser viewport tests cannot establish device speed, store acceptance or a successful real group playtest.

Keep names, photos, join codes and session credentials out of the release record.

## Follow-up findings

- The integrated Main Event stylesheet had an unclosed landscape block. The server returned 75 separate stylesheets. After repair the root document links one combined versioned stylesheet. The test now reports any individual file that prevents bundling.
- The old Quiz Race preview claimed twelve drivers. The edited recording retains Max, Poppy and Vince, drops the obsolete sentence and updates the transcript timings. The original launcher opt-in and cast checks now pass locally.
- The 30-kart TV canvas can step down its resolution during sustained slow rendering, keeping the controls and TV text at their original resolution. On this Linux runner with software WebGL, a first run sampled four frames with a median interval of 2,650 ms. A second run sampled five with a median of 1,283 ms and reached 0.75 scale later in the test. The revised probe records resolution at the same time as each sampled frame. Scene composition differed and the sample is too small to infer a speedup. Neither result demonstrates acceptable performance. Record sustained frame times and input delay on the physical target. Do not extrapolate these results to Fire OS.
