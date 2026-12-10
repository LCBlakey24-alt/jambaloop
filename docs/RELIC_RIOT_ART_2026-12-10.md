# Relic Riot art gaps and field guide — 10 December 2026

**Branch:** `work/relic-art`, from `claude/marvel-race-continuation-ejnw29` at 39e2bed. **Status:** built and tested locally. Not pushed, not merged, not deployed. Owner-approved scope: close the character-art gaps left by the [8 December art integration](ART_PRS_INTEGRATION_2026-12-08.md) and bring the field guide up to date. No rules, stats, decks or balance changed.

## Which characters lagged behind

The roster in `relic-riot-game.js` (rules `original-2026-12-05`) has twelve characters. Comparing it with the finished art set (`paintedHeroes` in `public/relic-riot-view.js` and the files under `public/card-table/`):

| Character | id | Side | Before | Now |
| --- | --- | --- | --- | --- |
| Luma Reed | `lantern` | Hero | Painted (PR #209) | Unchanged |
| Bramble-8 | `brass` | Hero | Painted (PR #209) | Unchanged |
| Nimbus Nell | `cloud` | Hero | Painted (PR #209) | Unchanged |
| Mox Cap | `spore` | Hero | Painted (PR #209) | Unchanged |
| Pip Thimble | `wizard` | Hero | Vector placeholder | Portrait, casting pose, Wonky Wand print |
| Captain Marigold | `kite` | Hero | Vector placeholder | Portrait, casting pose, Loop the Loop print |
| Grumble Gus | `troll` | Monster | Vector placeholder | Portrait, casting pose, Toll, Please print |
| Fizzwick | `slime` | Monster | Vector placeholder | Portrait, casting pose, Sticky Splat print |
| Snaggle | `goblin` | Monster | Vector placeholder | Portrait, casting pose, Pickpocket print |
| Madame Moth | `moth` | Monster | Vector placeholder | Portrait, casting pose, Nibble Nibble print |
| Boulder Bob | `golem` | Monster | Vector placeholder | Portrait, casting pose, Landslide print |
| Whoops | `ghost` | Monster | Vector placeholder | Portrait, casting pose, Boo! print |

Each new character now has the same three pieces the painted four have: a neutral portrait (every seat, pick tile, rival button, header and result), a casting pose (the active seat on the TV) and a signature print (the phone's chosen card and the TV's last play). The signature is the named card with three copies in that character's deck, as Lantern Lunge, Hedge Hammer, Cloud Cushion and Parcel Pounce are for the first four.

## How the art is made

Studied first: the painted portraits of Luma, Bramble and Mox, their casting poses, and the Lantern Lunge and Relic Rattle prints. What they share and what the new art follows:

- **Palette discipline:** one dark, cool night ground per character (teal, plum, navy, moss), one warm light source (lantern, candle, moon), and the character's own roster colour as the accent, so the art and the seat ring agree.
- **Technique:** heavy plum-black ink outlines on every shape; each shape lit from the same side with a warm rim, a darker shadow side cut with line hatching; screen-print grain and a soft vignette over the whole print.
- **Composition and sizing:** portraits are head-and-shoulders, centred for the circular crop, with the character's own place behind them (Pip's tower library, Marigold's rooftops at dusk, Gus's bridge arch, Fizzwick's grotto spring, Snaggle's washing line of odd socks, Madame Moth's dressing room lamp, Bob's standing stones, Whoops's moonlit hallway). Casting poses share the moonlit action sky with streaks of the character's colour. Prints are 4:3 with the character on the left and the move's effect on the right. Exports match the painted four: 384/144 portraits, 304/144 casting poses, 640×480/256×192 prints.

Every shape is original, written as code in `scripts/relic-cast-art/kit.mjs` (the shared print kit) and `scripts/relic-cast-art/characters.mjs` (the eight characters, each following its roster description and the vector portrait it replaces). `node scripts/build-relic-cast-art.mjs` draws them in Chromium at twice the size and exports the WebPs with ImageMagick (`--svg <dir>` also writes the 24 SVGs for review). No pack, image generator or traced image was used; provenance is in [BRANDING_ASSETS.md](BRANDING_ASSETS.md).

**Honest comparison.** These are drawn vector illustrations in the Moonmoss conventions, not paintings. Beside PR #209's AI-assisted paintings they are flatter and less detailed, though they read as one family at seat and pick-tile sizes (see the browser screenshots). If the owner wants the eight to match the painted four exactly, they would need the same painting process as PR #209; the code-drawn set is a complete, consistent stand-in until then, and swapping in paintings later only replaces files.

**Sizes.** Portraits 14–27 KiB (small 3–6 KiB), casting poses 10–18 KiB (small 3–6 KiB), prints 24–37 KiB (small 6–10 KiB): all smaller than the painted four and inside the budgets the tests check.

**Still without art (unchanged):** the other two named cards of every character, Shield Bash and Cheeky Swipe. They stay plain icon cards and their spells use the generic impact spark. The vector portraits (`public/card-table/<id>.svg`) stay at their URLs for older clients and the Relic Riot film production; the game no longer shows them.

## The field guide

PR #209's Moonmoss field guide was left out on 8 December because it covered only the four original heroes and used the old "Chain" and "opening ward" terms. It is back as `public/relic-field-guide.js`, rewritten for the current game:

- **Every character:** all twelve, grouped Heroes and Monsters, each with name, title, side, play style, description, Good at / Watch out, all three named cards with their copies and exact card text, and the rest of their 24-card deck (shared cards with counts). The page shows the signature print and portrait.
- **Every shared card:** the seven shared cards (Relic Rattle, Quick Jab, Pocket Ward, Campfire Snack, Bright Idea, Shield Bash, Cheeky Swipe) with exact text and which decks carry how many. The five with prints show them; Shield Bash and Cheeky Swipe show a plain plate.
- **Current terms only:** "Go again", not "Chain"; no tips that predate the 5 December rules. The picture lines describe the illustration, never a rule.
- **Where it opens:** a Field guide button on the pick screen (phones and TV; on a phone it opens on the character you asked for) and at the foot of the phone during play and after a knock-out (on your own character). It opens in the page's dialog and loads on demand (`relic-guide` in `public/view-loader.js`), so the home screen and lobby download nothing extra.
- **Kept in step:** the guide copies its facts from `relic-riot-game.js`; `test/relic-field-guide.test.js` fails if any name, title, style, description, deck mix, card text or copy count drifts from the game.

## Tests

- `test/relic-field-guide.test.js` (new, 6 tests): one guide entry per roster character in roster order with the game's facts; shared cards match the dealt cards; every page shows its art and every character has all six WebPs; hostile keys fall back safely; page turning; on-demand loading.
- `test/card-table-presentation.test.js`: the Moonmoss art test now pins `paintedHeroes` to the whole roster, checks no seat falls back to a vector portrait, every character's three-copy card has a print, every print is a WebP inside its budget, and the remaining unillustrated cards stay plain.
- `npm test`: **1649 pass, 0 fail** on this branch.
- Also passed in Chromium on port 32140: `lazy-views-browser` (the guide is not fetched by the home screen or lobby) and `tv-all-modes` (every mode at 1280 and 1920).
- Browser (Chromium, port 32140): `scripts/relic-art-browser.mjs` (new) — a twelve-player room with every character picked: pick screen at TV 1280×720 and phone 390×844, the arena with all twelve painted seats and the active casting pose, a signature print in the last-card slot, the phone during play at 390 and 1440, and the guide on every character and two shared cards at 390, 1280×720 and 1440; no broken image, no vector placeholder, no page error, guide fits without sideways scroll. `scripts/relic-riot-browser.mjs` (2, 6, 12 free-for-all and 12 Heroes v Monsters, phones 320/390/844, TV 1280/1920) passes with the new buttons; its unreachable-control message now names the control.
