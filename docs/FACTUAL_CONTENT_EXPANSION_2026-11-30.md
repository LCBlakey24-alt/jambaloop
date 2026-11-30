# Factual content expansion — 30 November 2026

## Scope and result

This is a bounded content review and expansion, against the assembled banks at `efd9516`. It adds **106 authored records**: 70 shared trivia questions, 12 dedicated So Close/Way Off measurements, 12 More/Less comparisons and 12 finite Rare Find sets. It preserves all existing authored grades. It does not change scoring engines, create survey frequencies or claim to have rechecked the whole existing bank.

Every new record carries its source URL or URLs, `reviewedOn` date, evidence, factual scope and an authored difficulty. Reviewed shared trivia, comparisons and finite sets also carry `verifiedOn`. The dedicated estimate bank keeps its stricter existing semantics: all twelve additions retain `status: 'sourced'`, without a `verifiedOn` upgrade, because the independent editor revisited a bounded set of primary pages rather than every page. Original mathematical questions are identified through derived status or answer method and include the calculation. Rules, measurements and catalogues that could change carry an as-of date or explicitly name the historical edition/event in the question. A source may have been checked through its indexed primary text when direct fetching was blocked; access to a PDF or page is not represented as a fresh live measurement.

The whole-bank `factsCheckedOn` in `public/content-date.js` remains **2026-11-27**. The separately maintained content-update labels may say that an eligible game received additions on 30 November. They must not imply that every old answer was reverified on that date.

## Exact inventory

Counts below use the actual assembled selectors, including their current fact-identity deduplication. “Ordinary” means Mixed Bag with the eight specialist packs and Christmas excluded. A game's selected subject, format, difficulty and round cap can expose a smaller pool. Shared-bank counts must not be multiplied by the number of games using that bank.

| Pool | Before | After | Change |
| --- | ---: | ---: | ---: |
| Ordinary shared trivia, all formats | 1,974 | **2,002** | +28 |
| Ordinary multiple choice | 1,130 | **1,148** | +18 |
| Ordinary true/false | 570 | **570** | 0 |
| Ordinary estimates | 141 | **146** | +5 |
| Ordinary ordering | 136 | **141** | +5 |
| Shared trivia across all named topics, including specialist and Christmas | 3,449 | **3,519** | +70 |
| All-topic multiple choice | 2,075 | **2,093** | +18 |
| All-topic true/false | 1,003 | **1,003** | 0 |
| All-topic estimates | 194 | **220** | +26 |
| All-topic ordering | 181 | **207** | +26 |
| Dedicated So Close/Way Off measurements | 72 | **84** | +12 |
| So Close/Way Off ordinary usable estimates, dedicated plus fallback | 213 | **230** | +17 |
| So Close/Way Off, all named topics including Christmas | 266 | **304** | +38 |
| More/Less comparisons | 53 | **65** | +12 |
| Rare Find room sets | 44 | **56** | +12 |
| Rare Find empirical panel sets | 15 | **15** | 0 |
| Quiz Race ordinary choice pool across its topic selectors, excluding Christmas | 1,186 | **1,204** | +18 |
| Grid Gambit catalogue, excluding Christmas | 1,040 | **1,058** | +18 |
| Grid Gambit catalogue, including Christmas | 1,070 | **1,088** | +18 |

Ordinary shared trivia including Christmas is now 2,104; its formats are 1,208 choice, 603 true/false, 151 estimate and 146 order. So Close/Way Off including Christmas has 235 ordinary usable estimates. Quiz Race's ordinary topic union including Christmas is 1,264. Quiz Race still draws at most 160 questions for an individual queue; this table is the usable content union, not the queue length.

Format totals and difficulty totals are **not additive unique totals**. A few existing records belong to already recognised overlapping fact families. Use the combined selector's count rather than summing separately drawn formats or bands.

### Current difficulty supply

| Ordinary pool | Easy, grades 1–2 | Medium, grades 3–4 | Hard, grades 5–6 |
| --- | ---: | ---: | ---: |
| Multiple choice | 450 | 461 | 239 |
| True/false | 220 | 211 | 139 |
| Estimates | 75 | 45 | 26 |
| Ordering | 82 | 37 | 22 |
| All formats drawn together | 826 | 753 | 426 |
| So Close/Way Off usable estimates | 78 | 71 | 81 |
| More/Less | 26 | 20 | 19 |
| Rare Find room | 31 | 20 | 5 |

The 84 dedicated measurements alone split 3 Easy / 26 Medium / 55 Hard; fallback estimates supply much of the accessible Easy material. The 15 unchanged panel sets split 11 Easy / 4 Medium / 0 Hard. No panel percentage or popularity has been invented to fill the Hard gap.

## The fourteen empty cells

The prior inventory found fourteen category × format × difficulty cells with zero supply. Each now has three additions; there are no remaining empty cells in that category/format/band inventory.

| Format and band | Categories | Additions |
| --- | --- | ---: |
| Easy estimates | NBA, NFL, NHL, Formula 1, Olympics, Disney, Superheroes | 21 |
| Easy ordering | Disney, Superheroes | 6 |
| Medium ordering | Football, NBA, Formula 1, Olympics, Disney | 15 |

These 42 specialist questions use accessible exact counts, clearly fixed story sequences, official sporting rules and dated results. They keep specialist content out of ordinary Mixed Bag. The additional 28 ordinary records comprise 18 choices, five Hard estimates and five Hard ordering questions. No old grade was raised or lowered to make the coverage table look complete.

## Integration and actual reachability

`verified-supply-2026-11-30.js` contains the 70 shared records. Its 18 choices join `verified-questions.js`, while its 52 estimate/order records join the reviewed-format route in `questions.js`.

That distinction matters: Grid Gambit builds source-reviewed rows from `verifiedChoiceQuestions`, rather than from the generic shared question draw. All 18 new choices are in its assembled catalogue, with their source and authored grade retained. They are also reachable through the relevant Quiz Race topic/band selectors. The 28 ordinary shared additions are selectable by `boardQuestion()` at their exact authored grade; the 42 specialist additions are selectable in their specialist formats and bands.

| Modes | Route receiving additions | Scope |
| --- | --- | --- |
| Classic, Wheel, Dice, Showdown, Potato, Catch Up, Spotlight | Ordinary `makeQuestions()` route | Applicable formats receive the new choice/estimate/order rows; choice-only play receives the 18 choices |
| Board Race | `boardQuestion()` reviewed choices/formats | 28 ordinary additions at exact authored tiers |
| Knockout | Exact-tier board/specialist selectors and ordinary fallback | New records are eligible when their category, format and tier are requested |
| Quiz Race trivia | `makeRaceQuestions()` | 18 choices; symbol mode unchanged |
| Grid Gambit | `verifiedChoiceQuestions` → `gridQuestionCatalogue` | 18 source-reviewed choices |
| So Close, Way Off | `makeSoCloseQuestions()` | 12 dedicated additions plus applicable new shared estimates |
| More/Less | `comparisons` | 12 comparisons |
| Rare Find room scoring | `rareFindBank` | 12 finite sets |

Family Favourites and Quiz Challenge are separately curated packs and receive none of these additions. Custom/private questions, true/false-only play, Quiz Race symbols and Rare Find panel scoring are also untouched. Their update labels must not inherit a claim about this batch. Actual game mode selection still determines which eligible rows can appear.

## Source checks and precision decisions

The complete source/evidence ledger is stored beside each record in the four new modules. The main primary references are grouped here for convenient review; several institutions support more than one independent question.

| Content | Primary references checked | Scope protected in the question or metadata |
| --- | --- | --- |
| NBA periods, timing, technical fouls and court measurements | [NBA Rule 5](https://official.nba.com/rule-no-5-scoring-and-timing/), [Rule 12](https://official.nba.com/rule-no-12-fouls-and-penalties/), [Rule 1](https://official.nba.com/rule-no-1-court-dimensions-equipment/), [championship history](https://www.nba.com/news/history-nba-champions) | Conduct technicals, one overtime period, exact named dimensions, specified franchises and historical seasons |
| NFL and NHL rules | [NFL terms](https://operations.nfl.com/rules-officiating/nfl-football-basics/football-terms), [NHL 2025–26 rulebook](https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf) | Timeouts per half; run/pass try; regulation hockey and the named rulebook |
| Formula 1 | [2024 standings](https://www.formula1.com/en/results/2024/drivers), [2024 calendar](https://www.formula1.com/en/racing/2024), official F1 introductory guides linked in the records | Completed 2024 results, drivers' podium, normal non-Sprint sessions |
| Olympic event order and football | [World Athletics decathlon](https://worldathletics.org/disciplines/combinedevents/decathlon), [Team GB swimming](https://www.teamgb.com/article/explained-swimming/475kpIQOk5GFpumPB7w5Iy), [IFAB field markings](https://theifab.com/laws/latest/the-field-of-play/), World Aquatics rules and FIFA pages linked per record | Individual and relay medleys have different orders; distances specify the named mark |
| Film story sequences | [Disney D23 A–Z](https://d23.com/a-to-z/), [Marvel's Fantastic Four](https://www.marvel.com/teams-and-groups/fantastic-four/in-comics), other official character/film entries in the records | Named original film year or comics origin; no mixed adaptation chronology |
| Art dimensions and materials | [Reina Sofía Guernica catalogue](https://museoreinasofia.es/en/collections/artwork/guernica-0/), [Accademia David](https://www.galleriaaccademiafirenze.it/en/artworks/david-michelangelo/) | Guernica's catalogued width rounds to 777 cm; David includes its carved base but excludes a separate display pedestal |
| Books and publication order | [Folger First Folio](https://www.folger.edu/explore/shakespeare-in-print/first-folio/), [original Alice text](https://www.gutenberg.org/cache/epub/11/pg11-images.html), [official Narnia order](https://www.cslewis.com/the-narnian-order-of-things/), [Jane Austen's House](https://janeaustens.house/jane-austen/novels/) | Actual printed Folio plays rather than contents entries; original novel chapters; publication order rather than story chronology; completed major Austen novels |
| Music | [Royal Albert Hall June 2023 archive](https://catalogue.royalalberthall.com/Record.aspx?id=PERF21366&src=CalmView.Performance), [MIDI message specification](https://midi.org/summary-of-midi-1-0-messages), [MIDI 2.0 explanation](https://midi.org/what-musicians-artists-need-to-know-about-midi-2-0), [Philharmonia instruments](https://philharmonia.co.uk/resources/instruments/) | Dated organ configuration; original single MIDI stream versus all UMP groups; bowed orchestral strings |
| Board games | [CATAN rules](https://www.catan.com/sites/default/files/2024-01/Rules%203D-CATAN.pdf), [CATAN resources](https://www.catan.com/catan), [Rummikub standard set](https://rummikub.com/product/rummikub-experience/), Hasbro classic Clue rules linked per record | Base-game terrain/resources; jokers included; classic Mrs White cast rather than later editions |
| Measurements and space | [EPA Great Lakes table](https://www.epa.gov/greatlakes/physical-features-great-lakes), [NIST units](https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-5-units-outside-si), [Hubble optics](https://science.nasa.gov/mission/hubble/observatory/design/optics/), [NASA Jovian satellite table](https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html) | Maximum versus mean depth, low-water reference, mass rather than purity, primary mirror rather than body, stated radius data |
| Language and technology | [Cambridge sentences](https://dictionary.cambridge.org/grammar/british-grammar/sentences), [Welsh council alphabet guide](https://www.carmarthenshire.gov.wales/media/pk0nhrbv/cymraeg-cyflym.pdf), [UN Rule 51](https://www.un.org/en/ga/about/ropga/lang.shtml), [QR version table](https://www.qrcode.com/en/about/versionPage/versionPage1_10.html), [ASCII RFC 20](https://www.rfc-editor.org/info/rfc20/) | Communicative function rather than sentence structure; digraphs counted as letters; named UN body; QR quiet zone excluded; original seven-bit ASCII |
| Historical news | [ESA Hera launch](https://www.esa.int/media/hera-asteroid-mission-liftoff), [NASA Odysseus landing account](https://www.nasa.gov/news-release/nasa-tech-contributes-to-soft-moon-landing-agency-science-underway/) | Completed 2024 events; no rolling “current leader/latest winner” answer |
| Mathematical questions | [OpenStax combinations](https://openstax.org/books/contemporary-mathematics/pages/7-3-combinations), [permutations](https://openstax.org/books/contemporary-mathematics/pages/7-2-permutations), other definitions linked in the records | Original calculations, unordered groups without replacement, ordered coin patterns, exactly defined finite prime set |

An independent second review checked the difficult art measurements, Folio contents distinction, organ event, CATAN/Rummikub totals and finite-set aliases. That bounded source-page sample is documented here without upgrading the dedicated bank's conservative `sourced` status. It prompted two practical improvements: accepting “bass/basses” for orchestral double bass, and naming the sentence-function distinction in the visible Rare Find prompt. More/Less's Austen label was also shortened so it does not reveal its compared number before the answer.

## Deliberate fact reuse and honest uniqueness

**106 records does not mean 106 unrelated factual subjects or 106 newly discovered facts.** The count is new authored question/comparison/set records. No historical correction or wording-only replacement is counted as an addition. The new rows have distinct IDs and prompt-history identities, but a prompt hash is not an exhaustive semantic duplicate detector.

Some reuse is deliberate:

- The empty Easy estimate cells need direct numeric responses. Existing true/false or choice material already mentions four NBA quarters, three Aladdin wishes and the sports in a triathlon. Their new estimates add a missing playable format; they are not additional independent knowledge claims.
- NBA overtime and NHL regulation timing also support a new comparison. A rule fact is reused to ask about the relation between two sports, with one common unit.
- The old shared Narnia bank already asks how many novels there are. This batch adds a publication-order task, a finite title-membership set, and a comparison with Austen. Those are different answer tasks on a related subject; the numerical fact itself is not new.
- The dedicated Guernica/David, MIDI, Welsh alphabet and Hubble measurements also contribute to comparisons or choices. Multiple formats share a checked underlying reference.
- Film narrative order may touch familiar characters and events already used in ordinary choice questions. Named film versions and four-event sequences define the new task.

The bounded recheck of neighbouring existing material confirmed the Narnia series count, Guernica's stated completion year, NBA overtime rule and Aladdin wish allocation against the same primary references used for the additions. That is a sample of related old content, not a new global fact audit. The existing `related-trivia-facts.js` policy is unchanged; a larger semantic-family review remains separate work.

## Validation

`test/factual-supply-november30.test.js` passes **8/8 tests**. These are data integration and behaviour checks, not claims that automated code can prove external facts:

- All 106 records have valid grades, dates, HTTPS sources, evidence and scope; all existing grade/source/measurement audits return no errors.
- All 70 shared questions are reachable through the live selector with the right answer, source, grade and format. An unseen new item is chosen ahead of marked-used alternatives.
- All fourteen formerly empty cells deal their three additions within the correct band.
- All 28 ordinary additions reach exact Board Race tiers. All 18 choices reach Quiz Race and Grid; untouched curated packs do not acquire them.
- All 12 dedicated measurements survive the actual estimate selector and its freshness logic.
- All 12 More/Less questions can be selected and correctly scored, with values/source/correct side hidden before reveal. The regression accounts for the engine's shuffled side order.
- All 12 finite sets can be selected in their grade band, accept ordinary aliases and reject tested out-of-scope answers. They add no panel counts.
- Combination counts, book permutations, binary patterns and the finite prime set are independently enumerated. Rounding, percentages and volume are checked explicitly.

The final full suite is run by the integrating release task. No engine bug was introduced or corrected by this factual batch; an initial new-test mismatch was the test comparing authored More/Less side indices with shuffled live indices and was corrected to inspect the live order.

After integration, the affected four suites (`factual-supply-november30`, `play-controls`, `verified-easy-replay`, `so-close`) pass **31/31**, including So Close's HTTP privacy, scoring and staged reveal tests. Obsolete fixed-supply assertions now recognise the three new NBA Easy estimates and later additions to the ordinary Easy pool while preserving exact-band, freshness and no-repeat checks. The old So Close assertion that every measurement remains `sourced` is unchanged and passes.

Reproduce the assembled inventory with `node scripts/content-inventory.mjs`. Run this batch's regressions with `node --test test/factual-supply-november30.test.js`.

## Remaining priorities

The empty cells are now usable but only three deep. This batch does not achieve a fresh independent bank of 300–500 items for every applicable mode or every difficulty/category combination.

For the next source-checked batch, the smallest independent pools remain More/Less at 65 comparisons and Rare Find room at 56 sets, particularly Rare Find Hard at five. Several ordinary Hard estimate categories still have only one shared question: history, news, entertainment, sports, music, books, technology, art, animals and language. Hard ordering also remains one deep in general, history, news, entertainment, sports, food, music, technology, art, games, animals and maths. Dedicated So Close measurements improve that game's supply without expanding those separate shared-format cells.

Prefer additional independently answerable comparisons, finite sets and ordering relations in these gaps. Preserve the existing difficulty grades and dated factual scopes; do not grow headline counts by copying a fact into several wordings or by counting the same shared bank once per game.
