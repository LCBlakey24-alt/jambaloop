# Party prompt expansion, 10 December 2026

This batch adds 80 original creative items to three pools identified in the 9 December content audit. All entries are in `party-depth-2026-12-10.js` and enter the existing game selectors. These are fictional drawing scenes, mime actions and comedy replies. Factual additions are reviewed in the separate question pack.

| Pool | Previous | Current | Added |
| --- | ---: | ---: | ---: |
| Don't Look! actions-only words | 240 | 264 | 24 |
| Don't Look! all words | 568 | 592 | 24 |
| Sketch Sprint authored Hard scenes | 81 | 105 | 24 |
| Sketch Sprint all Hard scenes | 241 | 265 | 24 |
| Sketch Sprint all prompts | 576 | 600 | 24 |
| Fill the Blank After Hours reply cards | 416 | 448 | 32 |

Rows describing a complete bank include the same additions as their subset above. The total added is 80.

The charades add sixteen household actions and eight backstage actions. Each can be mimed without speech or props. Examples include untangling headphones, testing bath water and snapping a clapperboard. The latter is distinct from the word “Clapperboard” in the Film and TV deck, which the silent round does not draw from. Existing cards and their order are preserved.

Sketch Sprint gets eight sayings, eight everyday mishaps and eight imaginary scenes. The public category gives an appropriate hint. These include “a big fish in a small pond”, “a picnic in the rain” and “a witch delivering pizza”. Accepted guesses include useful alternative phrasings. No accepted guess belongs to two different drawings. The authored share of Hard increases from about 34% to about 40%.

The new After Hours replies include kitchen and bedroom double meanings alongside relationship and workplace comedy. Examples include “a floury handprint in an awkward place”, “the timer going off at a delicate moment” and “a racy novel hidden inside the boiler manual”. Each is a complete noun phrase of at most 60 characters, suitable for the existing single-gap prompts. The 18+ edition stays opt-in. New adult cards are absent from the Family reply catalogue.

## Replay behaviour and limits

The appended drawings retain the existing stable IDs and browser history. A returning group that has played the earlier Hard drawings receives each of the 24 additions before an older drawing is selected again. Don't Look! similarly prioritises unseen words in the room and restricts the silent round to its existing five eligible decks. A production-path test advances through the speaking and silent rounds, draws all remaining new words and checks that the guessing phone receives no word.

Fill the Blank reply hands are shuffled afresh each round in the existing implementation. Its prompt history does not track which reply cards have previously been dealt. The larger reply pool improves variety, but fresh hands across rounds are not guaranteed. Cross-round reply history remains a separate follow-up.

`factsCheckedOn` has not changed. This creative batch does not extend the factual library's review date. The new prompts have been reviewed for grammar, ambiguity, repeated concepts, spelling alternatives, phone length and the existing family/adult safety rules. Their comedy and difficulty still need an in-person playtest.

## Regression coverage

The preceding 18 content tests passed before editing and again after adding this pack. New checks verify catalogue integration, short/safe content, duplicate and alias checks, unseen-first drawing selection and private charades through the real game functions.

Three dated tests previously required the 9 December additions to be the final entries forever. They now assert those complete packs at their original exact offsets. Every original content row and position remains asserted while later packs can be appended.

The complete targeted suite covers Don't Look!, Sketch Sprint, reply-card depth and all After Hours packs: **60 passed, zero failed, zero skipped** on Node 22. The run took approximately 390 seconds, including the existing repeated-deal and gameplay tests.

```sh
node --test test/party-depth-2026-12-10.test.js test/dont-look*.test.js test/sketch-*.test.js test/reply-cards-depth-2026-12-09.test.js test/after-hours*.test.js
```
