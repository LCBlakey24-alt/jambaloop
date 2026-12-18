# Card and controller review

[Watch the 15-second showcase](attack-preview.mp4) · [English captions](attack-preview.vtt) · [Full 20-card sheet](wrestler-collection.webp)

The clip stages two exchanges with the actual 3D ring, fighters and move renderer. The opening camera shot, edit, score strip, wipe and soundtrack are for this preview. Live rooms show the host screen below. The edit uses existing Jambaloop music and sound effects. No video or extra soundtrack plays during a turn.

## Turnbuckle Tussle

Choose **Main Event**, then **Pick** or **Pack wheel**. A fresh TV starts with eight unlocked wrestlers. The sheet shows the full collection with three-player starting HP. The live meters track health during each match. Each person uses their own phone to attack, choose a legal target and, if reactions are enabled, brace or try to reverse a strike, grapple or aerial. The server decides the outcome.

![20 Showstopper trading cards](wrestler-collection.webp)

![Three-player TV match](tv-ring-3d.webp)

The phone examples and sheet use the real components with fixed test data. Run `SITE=http://127.0.0.1:32000 CHROME_BIN=/path/to/chrome node scripts/collector-cards-browser.mjs` against a local server with Playwright installed. For live play run `scripts/main-event-browser.mjs` with Node and the same Chrome path. It starts its own server.

![Phone selection](cards-phone-390.webp) ![Six moves on a small phone](cards-moves-320.webp)

The live two-phone test caught a landscape problem. On a 568 × 320 phone the last defence ended at 487 px before the change and at 216 px afterwards. The live test checks all five choices before any automatic scrolling.

![Defence on a small portrait phone](counter-320.webp) ![Defence on a landscape phone](counter-568.webp)

## Relic Riot

![Relic Riot faces](relic-faces.webp)

![Four-player arena](relic-fights-after-0-720p.webp)

![Phone hand](relic-hand-390.webp)

## More or Less

Select **Regular · close calls 3–4** to use the curated pool. If an older room already has a difficulty selected it keeps that setting. The two figures and source appear after voting. [Read the source notes](../../MORE_LESS_STATISTICS_2026-12-18.md).

![Australia and Nepal 2024 population reveal](regular-statistics-1280.webp)
