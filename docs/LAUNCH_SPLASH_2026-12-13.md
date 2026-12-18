# Launch splash and ready-gated intro — 13 December 2026

**Status: branch `claude/launch-splash` only.** Not merged, not deployed, and not yet tried on a physical
Fire TV Stick. The website part takes effect when the branch is merged and Render deploys it. The Fire TV app
part (source version 1.5) needs a new APK build; neither served APK (`/tv.apk` 1.1, `/tv-test.apk` 1.4) was
changed.

## The owner's report

> "When I open the app on the Fire Stick it starts with a blue screen, then it skips most of the intro video and
> opens the main page; lots of lag and stutter. Could we show an image and wait for everything to load, and once
> everything's loaded, start the intro, then open the games — like Netflix shows just the N, waits, then plays
> its intro?"

## Cause

1. **The blue screen.** The Fire TV app painted its window and its WebView plain navy (`#101226`) and showed
   that until the page drew anything. On a Render cold start the page itself can take tens of seconds to
   arrive, so the TV showed an empty navy screen for that long. Even on a warm server the page waited for its
   stylesheet and the opening script (`blocking="render"`) before its first paint.
2. **The skipped intro.** `opening-entry.js` opened the intro immediately and started a fixed 2.25 s close
   timer at the same moment the app's large module graph (`app.js`, three.js and the game views) downloaded,
   parsed and ran. On a stick the main thread was busy with that work for several seconds, so the CSS
   animation stuttered or did not advance, and the timer ran out part-way through: the viewer saw the end of
   the intro, then the home page.
3. **Stutter.** The title wiped in with an animated `clip-path`, which repaints on the main thread every frame,
   and it competed with the app's start-up work.

## What changed: website (all screens)

- **Instant static splash.** The first element in `<body>` of `public/index.html` is `#launch-splash`: the
  Jambaloop logo (the already-preloaded `/branding/jambaloop-logo-white.webp`) centred on the intro's navy,
  with three dots that pulse their opacity. It is styled only by a small inline `<style>` in `<head>`, ahead of
  every stylesheet and script, and needs no other file. `blocking="render"` was removed from the opening
  script, so the first paint is the splash, before any module runs. If the logo is slow (1.2 s) or fails, the
  word "Jambaloop" shows in its place. If no script runs at all, a CSS rule lifts the splash after 30 s.
- **Ready gate (`public/launch-gate.js`).** The splash holds until all of these are true, in any order: the app
  has drawn its first screen (`markAppReady()` at the end of `app.js`'s start-up, after the home shelf,
  join form, saved room or screen check is in place), `document.fonts.ready`, the intro's pictures are decoded
  (`img.decode()`), and the main thread has settled (two animation frames, then an idle callback with at least
  8 ms to spare, at most four tries of 400 ms).
- **Intro only once ready (`public/launch-splash.js`, `public/brand-intro.js`).** On a fresh home visit the
  intro dialog opens at once in a *waiting* state that looks exactly like the splash (logo, dots, Skip).
  Nothing in it animates and no timer runs. When the gate opens, `.is-playing` is added: the logo crossfades
  into the full intro, and the 2.25 s close timer starts only then, so the whole intro plays. The home screen
  is already rendered underneath when it dissolves.
- **Skip, Escape, the remote's Back** (the app's native Back sends a cancellable `cancel` to the open dialog)
  and OK on Skip close the intro at any point, waiting or playing. Skipping while waiting means no intro;
  the splash then lifts as soon as the page is ready.
- **No intro, still a splash.** Joining (`?join=`), `?room=`, a saved room, the screen check (`?device`),
  `?guide=welcome` and repeat visits in the same tab keep the existing no-intro rule. They get the splash only
  until the page is usable (first screen drawn plus two frames; no idle wait), then fade straight in.
- **Never stuck.** After 15 s, or if an intro picture fails, the intro is skipped and the splash lifts (as soon
  as the app is ready, or at the cap). If the opening script never arrives, `app.js` lifts the splash itself.
- **Reduced motion.** The same wait with still dots, then a brief static card (0.45 s) and a 0.22 s fade.
- **Smoothness.** The intro now animates only `transform` and `opacity` (the title's `clip-path` wipe became
  a fade and scale), with `will-change` on the moving layers so the compositor runs them even while the main
  thread is busy. The splash and dots animate opacity only.
- **Signals for tests and the record:** `<html data-launch="waiting|intro|done">`, `data-app-ready`,
  performance marks `jambaloop:app-ready`, `jambaloop:intro-start` and `jambaloop:splash-lifted`, and
  `window.__jambaloopLaunch` (status, total wait and when each signal arrived).

## What changed: Fire TV app (source 1.5 / version code 6)

- The theme's window background is now `res/drawable-nodpi/launch_splash.png`, a 1920 × 1080 opaque picture
  of the website's own splash, exported from the splash markup and inline style in `public/index.html` by
  `fire-tv-app/art/build_launch_splash.mjs` (so the two cannot drift apart). The activity no longer paints its
  window plain navy.
- The WebView starts with a transparent background, so until the page paints, the logo behind it shows,
  including through a slow server start. The app asks the page every 0.75 s whether it has painted
  (`evaluateJavascript` reading `first-paint` for the Jambaloop host; still no JavaScript bridge), and also
  ends the launch screen when the page finishes loading or a notice is shown. Then the WebView and window go
  back to plain navy and the picture is released.
- `versionCode 6`, `versionName '1.5'`; the user agent therefore reports `JambaloopTV/1.5`.
- `fire-tv-app/check/LauncherArtworkCheck.py` (run in the Fire TV CI workflow) now also checks the launch
  screen is the window background and an opaque 1920 × 1080 RGB PNG. `MainActivity.java` was type-checked
  locally against minimal Android stubs only; it has not been built with the Android SDK here.

### How the owner gets the app part

The website part needs nothing installed. The native launch screen needs a new APK:

1. After this branch is reviewed and merged, the **Fire TV app** GitHub workflow builds
   `jambaloop-fire-tv-debug-test` (debug, test only) from that commit.
2. Until a permanent release key exists, every debug build is signed with a different key, so the installed
   Jambaloop app must be **uninstalled first** (this clears its saved room on that TV), then the new APK
   installed with Downloader as in [installing with Downloader](FIRE_STICK_DOWNLOADER_INSTALL_2026-12-12.md).
3. Serving it from the site means deliberately replacing `public/tv-test.apk` and its documented SHA-256
   (`test/tv-remote.test.js` pins it). That was **not** done in this branch.

**Update, 16 December 2026:** step 3 has since been done separately. `/tv-test.apk` is now the 1.5 debug build
from workflow run 49153952478 (commit `9c7de3e`); its fingerprint is in the Downloader guide. It still has not
been tried on a physical Fire TV Stick.

## Tests

- `test/launch-splash.test.js`: the gate waits for every signal in any order; a ready app before listening;
  the 15 s cap; a failed picture; a fresh visit (waiting intro, no intro timer until ready, then the full 2.25 s
  timer); reduced motion (0.45 s); Skip while waiting; join / room / saved room / screen check / repeat visit
  (splash until ready, no intro); cap and asset-failure fallbacks; `app.js` lifting the splash only when the
  opening never took charge; the splash first in `<body>` with inline styling ahead of every stylesheet and
  script; only transform/opacity keyframes, gated on `.is-playing`.
- `test/tv-remote.test.js`: the app's launch screen, transparent WebView, paint check without a bridge, and
  version 1.5 / 6.
- `scripts/launch-splash-browser.mjs` (CI: Controllers group): Fire TV user agent at 1280 × 720 with the CPU
  slowed 6× through `Emulation.setCPUThrottlingRate`; films the screen (CDP screencast) and checks the first
  frame the page paints is the dark splash, not the site; checks the splash is painted before the opening
  script runs, the intro stays still until `jambaloop:app-ready`, then plays its full length, and the remote's
  first press lands on the shelf; then a phone run, a `?join=` run (splash, no intro) and a missing opening
  script.

### Browser timings (local, shared and busy machine; vary run to run)

Fire TV agent, 1280 × 720, 6× CPU throttling, fresh profile (ms from navigation):

| | first paint (splash) | app ready | intro starts | intro played | ready → intro |
|---|---|---|---|---|---|
| Fire TV, run A | 2292 | 6196 | 9471 | 2538 ms | 3275 ms |
| Fire TV, run B | 3308 | 7173 | 9137 | 2709 ms | 1964 ms |
| Phone (2× throttle) | 1448 | 2906 | 4181 | 2286 ms | 1275 ms |
| `?join=` (2× throttle) | 2772 | 5543 | no intro; splash lifted at 5822 | | |

Before this change the intro started at about the first paint and its 2.25 s timer ran during the app's
start-up, which alone took several seconds at this throttling, so most of the intro was never seen. The
"ready → intro" wait is mostly fonts, picture decoding and the first frames of the freshly drawn home screen.
The intro's measured length exceeds 2.25 s because, at 6×, the timer fires late on a still-busy main thread;
the animations themselves are compositor-driven.
- Updated for the new timing: `scripts/entry-polish-browser.mjs` (splash at first paint, waiting state,
  Skip while waiting, missing-logo path, reduced motion timed from play start), `test/faster-loading.test.js`
  (no `blocking="render"`; the opening still runs before the app).

## Known gaps

- Not tried on a physical Fire TV Stick. CPU throttling stands in for a stick's main thread, but a real
  stick's GPU, WebView version and memory may behave differently; the owner's acceptance is the real test.
- The page's own first paint still waits for the joined stylesheet (render-blocking). On a warm server this is
  short; on a cold start the APK's native launch screen covers it, but a browser on a TV shows its own
  background until the stylesheet arrives.
- Closing the intro's modal dialog makes the browser re-style the whole page once (about 0.8 s of main-thread
  work at 6× throttling). It happens after the intro has dissolved, so it may show as a brief pause before the
  shelf responds.
- The static splash shows the 1.2 s text fallback only if the logo is slow; the logo is preloaded and cached
  for a year, so this should be rare.
