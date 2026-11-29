# Easy replay content review — 29 November 2026

## Scope

This edition adds **80 questions**, comprising **37 estimates and 43 four-item orderings**, to selected Easy pools. The complete prompts, answer keys, units/ranges, editorial IDs, source URLs and short evidence notes live in [verified-easy-replay-2026-11-29.js](../verified-easy-replay-2026-11-29.js). Every row is graded 1 or 2: 35 at grade 1 and 45 at grade 2.

The edition addresses specific thin pools rather than claiming complete coverage of every topic. It contains no multiple-choice additions, new game modes, changed scoring or external asset dependencies.

## Playable supply after integration

These counts use the actual `makeQuestions` selector with Easy difficulty and an empty history, after the existing question/fact deduplication. They are not counts of raw source rows.

| Topic | Format | Previous pool | Added | New pool |
| --- | --- | ---: | ---: | ---: |
| General | Estimate | 5 | 5 | 10 |
| Animals | Estimate | 2 | 8 | 10 |
| Space | Estimate | 2 | 8 | 10 |
| Music | Estimate | 2 | 8 | 10 |
| Games | Estimate | 2 | 8 | 10 |
| General | Order | 2 | 8 | 10 |
| Food | Order | 2 | 8 | 10 |
| Science | Order | 2 | 8 | 10 |
| Sports | Order | 2 | 8 | 10 |
| Games | Order | 3 | 11 | 14 |
| **Total within selected pools** | | **24** | **80** | **104** |

The mixed Easy estimate selector used by So Close and Way Off grows from **40 to 77**. Questions continue through the existing history and strict difficulty filters. A fresh selected pool supports two five-question games without repeating a fact; exhausted pools can reuse their existing Easy content. This is not a promise of indefinite unique rounds.

## Source and editorial review

The numerical facts were checked against the linked sources recorded with each row. The source set includes government and museum material, NASA, instrument makers, the Open University, a dictionary definition, game publishers and governing bodies. Scope and units are stated where they matter: an African elephant's trunk tips, an ostrich's toes per foot, the original London Eye opening design, the Apollo launch crew versus landing crew, standard instrument designs, and specified board-game editions.

Ordering questions received a further direct source review, recorded row by row in:

- [General, Food and Science ordering evidence](EASY_REPLAY_ORDER_REVIEW_A_2026-11-29.md): 24 rows.
- [Games and Sports ordering evidence](EASY_REPLAY_ORDER_REVIEW_B_2026-11-29.md): 19 rows.

Recipe questions specify the preparation method being ordered. Scientific cycles have a stated starting point, sports questions distinguish relevant formats, and game questions use named rules and variants. Self-contained arithmetic and stated quantities are distinguished from facts that need an external source. Source-access limitations are recorded in the detailed reviews rather than silently replaced with unsupported confidence.

An independent editorial pass checked every addition for ordering ties, ambiguity, unexpected difficulty and repeated underlying facts. It found three numerical overlaps with content elsewhere in the games: the sides of a £1 coin, housefly flight wings, and a semibreve/crotchet duration ratio. These were replaced by Union Flag crosses, spider body sections and bongo drum count. A model-specific harmonica question was also rewritten to ask about a standard diatonic blues harmonica, supported by the manufacturer's tuning material.

The final 80 entries have distinct IDs and prompts. Sharing a subject is not automatically a duplicate: a full individual-medley stroke sequence asks for more information than an existing question about its first stroke. The separate Games ordering questions likewise use different properties or procedures rather than merely changing the wording of a count.

## Existing affected content

The [independent existing-content review](EXISTING_EASY_CONTENT_REVIEW_2026-11-29.md) covers all **24 pre-existing Easy questions** in the selected pools: 13 estimates and 11 orderings. Their answers were supported, and no existing answer or wording corrections were required. That review preserves exact prompts, answer keys, direct calculations, source links and access notes.

This is a bounded review of the 80 additions and those 24 existing rows. The global `factsCheckedOn` value in `public/content-date.js` remains **2026-11-27**. No full-library factual review, measured educational difficulty study or real-group pacing study is claimed.

## Automated verification

[test/verified-easy-replay.test.js](../test/verified-easy-replay.test.js) checks:

- The 80-row count, distinct IDs/prompts/fact identities, source metadata, Easy grades, short copy, valid strict numeric bounds and four distinct ordering items.
- Actual selected-pool sizes, two successive five-question games, literal and opaque question histories, and Easy-only behavior after exhaustion.
- Every addition selected as the only unseen fact through ordinary quizzes and exact-grade Board Race, with answer order, estimate bounds and source lookup preserved.
- All 37 estimates added to the shared Easy estimate pool, selection of every unseen addition before a repeat, and the 77-question exhausted-pool boundary.
- Numerical subject/property signatures against the selectable quiz and So Close corpus, so a reworded count cannot silently inflate this edition's coverage.

These checks establish the implementation contracts, not factual truth by themselves. The dated source and editorial reviews above supply the factual evidence. Integrated test, browser, CI and deployment status belongs in [the release record](REPLAYABILITY_AND_SHOW_POLISH_2026-11-29.md) and its pull request.
