# Multiple-choice and true/false depth, pack 2 (1 December 2026)

This pack brings 16 named topics to the multiple-choice and true/false supply targets in every difficulty band:

- **Multiple choice:** at least 30 questions per band.
- **True/false:** at least 15 per band.
- **Bands:** easy is grades 1–2, medium 3–4 and hard 5–6.

The counts below are measured through the real selector, `settingsOptions({mode: 'classic', category, format, questionDifficulty, difficulty: 'standard'}).available`.

- **Source:** [`verified-choice-2-2026-12-01.js`](../verified-choice-2-2026-12-01.js); ids start with `mc2-`.
- **Tests:** [`test/choice-depth-2.test.js`](../test/choice-depth-2.test.js).
- **Not a whole-library review:** every record is dated 1 December 2026 for its own source only. `public/content-date.js` and the whole-library `factsCheckedOn` are unchanged.

## What was added

There are **344 records**: 242 multiple choice and 102 true/false.

- **Verified:** 303 records were checked against an official or authoritative page opened on 1 December 2026. Examples include NobelPrize.org, the Folger Shakespeare Library, NASA, NOAA Fisheries, the Smithsonian's National Zoo, the RSPB, the National Gallery and Tate, Merriam-Webster and Oxford Learner's Dictionaries.
  - **Rules and history:** IFAB, FIDE, the World Cube Association, Hasbro and Mattel rule sheets, Nintendo, the Computer History Museum, The National Museum of Computing and Bletchley Park.
  - **Leagues and screen:** NFL.com, NHL.com, NBA.com, Formula 1, World Athletics, D23 and Marvel.
- **Derived:** 41 maths records are original calculations, marked `derived`. Each records its working and cites the OpenStax *Contemporary Mathematics* section for the method.
- **No Wikipedia-only records:** nothing in this pack is marked `sourced`.

### Records per topic, format and band

| Topic | MC easy | MC medium | MC hard | T/F easy | T/F medium | T/F hard | Total |
|---|---:|---:|---:|---:|---:|---:|---:|
| Books | 3 | 0 | 18 | 3 | 3 | 6 | 33 |
| Technology | 0 | 4 | 16 | 3 | 4 | 6 | 33 |
| Art | 7 | 0 | 12 | 1 | 0 | 7 | 27 |
| Games | 3 | 8 | 18 | 0 | 2 | 8 | 39 |
| Animals | 2 | 15 | 21 | 0 | 2 | 8 | 48 |
| Space | 4 | 0 | 17 | 1 | 0 | 7 | 29 |
| Language | 4 | 9 | 18 | 1 | 4 | 7 | 43 |
| Maths | 12 | 0 | 21 | 1 | 0 | 7 | 41 |
| Football | 0 | 0 | 8 | 0 | 0 | 3 | 11 |
| NBA | 0 | 0 | 0 | 2 | 0 | 1 | 3 |
| NFL | 3 | 0 | 0 | 1 | 0 | 0 | 4 |
| NHL | 7 | 0 | 0 | 3 | 0 | 0 | 10 |
| F1 | 4 | 0 | 0 | 2 | 0 | 0 | 6 |
| Olympics | 1 | 0 | 0 | 0 | 0 | 4 | 5 |
| Disney | 0 | 0 | 3 | 0 | 0 | 1 | 4 |
| Superheroes | 0 | 0 | 4 | 0 | 0 | 4 | 8 |

### Supply before and after (selector counts)

Format: multiple choice easy / medium / hard, then true/false easy / medium / hard.

| Topic | Before (main `a0295b3`) | After |
|---|---|---|
| Books | 27 / 32 / 15 · 12 / 12 / 9 | 30 / 32 / 33 · 15 / 15 / 15 |
| Technology | 30 / 26 / 14 · 12 / 12 / 9 | 30 / 30 / 30 · 15 / 16 / 15 |
| Art | 23 / 31 / 18 · 14 / 17 / 8 | 30 / 31 / 30 · 15 / 17 / 15 |
| Games | 27 / 22 / 12 · 20 / 13 / 7 | 30 / 30 / 30 · 20 / 15 / 15 |
| Animals | 29 / 17 / 11 · 18 / 13 / 7 | 31 / 32 / 32 · 18 / 15 / 15 |
| Space | 26 / 30 / 15 · 14 / 16 / 8 | 30 / 30 / 32 · 15 / 16 / 15 |
| Language | 26 / 23 / 13 · 14 / 11 / 8 | 30 / 32 / 31 · 15 / 15 / 15 |
| Maths | 20 / 31 / 13 · 14 / 15 / 8 | 32 / 31 / 34 · 15 / 15 / 15 |
| Football | 33 / 54 / 23 · 19 / 19 / 12 | 33 / 54 / 31 · 19 / 19 / 15 |
| NBA | 31 / 45 / 34 · 13 / 23 / 14 | 31 / 45 / 34 · 15 / 23 / 15 |
| NFL | 27 / 53 / 30 · 14 / 19 / 17 | 30 / 53 / 30 · 15 / 19 / 17 |
| NHL | 23 / 46 / 41 · 12 / 21 / 17 | 30 / 46 / 41 · 15 / 21 / 17 |
| F1 | 26 / 45 / 39 · 13 / 21 / 16 | 30 / 45 / 39 · 15 / 21 / 16 |
| Olympics | 29 / 46 / 35 · 15 / 24 / 11 | 30 / 46 / 35 · 15 / 24 / 15 |
| Disney | 36 / 51 / 28 · 20 / 16 / 14 | 36 / 51 / 31 · 20 / 16 / 15 |
| Superheroes | 35 / 47 / 28 · 21 / 18 / 11 | 35 / 47 / 32 · 21 / 18 / 15 |

The total shortfall against the targets went from **320 to 0**. `node scripts/content-inventory.mjs` reports these shared Mixed Bag totals:

- **Multiple choice:** 1,148 → 1,360. Hard went from 239 to 380.
- **True/false:** 580 → 661. Hard went from 149 to 205.
- **Thin cells and grade errors:** still 0.

## How it is wired

- **Verified multiple choice:** source-verified choice rows join `verifiedChoiceQuestions` in `verified-questions.js`, beside `reviewedChoicesNovember30`. They therefore pass `questionAudit()` and can also appear as Grid Gambit tiles.
- **True/false:** these rows join the reviewed multi-format loop in `questions.js`, as the 1 December World News true/false pack does.
- **Derived maths multiple choice:** these rows are original calculations, so they do not enter the source-verified catalogue. A short loop in `questions.js` adds them to the same bank and citation path.

## Quality checks

- **Exactly one answer:** each multiple-choice row has one defensible answer and three distinct wrong answers of the same kind.
  - **Length:** no answer is more than twice as long as the longest wrong answer. Long or odd-one-out answers found in review were rebalanced.
  - **Distractors near the answer:** they are clearly wrong under the question's own scope. For example, the Bombe question names Enigma, not Lorenz, and the "level flight" wording excludes the peregrine's dive.
- **Numeric choices:** 40 rows have all-numeric options. Their correct answers sit 9 / 11 / 9 / 11 across the four value ranks.
  - No set is evenly spaced, and none gives the answer away by being the only odd or even value.
  - The answer is nearest the average in 0.5 of 40.
  - `test/numeric-distractor-balance.test.js` still passes for the whole bank.
- **True/false:** 56 true and 46 false (55% true). Every topic with four or more statements has both answers. False statements are plain errors, such as Rocket being built in Glasgow, not technicalities.
- **Time-sensitive answers:** league line-ups, rules editions and holders carry `mayChange` with `asOf: '2026-12-01'`, or name their season.
  - Examples: NFL, NHL and NBA team lists, the Laws of the Game, WCA Regulations, Nintendo's offices and the oldest working computer.
  - Formula 1 rows name the 2026 season.
  - `test/time-sensitive-recheck.test.js` passes.
- **Duplicates:** prompts were checked against every bank, by exact history id and by word overlap. Four duplicates or rewordings found during the work were removed or replaced:
  - the NHL centre-line colour;
  - hexagon diagonals;
  - seconds in a day;
  - Chicago's and Denver's NBA team names.
- **Fewest Moves:** the full suite then caught a fifth rewording, the WCA Fewest Moves time limit, which was replaced.
- **Board Race:** in five topics, some hard items are graded 5 rather than 6. This keeps each topic's level-6 pool at 12 or fewer rows, so the existing test still holds: Board Race reaches every authored level-6 row before repeating.

## Left out

- **Booker Prize facts:** thebookerprizes.com refused automated access (403), and the only other source was Wikipedia.
- **Brontë Society and children's-author sites:** the Brontë Society site refused access. The Roald Dahl, Gruffalo and Paddington sites return script-only pages or no page. Publisher pages from Penguin, HarperCollins and Andersen Press were used instead.
- **Shakespeare's "second-best bed" bequest:** the alternative bequests could not be made clearly wrong.
- **Manchester Baby and IPv4:** the Manchester Baby as the first stored-program computer overlaps an existing ordering question. The IPv4 address length already exists as an estimate.
- **Other technology sources:** CERN's birth-of-the-Web pages (404), the Intel museum and the ACM Turing Award site (403) could not be opened.
- **Games:** several sources or facts were dropped.
  - **Unreachable pages:** Hasbro's Cluedo instructions (404) and the British Museum's Lewis chessmen pages (403).
  - **Existing coverage:** the UNO wrongful-challenge penalty is already in an ordering question.
  - **Pokédex:** further Pokédex pages were rate-limited (403).
- **Komodo dragon's "favourite prey":** the Smithsonian lists several prey that would make the distractors arguable.
- **Wildlife Trusts:** its pages refused access (403).
- **Etymologies with long chains:** mammoth (Mansi, Russian, Dutch) and sofa (Arabic, Turkish, Italian) suit only a true/false about the immediate source, not multiple choice. Mammoth was used that way.
- **Space:** NASA's Dragonfly launch date (time-sensitive) was skipped. A Uranus retrograde-rotation statement was dropped because it sits close to the existing Venus question.
- **Olympics:** olympics.com could not be reached. The LA28 host city already exists, so the easy row uses World Athletics' hammer page instead.
- **D23 and Marvel pages:** D23's Timothy Q. Mouse page and Marvel's Storm, Black Widow and Silver Surfer pages returned 404.

## Tests run

- `test/choice-depth-2.test.js` checks:
  - per-band targets for all 16 topics through `settingsOptions`;
  - provenance;
  - grades, and that each record is served in its own band with its answer and citation;
  - one correct answer and distinct options;
  - true/false balance;
  - no duplicates against the live banks;
  - dated wording;
  - numeric rank balance.
- `test/numeric-distractor-balance.test.js` and `test/time-sensitive-recheck.test.js` pass.
- `node scripts/content-inventory.mjs` reports no thin trivia combinations and no authored grade errors.
- The full `npm test` run passes: 1,157 tests, 0 failures.

## Every record

The grade is the editorial level (1–6). "Derived" rows show their working. Source links are numbered where a record cites more than one page.

### Books (33)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| books-tiger-tea-girl | MC | 2 (easy) | In Judith Kerr’s The Tiger Who Came to Tea, what is the little girl called? | Sophie | Lucy; Daisy; Emily | verified | [1](https://www.harpercollins.co.uk/products/the-tiger-who-came-to-tea-judith-kerr) |
| books-peter-rabbit-garden | MC | 1 (easy) | In The Tale of Peter Rabbit, whose vegetable garden does Peter sneak into? | Mr McGregor’s | Mr Brown’s; Mr Bennet’s; Mr Fisher’s | verified | [1](https://www.penguin.co.uk/books/56346/the-tale-of-peter-rabbit-by-beatrix-potter/9780723247708) |
| books-elmer-animal | MC | 1 (easy) | What kind of animal is Elmer, David McKee’s colourful patchwork hero? | An elephant | A giraffe; A zebra; A hippo | verified | [1](https://www.andersenpress.co.uk/books/elmer/) |
| books-sartre-declined-1964 | MC | 5 (hard) | Which writer declined the 1964 Nobel Prize in Literature? | Jean-Paul Sartre | Albert Camus; André Malraux; Simone de Beauvoir | verified | [1](https://www.nobelprize.org/prizes/facts/nobel-prize-facts/) |
| books-churchill-1953 | MC | 5 (hard) | Which British prime minister won the 1953 Nobel Prize in Literature? | Winston Churchill | Clement Attlee; Anthony Eden; Harold Macmillan | verified | [1](https://www.nobelprize.org/prizes/literature/1953/summary/) |
| books-tagore-1913 | MC | 6 (hard) | Which Bengali poet, born in Calcutta, won the 1913 Nobel Prize in Literature? | Rabindranath Tagore | Kazi Nazrul Islam; Sarojini Naidu; Bankim Chandra Chattopadhyay | verified | [1](https://www.nobelprize.org/prizes/literature/1913/tagore/facts/) |
| books-pasternak-1958 | MC | 6 (hard) | Which winner of the 1958 Nobel Prize in Literature was pressured by Soviet authorities into declining it? | Boris Pasternak | Mikhail Sholokhov; Anna Akhmatova; Vladimir Nabokov | verified | [1](https://www.nobelprize.org/prizes/facts/nobel-prize-facts/) |
| books-beckett-godot | MC | 5 (hard) | Which Dublin-born writer, who settled in Paris, wrote the play Waiting for Godot? | Samuel Beckett | Brendan Behan; Seán O’Casey; J. M. Synge | verified | [1](https://www.nobelprize.org/prizes/literature/1969/beckett/facts/) |
| books-neruda-1971 | MC | 5 (hard) | Which Chilean poet won the 1971 Nobel Prize in Literature? | Pablo Neruda | Octavio Paz; Jorge Luis Borges; César Vallejo | verified | [1](https://www.nobelprize.org/prizes/literature/1971/neruda/facts/) |
| books-gurnah-2021 | MC | 6 (hard) | Which novelist, who grew up on the island of Zanzibar, won the 2021 Nobel Prize in Literature? | Abdulrazak Gurnah | Ngũgĩ wa Thiong’o; Nuruddin Farah; Ben Okri | verified | [1](https://www.nobelprize.org/prizes/literature/2021/gurnah/facts/) |
| books-fosse-2023 | MC | 5 (hard) | Which Norwegian writer won the 2023 Nobel Prize in Literature? | Jon Fosse | Karl Ove Knausgård; Jo Nesbø; Per Petterson | verified | [1](https://www.nobelprize.org/prizes/literature/2023/summary/) |
| books-han-kang-2024 | MC | 5 (hard) | Which South Korean author won the 2024 Nobel Prize in Literature? | Han Kang | Shin Kyung-sook; Hwang Sok-yong; Ko Un | verified | [1](https://www.nobelprize.org/prizes/literature/2024/summary/) |
| books-ishiguro-2017 | MC | 5 (hard) | Which British novelist won the 2017 Nobel Prize in Literature? | Kazuo Ishiguro | Ian McEwan; Julian Barnes; Salman Rushdie | verified | [1](https://www.nobelprize.org/prizes/literature/2017/summary/) |
| books-winters-tale-bear | MC | 5 (hard) | Which Shakespeare play features Leontes, Hermione and a famous scene with a bear? | The Winter’s Tale | The Tempest; Cymbeline; Pericles | verified | [1](https://www.folger.edu/explore/shakespeares-works/the-winters-tale/) |
| books-twelfth-night-steward | MC | 5 (hard) | In Twelfth Night, what is the name of Countess Olivia’s pretentious steward? | Malvolio | Feste; Orsino; Antonio | verified | [1](https://www.folger.edu/explore/shakespeares-works/twelfth-night/) |
| books-tempest-prospero-milan | MC | 5 (hard) | In The Tempest, Prospero was formerly the duke of which city? | Milan | Venice; Verona; Florence | verified | [1](https://www.folger.edu/explore/shakespeares-works/the-tempest/) |
| books-bottom-trade | MC | 5 (hard) | In A Midsummer Night’s Dream, what is Bottom’s trade? | Weaver | Carpenter; Tailor; Baker | verified | [1](https://www.folger.edu/explore/shakespeares-works/a-midsummer-nights-dream/) |
| books-two-noble-kinsmen-fletcher | MC | 6 (hard) | With which playwright did Shakespeare write The Two Noble Kinsmen? | John Fletcher | Christopher Marlowe; Ben Jonson; Thomas Kyd | verified | [1](https://www.folger.edu/explore/shakespeares-life/) |
| books-shakespeare-father-trade | MC | 6 (hard) | What was the trade of William Shakespeare’s father, John? | Leatherworker | Blacksmith; Stonemason; Carpenter | verified | [1](https://www.folger.edu/explore/shakespeares-life/) |
| books-shortest-tragedy | MC | 5 (hard) | Which is Shakespeare’s shortest tragedy? | Macbeth | Hamlet; King Lear; Othello | verified | [1](https://www.folger.edu/explore/shakespeares-works/macbeth/) |
| books-shakespeare-only-son | MC | 5 (hard) | What was the name of William Shakespeare’s only son? | Hamnet | Gilbert; Edmund; Richard | verified | [1](https://www.folger.edu/explore/shakespeares-life/) |
| books-peter-rabbit-first-book | T/F | 2 (easy) | The Tale of Peter Rabbit was Beatrix Potter’s first book. | True |  | verified | [1](https://www.penguin.co.uk/books/56346/the-tale-of-peter-rabbit-by-beatrix-potter/9780723247708) |
| books-caterpillar-collage | T/F | 2 (easy) | The pictures in The Very Hungry Caterpillar are made with collage. | True |  | verified | [1](https://www.penguin.co.uk/books/1094/the-very-hungry-caterpillar-by-eric-carle/9780241003008) |
| books-tiger-breakfast | T/F | 2 (easy) | In The Tiger Who Came to Tea, the doorbell rings as Sophie and her mummy sit down to breakfast. | False |  | verified | [1](https://www.harpercollins.co.uk/products/the-tiger-who-came-to-tea-judith-kerr) |
| books-tempest-miranda | T/F | 4 (medium) | In The Tempest, Prospero’s daughter is called Miranda. | True |  | verified | [1](https://www.folger.edu/explore/shakespeares-works/the-tempest/) |
| books-bottom-pig-head | T/F | 3 (medium) | In A Midsummer Night’s Dream, Bottom’s head is turned into a pig’s head. | False |  | verified | [1](https://www.folger.edu/explore/shakespeares-works/a-midsummer-nights-dream/) |
| books-macbeth-denmark | T/F | 3 (medium) | Shakespeare’s Macbeth is set in Denmark. | False |  | verified | [1](https://www.folger.edu/explore/shakespeares-works/macbeth/) |
| books-beckett-rome | T/F | 5 (hard) | Samuel Beckett settled permanently in Rome. | False |  | verified | [1](https://www.nobelprize.org/prizes/literature/1969/beckett/facts/) |
| books-tagore-school | T/F | 6 (hard) | Rabindranath Tagore founded a school at Shantiniketan. | True |  | verified | [1](https://www.nobelprize.org/prizes/literature/1913/tagore/facts/) |
| books-anne-hathaway-younger | T/F | 5 (hard) | Shakespeare’s wife, Anne Hathaway, was younger than him when they married. | False |  | verified | [1](https://www.folger.edu/explore/shakespeares-life/) |
| books-karlfeldt-posthumous | T/F | 6 (hard) | Erik Axel Karlfeldt was awarded the 1931 Nobel Prize in Literature after his death. | True |  | verified | [1](https://www.nobelprize.org/prizes/facts/nobel-prize-facts/) |
| books-susanna-john-hall | T/F | 6 (hard) | Shakespeare’s daughter Susanna married a Stratford doctor, John Hall. | True |  | verified | [1](https://www.folger.edu/explore/shakespeares-life/) |
| books-fosse-danish | T/F | 5 (hard) | Jon Fosse, the 2023 Nobel literature laureate, writes mainly in Danish. | False |  | verified | [1](https://www.nobelprize.org/prizes/literature/2023/fosse/facts/) |

### Technology (33)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| tech-bombe-enigma | MC | 4 (medium) | Alan Turing designed the Bombe to help find the daily settings of which German cipher machine? | Enigma | Lorenz; Typex; Hagelin | verified | [1](https://bletchleypark.org.uk/our-story/6-facts-about-the-bombe/) |
| tech-si-tera | MC | 4 (medium) | Which SI prefix means a million million, or 10 to the power 12? | Tera | Giga; Peta; Exa | verified | [1](https://www.nist.gov/pml/owm/metric-si-prefixes) |
| tech-4004-company | MC | 4 (medium) | Which company made the 4004, a 1971 chip that put a computer’s central processor on a single chip? | Intel | IBM; Motorola; Apple | verified | [1](https://www.computerhistory.org/siliconengine/microprocessor-integrates-cpu-function-onto-a-single-chip/) |
| tech-nobel-2014-led-colour | MC | 4 (medium) | The 2014 Nobel Prize in Physics honoured the invention of efficient light-emitting diodes of which colour? | Blue | Red; Green; Yellow | verified | [1](https://www.nobelprize.org/prizes/physics/2014/summary/) |
| tech-nobel-2009-ccd | MC | 6 (hard) | Willard Boyle and George Smith shared the 2009 Nobel Prize in Physics for inventing which imaging sensor? | The CCD | The CMOS sensor; The LCD; The photodiode | verified | [1](https://www.nobelprize.org/prizes/physics/2009/summary/) |
| tech-nobel-2009-kao | MC | 5 (hard) | Charles Kao shared the 2009 Nobel Prize in Physics for work on which communications technology? | Optical fibre | Mobile phone networks; Satellite television; Wi-Fi | verified | [1](https://www.nobelprize.org/prizes/physics/2009/summary/) |
| tech-nobel-2000-kilby | MC | 5 (hard) | Jack Kilby shared the 2000 Nobel Prize in Physics for his part in inventing what? | The integrated circuit | The pocket calculator; The magnetic hard disk; The vacuum tube | verified | [1](https://www.nobelprize.org/prizes/physics/2000/summary/) |
| tech-transistor-lab | MC | 5 (hard) | At which American research laboratory was the first point-contact transistor demonstrated in 1947? | Bell Labs | Xerox PARC; IBM Research; Los Alamos | verified | [1](https://www.computerhistory.org/siliconengine/invention-of-the-point-contact-transistor/) |
| tech-transistor-material | MC | 6 (hard) | The first point-contact transistor of 1947 was built on a slab of which material? | Germanium | Silicon; Copper; Quartz | verified | [1](https://www.computerhistory.org/siliconengine/invention-of-the-point-contact-transistor/) |
| tech-colossus-dollis-hill | MC | 6 (hard) | Where did Tommy Flowers design and build the Colossus computer? | Dollis Hill | Harwell; Malvern; Cheltenham | verified | [1](https://www.tnmoc.org/colossus) |
| tech-colossus-input | MC | 5 (hard) | How was the enciphered text fed into the wartime Colossus computer? | On paper tape | On punched cards; On magnetic tape; By keyboard | verified | [1](https://www.tnmoc.org/colossus) |
| tech-colossus-count | MC | 5 (hard) | How many Colossus computers were helping the codebreakers by the end of the Second World War? | 10 | 2; 4; 12 | verified | [1](https://www.tnmoc.org/colossus) |
| tech-colossus-rebuild-leader | MC | 5 (hard) | Who led the team that began rebuilding a working Colossus in 1992? | Tony Sale | Tommy Flowers; Max Newman; Alan Turing | verified | [1](https://www.tnmoc.org/colossus) |
| tech-witch-oldest-working | MC | 6 (hard) | As of 2026, which machine is recognised as the world’s oldest original working digital computer? | The Harwell Dekatron | Colossus; EDSAC; The Manchester Baby | verified; as of 2026-12-01 | [1](https://www.tnmoc.org/witch) |
| tech-4004-bits | MC | 5 (hard) | Intel’s 4004 central processor of 1971 worked on numbers of how many bits at a time? | 4 | 8; 16; 32 | verified | [1](https://www.computerhistory.org/siliconengine/microprocessor-integrates-cpu-function-onto-a-single-chip/) |
| tech-si-peta | MC | 5 (hard) | Which SI prefix means 10 to the power 15? | Peta | Tera; Exa; Zetta | verified | [1](https://www.nist.gov/pml/owm/metric-si-prefixes) |
| tech-bombe-wrens | MC | 5 (hard) | Which wartime service’s women operated hundreds of Bombe machines? | The Wrens | The WAAF; The ATS; The Land Army | verified | [1](https://bletchleypark.org.uk/our-story/6-facts-about-the-bombe/) |
| tech-rocket-railway | MC | 5 (hard) | Stephenson’s Rocket won the 1829 Rainhill trials to power which railway? | Liverpool & Manchester | Stockton & Darlington; London & Birmingham; Great Western | verified | [1](https://collection.sciencemuseumgroup.org.uk/objects/co26704/rocket-locomotive) |
| tech-mouse-engelbart | MC | 5 (hard) | Who reportedly conceived the computer mouse during a conference lecture in 1961? | Douglas Engelbart | Ivan Sutherland; Ted Nelson; Gary Kildall | verified | [1](https://www.computerhistory.org/revolution/input-output/14/350) |
| tech-mouse-telefunken | MC | 5 (hard) | Which German company separately invented a rolling-ball computer mouse, first described in 1968? | Telefunken | Siemens; Bosch; Grundig | verified | [1](https://www.computerhistory.org/revolution/input-output/14/350) |
| tech-rocket-steam | T/F | 1 (easy) | Stephenson’s Rocket was a steam locomotive. | True |  | verified | [1](https://collection.sciencemuseumgroup.org.uk/objects/co26704/rocket-locomotive) |
| tech-kilowatt-megawatt | T/F | 2 (easy) | A kilowatt is more power than a megawatt. | False |  | verified | [1](https://www.nist.gov/pml/owm/metric-si-prefixes) |
| tech-kilo-thousand | T/F | 2 (easy) | The prefix kilo means one thousand. | True |  | verified | [1](https://www.nist.gov/pml/owm/metric-si-prefixes) |
| tech-rocket-1820s | T/F | 3 (medium) | Stephenson’s Rocket was built in the 1820s. | True |  | verified | [1](https://collection.sciencemuseumgroup.org.uk/objects/co26704/rocket-locomotive) |
| tech-nano-millionth | T/F | 4 (medium) | The prefix nano means one millionth. | False |  | verified | [1](https://www.nist.gov/pml/owm/metric-si-prefixes) |
| tech-enigma-daily-settings | T/F | 4 (medium) | German Enigma machines typically changed their settings every 24 hours. | True |  | verified | [1](https://bletchleypark.org.uk/our-story/6-facts-about-the-bombe/) |
| tech-mouse-one-button | T/F | 3 (medium) | The first Engelbart mouse prototype had room for only one button. | True |  | verified | [1](https://www.computerhistory.org/revolution/input-output/14/350) |
| tech-engelbart-ball | T/F | 5 (hard) | Doug Engelbart’s first mouse design rolled on a ball underneath. | False |  | verified | [1](https://www.computerhistory.org/revolution/input-output/14/350) |
| tech-colossus-declassified-1975 | T/F | 6 (hard) | The first information about Colossus was declassified in 1975. | True |  | verified | [1](https://www.tnmoc.org/colossus) |
| tech-colossus-cipher-challenge | T/F | 6 (hard) | In the 2007 Cipher Challenge, the rebuilt Colossus cracked the code faster than every rival. | False |  | verified | [1](https://www.tnmoc.org/colossus) |
| tech-nobel-1956-transistor | T/F | 5 (hard) | Shockley, Bardeen and Brattain shared the 1956 Nobel Prize in Physics for work on the transistor. | True |  | verified | [1](https://www.nobelprize.org/prizes/physics/1956/summary/) |
| tech-8008-eight-bit | T/F | 6 (hard) | Intel’s 8008, announced in 1972, was an 8-bit device. | True |  | verified | [1](https://www.computerhistory.org/siliconengine/microprocessor-integrates-cpu-function-onto-a-single-chip/) |
| tech-rocket-glasgow | T/F | 5 (hard) | Stephenson’s Rocket was built in Glasgow. | False |  | verified | [1](https://collection.sciencemuseumgroup.org.uk/objects/co26704/rocket-locomotive) |

### Art (27)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| art-red-yellow-orange | MC | 1 (easy) | Which colour do you get by mixing red and yellow paint? | Orange | Green; Purple; Brown | verified | [1](https://www.tate.org.uk/art/art-terms/c/complementary-colours) |
| art-palette-board | MC | 1 (easy) | What is the flat board that an artist mixes paints on called? | A palette | An easel; A canvas; A frame | verified | [1](https://www.tate.org.uk/art/art-terms/p/palette) |
| art-collage-definition | MC | 2 (easy) | What is a picture made by sticking down pieces of paper, photos and fabric called? | A collage | A fresco; A mosaic; An etching | verified | [1](https://www.tate.org.uk/art/art-terms/c/collage) |
| art-caricature-definition | MC | 2 (easy) | What is a funny drawing of a person, with their features exaggerated, called? | A caricature | A silhouette; A still life; A landscape | verified | [1](https://www.tate.org.uk/art/art-terms/c/caricature) |
| art-complement-of-red | MC | 2 (easy) | On the painter’s colour wheel, which colour is opposite, or complementary to, red? | Green | Orange; Purple; Yellow | verified | [1](https://www.tate.org.uk/art/art-terms/c/complementary-colours) |
| art-mural-definition | MC | 1 (easy) | What is a painting made directly on a wall called? | A mural | A canvas; A sketch; A print | verified | [1](https://www.tate.org.uk/art/art-terms/m/mural) |
| art-plinth-definition | MC | 2 (easy) | What is the heavy base or box that a statue stands on called? | A plinth | A frame; An arch; A canvas | verified | [1](https://www.tate.org.uk/art/art-terms/p/plinth) |
| art-sunflowers-gauguin | MC | 5 (hard) | Van Gogh painted his Arles Sunflowers to decorate his house for a visit from which fellow artist? | Paul Gauguin | Paul Cézanne; Georges Seurat; Claude Monet | verified | [1](https://www.nationalgallery.org.uk/paintings/vincent-van-gogh-sunflowers) |
| art-yellow-house | MC | 5 (hard) | What was Van Gogh’s rented home in Arles known as? | The Yellow House | The Blue House; The Red House; The White House | verified | [1](https://www.nationalgallery.org.uk/paintings/vincent-van-gogh-sunflowers) |
| art-sunflowers-signature | MC | 6 (hard) | Which name did Van Gogh sign on his best Sunflowers, because people found his surname hard to say? | Vincent | Theo; Willem; Van Gogh | verified | [1](https://www.nationalgallery.org.uk/paintings/vincent-van-gogh-sunflowers) |
| art-temeraire-tug | MC | 5 (hard) | In Turner’s The Fighting Temeraire, what kind of boat tows the old warship? | A steam tug | A rowing boat; A sailing frigate; A horse-drawn barge | verified | [1](https://www.nationalgallery.org.uk/paintings/joseph-mallord-william-turner-the-fighting-temeraire) |
| art-temeraire-rotherhithe | MC | 6 (hard) | In Turner’s painting, the Temeraire is towed up the Thames to which place to be broken up? | Rotherhithe | Greenwich; Chatham; Tilbury | verified | [1](https://www.nationalgallery.org.uk/paintings/joseph-mallord-william-turner-the-fighting-temeraire) |
| art-hay-wain-river | MC | 5 (hard) | On which river is the millpond shown in Constable’s The Hay Wain? | The Stour | The Thames; The Severn; The Avon | verified | [1](https://www.nationalgallery.org.uk/paintings/john-constable-the-hay-wain) |
| art-hay-wain-house | MC | 6 (hard) | In The Hay Wain, the house on the left belonged in Constable’s time to which tenant farmer? | Willy Lott | Golding Constable; John Dunthorne; Thomas Gainsborough | verified | [1](https://www.nationalgallery.org.uk/paintings/john-constable-the-hay-wain) |
| art-calder-mobiles | MC | 5 (hard) | Which artist originated the hanging, moving sculptures known as mobiles? | Alexander Calder | Henry Moore; Naum Gabo; Jean Arp | verified | [1](https://www.tate.org.uk/art/art-terms/m/mobile) |
| art-spiral-jetty-lake | MC | 6 (hard) | Robert Smithson’s 1970 earthwork Spiral Jetty juts out into which lake? | The Great Salt Lake | Lake Michigan; Lake Tahoe; Lake Superior | verified | [1](https://www.tate.org.uk/art/art-terms/l/land-art) |
| art-readymade-duchamp | MC | 5 (hard) | Which artist first used the word readymade for art made from manufactured objects? | Marcel Duchamp | Pablo Picasso; Man Ray; René Magritte | verified | [1](https://www.tate.org.uk/art/art-terms/r/readymade) |
| art-trompe-loeil-meaning | MC | 5 (hard) | What does the French art term trompe-l’œil mean? | Deceives the eye | Paints the light; Frames the view; Follows the line | verified | [1](https://www.tate.org.uk/art/art-terms/t/trompe-loeil) |
| art-impasto-definition | MC | 5 (hard) | What is the art term for paint laid on so thickly that it stands up from the surface? | Impasto | Sfumato; Glazing; Fresco | verified | [1](https://www.tate.org.uk/art/art-terms/i/impasto) |
| art-watercolour-paper | T/F | 2 (easy) | Watercolour paint is usually used on paper. | True |  | verified | [1](https://www.tate.org.uk/art/art-terms/w/watercolour) |
| art-sunflowers-full-bloom | T/F | 6 (hard) | Every flower in the National Gallery’s Sunflowers is in full bloom. | False |  | verified | [1](https://www.nationalgallery.org.uk/paintings/vincent-van-gogh-sunflowers) |
| art-hay-wain-outdoors | T/F | 5 (hard) | Constable painted the final Hay Wain outdoors beside the river in Suffolk. | False |  | verified | [1](https://www.nationalgallery.org.uk/paintings/john-constable-the-hay-wain) |
| art-temeraire-flag | T/F | 6 (hard) | Turner shows the Temeraire flying the Union flag on its last journey. | False |  | verified | [1](https://www.nationalgallery.org.uk/paintings/joseph-mallord-william-turner-the-fighting-temeraire) |
| art-temeraire-trafalgar | T/F | 5 (hard) | The warship in Turner’s The Fighting Temeraire had fought at the Battle of Trafalgar. | True |  | verified | [1](https://www.nationalgallery.org.uk/paintings/joseph-mallord-william-turner-the-fighting-temeraire) |
| art-fountain-false-name | T/F | 5 (hard) | Duchamp signed his 1917 readymade Fountain with a false name. | True |  | verified | [1](https://www.tate.org.uk/art/art-terms/r/readymade) |
| art-calder-1930 | T/F | 6 (hard) | Alexander Calder began making mobiles around 1930. | True |  | verified | [1](https://www.tate.org.uk/art/art-terms/k/kinetic-art) |
| art-pop-art-britain-1950s | T/F | 6 (hard) | Pop art first emerged in Britain in the mid-1950s. | True |  | verified | [1](https://www.tate.org.uk/art/art-terms/p/pop-art) |

### Games (39)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| games-pikachu-type | MC | 1 (easy) | What type of Pokémon is Pikachu? | Electric | Fire; Water; Grass | verified | [1](https://www.pokemon.com/uk/pokedex/pikachu) |
| games-uno-draw-two | MC | 1 (easy) | In UNO, which card makes the next player pick up two cards and miss their turn? | Draw Two | Skip; Reverse; Wild | verified | [1](https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf) |
| games-uno-wild-colour | MC | 2 (easy) | In UNO, which plain card lets you choose the colour that play continues in? | Wild | Skip; Reverse; Draw Two | verified | [1](https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf) |
| games-nintendo-kyoto | MC | 3 (medium) | In which Japanese city is Nintendo headquartered? | Kyoto | Tokyo; Osaka; Yokohama | verified; as of 2026-12-01 | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-jumpman | MC | 4 (medium) | In the original Donkey Kong arcade game, what was the hero who became Mario first called? | Jumpman | Plumberman; Hammerboy; Barrelman | verified | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-jumpman-job | MC | 4 (medium) | In the original Donkey Kong, what was the hero’s job? | Carpenter | Plumber; Builder; Firefighter | verified | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-donkey-kong-pauline | MC | 4 (medium) | In the original Donkey Kong, who does the hero race to rescue from the ape? | Pauline | Daisy; Peach; Rosalina | verified | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-game-boy-tetris | MC | 3 (medium) | Which puzzle game was introduced in Japan alongside the original Game Boy? | Tetris | Pac-Man; Dr. Mario; Puyo Puyo | verified | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-chess-knight-letter | MC | 4 (medium) | In English chess notation, which letter stands for the knight? | N | K; H; T | verified | [1](https://handbook.fide.com/chapter/E012023) |
| games-monopoly-three-doubles | MC | 3 (medium) | In classic Monopoly, what happens if you throw doubles three times in a row? | You go to Jail | You collect a bonus; You take a Chance card; You miss a turn | verified | [1](https://www.hasbro.com/common/instruct/monins.pdf) |
| games-pichu-evolves | MC | 3 (medium) | Which baby Pokémon evolves into Pikachu? | Pichu | Raichu; Plusle; Minun | verified | [1](https://www.pokemon.com/uk/pokedex/pikachu) |
| games-wca-scramble-white-top | MC | 6 (hard) | Under WCA rules, which colour face goes on top when a standard cube is scrambled? | White | Yellow; Red; Blue | verified; as of 2026-12-01 | [1](https://www.worldcubeassociation.org/regulations/) |
| games-wca-pyraminx-yellow-bottom | MC | 6 (hard) | Under WCA rules, which colour face goes on the bottom when a Pyraminx is scrambled? | Yellow | White; Green; Blue | verified; as of 2026-12-01 | [1](https://www.worldcubeassociation.org/regulations/) |
| games-wca-big-cube-format | MC | 5 (hard) | Which round format does the WCA use for the 6×6×6 and 7×7×7 cube events? | Mean of 3 | Average of 5; Best of 5; Best of 1 | verified; as of 2026-12-01 | [1](https://www.worldcubeassociation.org/regulations/) |
| games-wca-blindfolded-format | MC | 6 (hard) | Which round format does the WCA use for 3×3×3 Blindfolded? | Best of 5 | Average of 5; Mean of 3; Best of 2 | verified; as of 2026-12-01 | [1](https://www.worldcubeassociation.org/regulations/) |
| games-wca-standard-format | MC | 5 (hard) | Which round format does the WCA use for most speed-solving events, including the 3×3×3 cube? | Average of 5 | Mean of 3; Best of 3; Best of 1 | verified; as of 2026-12-01 | [1](https://www.worldcubeassociation.org/regulations/) |
| games-nintendo-europe-hq | MC | 6 (hard) | In which German city is Nintendo of Europe based? | Frankfurt | Munich; Berlin; Hamburg | verified; as of 2026-12-01 | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-iwata-successor | MC | 5 (hard) | Who succeeded Hiroshi Yamauchi as president of Nintendo in 2002? | Satoru Iwata | Shigeru Miyamoto; Gunpei Yokoi; Shuntaro Furukawa | verified | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-nintendo-america-city | MC | 5 (hard) | In which city did Nintendo of America first open? | New York | Seattle; Los Angeles; San Francisco | verified | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-donkey-kong-creator | MC | 5 (hard) | Which Nintendo artist created the arcade game Donkey Kong? | Shigeru Miyamoto | Gunpei Yokoi; Satoru Iwata; Toru Iwatani | verified | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-fide-dead-position | MC | 5 (hard) | Under FIDE rules, what is a position where neither player can possibly checkmate called? | A dead position | A stalemate; A zugzwang; A fortress | verified | [1](https://handbook.fide.com/chapter/E012023) |
| games-fide-illegal-move-minutes | MC | 6 (hard) | Under FIDE rules, how many extra minutes does the opponent get after a player’s first completed illegal move? | 2 | 1; 5; 10 | verified | [1](https://handbook.fide.com/chapter/E012023) |
| games-bga-komi | MC | 6 (hard) | Since late 2007, what komi has the British Go Association used under its adopted AGA rules? | 7½ points | 5½ points; 6 points; 6½ points | verified | [1](https://www.britgo.org/rules/compare.html) |
| games-monopoly-hotels | MC | 5 (hard) | How many hotels come with a classic Monopoly set? | 12 | 8; 16; 32 | verified | [1](https://www.hasbro.com/common/instruct/monins.pdf) |
| games-monopoly-jail-fine | MC | 5 (hard) | In the classic US rules, how many dollars must you pay to get out of Monopoly Jail? | 50 | 20; 25; 40 | verified | [1](https://www.hasbro.com/common/instruct/monins.pdf) |
| games-monopoly-parker-brothers | MC | 5 (hard) | To which company did Charles Darrow present Monopoly in 1934? | Parker Brothers | Milton Bradley; Waddingtons; Selchow & Righter | verified | [1](https://www.hasbro.com/common/instruct/monins.pdf) |
| games-uno-wild-draw-four-rule | MC | 5 (hard) | In Basic UNO, when may you play a Wild Draw Four? | When no card matches the pile’s colour | When no card matches the pile’s number; Only as your very last card; Only after a Draw Two | verified | [1](https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf) |
| games-uno-reverse-start | MC | 5 (hard) | In Basic UNO, if a Reverse card is turned up to start the discard pile, who plays first? | The dealer themselves | The player on the dealer’s left; The youngest player; The player on the dealer’s right | verified | [1](https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf) |
| games-uno-seven-o-zero | MC | 5 (hard) | In the Seven-O house rule for UNO, what happens every time a 0 is played? | Everyone passes their hand on | Everyone draws one card; Play reverses direction; The next player is skipped | verified | [1](https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf) |
| games-nintendo-tokyo | T/F | 3 (medium) | Nintendo’s headquarters are in Tokyo. | False |  | verified; as of 2026-12-01 | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-free-parking-money | T/F | 4 (medium) | Under the official Monopoly rules, landing on Free Parking wins you the money paid in taxes. | False |  | verified | [1](https://www.hasbro.com/common/instruct/monins.pdf) |
| games-fide-second-illegal-move | T/F | 6 (hard) | Under FIDE rules, a second completed illegal move by the same player normally loses the game. | True |  | verified | [1](https://handbook.fide.com/chapter/E012023) |
| games-fide-two-hands-castle | T/F | 5 (hard) | Under FIDE rules, you may use both hands to castle. | False |  | verified | [1](https://handbook.fide.com/chapter/E012023) |
| games-wca-clock-official | T/F | 5 (hard) | Clock is one of the World Cube Association’s official events. | True |  | verified; as of 2026-12-01 | [1](https://www.worldcubeassociation.org/regulations/) |
| games-famicom-europe-first | T/F | 5 (hard) | Nintendo’s Famicom console was launched in Europe before Japan. | False |  | verified | [1](https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html) |
| games-uno-wild-anytime | T/F | 5 (hard) | In Basic UNO, you may play a plain Wild card even if you hold another playable card. | True |  | verified | [1](https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf) |
| games-monopoly-rent-in-jail | T/F | 5 (hard) | Under the official Monopoly rules, you can still collect rent while you are in Jail. | True |  | verified | [1](https://www.hasbro.com/common/instruct/monins.pdf) |
| games-monopoly-sell-jail-card | T/F | 6 (hard) | Under the official Monopoly rules, a Get Out of Jail Free card may be sold to another player. | True |  | verified | [1](https://www.hasbro.com/common/instruct/monins.pdf) |
| games-monopoly-jail-salary | T/F | 6 (hard) | If you are sent to Jail in Monopoly, you still collect your salary for passing Go on the way. | False |  | verified | [1](https://www.hasbro.com/common/instruct/monins.pdf) |

### Animals (48)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| animals-robin-breast | MC | 1 (easy) | What colour is an adult robin’s breast? | Red | Blue; Yellow; Green | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/robin) |
| animals-kingfisher-colours | MC | 2 (easy) | Which two colours make a kingfisher easy to recognise? | Blue and orange | Black and white; Red and green; Yellow and grey | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/kingfisher) |
| animals-kingfisher-true-colour | MC | 4 (medium) | A kingfisher’s back looks bright blue, but what colour are its feathers really? | Dull brown | Bright green; Pure white; Deep red | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/kingfisher) |
| animals-kingfisher-third-eyelid | MC | 4 (medium) | What helps a kingfisher keep sight of a fish as it plunges into the water? | A see-through third eyelid | Extra-large pupils; Oily tears; Eyes on top of its head | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/kingfisher) |
| animals-cuckoo-eggs | MC | 3 (medium) | Where does a female cuckoo lay her eggs? | In other birds’ nests | In a tree hole; On bare ground; In a mud nest she builds | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/cuckoo) |
| animals-swift-level-flight | MC | 4 (medium) | According to the RSPB, which bird is the fastest in level flight? | The swift | The swallow; The house martin; The kestrel | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/swift) |
| animals-swift-winter | MC | 3 (medium) | Where do swifts that breed in the UK spend the winter? | Africa | South America; Southern Asia; Australia | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/swift) |
| animals-barn-owl-face | MC | 3 (medium) | What shape is a barn owl’s face? | Heart-shaped | Square; Diamond-shaped; Star-shaped | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/barn-owl) |
| animals-kiwi-nostrils | MC | 4 (medium) | Where on a kiwi are its nostrils, which no other bird has in that place? | Near the tip of its bill | At the base of its bill; On top of its head; Under its chin | verified | [1](https://nationalzoo.si.edu/animals/north-island-brown-kiwi) |
| animals-komodo-country | MC | 3 (medium) | Komodo dragons live wild on a few islands of which country? | Indonesia | Malaysia; The Philippines; Australia | verified | [1](https://nationalzoo.si.edu/animals/komodo-dragon) |
| animals-red-panda-food | MC | 3 (medium) | Like giant pandas, what do red pandas mainly eat? | Bamboo | Fish; Insects; Grass | verified | [1](https://nationalzoo.si.edu/animals/red-panda) |
| animals-sloth-bear-food | MC | 4 (medium) | What do sloth bears mainly eat? | Termites and ants | Fish and crabs; Grass and roots; Deer and boar | verified | [1](https://nationalzoo.si.edu/animals/sloth-bear) |
| animals-tamarin-country | MC | 3 (medium) | In which country do golden lion tamarins live in the wild? | Brazil | Peru; Colombia; Madagascar | verified | [1](https://nationalzoo.si.edu/animals/golden-lion-tamarin) |
| animals-cheetah-tear-marks | MC | 3 (medium) | What markings run from a cheetah’s eyes down to its mouth? | Black tear marks | White stripes; Brown rings; Orange spots | verified | [1](https://nationalzoo.si.edu/animals/cheetah) |
| animals-humpback-flukes | MC | 4 (medium) | Scientists tell individual humpback whales apart by the patterns on which part of the body? | The tail flukes | The teeth; The blowholes; The eyes | verified | [1](https://www.fisheries.noaa.gov/species/humpback-whale) |
| animals-beluga-nickname | MC | 4 (medium) | Which nickname do beluga whales earn for their range of vocal sounds? | Canary of the sea | Parrot of the sea; Nightingale of the sea; Lark of the sea | verified | [1](https://www.fisheries.noaa.gov/species/beluga-whale) |
| animals-leatherback-shell | MC | 4 (medium) | What makes the leatherback different from every other species of sea turtle? | It has no hard shell | It never lays eggs; It lives only in rivers; It has no flippers | verified | [1](https://www.fisheries.noaa.gov/species/leatherback-turtle) |
| animals-mole-rat-region | MC | 5 (hard) | In which part of the world do naked mole-rats live? | East Africa | Southern Africa; South America; Central Asia | verified | [1](https://nationalzoo.si.edu/animals/naked-mole-rat) |
| animals-mole-rat-water | MC | 5 (hard) | How do naked mole-rats get the water they need? | From the plants they eat | From underground streams; By licking dew; From rain pools | verified | [1](https://nationalzoo.si.edu/animals/naked-mole-rat) |
| animals-mole-rat-eusocial | MC | 5 (hard) | Naked mole-rats live in colonies where only one female breeds. What is this kind of society called? | Eusocial | Solitary; Nomadic; Territorial | verified | [1](https://nationalzoo.si.edu/animals/naked-mole-rat) |
| animals-komodo-meal-share | MC | 5 (hard) | Up to what percentage of its own body weight can an adult Komodo dragon eat in one meal? | 80% | 20%; 35%; 50% | verified | [1](https://nationalzoo.si.edu/animals/komodo-dragon) |
| animals-red-panda-family | MC | 6 (hard) | Red pandas are the only living members of which family? | Ailuridae | Ursidae; Procyonidae; Mustelidae | verified | [1](https://nationalzoo.si.edu/animals/red-panda) |
| animals-kiwi-ratites | MC | 5 (hard) | Kiwi are the smallest members of which group of flightless birds? | The ratites | The raptors; The waders; The corvids | verified | [1](https://nationalzoo.si.edu/animals/north-island-brown-kiwi) |
| animals-kiwi-egg-share | MC | 6 (hard) | A female brown kiwi’s egg weighs on average about what percentage of her body weight? | 15% | 25%; 30%; 40% | verified | [1](https://nationalzoo.si.edu/animals/north-island-brown-kiwi) |
| animals-kiwi-name | MC | 5 (hard) | Where does the kiwi’s name come from? | The male’s ringing call | The colour of its feathers; A fruit it eats; The shape of its bill | verified | [1](https://nationalzoo.si.edu/animals/north-island-brown-kiwi) |
| animals-sloth-bear-teeth | MC | 5 (hard) | Which teeth are adult sloth bears missing, helping them suck up termites? | Their top two front teeth | All their canines; Their back molars; Their bottom front teeth | verified | [1](https://nationalzoo.si.edu/animals/sloth-bear) |
| animals-sloth-bear-name | MC | 5 (hard) | Why is the sloth bear named after the sloth? | A scientist thought it was a sloth relative | It sleeps through most of the day; It hangs upside down from branches; It moves very slowly on the ground | verified | [1](https://nationalzoo.si.edu/animals/sloth-bear) |
| animals-sloth-bear-range | MC | 5 (hard) | The sloth bear is native to which part of the world? | South Asia | South America; East Africa; Northern Europe | verified | [1](https://nationalzoo.si.edu/animals/sloth-bear) |
| animals-clouded-leopard-voice | MC | 5 (hard) | Why is the clouded leopard neither a true big cat nor a true small cat? | It can neither roar nor purr | It cannot climb trees; It hunts only fish; It has no spots | verified | [1](https://nationalzoo.si.edu/animals/clouded-leopard) |
| animals-clouded-leopard-canines | MC | 5 (hard) | Which wild cat has the longest canine teeth in proportion to its skull? | The clouded leopard | The tiger; The jaguar; The snow leopard | verified | [1](https://nationalzoo.si.edu/animals/clouded-leopard) |
| animals-tamarin-low-point | MC | 5 (hard) | Golden lion tamarin numbers once fell to about how many individuals? | 200 | 20; 2,000; 5,000 | verified | [1](https://nationalzoo.si.edu/animals/golden-lion-tamarin) |
| animals-cuckoo-host | MC | 5 (hard) | According to the RSPB, the nests of which bird are particularly favoured by British cuckoos? | Meadow pipit | Blackbird; Wood pigeon; Magpie | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/cuckoo) |
| animals-swift-top-speed | MC | 6 (hard) | According to the RSPB, what is a swift’s top speed in level flight? | 69 mph | 31 mph; 42 mph; 55 mph | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/swift) |
| animals-megaptera-meaning | MC | 5 (hard) | What does Megaptera, the humpback whale’s scientific name, mean? | Big-winged | Big-mouthed; Humped back; Great singer | verified | [1](https://www.fisheries.noaa.gov/species/humpback-whale) |
| animals-leatherback-distribution | MC | 5 (hard) | Which reptile has the widest global distribution of any reptile? | The leatherback turtle | The saltwater crocodile; The green anaconda; The Komodo dragon | verified | [1](https://www.fisheries.noaa.gov/species/leatherback-turtle) |
| animals-narwhal-tusk | MC | 5 (hard) | What is a narwhal’s tusk? | A very long tooth | A horn of keratin; An extended nose bone; A hardened fin | verified | [1](https://www.fisheries.noaa.gov/species/narwhal) |
| animals-narwhal-tusk-side | MC | 6 (hard) | In a male narwhal, which tooth normally grows out to form the tusk? | The left upper tooth | The right upper tooth; A lower front tooth; A back molar | verified | [1](https://www.fisheries.noaa.gov/species/narwhal) |
| animals-sloth-green-fur | MC | 5 (hard) | What gives a sloth’s fur its greenish tint? | Algae growing in it | Moss growing in it; Green pigment in its hair; Leaf juice it rubs in | verified | [1](https://nationalzoo.si.edu/animals/two-toed-sloth) |
| animals-young-robin-red | T/F | 3 (medium) | Young robins have bright red breasts like their parents. | False |  | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/robin) |
| animals-robin-sexes-alike | T/F | 4 (medium) | Male and female robins look identical. | True |  | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/robin) |
| animals-beluga-dorsal-fin | T/F | 5 (hard) | Beluga whales have a tall dorsal fin. | False |  | verified | [1](https://www.fisheries.noaa.gov/species/beluga-whale) |
| animals-mole-rat-thirty-years | T/F | 5 (hard) | Naked mole-rats can live for as long as 30 years. | True |  | verified | [1](https://nationalzoo.si.edu/animals/naked-mole-rat) |
| animals-sloth-hair-direction | T/F | 6 (hard) | A sloth’s hair grows from its back towards its stomach, as in most mammals. | False |  | verified | [1](https://nationalzoo.si.edu/animals/two-toed-sloth) |
| animals-barn-owl-daylight | T/F | 5 (hard) | Barn owls sometimes hunt in daylight in autumn and winter. | True |  | verified | [1](https://www.rspb.org.uk/birds-and-wildlife/barn-owl) |
| animals-red-panda-raccoon | T/F | 6 (hard) | Red pandas were first classified as members of the raccoon family. | True |  | verified | [1](https://nationalzoo.si.edu/animals/red-panda) |
| animals-kiwi-australia | T/F | 5 (hard) | Kiwi are native to Australia as well as New Zealand. | False |  | verified | [1](https://nationalzoo.si.edu/animals/north-island-brown-kiwi) |
| animals-kiwi-female-heavier | T/F | 6 (hard) | Female brown kiwi are heavier than males. | True |  | verified | [1](https://nationalzoo.si.edu/animals/north-island-brown-kiwi) |
| animals-clouded-leopard-type | T/F | 5 (hard) | The clouded leopard is a kind of leopard. | False |  | verified | [1](https://nationalzoo.si.edu/animals/clouded-leopard) |

### Space (29)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| space-smallest-planet | MC | 2 (easy) | Which is the smallest planet in our Solar System? | Mercury | Mars; Venus; Earth | verified | [1](https://science.nasa.gov/mercury/facts/) |
| space-mars-red-colour | MC | 2 (easy) | Why does Mars look red? | Rusty iron minerals in its dust | Its surface is red-hot; It is covered in red plants; Its oceans are red | verified | [1](https://science.nasa.gov/mars/facts/) |
| space-fastest-planet | MC | 2 (easy) | Which planet travels around the Sun the fastest? | Mercury | Earth; Jupiter; Neptune | verified | [1](https://science.nasa.gov/mercury/facts/) |
| space-mars-name | MC | 2 (easy) | The planet Mars is named after the Roman god of what? | War | The sea; Love; The sky | verified | [1](https://science.nasa.gov/mars/facts/) |
| space-io-volcanoes | MC | 5 (hard) | Which moon is the most volcanically active world in the Solar System? | Io | Europa; Titan; Callisto | verified | [1](https://science.nasa.gov/jupiter/jupiter-moons/io/) |
| space-enceladus-e-ring | MC | 5 (hard) | The icy spray from which moon forms Saturn’s E ring? | Enceladus | Titan; Mimas; Rhea | verified | [1](https://science.nasa.gov/saturn/moons/enceladus/) |
| space-titan-atmosphere | MC | 5 (hard) | Which is the only moon in our Solar System known to have a thick atmosphere? | Titan | Io; Europa; Ganymede | verified | [1](https://science.nasa.gov/saturn/moons/titan/) |
| space-titan-lakes | MC | 5 (hard) | What fills the lakes and seas on Saturn’s moon Titan? | Liquid methane and ethane | Liquid water and salt; Molten rock and sulphur; Liquid nitrogen and argon | verified | [1](https://science.nasa.gov/saturn/moons/titan/) |
| space-phobos-deimos-names | MC | 6 (hard) | According to NASA, Mars’s moons Phobos and Deimos are named after what? | Horses that pulled the war god’s chariot | Two Roman emperors of the first century; Eagles that guarded Zeus’s throne; Two rivers of the Greek underworld | verified | [1](https://science.nasa.gov/mars/facts/) |
| space-phobos-falling | MC | 5 (hard) | Which moon is slowly moving closer to its planet and will crash or break apart in about 50 million years? | Phobos | Deimos; Triton; Io | verified | [1](https://science.nasa.gov/mars/facts/) |
| space-charon-relative-size | MC | 5 (hard) | Which moon is the largest known satellite relative to the body it orbits? | Charon | Earth’s Moon; Triton; Titan | verified | [1](https://science.nasa.gov/dwarf-planets/pluto/moons/charon/) |
| space-charon-discoverer | MC | 6 (hard) | Who discovered Pluto’s moon Charon in 1978? | James Christy | Clyde Tombaugh; Percival Lowell; Gerard Kuiper | verified | [1](https://science.nasa.gov/dwarf-planets/pluto/moons/charon/) |
| space-triton-discoverer | MC | 6 (hard) | Which British astronomer discovered Neptune’s moon Triton in 1846? | William Lassell | William Herschel; John Couch Adams; Edmond Halley | verified | [1](https://science.nasa.gov/neptune/moons/triton/) |
| space-neptune-naked-eye | MC | 5 (hard) | Which is the only planet in our Solar System that cannot be seen with the naked eye? | Neptune | Uranus; Mercury; Saturn | verified | [1](https://science.nasa.gov/neptune/neptune-facts/) |
| space-uranus-discoverer | MC | 5 (hard) | Which astronomer discovered Uranus in 1781? | William Herschel | Johann Bode; Galileo Galilei; Edmond Halley | verified | [1](https://science.nasa.gov/uranus/facts/) |
| space-georgium-sidus | MC | 5 (hard) | In whose honour did William Herschel try to name the planet now called Uranus? | King George III | King George II; King William IV; Queen Anne | verified | [1](https://science.nasa.gov/uranus/facts/) |
| space-uranus-moon-names | MC | 6 (hard) | Uranus’s moons are named after characters from the works of Shakespeare and which other poet? | Alexander Pope | John Milton; Geoffrey Chaucer; Lord Byron | verified | [1](https://science.nasa.gov/uranus/facts/) |
| space-pluto-named-by | MC | 5 (hard) | Who suggested the name Pluto for the newly discovered world in 1930? | Venetia Burney | Clyde Tombaugh; Percival Lowell; Vesto Slipher | verified | [1](https://science.nasa.gov/dwarf-planets/pluto/facts/) |
| space-mercury-crater-names | MC | 5 (hard) | Craters on Mercury are named after which kind of people? | Famous artists, musicians and authors | Famous scientists and engineers; Famous explorers and sailors; Roman gods and goddesses | verified | [1](https://science.nasa.gov/mercury/facts/) |
| space-caloris | MC | 6 (hard) | What is the name of Mercury’s huge impact basin, about 1,550 km across? | Caloris | Hellas; Tharsis; Rheasilvia | verified | [1](https://science.nasa.gov/mercury/facts/) |
| space-mars-sols | MC | 5 (hard) | What are days on Mars called? | Sols | Lunes; Rotas; Diurns | verified | [1](https://science.nasa.gov/mars/facts/) |
| space-mars-half-earth | T/F | 2 (easy) | Mars is about half the size of Earth. | True |  | verified | [1](https://science.nasa.gov/mars/facts/) |
| space-enceladus-reflective | T/F | 5 (hard) | Saturn’s moon Enceladus is the most reflective body in the Solar System. | True |  | verified | [1](https://science.nasa.gov/saturn/moons/enceladus/) |
| space-pluto-inside-neptune | T/F | 5 (hard) | Pluto is sometimes closer to the Sun than Neptune is. | True |  | verified | [1](https://science.nasa.gov/neptune/neptune-facts/) |
| space-mercury-densest | T/F | 6 (hard) | Mercury is the densest planet in the Solar System. | False |  | verified | [1](https://science.nasa.gov/mercury/facts/) |
| space-mercury-seasons | T/F | 5 (hard) | Mercury’s axis is tilted steeply, giving it strong seasons. | False |  | verified | [1](https://science.nasa.gov/mercury/facts/) |
| space-io-larger-than-moon | T/F | 6 (hard) | Jupiter’s moon Io is slightly larger than Earth’s Moon. | True |  | verified | [1](https://science.nasa.gov/jupiter/jupiter-moons/io/) |
| space-charon-hovers | T/F | 6 (hard) | Seen from Pluto’s surface, Charon neither rises nor sets. | True |  | verified | [1](https://science.nasa.gov/dwarf-planets/pluto/moons/charon/) |
| space-phobos-smaller | T/F | 5 (hard) | Phobos is the smaller of Mars’s two moons. | False |  | verified | [1](https://science.nasa.gov/mars/facts/) |

### Language (43)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| language-plural-tooth | MC | 1 (easy) | What is the plural of “tooth”? | Teeth | Tooths; Teeths; Toothes | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/tooth) |
| language-plural-sheep | MC | 2 (easy) | What is the plural of “sheep”? | Sheep | Sheeps; Sheepes; Sheepen | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/sheep) |
| language-past-eat | MC | 1 (easy) | What is the past tense of “eat”, as in “Yesterday I ___ an apple”? | Ate | Eated; Eaten; Eats | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/eat_1) |
| language-plural-woman | MC | 2 (easy) | What is the plural of “woman”? | Women | Womans; Womens; Womanes | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/woman) |
| language-superlative-bad | MC | 3 (medium) | What is the superlative form of “bad”? | Worst | Baddest; Worse; Most bad | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/bad_1) |
| language-past-bring | MC | 3 (medium) | What is the past tense of “bring”? | Brought | Bringed; Brang; Brung | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/bring_1) |
| language-participle-write | MC | 4 (medium) | Which word completes “She has ___ a letter”? | Written | Wrote; Writed; Writ | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/write) |
| language-past-catch | MC | 3 (medium) | What is the past tense of “catch”? | Caught | Catched; Cought; Catchen | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/catch_1) |
| language-participle-fly | MC | 4 (medium) | Which word completes “The birds have ___ south”? | Flown | Flew; Flied; Flyed | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/fly_1) |
| language-ski-origin | MC | 4 (medium) | From which language did English borrow the word “ski”? | Norwegian | Swedish; German; Finnish | verified | [1](https://www.merriam-webster.com/dictionary/ski) |
| language-piano-origin | MC | 3 (medium) | From which language does the word “piano” come? | Italian | French; German; Spanish | verified | [1](https://www.merriam-webster.com/dictionary/piano) |
| language-igloo-origin | MC | 3 (medium) | From which language does the word “igloo” come? | Inuit | Russian; Finnish; Norwegian | verified | [1](https://www.merriam-webster.com/dictionary/igloo) |
| language-safari-origin | MC | 4 (medium) | From which language did English borrow the word “safari”? | Swahili | Zulu; Hindi; Afrikaans | verified | [1](https://www.merriam-webster.com/dictionary/safari) |
| language-boomerang-origin | MC | 5 (hard) | The word “boomerang” comes from which kind of language? | An Aboriginal Australian language | A Māori language; A Hawaiian language; An Inuit language | verified | [1](https://www.merriam-webster.com/dictionary/boomerang) |
| language-tycoon-origin | MC | 5 (hard) | From which language did English borrow the word “tycoon”? | Japanese | Chinese; Korean; Hindi | verified | [1](https://www.merriam-webster.com/dictionary/tycoon) |
| language-slogan-origin | MC | 5 (hard) | The word “slogan” comes from a war cry in which language? | Scottish Gaelic | Old Norse; Middle Dutch; Cornish | verified | [1](https://www.merriam-webster.com/dictionary/slogan) |
| language-tattoo-origin | MC | 5 (hard) | The word “tattoo”, for a mark on the skin, comes from which language? | Tahitian | Japanese; Hindi; Arabic | verified | [1](https://www.merriam-webster.com/dictionary/tattoo) |
| language-taboo-origin | MC | 6 (hard) | From which language did English take the word “taboo”? | Tongan | Japanese; Hindi; Swahili | verified | [1](https://www.merriam-webster.com/dictionary/taboo) |
| language-hammock-origin | MC | 6 (hard) | The word “hammock” reached English through Spanish from the language of which people? | The Taíno | The Aztecs; The Incas; The Maya | verified | [1](https://www.merriam-webster.com/dictionary/hammock) |
| language-kiosk-origin | MC | 5 (hard) | From which language did English borrow the word “kiosk”? | Turkish | Arabic; Greek; Hindi | verified | [1](https://www.merriam-webster.com/dictionary/kiosk) |
| language-bungalow-meaning | MC | 6 (hard) | The Hindi source of “bungalow” literally means a house in the style of which region? | Bengal | Punjab; Kashmir; Gujarat | verified | [1](https://www.merriam-webster.com/dictionary/bungalow) |
| language-avatar-origin | MC | 5 (hard) | From which ancient language does the word “avatar” come? | Sanskrit | Greek; Latin; Hebrew | verified | [1](https://www.merriam-webster.com/dictionary/avatar) |
| language-algebra-origin | MC | 5 (hard) | The word “algebra” comes from a phrase in which language? | Arabic | Greek; Persian; Hebrew | verified | [1](https://www.merriam-webster.com/dictionary/algebra) |
| language-chocolate-origin | MC | 5 (hard) | The word “chocolate” reached English through Spanish from which language? | Nahuatl | Quechua; Taíno; Guaraní | verified | [1](https://www.merriam-webster.com/dictionary/chocolate) |
| language-cookie-origin | MC | 5 (hard) | From which language did English borrow the word “cookie”? | Dutch | German; Danish; Swedish | verified | [1](https://www.merriam-webster.com/dictionary/cookie) |
| language-karaoke-meaning | MC | 5 (hard) | The Japanese word “karaoke” joins kara, meaning “empty”, with a shortened form of which word? | Orchestra | Singer; Microphone; Song | verified | [1](https://www.merriam-webster.com/dictionary/karaoke) |
| language-bazaar-origin | MC | 5 (hard) | From which language did English borrow the word “bazaar”? | Persian | Arabic; Turkish; Hindi | verified | [1](https://www.merriam-webster.com/dictionary/bazaar) |
| language-mosquito-meaning | MC | 5 (hard) | What does the Spanish word “mosquito” literally mean? | Little fly | Little biter; Small needle; Night insect | verified | [1](https://www.merriam-webster.com/dictionary/mosquito) |
| language-tsunami-meaning | MC | 5 (hard) | What does the Japanese word “tsunami” literally mean? | Harbour wave | Great wave; Sea storm; Earth shake | verified | [1](https://www.merriam-webster.com/dictionary/tsunami) |
| language-ukulele-meaning | MC | 6 (hard) | What does the Hawaiian word “ukulele” literally mean? | Jumping flea | Dancing fingers; Little guitar; Singing wood | verified | [1](https://www.merriam-webster.com/dictionary/ukulele) |
| language-fjord-origin | MC | 5 (hard) | From which language did English borrow the word “fjord”? | Norwegian | Icelandic; Danish; Finnish | verified | [1](https://www.merriam-webster.com/dictionary/fjord) |
| language-plural-foot | T/F | 1 (easy) | The plural of “foot” is “feet”. | True |  | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/foot) |
| language-sauna-finnish | T/F | 4 (medium) | The word “sauna” comes from Finnish. | True |  | verified | [1](https://www.merriam-webster.com/dictionary/sauna) |
| language-plural-ox | T/F | 4 (medium) | The plural of “ox” is “oxen”. | True |  | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/ox) |
| language-past-think | T/F | 3 (medium) | The past tense of “think” is “thinked”. | False |  | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/think) |
| language-plural-knife | T/F | 3 (medium) | The plural of “knife” is “knifes”. | False |  | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/knife) |
| language-jungle-desert | T/F | 6 (hard) | The Sanskrit word behind “jungle” originally meant a desert region. | True |  | verified | [1](https://www.merriam-webster.com/dictionary/jungle) |
| language-yacht-hunting-ship | T/F | 6 (hard) | The Dutch source of “yacht” is short for a word meaning “hunting ship”. | True |  | verified | [1](https://www.merriam-webster.com/dictionary/yacht) |
| language-cargo-portuguese | T/F | 5 (hard) | “Cargo” comes from a Portuguese word meaning “ship”. | False |  | verified | [1](https://www.merriam-webster.com/dictionary/cargo) |
| language-zero-greek | T/F | 5 (hard) | The word “zero” comes ultimately from Greek. | False |  | verified | [1](https://www.merriam-webster.com/dictionary/zero) |
| language-mammoth-dutch | T/F | 6 (hard) | English borrowed the word “mammoth” from Dutch. | True |  | verified | [1](https://www.merriam-webster.com/dictionary/mammoth) |
| language-kayak-hawaiian | T/F | 5 (hard) | The word “kayak” comes from Hawaiian. | False |  | verified | [1](https://www.merriam-webster.com/dictionary/kayak) |
| language-tooth-zahn | T/F | 6 (hard) | The English word “tooth” is related to the German word “Zahn”. | True |  | verified | [1](https://www.oxfordlearnersdictionaries.com/definition/english/tooth) |

### Maths (41)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| maths-eight-plus-seven | MC | 1 (easy) | What is 8 + 7? | 15 | 14; 16; 25 | derived: 8 + 7 = 15 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-twenty-minus-six | MC | 1 (easy) | What is 20 − 6? | 14 | 16; 24; 26 | derived: 20 − 6 = 14 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-three-triangles-sides | MC | 2 (easy) | How many sides do three triangles have altogether? | 9 | 3; 6; 8 | derived: 3 × 3 = 9 | [1](https://openstax.org/books/contemporary-mathematics/pages/10-4-polygons-perimeter-and-circumference) |
| maths-double-twelve | MC | 1 (easy) | What is double 12? | 24 | 6; 22; 26 | derived: 12 × 2 = 24 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-five-fours | MC | 1 (easy) | What is 5 × 4? | 20 | 9; 15; 16 | derived: 5 × 4 = 20 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-half-eighteen | MC | 2 (easy) | What is half of 18? | 9 | 7; 12; 18 | derived: 18 ÷ 2 = 9 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers) |
| maths-three-four-five | MC | 1 (easy) | What is 3 + 4 + 5? | 12 | 13; 15; 20 | derived: 3 + 4 + 5 = 12 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-five-bikes-wheels | MC | 1 (easy) | A bike has 2 wheels. How many wheels do 5 bikes have? | 10 | 2; 7; 12 | derived: 5 × 2 = 10 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-hundred-minus-one | MC | 1 (easy) | What is 100 − 1? | 99 | 9; 89; 90 | derived: 100 − 1 = 99 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-ten-tens | MC | 2 (easy) | What is 10 × 10? | 100 | 20; 110; 1,000 | derived: 10 × 10 = 100 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-quarter-forty | MC | 2 (easy) | What is a quarter of 40? | 10 | 20; 25; 36 | derived: 40 ÷ 4 = 10 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers) |
| maths-thirty-plus-forty | MC | 2 (easy) | What is 30 + 40? | 70 | 10; 50; 75 | derived: 30 + 40 = 70 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-fifteen-percent-eighty | MC | 5 (hard) | What is 15% of 80? | 12 | 8; 15; 20 | derived: 0.15 × 80 = 12 | [1](https://openstax.org/books/contemporary-mathematics/pages/6-1-understanding-percent) |
| maths-pentagon-angles | MC | 5 (hard) | What do the interior angles of a pentagon add up to? | 540 degrees | 600 degrees; 720 degrees; 900 degrees | derived: (5 − 2) × 180 = 540 | [1](https://openstax.org/books/contemporary-mathematics/pages/10-4-polygons-perimeter-and-circumference) |
| maths-octagon-diagonals | MC | 6 (hard) | How many diagonals does an octagon have? | 20 | 6; 12; 16 | derived: 8 × (8 − 3) ÷ 2 = 20 | [1](https://openstax.org/books/contemporary-mathematics/pages/10-4-polygons-perimeter-and-circumference) |
| maths-lcm-six-eight | MC | 5 (hard) | What is the lowest common multiple of 6 and 8? | 24 | 12; 48; 96 | derived: multiples of 8: 8, 16, 24; 24 is the first that 6 also divides | [1](https://openstax.org/books/contemporary-mathematics/pages/3-1-prime-and-composite-numbers) |
| maths-hcf-36-48 | MC | 5 (hard) | What is the highest common factor of 36 and 48? | 12 | 4; 6; 8 | derived: 36 = 2² × 3², 48 = 2⁴ × 3, so the HCF is 2² × 3 = 12 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-1-prime-and-composite-numbers) |
| maths-two-to-eight | MC | 5 (hard) | What is 2 to the power of 8? | 256 | 264; 288; 384 | derived: 2⁸ = 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 = 256 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-8-exponents) |
| maths-root-225 | MC | 5 (hard) | What is the square root of 225? | 15 | 5; 14; 16 | derived: 15 × 15 = 225 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-5-irrational-numbers) |
| maths-point-two-times-point-three | MC | 6 (hard) | What is 0.2 × 0.3? | 0.06 | 0.5; 0.6; 6 | derived: 2 × 3 = 6 with two decimal places, so 0.06 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers) |
| maths-seven-eighths-percent | MC | 6 (hard) | What is seven eighths written as a percentage? | 87.5% | 78%; 85%; 90% | derived: 7 ÷ 8 = 0.875 = 87.5% | [1](https://openstax.org/books/contemporary-mathematics/pages/6-1-understanding-percent) |
| maths-half-price-original | MC | 5 (hard) | After a 50% reduction a shirt costs £25. What was the original price? | £50 | £12.50; £40; £75 | derived: £25 is half the original, so £25 × 2 = £50 | [1](https://openstax.org/books/contemporary-mathematics/pages/6-1-understanding-percent) |
| maths-mean-four-numbers | MC | 5 (hard) | What is the mean of 3, 7, 8 and 14? | 8 | 7; 16; 32 | derived: (3 + 7 + 8 + 14) ÷ 4 = 32 ÷ 4 = 8 | [1](https://openstax.org/books/contemporary-mathematics/pages/8-3-mean-median-and-mode) |
| maths-median-five-numbers | MC | 5 (hard) | What is the median of 2, 9, 4, 11 and 6? | 6 | 2; 4; 6.4 | derived: in order 2, 4, 6, 9, 11; the middle value is 6 (the mean would be 6.4) | [1](https://openstax.org/books/contemporary-mathematics/pages/8-3-mean-median-and-mode) |
| maths-minutes-in-day | MC | 5 (hard) | How many minutes are there in one day of 24 hours? | 1,440 | 240; 600; 1,200 | derived: 24 × 60 = 1,440 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-fraction-sum | MC | 5 (hard) | What is three quarters plus one eighth? | Seven eighths | Four twelfths; Four eighths; Five eighths | derived: 3/4 + 1/8 = 6/8 + 1/8 = 7/8 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers) |
| maths-negative-sum | MC | 5 (hard) | What is −8 + 3? | −5 | −11; 5; 11 | derived: −8 + 3 = −5 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-triangle-area | MC | 5 (hard) | What is the area of a triangle with a base of 10 cm and a height of 6 cm? | 30 cm² | 16 cm²; 60 cm²; 600 cm² | derived: ½ × 10 × 6 = 30 | [1](https://openstax.org/books/contemporary-mathematics/pages/10-6-area) |
| maths-circumference | MC | 6 (hard) | Using π = 3.14, what is the circumference of a circle with a diameter of 10 cm? | 31.4 cm | 3.14 cm; 15.7 cm; 20 cm | derived: 3.14 × 10 = 31.4 | [1](https://openstax.org/books/contemporary-mathematics/pages/10-4-polygons-perimeter-and-circumference) |
| maths-prism-edges | MC | 5 (hard) | How many edges does a triangular prism have? | 9 | 5; 14; 20 | derived: two triangles give 3 + 3 edges, plus 3 edges joining them: 9 | [1](https://openstax.org/books/contemporary-mathematics/pages/10-7-volume-and-surface-area) |
| maths-twelve-point-five-percent | MC | 6 (hard) | What is 12.5% of 64? | 8 | 16; 18; 32 | derived: 64 ÷ 8 = 8, since 12.5% is one eighth | [1](https://openstax.org/books/contemporary-mathematics/pages/6-1-understanding-percent) |
| maths-which-prime | MC | 5 (hard) | Which of these numbers is prime? | 53 | 9; 51; 57 | derived: 9 = 3 × 3, 51 = 3 × 17 and 57 = 3 × 19; 53 has no factor between 2 and 7 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-1-prime-and-composite-numbers) |
| maths-million-divided | MC | 6 (hard) | What is 1,000,000 divided by 250? | 4,000 | 250; 400; 2,500 | derived: 1,000,000 ÷ 250 = 4,000, because 250 × 4 = 1,000 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-double-eight | T/F | 1 (easy) | Double 8 is 16. | True |  | derived: 8 × 2 = 16 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers) |
| maths-hexagon-angle | T/F | 5 (hard) | Each interior angle of a regular hexagon is 120 degrees. | True |  | derived: (6 − 2) × 180 ÷ 6 = 120 | [1](https://openstax.org/books/contemporary-mathematics/pages/10-4-polygons-perimeter-and-circumference) |
| maths-point-one-squared | T/F | 5 (hard) | 0.1 × 0.1 = 0.01. | True |  | derived: 1 × 1 = 1 with two decimal places, so 0.01 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers) |
| maths-lcm-four-ten | T/F | 5 (hard) | The lowest common multiple of 4 and 10 is 40. | False |  | derived: multiples of 10: 10, 20; 4 divides 20, so the LCM is 20 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-1-prime-and-composite-numbers) |
| maths-square-pyramid-faces | T/F | 5 (hard) | A square-based pyramid has five faces. | True |  | derived: one square base + four triangles = 5 | [1](https://openstax.org/books/contemporary-mathematics/pages/10-7-volume-and-surface-area) |
| maths-three-fifths | T/F | 5 (hard) | Three fifths is greater than 0.65. | False |  | derived: 3 ÷ 5 = 0.6, which is less than 0.65 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers) |
| maths-first-five-odds | T/F | 6 (hard) | The first five odd numbers add up to 25. | True |  | derived: 1 + 3 + 5 + 7 + 9 = 25 | [1](https://openstax.org/books/contemporary-mathematics/pages/3-10-arithmetic-sequences) |
| maths-two-obtuse | T/F | 6 (hard) | A triangle can have two obtuse angles. | False |  | derived: two angles over 90° already exceed 180°, the total for any triangle | [1](https://openstax.org/books/contemporary-mathematics/pages/10-3-triangles) |

### Football (11)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| football-keeper-throws-in | MC | 6 (hard) | Under the Laws of the Game, if a goalkeeper throws the ball directly into the opponents’ goal, what is awarded? | A goal kick | A goal; A corner kick; A dropped ball | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/determining-the-outcome-of-a-match/) |
| football-goal-kick-own-goal | MC | 6 (hard) | Under the Laws of the Game, if a goal kick goes directly into the kicker’s own goal, what is awarded? | A corner kick to the opponents | A goal to the opponents; A retaken goal kick; An indirect free kick | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/the-goal-kick/) |
| football-referee-touch-restart | MC | 6 (hard) | Under the Laws of the Game, how is play restarted if the ball touches the referee and the team in possession changes? | A dropped ball | A throw-in; An indirect free kick; A goal kick | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/the-start-and-restart-of-play/) |
| football-penalty-second-touch | MC | 6 (hard) | At a penalty kick, the kicker plays the ball again before anyone else touches it. What does the referee award? | An indirect free kick to the defenders | A retake of the penalty by the same kicker; A goal kick to the defending team; A dropped ball for the goalkeeper | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/the-penalty-kick/) |
| football-indirect-signal | MC | 5 (hard) | How does a football referee signal that a free kick is indirect? | By raising an arm above the head | By pointing to the penalty mark; By blowing the whistle twice; By crossing both arms | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/the-referee/) |
| football-keeper-eight-seconds | MC | 6 (hard) | Under the Laws as published in 2026, what is awarded if a goalkeeper holds the ball in their hands for more than eight seconds? | A corner kick | A penalty kick; A throw-in; A drop ball to the keeper | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/fouls-and-misconduct/) |
| football-throw-in-countdown | MC | 6 (hard) | Under the Laws as published in 2026, what happens if a throw-in is not taken within the referee’s five-second countdown? | The throw-in goes to the other team | The thrower is cautioned; A free kick is awarded; Play restarts with a dropped ball | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/the-throw-in/) |
| football-throw-in-own-goal | MC | 5 (hard) | Under the Laws of the Game, if a throw-in goes directly into the thrower’s own goal, what is awarded? | A corner kick to the opponents | A goal to the opponents; A retaken throw-in; A goal kick | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/the-throw-in/) |
| football-penalty-backheel | T/F | 6 (hard) | Under the Laws of the Game, a penalty may be backheeled as long as the ball moves forward. | True |  | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/the-penalty-kick/) |
| football-dropped-ball-goal | T/F | 6 (hard) | Under the Laws of the Game, a goal stands if a dropped ball goes straight into the net without touching two players. | False |  | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/the-start-and-restart-of-play/) |
| football-throw-in-feet | T/F | 5 (hard) | At a correct throw-in, the thrower may have one foot fully inside the field of play. | False |  | verified; as of 2026-12-01 | [1](https://www.theifab.com/laws/latest/the-throw-in/) |

### Nba (3)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| nba-pacers-indiana | T/F | 1 (easy) | Indiana’s NBA team is called the Pacers. | True |  | verified; as of 2026-12-01 | [1](https://www.nba.com/teams) |
| nba-cleveland-browns | T/F | 2 (easy) | Cleveland’s NBA team is called the Browns. | False |  | verified; as of 2026-12-01 | [1](https://www.nba.com/teams) [2](https://www.nfl.com/teams/) |
| nba-raptors-central | T/F | 5 (hard) | In the 2026–27 season, the Toronto Raptors play in the NBA’s Central Division. | False |  | verified; as of 2026-12-01 | [1](https://www.nba.com/teams) |

### Nfl (4)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| nfl-patriots-region | MC | 2 (easy) | Which region’s NFL team is called the Patriots? | New England | New York; Philadelphia; Washington | verified; as of 2026-12-01 | [1](https://www.nfl.com/teams/) |
| nfl-bears-animal | MC | 1 (easy) | Which animal gives Chicago’s NFL team its name? | Bear | Lion; Eagle; Wolf | verified; as of 2026-12-01 | [1](https://www.nfl.com/teams/) |
| nfl-broncos-city | MC | 2 (easy) | Which city’s NFL team is called the Broncos? | Denver | Dallas; Houston; Phoenix | verified; as of 2026-12-01 | [1](https://www.nfl.com/teams/) |
| nfl-bears-bulls-same-sport | T/F | 2 (easy) | The Chicago Bears and the Chicago Bulls play the same sport. | False |  | verified; as of 2026-12-01 | [1](https://www.nfl.com/teams/) [2](https://www.nba.com/teams) |

### Nhl (10)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| nhl-canadiens-city | MC | 2 (easy) | Which city’s NHL team is called the Canadiens? | Montréal | Toronto; Ottawa; Quebec City | verified; as of 2026-12-01 | [1](https://www.nhl.com/info/teams) |
| nhl-senators-city | MC | 2 (easy) | Which city’s NHL team is called the Senators? | Ottawa | Toronto; Winnipeg; Calgary | verified; as of 2026-12-01 | [1](https://www.nhl.com/info/teams) |
| nhl-lightning-home | MC | 2 (easy) | Which Florida area is home to the NHL team called the Lightning? | Tampa Bay | Miami; Orlando; Jacksonville | verified; as of 2026-12-01 | [1](https://www.nhl.com/info/teams) |
| nhl-new-york-rangers | MC | 2 (easy) | Which of these teams plays in the NHL? | New York Rangers | New York Yankees; New York Knicks; New York Giants | verified; as of 2026-12-01 | [1](https://www.nhl.com/info/teams) |
| nhl-kraken-city | MC | 2 (easy) | Which city’s NHL team is called the Kraken? | Seattle | Portland; Vancouver; San Jose | verified; as of 2026-12-01 | [1](https://www.nhl.com/info/teams) |
| nhl-stars-city | MC | 2 (easy) | Which Texas city’s NHL team is called the Stars? | Dallas | Houston; Austin; San Antonio | verified; as of 2026-12-01 | [1](https://www.nhl.com/info/teams) |
| nhl-crease-colour | MC | 2 (easy) | What colour is the goal crease painted in the NHL? | Light blue | Dark red; Pale green; Bright yellow | verified | [1](https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf) |
| nhl-utah-mammoth | T/F | 2 (easy) | The NHL’s team in Utah is called the Mammoth. | True |  | verified; as of 2026-12-01 | [1](https://www.nhl.com/info/teams) |
| nhl-golden-knights | T/F | 1 (easy) | The Vegas Golden Knights are an NHL team. | True |  | verified; as of 2026-12-01 | [1](https://www.nhl.com/info/teams) |
| nhl-winnipeg-jets-nfl | T/F | 2 (easy) | The Winnipeg Jets are an NFL team. | False |  | verified; as of 2026-12-01 | [1](https://www.nhl.com/info/teams) [2](https://www.nfl.com/teams/) |

### F1 (6)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| f1-hamilton-2026-team | MC | 2 (easy) | Which team did Lewis Hamilton drive for in the 2026 Formula 1 season? | Ferrari | Mercedes; McLaren; Williams | verified | [1](https://www.formula1.com/en/drivers) |
| f1-norris-2026-team | MC | 1 (easy) | Which team did Lando Norris drive for in the 2026 Formula 1 season? | McLaren | Ferrari; Williams; Alpine | verified | [1](https://www.formula1.com/en/drivers) |
| f1-alonso-2026-team | MC | 2 (easy) | Which team did Fernando Alonso drive for in the 2026 Formula 1 season? | Aston Martin | Alpine; Ferrari; Haas | verified | [1](https://www.formula1.com/en/drivers) |
| f1-sainz-2026-team | MC | 2 (easy) | Which team did Carlos Sainz drive for in the 2026 Formula 1 season? | Williams | Ferrari; McLaren; Red Bull Racing | verified | [1](https://www.formula1.com/en/drivers) |
| f1-piastri-2026-mclaren | T/F | 2 (easy) | Oscar Piastri drove for McLaren in the 2026 Formula 1 season. | True |  | verified | [1](https://www.formula1.com/en/drivers) |
| f1-antonelli-2026-ferrari | T/F | 2 (easy) | Kimi Antonelli drove for Ferrari in the 2026 Formula 1 season. | False |  | verified | [1](https://www.formula1.com/en/drivers) |

### Olympics (5)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| olympics-hammer-object | MC | 2 (easy) | In the Olympic hammer throw, what do athletes actually throw? | A metal ball on a wire | A real hammer; A wooden club; A stone disc | verified | [1](https://worldathletics.org/disciplines/throws/hammer-throw) |
| olympics-heptathlon-1984 | T/F | 5 (hard) | The heptathlon made its Olympic debut at the 1984 Los Angeles Games. | True |  | verified | [1](https://worldathletics.org/disciplines/combined-events/heptathlon) |
| olympics-heptathlon-pole-vault | T/F | 6 (hard) | The pole vault is one of the seven events of the heptathlon. | False |  | verified | [1](https://worldathletics.org/disciplines/combined-events/heptathlon) |
| olympics-steeplechase-barriers | T/F | 5 (hard) | Steeplechase barriers are built to fall over when a runner hits them. | False |  | verified | [1](https://worldathletics.org/disciplines/middlelong/3000-metres-steeplechase) |
| olympics-womens-hammer-2000 | T/F | 6 (hard) | The first women’s Olympic hammer throw took place at the Sydney 2000 Games. | True |  | verified | [1](https://worldathletics.org/disciplines/throws/hammer-throw) |

### Disney (4)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| disney-bambi-author | MC | 6 (hard) | Disney’s Bambi (1942) was based on a book by which author? | Felix Salten | Kenneth Grahame; Jack London; Ernest Thompson Seton | verified | [1](https://d23.com/a-to-z/bambi-film/) |
| disney-flower-adult-voice | MC | 6 (hard) | Which actor voiced Flower the skunk as an adult in Bambi? | Sterling Holloway | Clarence Nash; Pinto Colvig; Cliff Edwards | verified | [1](https://d23.com/a-to-z/flower/) |
| disney-dumbo-director | MC | 6 (hard) | Who directed Disney’s Dumbo (1941)? | Ben Sharpsteen | David Hand; Wilfred Jackson; Hamilton Luske | verified | [1](https://d23.com/a-to-z/dumbo-film/) |
| disney-bambi-london-premiere | T/F | 6 (hard) | Disney’s Bambi had its world premiere in London. | True |  | verified | [1](https://d23.com/a-to-z/bambi-film/) |

### Superheroes (8)

| id | Format | Grade | Question | Answer | Wrong answers | Status | Source |
|---|---|---|---|---|---|---|---|
| heroes-daredevil-father | MC | 5 (hard) | In Marvel comics, what was the sport of Daredevil’s father, “Battlin’ Jack” Murdock? | Boxing | Wrestling; Baseball; Ice hockey | verified | [1](https://www.marvel.com/characters/daredevil-matthew-murdock/in-comics) |
| heroes-human-torch-builder | MC | 6 (hard) | In Marvel comics, which scientist built the original android Human Torch at the end of the 1930s? | Phineas Horton | Hank Pym; Reed Richards; Howard Stark | verified | [1](https://www.marvel.com/characters/vision/in-comics) |
| heroes-strange-tibet | MC | 5 (hard) | In Marvel comics, in which region did Stephen Strange find the Ancient One? | Tibet | Egypt; Peru; Mongolia | verified | [1](https://www.marvel.com/characters/doctor-strange-stephen-strange/in-comics) |
| heroes-vision-density | MC | 5 (hard) | In Marvel comics, which property of his own body can the Vision control? | His density | His age; His temperature; His shadow | verified | [1](https://www.marvel.com/characters/vision/in-comics) |
| heroes-daredevil-radioactive | T/F | 5 (hard) | In Marvel comics, Matt Murdock was blinded by radioactive material that spilled from a truck. | True |  | verified | [1](https://www.marvel.com/characters/daredevil-matthew-murdock/in-comics) |
| heroes-strange-plane-crash | T/F | 5 (hard) | In Marvel comics, Doctor Strange’s hands were damaged in a plane crash. | False |  | verified | [1](https://www.marvel.com/characters/doctor-strange-stephen-strange/in-comics) |
| heroes-daredevil-gotham | T/F | 5 (hard) | Daredevil protects Gotham City. | False |  | verified | [1](https://www.marvel.com/characters/daredevil-matthew-murdock/in-comics) |
| heroes-daredevil-nickname | T/F | 6 (hard) | Young Matt Murdock was nicknamed “Daredevil” by bullies because he would not fight back. | True |  | verified | [1](https://www.marvel.com/characters/daredevil-matthew-murdock/in-comics) |

