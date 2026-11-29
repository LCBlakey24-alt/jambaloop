# Art and tabletop question review, 29 November 2026

Games & Puzzles had 105 distinct playable prompts and Art & Design had 109 at `a69b9fd`. This edition contributes twelve to each, bringing those totals to **117** and **121**. The 24 additions use all four answer formats across both topics. Fourteen are multiple choice, three are true/false, five are closest-number and two are ordering questions.

The reviewer read 12 Metropolitan Museum of Art collection records or technique essays and seven game-publisher or governing-body sources. Each new entry records its exact source, answer, evidence, verification date, change flag, difficulty and a stable ID describing the fact. Multiple-choice alternatives were checked against the fact at issue, and ordered answers were compared with the published sequence. Every prompt and distractor was written for this edition. The source links appear on the TV after the answer reveal.

## What the wording protects

- Hokusai's closest-number question asks for the number **in the series title**. Players can answer from the title regardless of how many prints an edition contains.
- William’s lotus decorations and the colour of Van Gogh’s flowers refer to particular museum objects. Medieval window cames hold the panes, while an iron frame supports the assembled panel.
- The casting question specifies the Greek **solid** lost-wax method. Other casting techniques use different sequences.
- Othello's no-move scenario expressly gives the opponent a legal move. In the CATAN and UNO questions the ruleset is named. The twelve-game Ticket to Ride campaign can still be played after it ends.
- The World Cube Association time limit is scoped to the published **April 2026** regulations. FIDE’s appendix gives file order from White’s seat, so all four squares fall in separate files.

## Per-answer records

### Art & Design

| Fact ID | Checked answer | Level | Reference |
| --- | --- | --- | --- |
| `met-william-lotus` | Lotuses | 3 | [Primary source](https://www.metmuseum.org/art/collection/search/544227) |
| `hokusai-fuji-title-number` | 36 views in the title | 3 | [Primary source](https://www.metmuseum.org/art/collection/search/45434) |
| `cole-oxbow-self-portrait` | Cole himself | 4 | [Primary source](https://www.metmuseum.org/art/collection/search/10497) |
| `dendur-pharaoh-augustus` | Augustus | 5 | [Primary source](https://www.metmuseum.org/art/collection/search/547802) |
| `medieval-window-cames-lead` | Lead | 3 | [Primary source](https://www.metmuseum.org/essays/stained-glass-in-medieval-europe) |
| `greek-solid-lost-wax-order` | Shape the wax model → Cover the model in clay → Heat out the wax → Pour in molten bronze | 4 | [Primary source](https://www.metmuseum.org/essays/the-technique-of-bronze-statuary-in-ancient-greece) |
| `ukiyoe-block-cherry` | Cherry | 5 | [Primary source](https://www.metmuseum.org/essays/woodblock-prints-in-the-ukiyo-e-style) |
| `van-gogh-met-irises-colour` | Violet | 4 | [Primary source](https://www.metmuseum.org/art/collection/search/436528) |
| `vermeer-pitcher-gilt-silver` | Gilt silver | 6 | [Primary source](https://www.metmuseum.org/art/collection/search/437881) |
| `benin-idia-mask-ivory` | true | 3 | [Primary source](https://www.metmuseum.org/art/collection/search/318622) |
| `kimkim-jug-origin` | A water jug | 4 | [Primary source](https://www.metmuseum.org/art/collection/search/503370) |
| `david-death-socrates-cup` | Hemlock | 3 | [Primary source](https://www.metmuseum.org/art/collection/search/436105) |

### Games & Puzzles

| Fact ID | Checked answer | Level | Reference |
| --- | --- | --- | --- |
| `fide-queenside-castling-symbol` | Queenside castling | 4 | [Primary source](https://handbook.fide.com/chapter/E012023) |
| `fide-promotion-second-queen` | false | 3 | [Primary source](https://handbook.fide.com/chapter/E012023) |
| `fide-files-white-order` | b6 → d4 → f1 → h3 | 2 | [Primary source](https://handbook.fide.com/chapter/E012023) |
| `othello-black-opens` | true | 2 | [Primary source](https://www.worldothello.org/about/about-othello/othello-rules/official-rules/english) |
| `othello-no-flip-must-pass` | Your opponent takes the turn | 3 | [Primary source](https://www.worldothello.org/about/about-othello/othello-rules/official-rules/english) |
| `backgammon-single-checker-blot` | A blot | 5 | [Primary source](https://usbgf.org/backgammon-basics-how-to-play/) |
| `catan-base-pasture-wool` | Wool | 2 | [Primary source](https://www.catan.com/catan) |
| `catan-base-winning-target` | 10 victory points | 3 | [Primary source](https://www.catan.com/catan) |
| `uno-basic-wild-value` | 50 points | 4 | [Primary source](https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf) |
| `uno-basic-reverse-direction` | Reverse | 1 | [Primary source](https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf) |
| `ticket-legacy-west-campaign-length` | 12 games | 5 | [Primary source](https://www.daysofwonder.com/game/ticket-to-ride-legends-of-the-west/) |
| `wca-2026-fewest-moves-limit` | 60 minutes | 6 | [Primary source](https://github.com/thewca/wca-regulations/blob/415be0875246ba1c946a4d65eaa595f8d14e1a84/wca-regulations.md#L757) |

## Replay and validation

The review compared the propositions with the existing 214 Art & Design and Games & Puzzles prompts. Regression tests pair a subject with the property being asked about and look for matches across the entire playable trivia catalogue. For example, another question can ask about Hokusai's nationality, while a rephrasing asking for the number in the Mount Fuji series title is flagged. The signatures cover these 24 particular facts. Human review remains necessary for different wording or new conceptual overlaps.

Tests also force every new question to be the only unseen suitable draw in the normal quiz and at its authored Board Race level. They reconstruct the shuffled scoring key and ordered sequences and check numerical units and bounds. The unchanged site-wide fact-check date tracks a separate full-catalogue review.

A three-phone Classic Quiz test checked one new question in each answer format. The phones and TV withheld the answer key and citation during play and exposed the reviewed source on reveal. The TV screenshot shows the workshop sequence after all three answers.

![TV showing the bronze casting sequence in order, its Level 4 badge and the verified answer source link](previews/art-games-2026-11-29/board-casting-reveal.webp)

## Related clues in the older Games bank

Nine existing wordings cover three facts about the knight’s L-shaped move, the bishop’s diagonals and the name of castling. They occupied three, three and two slots respectively in the pre-fix mixed-format Games draw. One additional knight wording appears in the difficulty and race pool. The selector now offers at most one wording per fact in a deck and checks older saved IDs or restored room prompts before dealing another. The original prompts and their authored levels can still be selected. The horse-head clue and queenside notation ask different questions and remain in rotation. [FIDE Laws of Chess, articles 3.2, 3.6 and 3.8.2](https://handbook.fide.com/chapter/E012023)

One old bishop clue asked which piece can travel diagonally any number of unobstructed squares. A queen can do this too. The revised clue specifies a sliding piece that can never travel along a rank or file. Its key remains Bishop, and a phone that saw the old wording still recognises the revised fact. The reveal links these reviewed chess families to the governing rules. [FIDE Laws of Chess, bishop article 3.2 and queen article 3.4](https://handbook.fide.com/chapter/E012023)
