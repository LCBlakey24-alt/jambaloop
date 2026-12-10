# Art PRs #209 and #210 on the current code — 8 December 2026

**Branch:** `work/art-prs`, started from `claude/marvel-race-continuation-ejnw29` at `main` 3956359. **Status:** integrated and tested locally. Not pushed, not merged, not deployed. The two PRs stay open as the owner left them.

The owner approved bringing in both draft art PRs:

- **#209** `feature/moonmoss-illustrated-moves` (4 December): an illustrated house style for Relic Riot and Colour Circuit.
- **#210** `feature/bank-counting-room`: Bank's illustrated counting desk. It was stacked on #209, so it adds six commits on top.

Both were drawn before later work landed: Relic Riot was rebuilt for 2–12 players with 12 characters, Heroes v Monsters, a scaled storm and its own view (`public/relic-riot-view.js`, [rules](RELIC_RIOT_RULES_2026-12-05.md)); views became lazily loaded (`public/view-loader.js`); Bank gained the stuck-room and captain-cover changes; assets became versioned. Each PR was merged (real merge commits, so the owner's history is kept) and every conflict was resolved in favour of **current behaviour and rules**, with the art added on top.

## What came in

### Relic Riot (from #209)

| Asset | Where it shows now |
| --- | --- |
| New shelf cover (`public/covers/relicriot*.webp`, 79 KiB / 21 KiB) | Shelf, lobby and room header |
| Moonmoss arena set (`public/live-art/relicriot-set.webp`, 118 KiB) and phone crop (`public/live-art/phone/relicriot.webp`, 23 KiB) | TV stage plate (via `--stage-panel-art`, painted once) and the phone background |
| Painted portraits for **Luma Reed, Bramble-8, Nimbus Nell, Mox Cap** (`public/card-table/{lantern,brass,cloud,spore}.webp` and `-small`) | Every portrait of those four: pick tiles, TV seats, rival/teammate buttons, phone header, knocked-out list, results |
| Their casting poses (`public/card-table/hero-poses/*-cast.webp`) | The **active** seat on the TV |
| Nine move prints (`public/card-table/relic-moves/*.webp`): Relic Rattle, Quick Jab, Pocket Ward, Campfire Snack, Bright Idea, Lantern Lunge, Hedge Hammer, Cloud Cushion, Parcel Pounce | The phone's chosen card and the TV's last-played card (by the card's public `key`). The hand stays icon-first so seven cards, the rivals and Play still fit a 320 px phone |
| Moonmoss card back (`public/card-table/moonmoss-deck-back.webp`) | The empty arena before the first play |
| Silent spell motion (`public/relic-action-motion.js`) | Adapted from the old card-table seats to the `rr-arena`: a spell travels from the acting seat to the seat it hit (both neighbours for a two-sided card), then hit/block/heal/draw/storm/knock-out bursts. Accepted revisions only; none on phones, hidden tabs or with reduced motion |
| Art masters (`scripts/card-table-art/masters/*.webp`) and `scripts/build-card-table-art.mjs` thumbnails | Build-only, not served. The thumbnail step is limited to the four painted heroes; the script still writes all twelve vector portraits |

Legibility fixes added for the new plate: an ink backing on the TV turn panel and the phone's lap note, a darker wash on the TV pick and result screens, and a capped print height on the phone.

### Colour Circuit (from #209)

Afterglow Printworks cover, TV set, phone crop, the `AFTERGLOW PRINTWORKS` eyebrow, the lobby/TV header badge that follows the browsed shelf poster (`game-identities.css`), and the re-cut film and stills. The rules engine has not changed since #209 was drawn and the film's audio stream is byte-identical to the current one (same 61.5 s, same captions), so the new film plays as current. The film manifest hash was updated.

### Bank (from #210)

Vault-door shelf poster (`public/covers/bank*.webp`), the TV counting desk (`public/bank/counting-desk.webp`, 124 KiB, TV-sized screens only), the phone crop, teller marks on the three registers (`public/bank/teller-marks.svg`), the last-bank tick on the target scale, the clearer instruction copy, and the re-cut 66.4 s film and stills. Bank's engine has only had the stuck-room change since #210 was drawn; the film's audio stream is byte-identical to the current film, with the same 18 captions, so it plays as current. The one code conflict kept the current host-only "End disconnected turn" control and took the counting-room copy. The stuck-room cover, captain cover, sealed handover and future-deck privacy are untouched.

## What was not brought in, and why

| From #209 | Why |
| --- | --- |
| The re-cut **Relic Riot film** (`public/videos/relicriot.mp4`, 10.3 MB) and its stills, and the matching `scripts/show-films/relic_riot.py` | Its soundtrack is the withdrawn recording for the old rules (four heroes, 2–4 players, "Chain" cards, storm from lap nine). The earlier file stays and stays withdrawn in `public/outdated-recordings.js`; How to play keeps the illustrated guide with the current recording. |
| The **Moonmoss field guide** dialog (`public/relic-field-guide.js`, `relic-guide.css`, its test and the `app.js` hooks) | It lists only the four original heroes and uses the old terms ("Chain", "opening ward"). The current pick screen already shows every character's personality, three named cards, strengths and catch. A guide covering four of twelve characters would mislead. |
| #209's Relic markup in `card-table-view.js` and `live-art/relic-riot.css` | Relic Riot no longer renders through the card-table view; its own view replaced it. The old `.ct-relic .rr-card` rules would also have restyled the current cards. The art was re-applied to `relic-riot-view.js` instead, and Relic stays in the `card-tables` live-art family (no extra stylesheet or `@import`). |
| #209's Relic checks in `scripts/card-table-browser.mjs` and the old Relic presentation tests | They drive the old four-hero DOM. Replaced by new unit tests (below); `scripts/relic-riot-browser.mjs` covers the real game. |

## Gaps: no art yet (kept on a consistent fallback)

> **Update, 10 December 2026:** the eight characters below now have a portrait, a casting pose and a signature print, and the field guide is back for all twelve characters: see [RELIC_RIOT_ART_2026-12-10.md](RELIC_RIOT_ART_2026-12-10.md). The other named cards, Shield Bash and Cheeky Swipe still have no print.

Nothing was drawn to fill these. Each keeps the same frame as before: the vector portrait from `build-card-table-art.mjs`, the plain big-icon card, and the generic impact spark for its spell.

- **Characters without paintings (8 of 12):** Pip Thimble, Captain Marigold (Heroes); Grumble Gus, Fizzwick, Snaggle, Madame Moth, Boulder Bob, Whoops (Monsters). No portrait, casting pose or card prints.
- **Cards without prints:** the shared Shield Bash and Cheeky Swipe; the second and third named cards of the four original heroes (Blinding Flash, Marsh Light, Iron Trellis, Greenhouse, Silver Lining, Gentle Rain, Return to Sender, Special Delivery); every named card of the eight newer characters.
- The final standings have no seat geometry, so no spell plays on the finished screen.

## Films

| Film | Status |
| --- | --- |
| Colour Circuit | New Printworks cut, soundtrack and captions unchanged, rules unchanged: **current**. |
| Bank | New counting-desk cut, soundtrack and 18 captions unchanged, rules unchanged: **current**. |
| Relic Riot | **Still withdrawn** (`outdatedFilms`). Needs a new recording against the current 2–12 player script, then a re-cut using the #209 art plus art for the eight newer characters. #209's picture-only re-cut remains on its branch. |

## Size

All new phone images are WebP. Phone crops are under the 40 KiB budget (Relic 23 KiB, Circuit 13 KiB, Bank 35 KiB); the painted portraits' small editions are 7–8 KiB; small move prints are 18–21 KiB, full prints 52–127 KiB (loaded only when a card is chosen or played, by `srcset`). The counting desk (124 KiB) loads only on TV-sized screens. The two re-cut films add 0.75 MB (Circuit) and 1.0 MB (Bank). Shelf covers stay inside the existing cover budgets (`test/show-scenes.test.js`).

## Tests

- `npm test`: **1546 pass, 0 fail** (full suite, after the merges). New: `test/relic-action-motion.test.js` (7 tests, adapted to the current arena, plus the fallback spark and two-sided hits) and a Moonmoss art test in `test/card-table-presentation.test.js` (painted versus vector portraits, prints only on the big card, no print for undrawn cards, file sizes).
- Browser suites, port 32091, Chromium, deviceScaleFactor 1: see the table in the final section of this document.

![Relic Riot, Colour Circuit and Bank on TV and phone after the integration](previews/art-prs-2026-12-08.webp)

## Browser results

All on port 32091 with Chromium at deviceScaleFactor 1, after the merges and legibility fixes. Every suite passed.

| Suite | Result |
| --- | --- |
| `relic-riot-browser` | PASS: free-for-all 2, 6 and 12, Heroes v Monsters 12, from the pick through hits, knock-outs, storm, result and rematch, TV 1280/1920 and phones 320/390/844 |
| `card-table-browser` (Colour Circuit) | PASS: 2 and 8 players, TV fit, private inspection, legal choices, pending lock, completed result |
| `bank-browser` | PASS: full scored match (44 turns), twelve-player TV, captain/TV progression, host-only disconnected-Joker recovery |
| `bank-presentation-browser` | PASS: trail, outcomes, 12-player TV, 320 px and landscape phones, once-per-action effects, reduced motion |
| `bank-restore-browser` | PASS: changed-build restart keeps seats, bank, run, card and retries |
| `film-library-browser` | PASS: 54 play/seek/caption/pause checks; Bank and Colour Circuit play the new cuts; Relic Riot shows "withdrawn film: written guide only" |
| `tv-all-modes` | PASS for every mode at 1280 and 1920, including the single-painted card-table plates |
| `short-phone-browser`, `fire-tv-browser`, `lazy-views-browser`, `lobby-picker-browser`, `faster-loading-browser` | PASS |
| `screen-phases-browser` | PASS (the 9 quiz modes it covers; 6 findings already accepted in `scripts/screen-allowances.mjs`) |

## Open

- Re-record the Relic Riot film against the current rules, then re-cut it. That needs paintings of the eight newer characters first.
- Commission or draw the missing character portraits and card prints listed under Gaps, then extend `paintedHeroes` and `movePrints` in `public/relic-riot-view.js`.
- Physical Fire TV, iPhone and an in-person group playtest are still outstanding, as both PRs said.
- `docs/previews/relic-illustrated/moonmoss-field-guide.webp` (from #209) pictures the old four-hero screens and the field guide. It is kept as a historical design reference, not a picture of the current game.
