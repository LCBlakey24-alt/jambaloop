# Guide picture recovery — 29 November 2026

## Report, evidence and limits

The playtest report was a black guide picture with working narration and subtitles. The files themselves are complete: all 29 delivered MP4s contain 1280×720, 24 fps, H.264 High Profile Level 3.1, YUV420P video with AAC-LC audio. Local decoding produced colourful frames from every file; each MP4 places its `moov` metadata before the media data for streaming. The installed Android app already enables hardware acceleration and a WebChromeClient.

Eighteen browser picture checks across Classic Quiz, More or Less and Fork, room and preview presentations, and TV/phone layouts produced proper pictures. These checks used Chromium, including a Fire-TV-sized layout and user agent. **They do not reproduce or verify the physical Fire OS renderer.**

An [October 2026 Amazon Developer Community report](https://community.amazondeveloper.com/t/html5-video-shows-black-white-frosted-in-webview-based-apps-on-fire-tv-since-oct-11-same-page-plays-in-silk/29748) describes closely matching WebView symptoms: black video while audio, captions and frame counters continue. Amazon support said it had escalated the report; the retrieved thread does not publish a confirmed remedy. That is supporting evidence for a rendering problem, not proof of the cause on this user's device. A blanket codec conversion is therefore not justified by the current evidence.

## Implemented browser mitigation

[game-film.js](../public/game-film.js) keeps the existing native video player for healthy playback. Its new **Picture not showing?** control switches to illustrations taken from that exact film. **Try video again** restores video without restarting, changing the playback position or creating a second soundtrack.

[film-picture.js](../public/film-picture.js) samples a small 64×36 picture every 750 ms while a known guide is playing. After a warmup it requires three successive near-uniform/blank samples with a progressing clock before switching automatically. Per-colour variation prevents differently coloured shapes with equal brightness from being mistaken for a blank frame. Pauses, seeks, visibility changes and stalled clocks reset the observation window; normal fades do not immediately trigger recovery. Failed or restricted canvas readback is not treated as proof of a bad picture, and the manual switch remains available.

Illustrated playback uses the **same media element, audio, current time and English WebVTT track**. The scene follows that clock, including backwards seeking. Captions are rendered from the browser's parsed WebVTT cue text, so voice tags do not appear as literal markup; `cuechange` keeps captions correct even after a seek while paused. Illustrated playback offers Play/Pause, seek, mute and caption controls. The header and captain's Skip action remain intact. Existing media-loading errors still use the established narrated/written guide fallback.

The helper activates lazily on a known film's Play event or manual switch. It does not fetch video or stills merely because the homepage or preview markup exists. It holds one displayed image and at most one pending replacement. Removing a preview, closing its dialog or closing the guide releases observers/listeners and stops the appropriate media path. Collapsing an open preview pauses its soundtrack.

[film-picture.css](../public/film-picture.css) also removes a confirmed compositing risk: the general dialog entrance used `animation-fill-mode: both` with a final `scale(1)`, leaving a transformed layer around video throughout playback. Only video-bearing dialogs and their inner wrappers are exempted. This is a targeted browser improvement; it is not presented as a proven repair to Amazon's renderer.

## Original artwork and reproduction

[build-film-pictures.py](../scripts/build-film-pictures.py) extracts settled frames from the existing local masters. Consecutive narration lines sharing a directed guide scene use one picture. Fork uses its nine shot boundaries, Marble its eight directed shots, and the welcome film its named scenes.

The generated [manifest](../public/film-picture-manifest.js) contains **230 pictures across 29 films**, six to ten per film, all 960×540 JPEGs. Their combined size is approximately **21.8 MiB**; the largest is below 160 KiB. This is the complete library's storage, not an initial download: healthy video requests none of these pictures, and illustrated playback requests scenes as needed. The manifest records each source MP4's SHA-256, display start time and extraction time. No audio, video or paid artwork was regenerated. The existing animated welcome tour and Bank's non-film guide remain unchanged; welcome stills are prepared for any future use of its existing MP4.

Rebuild after changing a film master:

```sh
python scripts/build-film-pictures.py --node /path/to/node22
```

The script needs the existing build tools: Python, Pillow, FFmpeg and Node. It has no network or paid-generation step.

## Validation

[film-picture.test.js](../test/film-picture.test.js) verifies coverage of all published films, original-source hashes, picture dimensions/size bounds, ordered scene times, blank-detection tolerance, coloured-frame protection, cue parsing and non-preloading markup. The focused Node run, including existing discovery/media/Grid Gambit checks, passed 17 tests.

[film-picture-browser.mjs](../scripts/film-picture-browser.mjs) verifies healthy video, manual and simulated automatic recovery, unchanged source/time/pause state, exact captions after seeking, caption toggling, video retry, natural ending, media errors, denied pixel readback, once-only cleanup and 320/390-pixel preview layouts. It checks that removing an active preview stops audio and that choosing illustrations before Play does not fetch the movie. Screenshots are written to `browser-screenshots/film-picture/` for visual inspection.

The focused checks demonstrate the mitigation in the browser and a deliberately injected blank-picture failure. A physical Fire TV check remains necessary to establish how that device's WebView behaves with this update. This work should be described as **picture recovery with an illustrated guide**, not a verified repair of a particular Fire OS bug.
