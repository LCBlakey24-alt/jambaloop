# Card and controller review

[Watch the 15-second showcase](attack-preview.mp4) · [English captions](attack-preview.vtt) · [20 Showstoppers](wrestler-collection.webp) · [Six Hall of Fame cards](hall-of-fame-collection.webp)

The clip stages two exchanges with the actual 3D ring, fighters and move renderer. The opening camera shot, edit, score strip, wipe and soundtrack are for this preview. Live rooms show the host screen below. The edit uses existing Jambaloop music and sound effects. No video or extra soundtrack plays during a turn.

## Turnbuckle Tussle

Choose **Main Event**, then **Pick** or **Pack wheel**. A fresh TV starts with eight unlocked wrestlers. The original sheet shows the Showstoppers with three-player starting HP. The live meters track health during each match. Each person uses their own phone to attack, choose a legal target and, if reactions are enabled, brace or try to reverse a strike, grapple or aerial. The server decides the outcome.

![20 Showstopper trading cards](wrestler-collection.webp)

The same TV earns two Hall of Fame veterans after five completed matches, four after ten and all six after twenty. Use **Host a party → Settings → Format → Main Event** and choose a match before applying the lobby settings. Classic remains the default.

- Free-for-all and Tag Team keep turn-based attacks and optional defences.
- Battle Royal and Gauntlet take 3–8 players. Everyone currently fighting locks a move in private before the round plays out.
- Tournament takes 4–8 players. Watch the bracket on TV, make predictions on your phone between bouts and follow the live health meters. The next pair take the ring with fresh health.

![Six illustrated Hall of Fame cards](hall-of-fame-collection.webp)

The integrated phone and TV checks include all 26 playable wrestlers. Run `node scripts/main-event-types-browser.mjs` for setup, lock-ins, ringside calls and the three additional match formats. Browser checks do not measure performance on a physical Fire Stick.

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
