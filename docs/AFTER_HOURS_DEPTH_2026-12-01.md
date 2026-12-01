# After Hours depth pack 2 — 1 December 2026

## Scope and status

This batch adds new adults-only (18+) After Hours content. Punchline Party, Fill the Blank and Same Page now have at least 300 prompts each. Spot the Bluff stays above 300. The Fill the Blank reply-card pool grows by the same amount as the prompts, and the After Hours edition of Floor Time passes 150 debates. The batch follows the house rules at the top of `after-hours.js`. Grown-up life, dark humour and innuendo are in. Slurs, anything sexually explicit, real living people and jokes about victims of real atrocities are out.

The batch is on a local branch (`work/after-hours-depth-2`). It has not been merged or deployed, and no real adult group has playtested it, so humour and pacing are still unproven. Fork in the Tracks, every Family bank and every question bank are unchanged.

## Where it lives

- `after-hours-depth-2026-12-01.js` holds the new entries, each with a stable ID:
  - `ahd2-punchline-001`, `ahd2-blank-001`, `ahd2-card-001`, `ahd2-samepage-001`, `ahd2-bluff-001` and so on;
  - Floor Time scenes use `ah-depth2-…`, keeping the `ah-` prefix that keeps adult history apart from Family history.

  Each Bluff entry also records the answer shape the bluffer is told. Party rounds still record history by prompt text (`questionHistoryId`). Floor Time records history by scene ID and side position, so released sides must never be reordered.
- `after-hours.js` imports the pack and appends it to the end of the six After Hours arrays: one import and six spread lines. Existing entries keep their positions.
- `test/after-hours-depth-2.test.js` holds the new checks (listed below).
- `test/debate-depth.test.js` has exact pins for the After Hours debate count, the matchup count and the history-ID total, and those pins moved: 104 → 156 scenes, 436 → 496 matchups and 385 + 436 → 385 + 496 history IDs. Its "appended at the end" check for the 30 November adult scenes now names their fixed position (scenes 62–103) instead of "the last 42", because this batch follows them. No check was loosened. The identity hash of the first 62 adult scenes and the first 100 Family scenes is unchanged.

## Counts (assembled runtime banks)

From `node scripts/content-inventory.mjs` (`creative.*.afterHours`). Every row is unique after normalising case, punctuation and spacing.

| After Hours bank | Before | Added | After |
|---|---:|---:|---:|
| Punchline Party prompts | 292 | 32 | **324** |
| Fill the Blank prompts | 279 | 34 | **313** |
| Fill the Blank reply cards | 289 | 38 | **327** |
| Same Page prompts | 266 | 39 | **305** |
| Spot the Bluff prompts | 300 | 16 | **316** |
| Floor Time scenes | 104 | 52 | **156** |
| Floor Time matchups | 436 | 60 | **496** |

Floor Time: 48 of the new scenes have two sides and 4 have three (surnames, email sign-off, ashes and the zombie-apocalypse colleague). The Family Floor Time edition is unchanged at 158 scenes and 385 matchups.

## Themes covered

The earlier After Hours batches were heaviest on weddings, hen and stag dos, hangovers and neighbours. This batch leans on the areas those batches touched least:

- **Parenting fatigue:** toddlers, baby monitors, nursery reports, soft play, World Book Day, godparents, bedtime, grandparent childcare.
- **Technology:** autocorrect, smart fridges, step counters, "last seen", read receipts, location sharing, passwords, video calls.
- **Office politics:** expenses, all-staff emails, HR, Fun Fridays, service awards, away-days, pay transparency, office romance, reply-all storms.
- **Money and admin:** tax returns, council tax, direct debits, proof of address, joint accounts, rent splits, deposits.

It also adds fresh angles on:

- dating (agendas, speed dating, ghosting, apps versus real life);
- relationships (passcodes, surnames, moving in);
- family as adults (downsizing parents, sibling presents, villas);
- ageing (physios, going grey, early retirement);
- holidays (airports, budget airlines, all-inclusive);
- gyms (spin, gym chat, timing);
- neighbours (planning applications, overhanging trees);
- nights out (shots, the last train, the empty dance floor);
- dark humour (your own funeral, ashes, a zombie apocalypse in office hours).

## How each game's mechanic shaped the writing

- **Punchline Party:** open set-ups ("Write…", "What is the real reason…", personified objects) with room for many different jokes.
- **Fill the Blank:**
  - Each prompt has exactly one `____` gap that takes a whole card. No article, possessive or quantity word comes before the gap, and nothing after it depends on the card being singular or plural.
  - The 38 new cards are "a/an/the …" noun phrases of 60 characters or fewer, written to fit both the new and the older prompts.
- **Same Page:** everyday grown-up prompts with a few obvious answers to match on, such as *Name a password people really use* or *Name a noise people make getting up off the sofa*. They avoid personal confessions.
- **Spot the Bluff:** the 16 prompts cover 14 of the hint shapes in `bluff-hints.js`, including the first adult use of "A living creature". Each one has a broad answer space, so a bluffer who knows only the shape can still blend in.
- **Floor Time:** every scene is a real dilemma with no answer key. Each side can be argued sincerely or for laughs. Premises are 30–120 characters and sides are 44 or fewer, matching the TV and 320px phone limits.

## Cut or reworded during self-review

A word-overlap screen compared every draft with both editions: all After Hours banks, Fork After Dark, every Family party bank, Top Answers and both Floor Time editions. Each hit was then reviewed by hand. The following were replaced:

- **Too close to an existing Family entry:**
  - Blank *The new neighbours introduced themselves by complaining about ____*, too close to "Our new neighbour introduced themselves by bringing ____". It became a planning-application prompt.
  - Same Page *Name something people pack for a holiday and never use*, too close to the Family Bluff "take on holiday and never use".
- **Too close to an existing After Hours or Fork entry:**
  - *Name something you check you have before leaving the pub*, too close to "check before leaving for the airport".
  - *Name something people post in the family group chat*, too close to "a reason to mute the family group chat".
  - Cards *a taxi driver with strong opinions* and *a neighbour who parks across two spaces*, both close to Fork After Dark cards.
  - Blank *The speed-dating bell rang just as I was explaining ____*, too close to the Fork card about a bell-ringing host.
  - Punchline *Write the acceptance speech for a ten-year service award…*, the third "acceptance speech" set-up.
  - Punchline *Write the honest wording on a save-the-date…*, too close to "honest wording on a wedding invitation".
- **Overlapped another new entry:**
  - Baby monitor: the Punchline, the Blank and a card all used it, so the Punchline and the card were replaced.
  - Away-day icebreaker: the Punchline and the Blank both used it, so the Blank was replaced.
  - Postcards: two Punchlines ended in one, so the airport one became a diary entry.
  - Parents' evening: two Bluffs used it, so the "wear" one moved to meeting posh in-laws.
  - Adults-only hotel pool: the card duplicated a Blank, so the card became a different holiday card.
- **Considered and left out:** a four-day-week debate (its sides repeat a Family school-timetable debate), camera on or off in meetings (Family already has it), the sunbed-towel ritual (already in three After Hours banks), and further hangover-cure, dating-profile and flat-pack set-ups (those themes are saturated).

A word-overlap screen is not a semantic guarantee. A real group will still find prompts that land badly. Cut those by ID: remove the entry and never reuse its ID.

## Tests

`test/after-hours-depth-2.test.js` checks:

1. **IDs and wiring:** IDs are unique, sequential, well formed and never reuse a 30 November ID. Each entry appears exactly once in its assembled bank, appended at the end. Punchline, Blank, Same Page and Bluff each have at least 300 prompts. There are at least 320 reply cards, and at least as many cards as Blank prompts.
2. **No repeats:** no entry duplicates any After Hours entry (including Fork After Dark) or any Family Punchline, Blank, reply-card, Bluff or Same Page entry after text normalisation.
3. **Safety and length:** every entry passes `textSafetyIssue` in both its adult form and its stricter Family form. Prompts are 20–110 characters and cards 60 or fewer. There are no popularity claims.
4. **Blank form:** Fill the Blank prompts follow the gap rules above, and cards follow the noun-phrase form.
5. **Bluff hints:** `bluffHint` returns each Bluff entry's recorded shape, across at least 12 shapes.
6. **Real party rounds:** `startParty` rounds with a seeded RNG run through each After Hours bank until it is exhausted. They reach every new prompt, and every new card turns up in phone hands. Each bank gives at least 300 distinct prompts before a repeat. Family rooms never draw a new prompt or card. Hands stay private, and the bluffer sees neither the prompt nor anything except its hint.
7. **New Floor Time scenes:**
   - They are frozen, prefixed `ah-depth2-` and appended directly after the 30 November adult batch.
   - Each has a unique ID, premise and side set across both editions, and distinct sides.
   - Each passes both safety forms and fits the length limits.
8. **Floor Time draws:** repeated 12-round After Hours games visit all 496 matchups once before any recycles, reaching every new scene. Every matchup has its own history ID, and Family draws never return an After Hours scene.

These existing suites pass unchanged: `after-hours-depth`, `after-hours-life`, `after-hours-double-meanings`, `debate`, `spot-the-bluff`, `creative-exhaustion-history`, `social-return-visits`, `same-page`, `creative-v6`, `family-replay-expansion` and `family-depth`. This includes the no-repeat traversal in `debate.test.js`. The full `npm test` run passes.

## Not changed

These files are untouched: `public/content-updates.js`, `public/content-date.js`, `docs/CONTENT_INVENTORY_2026-11-30.json`, `README.md`, `CLAUDE.md`, every Family bank, every question bank and Fork in the Tracks. Whoever owns the release inventory should regenerate it after merging.
