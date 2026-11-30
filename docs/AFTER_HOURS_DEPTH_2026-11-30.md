# After Hours depth pack — 30 November 2026

## Scope and status

This batch grows the four main After Hours (adults-only, 18+) prompt banks: Punchline Party, Fill the Blank, Same Page and Spot the Bluff. It follows the house rules at the top of `after-hours.js`: grown-up life, dark humour and innuendo are in; slurs, anything sexually explicit, real living people and jokes about victims of real atrocities are out.

It is a local branch (`work/after-hours-depth`), not merged or deployed. Nothing here has been playtested with a real adult group; humour and pacing still need that. Fork in the Tracks, Floor Time and every Family bank are unchanged.

## Where it lives

- `after-hours-depth-2026-11-30.js`: the new entries, each with a stable ID (`ahd-punchline-001`, `ahd-blank-001`, `ahd-card-001`, `ahd-samepage-001`, `ahd-bluff-001` and so on). Bluff entries also record the answer shape the bluffer is told. IDs are for editorial tracking; rounds still record history by prompt text through `questionHistoryId`, exactly as the older banks do.
- `after-hours.js`: imports the pack and appends it to the end of each of the five After Hours arrays (a seven-line change). Existing entries keep their positions.
- `test/after-hours-depth.test.js`: the checks listed below.

## Counts (assembled runtime banks)

From `node scripts/content-inventory.mjs` (`creative.*.afterHours`). All rows are unique after normalising case, punctuation and spacing.

| After Hours bank | Before | Added | After |
|---|---:|---:|---:|
| Punchline Party prompts | 180 | 112 | **292** |
| Fill the Blank prompts | 170 | 109 | **279** |
| Fill the Blank reply cards | 226 | 63 | **289** |
| Same Page prompts | 160 | 106 | **266** |
| Spot the Bluff prompts | 172 | 128 | **300** |

All four prompt banks pass the 220 milestone. Spot the Bluff reaches 300. The others stop short of 300 because the remaining ideas were weaker or too close to existing prompts.

## Themes covered

Work (hot-desking, appraisals, reply-all, leaving cards, conferences, Secret Santa, the office fridge), dating (speed dating, second dates, plus-ones, dating profiles), relationships and marriage (anniversaries, divorce, vows, in-laws), group chats (family chat admins, the village chat, hen chats), shared homes and flatmates (chore wheels, loo-roll meetings, labelled food, a partner who never leaves), bills and money (energy bills, overdrafts, mortgages, joint accounts), admin, social awkwardness, nights out and hangovers (dry January, the kebab shop, the night bus), weddings (seating plans, DJs, registrars, gift lists, favours), hen and stag dos, family gatherings as an adult (Boxing Day walks, wills, Christmas dinner, golden weddings), ageing (knees, backs, fortieths and fiftieths, retirement villages), holidays (all-inclusives, sun loungers, holiday lets, airports, duty free), gyms (personal trainers, spin, unused memberships) and neighbours (hedges, extensions, lawnmowers, barbecues).

## How each game's mechanic shaped the writing

- **Punchline Party:** open set-ups with room for many different jokes, such as "Write…", "What is the real reason…" and absurd personifications.
- **Fill the Blank:** each sentence has exactly one `____` gap. The gap takes a whole answer card ("a …", "an …", "the …"), so no article or possessive comes before it, and nothing after it depends on the card being singular or plural. One draft was reworded for that reason: "…held up ____ and asked if it was mine" became "…and asked me to explain". The 63 new cards follow the same noun-phrase form (60 characters or fewer) and widen the pool for the bigger prompt bank, covering ageing bodies, holidays, gyms, group chats and neighbours.
- **Same Page:** everyday grown-up prompts with a few obvious answers to match on (for example *Name a part of the body that hurts after a wedding*; *Name something that always runs out in a shared house*). They avoid personal confessions.
- **Spot the Bluff:** grouped by the hint the bluffer receives from `bluff-hints.js`. That covers 13 different shapes: a moment, something to wear, a reason or excuse, something said, a job, something that happens, something someone does, a place, a sound, food or drink, a name or title, an object, and everyday life. Every prompt has a broad answer space, so a bluffer who only knows the shape can still blend in.

## Cut or reworded during self-review

The checker compared every draft against both editions: exact matches after normalising the text, plus a word-overlap screen for near-duplicates. The results were then reviewed by hand. These were removed or replaced:

- **Too close to an existing Family prompt:** *Name something people forget to pack*, *…do when they cannot sleep*, *…forget at the supermarket*, *Name a dog breed couples get*, *…in every bathroom cabinet*, *Name a board game that causes family fights*, *…need for a camping trip*, *…do on a Sunday morning*, *…people queue for on holiday*; Blank *The dress code for the wedding was “smart casual, plus ____”* and *The holiday rental’s five-star reviews conveniently left out ____*.
- **Too close to an existing After Hours prompt:** *Name something you check the morning after a night out*; Bluff *Give an excuse for missing your cousin’s third wedding* (vs. "bad excuse for missing a wedding"), *Name something you would hide from your landlord* (vs. "an object you would quietly move before the letting agent arrived"), *Name a drink your dad orders at every wedding*, and *Name something people regret saying at the office party* (office-party saturation); Blank *My partner and I agreed never to speak again of ____* (vs. "I never told my partner about ____"); Punchline *least motivating thing a personal trainer could shout* (vs. the adult-life personal-trainer prompt).
- **Overlapped another new entry:** gift-list, wine-tasting, anniversary, first-night-in-a-hotel, wedding-DJ, sleep-talking, first-flat and first-date-waiter duplicates across games; two of five gym Same Page prompts; the cards *a five-a-side team of divorced dads*, *a meeting that should have been an email*, *a dating profile photo with a fish*, *a family meeting about the will*, *an office plant on life support*, *a shop-bought cake passed off as homemade* and *the bloke who only comes for the pub afterwards*; and *the parish council’s secret ballot* (vs. "the parish council’s dirty laundry").
- **Wording:** an American "estate sale" became a British "house-clearance listing", and a trademarked fabric name on a card became "matching cycling shorts".

A word-overlap screen is not a semantic guarantee. A real group will still find prompts that land badly, and those should be cut by ID.

## Tests

`test/after-hours-depth.test.js` checks:

1. IDs are unique and well formed. Each pack entry appears exactly once in its assembled bank. Each bank has at least 220 prompts, and there are at least 280 reply cards.
2. No depth entry duplicates any After Hours entry (including Fork After Dark) or any Family Punchline, Blank, reply-card, Bluff or Same Page entry after text normalisation.
3. Every entry passes `textSafetyIssue` in both its adult and its stricter family form, and is 20–110 characters long (cards 60 or fewer).
4. Fill the Blank prompts have exactly one four-underscore gap. There is no article, possessive or quantity word before it, it never opens the sentence, and no agreement-sensitive verb follows it.
5. `bluffHint` returns each Bluff entry's recorded shape.
6. Real `startParty` rounds (seeded RNG) traverse each After Hours bank to exhaustion, reaching every new prompt and every new card in phone hands, with at least 220 distinct prompts before a repeat. Family rooms never draw a depth prompt or card. Hands stay private, and the bluffer sees neither the prompt nor anything but its hint.

Existing After Hours tests (`after-hours-life`, `after-hours-double-meanings`, `social-return-visits`, `spot-the-bluff`, `creative-v6`, `family-replay-expansion`, `creative-exhaustion-history`, `same-page`) pass unchanged. No count fixtures needed editing: the existing checks are lower bounds.

## Not changed

`public/content-updates.js`, `public/content-date.js`, `docs/CONTENT_INVENTORY_2026-11-30.json`, `README.md`, `CLAUDE.md`, the Family banks, Fork in the Tracks and Floor Time are untouched. Whoever owns the release inventory should regenerate it after merging.
