# Jambaloop welcome film — Claude integration handoff

The completed film and rebuild source are uploaded alongside the newer game-film work. Playback integration is a separate change: preserve the existing gameplay and phone fixes, including the active Claude continuation. This upload does not enable the video in the live application.

## Deliverables and source

The uploaded export is **59 seconds, 1280 × 720, 24 fps, H.264 video with stereo AAC**, using the existing 57.600-second Max/Poppy recording and a short closing hold. The film uses the same Python/Pillow/FFmpeg illustrated-animation approach as the newer game films.

| Copy into the application repository | Purpose |
| --- | --- |
| `public/videos/welcome.mp4` | Finished welcome film |
| `public/videos/welcome.jpg` | Lightweight poster |
| `public/videos/welcome.vtt` | Native English captions with speaker names |
| `scripts/build-welcome-film.py` | Dedicated offline builder |
| `scripts/welcome-film/scenes.py` | Welcome scene direction and rendering |
| `scripts/welcome-film/audio.py` | Existing dialogue, music and effect mix |
| `scripts/welcome-film/cues.json` | Spoken text, timing and scene cues |

Keep the builder's referenced artwork and shared `scripts/show-films/filmkit.py`, fonts, branding and audio available at their existing paths. Reuse assets already present on the illustrated-film branch rather than replacing that branch's files. The builder writes its verification report to the ignored `.tmp/welcome-film/welcome-build.json`. The standalone downloadable source package also contains a local review page. **Welcome is not a game mode:** do not add it to the game catalogue or game-count checks.

## Exact playback hook

The existing flow is **Host a party → waiting room → Everyone’s in · Start the party → welcome → game choice**. In `public/app.js`, `party-start` posts `/api/rooms/:code/welcome` with `action: "party"`. The host's `receive()` observes the room's welcome state and calls `showWelcome(to)`.

Extend **`showWelcome("playing")`** to open the new film. Use the existing `/welcome` protocol: completion calls `welcomeAction("end")`; Skip calls `welcomeAction("skip")`, retaining the current short skip quip. Keep the `asking` welcome-back choice, `tour`, replay, host/captain permissions and server timeout. Do not attach the film to room creation or the per-game `showGuide()` hook.

Stop the old narration before film playback: its voices are already in the MP4. Mute/restore background music using the existing film-player pattern. Closing, skipping, leaving or changing the room must pause and release the old video and clear its completion handlers, so it cannot finish a newer welcome. Phones remain controllers; the film plays on the TV/host only.

The existing carousel is already available on phones while the welcome plays. Captain browsing changes `picker.version` and dismisses the welcome. Preserve this optional-intro behavior; do not silently introduce a new lock on game choice.

## Live joining overlay

Show real room information **only while `16.3 <= video.currentTime < 22.89` seconds**. At the film's 1280 × 720 size, the reserved areas are:

| Live element | Rectangle: x, y, width, height |
| --- | --- |
| Actual room QR image | `842, 224, 244, 244` |
| Actual room code | `804, 492, 320, 66` |

Scale those rectangles with the displayed video, accounting for any letterboxing. Take the code and QR from the current host room state, as the existing `welcomeOverlay()` does. Update visibility on playback and seeking; clear it when the film closes. The export contains illustrative scan-frame/logo art and “ON YOUR TV”, **not a working QR or sample room code**. The standalone review page has an optional, clearly labelled placeholder that is off by default. Do not burn a real code, fake QR, or clickable-looking playback controls into the movie.

## Content and accessible fallback

- “Quick AND correct scores best” accompanies the **quiz example**. Do not present it as a scoring rule for every game; speed bonuses depend on the quiz settings.
- “No app to download” describes joining on a **phone browser**. It does not claim that the optional Fire TV app does not exist.
- Keep the captions faithful to the existing recording. Changing spoken wording requires a deliberate new recording; do not silently rewrite the transcript.
- For reduced motion or failed/stalled media, keep the existing `welcome-show.js` scenes and `playWelcome()` narration/captions as the fallback. Close the film and stop its audio before starting that fallback.
- For blocked autoplay, offer a visible Play control reachable with the TV remote. Retain captions, Skip, and the server's existing timeout so the room can continue.

## Review and acceptance

**Local QA:** Frames extracted from the final MP4 confirm matching TV/phone game selections and quiz content, with instructional labels moved clear of the bottom caption area. The review page's JavaScript syntax passed. Native browser playback was not exercised here because the Chromium binary was unavailable. Application integration, captions-on browser playback and physical TV testing are still needed.

Run `python3 scripts/build-welcome-film.py` from the repository root to rebuild this film only. Run `python3 scripts/build-welcome-film.py --verify-only` to verify the finished MP4. The running app serves the asset at `/videos/welcome.mp4`; connecting it to the party welcome remains the integration task below.

After integration, check one real room through Start, natural completion, captain Skip, replay, returning-player choice and browsing during the welcome. Check that the live QR/code appears in the joining interval after seeking, captions match, audio does not overlap, and reduced-motion/media-failure paths still reach game choice. Confirm remote Play/Skip and the phone controls remain usable. Rendering or opening this package alone is not evidence of live integration or deployment.
