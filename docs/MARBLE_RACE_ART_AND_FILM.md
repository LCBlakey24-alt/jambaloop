# Marble Race — artwork and explanation film

Initial implementation: 28 November 2026. Approved artwork correction: 29 November 2026. Reviewable artwork, presentation and media changes for the separate Marble Race playtest. The initial implementation was based on `main` at `3026d93e70eb3b51cbeb08f4392c47ba4bcee64f`; the approved artwork follow-up starts from `86fb6c9590670ee820b01f0fbdffb69267399f4d`, after PR #161 was merged. Publishing the follow-up branch does not merge or deploy it.

## Switchback Circuit interface artwork

![Marble Race cover, room entry, starting grid, reduced-motion controls and the live TV and phone race cameras](previews/marble-race-art/switchback-circuit.webp)

The game shelf now shows Lagoon jumping a gold boost on a steel trestle over a pine valley. The phone action panels use a quieter, inked contour map of the same valley. The tile still uses real Grandstander lettering. Its 410px and 192px exports come from the square master in `scripts/marble-art/cover.webp`. The TV and phone entry plates have their own landscape composition in `scripts/marble-art/hero.webp`. The phone requests a 640 × 420 export and the TV uses 1440 × 810. The map is a separate 10,400-byte WebP.

The driver's gold pedal carries the same double chevron as a boost gate. The mint pedal has a jump arrow. Both display a text label, a remaining count and an accessible name. The map also appears behind the pick tickets, the TV join panel and the practice desk. The race camera and course continue to use their normal WebGL or reduced-motion rendering. The film keeps its separately approved 29 November opening artwork and recorded cues.

## Design decisions

Marble Race now uses **Grandstander ExtraBold**, with deep teal `#082F35`, warm cream `#FFF2D8`, mint `#6FE4C0` and orange `#FF7547`. The self-hosted font and its SIL Open Font License are already in `public/fonts/`. Existing marble colours and the functional gold boost markings retain their gameplay meaning.

The owner identified three problems with the first art draft: a wide composition did not fit the square game tiles, the smooth dimensional treatment differed from the other illustrated covers, and a finish at the high end made the course read as uphill. That draft is not used by this change.

The replacement has bold ink outlines, restrained colours and halftone print texture. Its supported track descends from the upper left to the lower right and continues out of the frame at full width. A visible gold boost band spans the entire road ahead of the leading marble. It has a quiet lower title area, matching the existing cover system. **The square cover and landscape film background are separate compositions.** Do not stretch or crop the film plate into a game tile.

### Production art brief

The square cover was originally generated with the existing Quiz Race and Board Race covers as visual style references: a native square, thumbnail-first screen-print illustration; strong dark ink contours, limited teal/mint/cream/orange colours and visible halftone; one large mint wave-patterned glass marble and a smaller coral swirl marble on a supported descending track; motion trailing behind and above the marbles; a quiet deep-teal lower quarter for later typesetting. The owner approved the corrected square on 29 November: the gold boost band crosses the whole road, both track edges continue beyond the lower-right crop, and the decorative checkered finish is removed. The original approved square remains in the film art directory. The interface edition above builds on its track markings and marble colours. No generated lettering, UI, floating gates, coins or pickups.

The landscape opening plate was regenerated from the approved square, using the existing landscape plate only as a layout reference: the left 42% is a quiet dark-teal title area, while the right-hand action follows a continuous descending track with a full-width gold boost band. The teaching plate uses the same ink treatment on printed cream, with small track fragments confined to the corners and the centre left clear for accurate animated examples. These are source briefs for future matching work; the committed masters preserve the results.

| Asset | Dimensions / use |
| --- | --- |
| `scripts/show-films/art/marble-cover.webp` | 1254 × 1254 square production master |
| `public/covers/marble.svg` | Flat tile symbol, since 23 December 2026 (`scripts/build-tile-covers.mjs`) |
| `scripts/film-covers/marble.webp` | 410 × 410 painted cover, kept for the films and no longer on the site |
| `scripts/show-films/art/marble-circuit.webp` | 1672 × 941 separate landscape title/background master |
| `scripts/show-films/art/marble-workbench.webp` | Quiet printed-cream background for animated teaching examples |
| `public/marble-preview/marble-hero.webp` | 1440 × 810 landscape room-entry background |
| `public/marble-preview/logo/marble-race.svg` and `.png` | Cream/mint transparent wordmark; SVG lettering is outlined, PNG is 1520 × 840 RGBA |
| `public/marble-preview/logo/marble-race-dark.svg` and `.png` | Deep-teal transparent wordmark for light backgrounds |

The on-site tile title remains real Grandstander text, using the same lower two-line wordmark layout as other games. There is no descriptive tagline under that wordmark. The tile has a small playtest label and a real link to `/marble-preview/`.

## Home and gameplay presentation

`homeLauncherModes()` includes Marble in the public game shelf and tile grid, including the first phone page. `launcherRoute()` identifies its standalone destination. The normal `modes`, `releasedGameIds`, game-night choices and registered identity/voice collections remain the existing 26-game catalogue. Browsing the Marble tile never attempts to create an ordinary quiz room or play a missing catalogue introduction.

The practice and multiplayer pages share `public/marble-preview/brand.css`. Both offer an explicit **How to play** control. Opening it uses the existing local video player with Play/Pause, Close and English captions. Joining, browsing or entering the race does not start narration. Closing or leaving releases the media. A server race start closes any open TV/phone guide and makes the help control unavailable during countdown/racing, so the guide does not obstruct the controls or alter the heat.

Reduced-motion users get written rules first and can explicitly choose the film. If playback fails, the same written rules remain available with a retry. The guide is local to each device; it is not a server-synchronised room briefing.

## Finished explanation video

`public/videos/marble.mp4` is **61.000 seconds**, 1280 × 720, 24 fps, H.264/YUV420P, with stereo AAC at 48 kHz and a fast-start container. The approved-artwork rebuild is 6,716,278 bytes. The lightweight poster is `public/videos/marble.jpg`; the eight measured English caption cues are `public/videos/marble.vtt`.

The exact recorded script and timings are in `scripts/show-films/marble-audio-source.json`. The eight scenes explain:

1. Marble Race and Switchback Circuit.
2. Two to twelve individual players choosing distinct marbles; the host or captain starts.
3. Automatic rolling, no steering, TV leader view and each phone's driver view.
4. Three boosts for the whole race; manually timing a boost on painted gold markings strengthens it.
5. Three jumps for the whole race; a modest hop before an obstacle.
6. Controls must be ready; spent charges do not stop the marble or refill.
7. Collisions and recovery after falling; a fall does not eliminate a racer.
8. First finish wins; everyone gets to finish before another heat opens.

The animation shows counters changing from 3 to 2, Boost unavailable during its burst, Jump unavailable during flight, downhill movement and a finish sequence that waits for all example racers. Solo practice is described separately in the written guide as racing three computer marbles.

### Narration and soundtrack

Eight new original lines were recorded for this film with the existing ElevenLabs cast and `eleven_v3`: **Max** (`nrD2uNU2IUYtedZegcGx`, Mark Munroe) and **Poppy** (`V0cljQmo7wpx8LTdbqfJ`, Vicky Cowan). One take was generated per scene. The complete recorded dialogue stem is `public/audio/duo/guide-marble.mp3`; rebuilds use it without generating new speech.

The film explicitly reuses the repository's existing original chase instrumental, `public/audio/music/game-catchup.mp3`, with dialogue ducking and existing sound effects. No new music service or runtime generation was added. Existing music and effects provenance is recorded in `BRANDING_ASSETS.md`.

The standalone film has its own `marble-audio-source.json` and validator. It does not insert a fictitious mode into the normal duo or guide-script registries. The shared soundtrack's optional `music` source field preserves all existing default paths.

## Rebuild

For artwork exports and outlined wordmarks, use Python 3 with Pillow, FontTools and Brotli. The tested versions are pinned in `scripts/marble-brand-requirements.txt`.

```sh
python -m pip install -r scripts/marble-brand-requirements.txt
python scripts/build-marble-brand.py
```

For the film, use the existing Python/Pillow/NumPy/FFmpeg toolchain documented in `scripts/show-films/README.md`:

```sh
JAMBALOOP_VIDEOS=marble python scripts/build-explainer-videos.py --jobs 1
python scripts/show-films/verify.py marble
```

The film builder uses the committed dialogue stem and measured cue source. Captions remain the separately committed VTT; any script change must update the spoken recording, cues, captions, animations and written guide together.

## Initial implementation verification

The pre-change Node suite passed all 605 tests. The completed change passed the full suite with **608 tests**, no failures or skips (75.9 seconds). Focused checks also passed the launcher routing, carousel identity, stylesheet ordering, existing guide/duo collection and TV screen contracts. Three new launcher regressions confirm that Marble is discoverable at home while remaining outside normal room modes, uses its real route and has its own shelf theme.

The initial rendered film passed decode, frame count, format, audio/video duration, all eight caption ranges and all eight movement samples. Programme loudness measured **−16.6 LUFS**, with **−4.50 dBTP** true peak. The current artwork rebuild is recorded separately below.

Review images extracted from the encoded film are in `docs/previews/marble-race-art/`. Both cover sizes and the PNG alpha channel were checked. The square cover was reviewed beside existing covers at 192 pixels.

The first GitHub browser run passed the new native guide workflow and remote
navigation, and supplied the committed home shelf/grid, phone and room-entry
screenshots. It exposed a phone-practice header wrapping onto a second row;
the scoped spacing correction retains the original strict control/standings
fit assertions. Six existing browser fixtures were updated to use the real
square tile, pagination and
the home catalogue, preserving their full gameplay assertions. A pending
home narration timer is also cancelled when Voice is switched off or Topics
opens, with a real media/caption browser regression. The PR's latest checks
record the rerun of those corrections.

`scripts/marble-guide-browser.mjs` exercises real shelf/gallery/phone routing, playback, captions, Play/Pause/Close, end-of-film cleanup, reduced motion, failed-video recovery, and an actual server heat starting while TV and phone guides are open. It also saves screenshots of the square tile, room entry and player. It is wired into the existing Marble GitHub browser workflow as the `guide` surface. At the initial upload, local browser execution was unavailable: the installed Chromium wrapper had no browser binary and Playwright's browser download returned HTTP 403. Use the PR's actual GitHub check results for browser acceptance. A physical Fire TV and phone/speaker playtest remains separate from automated checks.

### 29 November continuation

The saved desktop shelf, desktop gallery, first phone page and encoded film
contact sheet were reviewed together. The square Marble tile retains the
existing ink/halftone treatment and lower wordmark; the film and cover show a
descending track. The 1280 × 720 gallery shows all 27 home tiles on one screen.

The GitHub guide, remote navigation, practice and fallback browser jobs passed
on `ec25e1f`. The room-camera job stopped at its first full phone screenshot,
after verifying live WebGL movement, with no browser exceptions. The same
screenshot timeout also occurred before this artwork change. It must not be
treated as a completed room test because finishing, reconnecting and returning
to the lobby are asserted later.

The room test now captures at the configured device raster density. Its GPU
contexts deliberately render at 0.65 DPR; upscaling each screenshot to CSS
pixels enlarged the capture surface. All existing CSS viewport, touch-target,
camera-motion, input, reconnect, graphics-loss, finish, rematch and lobby-return
assertions remain in place, with the same timeouts and no screenshot retries.

Native-density captures alone still timed out on GitHub while copying a live
phone canvas. The GPU room test now uses Playwright's clock only around those
copies: it allows 400ms for the current interpolation (capped at 360ms) to
settle, pauses timed polling/rendering for the screenshot, and resumes in a
`finally` block. The real server, touch input, request responses and progress
checks run outside the pause. Both before/after samples are saved for review,
and the test asserts that the same connected WebGL canvas retains its context
through both captures. The wall-clock fallback run is unchanged.

A local browser became available using an isolated, pinned
`@sparticuz/chromium@158.0.0` package and `playwright@1.56.1`; these are temporary
test tools and are not application dependencies. The original current-head
room test passed locally, and the revised held-frame capture run completed the full
three-phone race, both moving phone perspectives, real touch actions, graphics
loss, refreshed charge state, final results, rematch and return of all players
to the original games-night lobby. Screenshots of both phone perspectives and
the completed results were produced. Both before/after image pairs were
visually checked for actual rendered track detail and changed race position.
This confirms the complete local flow;
the PR checks record acceptance on GitHub's separate browser environment.

### Approved track correction — 29 November 2026

The owner approved the revised square illustration after requesting a boost
that spans the entire road and a track that continues downhill instead of
ending in a point. That exact image is preserved in the lossless square master,
with a pixel-by-pixel equality check against the approved PNG. The separate
landscape composition carries those corrections into the room-entry background
and the opening of the guide.

Both cover sizes, the 1440 × 810 hero, the full 61-second MP4 and its poster
were rebuilt through the existing exporters. The encoded film poster and
eight-scene contact sheet were refreshed. Narration, soundtrack inputs,
caption timings, teaching scenes and game code retain their existing content;
the actual instructional finish sequence still shows the finish line.

`python scripts/show-films/verify.py marble` passed on the rebuilt video:
61.00 seconds, all eight captions, movement in all eight scenes, **−16.6 LUFS**
and **−4.50 dBTP** true peak. The poster and encoded contact sheet were visually
reviewed for legible titles, a visible full-width boost and continuous track.
Current MP4 SHA-256:
`00f58e8cc8be13bb2a9436598cc6eb5eaccd196aae83883cf650202f69a8acee`.

Focused browser checks passed against the actual application on desktop and
phone. The square tile remained visible and clickable in the shelf/gallery;
the room-entry artwork had no title collisions or clipping. On both devices
the native guide opened, played, paused at four seconds and closed, with the
61-second video decoded and all eight caption cues loaded and showing. No
page exceptions occurred. The four tracked shelf, desktop gallery, phone
gallery and room-entry screenshots were refreshed from these checks.
