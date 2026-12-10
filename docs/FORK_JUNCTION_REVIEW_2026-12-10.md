# Fork in the Tracks: illustrated junction

The television board now shows one entrance splitting into two continuous railway lines, with three square prompt slots on each route. It retains Fork's warm paper, dark green, brass and inked illustration direction. The actual cards, player names, stage labels and outcomes remain live HTML, rather than text baked into artwork.

## Changes

- Added an original decorative junction illustration and aligned the existing trolley to its two branches.
- Replaced the detached CSS rail stems and rectangular cards with a shared board and square mounts.
- Preserved the three placement stages, private hands, rotating Driver, host fallback, round scoring and existing phone ticket controls.
- Removed the trolley's perpetual idle animation. Its final route animation still runs only when reduced motion is not requested; it does not change the server's decision or delay progression.
- Added browser checks for the asset loading, six square slots, visible card text and the six longest authored family/After Hours phrases.
- Kept the new artwork inside the desktop host selector. The phone remains a concise controller with three private choices or two Driver actions.

## Original artwork provenance

`public/live-art/tracks-junction.webp` is an original AI-assisted illustration created for this change, using the project's existing `public/covers/tracks.webp` and `public/live-art/tracks-set.webp` as visual references. It is a flat engraved-style image, not a 3D scene, and introduces no external stock pack, branded character or music. The WebP is 1536 × 1024 and approximately 231 KB. Only the optimized asset is shipped.

## Verification

- Before editing: 8 focused Fork Node tests passed; the existing real multiplayer browser workflow passed at 1280 × 720, 1366 × 768, 1920 × 1080 and 1024 × 768.
- After implementation: 21 focused Node tests passed across `fork-cards`, `fork-game-integration`, `fork-depth` and `fork-depth-2026-12-09`.
- The enhanced browser workflow passed at all four host sizes. It exercises real room setup, four players, all three card-selection stages, public placement reveals, the connected Driver's exclusive decision, scoring and absence of JavaScript errors.
- Private phone choices and Driver buttons were directly tappable without scrolling at 320 × 568 and 390 × 844.
- Longest-phrase stress checks use the actual rendered slots, temporarily substitute the six longest family/After Hours phrases, and restore the real cards before gameplay continues. This caught a new-layout overflow during development; square sizing and padding were adjusted before acceptance.
- After the final typography adjustment (18–28 px card text), the complete real-game workflow and longest-phrase checks were repeated successfully at 1280 × 720 and 1024 × 768.

![Actual before/after television and phone captures](previews/fork-junction-2026-12-10/tv-and-phone.webp)

## Limits

Browser verification uses automated Chromium, not a physical television, Fire Stick, iPhone or real group playtest. This change does not claim measured frame-rate gains. The desktop illustration is decorative; the existing accessible HTML and plain card controls remain usable without it.
