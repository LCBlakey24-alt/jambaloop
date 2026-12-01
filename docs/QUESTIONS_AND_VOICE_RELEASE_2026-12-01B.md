# More questions, After Hours depth and voice variants (1 December 2026, afternoon)

This builds on the [morning release](CONTENT_AND_VOICE_RELEASE_2026-12-01.md), which is live at `a0295b3`. The owner asked for more lines, more dialogue, more questions and a better site. No game tile, account, paid service or runtime AI is added. Every recording is pre-rendered.

Detailed records:

- **Questions:** [Multiple choice and true/false, part 1](CHOICE_DEPTH_2026-12-01_1.md) · [part 2](CHOICE_DEPTH_2026-12-01_2.md)
- **Provenance:** [Depth 4 source upgrade](FACTUAL_DEPTH_2026-12-01_4.md)
- **Prompts:** [After Hours depth](AFTER_HOURS_DEPTH_2026-12-01.md)
- **Audio:** [Voice batch B](ELEVENLABS_BATCH_2026-12-01B.md) · [Staged for 26 December](ELEVENLABS_STAGED_2026-12-26.md)

## Questions

All 26 named quiz topics now have at least **30 multiple-choice and 15 true/false questions in every difficulty band**. This is measured through the real selector, `settingsOptions`. Sports was filled by a third pack ([record](CHOICE_DEPTH_2026-12-01_SPORTS.md)): 41 records, taking it from 25/30/14 multiple choice and 12/12/9 true/false to 31/33/31 and 16/16/16.

- **754 new records** in three packs:
  - Part 1 has 369 records: 238 multiple choice and 131 true/false.
  - Part 2 has 344 records: 242 multiple choice and 102 true/false.
  - Sports has 41 records: 26 multiple choice and 15 true/false.
- **Provenance:**
  - 713 records were checked against an official page on 1 December 2026.
  - 41 are original maths calculations with their working recorded.
  - None relies on Wikipedia alone.
  - Facts that could not be verified were left out and are listed in each record.
- **Changeable answers** carry an as-of date. The July 2026 UK government changes, with Andy Burnham as Prime Minister and John Healey as Chancellor from 20 July 2026, were re-confirmed against the GOV.UK content API while integrating.
- **Board Race** keeps each level-6 pool within one 12-question board, so where a level-6 pool would have overflowed, the hardest new records are graded 5 rather than 6. Both grades are Hard.

| Mixed Bag pool (selector-deduplicated) | Morning | Now |
|---|---:|---:|
| Multiple choice, easy/medium/hard | 1,148 (450/461/239) | **1,594 (525/531/540)** |
| True/false, easy/medium/hard | 580 (220/211/149) | **793 (264/264/265)** |
| Shared trivia, all formats | 2,749 | **3,408** |

## Better sources

Of the 162 Depth 4 records that cited only Wikipedia:

- **68 now also cite an official page** and count as verified. Sources include the National Gallery, Tate, NASA, ESA, GOV.UK, the BBFC and the BBC.
- **No official page contradicted an answer.**
- **94 stay labelled `sourced`.** Most are on sites that refuse automated access, or that need JavaScript to show the fact. The reason for each is listed.

## After Hours (18+)

| Bank | Before | After |
|---|---:|---:|
| Punchline Party prompts | 292 | **324** |
| Fill the Blank prompts / reply cards | 279 / 289 | **313 / 327** |
| Same Page prompts | 266 | **305** |
| Spot the Bluff prompts | 300 | **316** |
| Floor Time scenes (matchups) | 104 (436) | **156 (496)** |

The house rules apply, and the Family banks are unchanged. Fifteen drafts were cut or rewritten because they overlapped existing prompts.

## Voice

- **107 new host takes** across 54 pools, where one game night used up every existing line. They are mastered and added after the existing takes, so no earlier recording is renumbered. Examples:
  - Bank "banked": 6 → 11.
  - Sketch Sprint first correct guess: 5 → 9.
  - The vote prompt: 4 → 8.
  - The quiz reveals, and Quiz Race rams and boosts.
- **Credits:** 3,041 → 577.
  - This is below the planned 1,000-credit retake reserve. The balance endpoint updates late, so the second run was sized on a low cost estimate.
  - 577 covers about 20 short retakes.
- **After Hours host lines:**
  - A room in After Hours now picks adult host lines (`hostPoolFor`) for the six After Hours games, but only where adult takes are recorded.
  - None are recorded yet, so After Hours rooms still hear the family lines.
  - Family rooms can never get adult lines or adult read-aloud clips.
- **Staged for 26 December, not recorded** (about 115,000 characters, roughly 57,000 credits):
  - 185 After Hours host lines;
  - 397 family variants;
  - Brain Ladder rungs 3–10 read-aloud;
  - After Hours prompt read-aloud.
- Nothing at runtime loads the staged file, and a test enforces it.

## Verification

- **Unit and integration tests:** `npm test` on the integrated branch passes **1,189 / 1,189**.
- **Browser checks:** `screen-phases`, `play-controls` and `host-reactions` all pass against a local server.
- **CI, merge and Render:** recorded in the pull request.
- **Content dates:** `factsCheckedOn` stays 27 November 2026, because these are bounded additions, not a whole-library review.

## Needs people and devices

- **Listen to the new takes** on a real TV, using the 577-credit reserve for retakes.
- **Playtest** the new After Hours prompts with an adult group. Any that land badly can be cut by id.
- **Carried over:** group playtests and physical Fire TV testing.
