# Factual depth, batch 4 — 1 December 2026

## Scope and result

This batch deepens the shared-trivia **estimate** and **ordering** cells for the seven topics batch 1 did not reach. **All seven are finished: World News, Christmas, Entertainment, Music, Books, Technology and Art now deal at least ten questions in every estimate and ordering band** (easy = grades 1–2, medium = 3–4, hard = 5–6) through the real selector `makeQuestions(topic, Infinity, new Set(), format, topic === 'christmas', 'standard', band)`.

It adds **206 source-reviewed records** (100 estimates, 106 orders) in `verified-depth-4-2026-12-01.js` (`reviewedDepthFour`, ids prefixed `depth4-`), wired into `questions.js` through the same `reviewedFormats` loop as the other reviewed packs, so they use the normal draw, history and citation paths (`verifiedSourceFor`).

Records per category: Books 30, Art 30, Technology 30, Music 25 (its easy estimate cell already held ten), Entertainment 30, World News 30, Christmas 31.

No existing record, scoring engine, `public/content-date.js` (`factsCheckedOn`), `public/content-updates.js`, `docs/CONTENT_INVENTORY_2026-11-30.json`, README or CLAUDE.md was changed. This is a bounded addition, not a whole-bank re-check, so the lobby fact-check date does not move.

## Cell counts before and after

Counts from the real selector; “before” is `claude/marvel-race-continuation-ejnw29` at `6201501`.

| Topic | est. easy | est. medium | est. hard | order easy | order medium | order hard |
| --- | --- | --- | --- | --- | --- | --- |
| World News | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** |
| Christmas | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **11** | 5 → **10** |
| Entertainment | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** |
| Music | 10 | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** |
| Books | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** |
| Technology | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** |
| Art | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** |

Ordinary Mixed Bag supply (Christmas excluded) rises from 415 to **500 estimates** and from 409 to **499 orders**. `node scripts/content-inventory.mjs` reports no thin trivia combination and no authored-grade errors.

## Method

- **Sources opened.** Every fact was read on the cited page, fetched directly on 1 December 2026; nothing rests on memory alone. Official or primary pages used: the Nobel Prize list and its public API (Literature laureates 1901–2026), BookTrust’s Children’s Laureate page, Tate (Turner Prize winners, Tate history, Marilyn Diptych), the National Gallery (Sunflowers, The Fighting Temeraire, The Arnolfini Portrait, The Ambassadors, gallery history), the Art Institute of Chicago’s collection pages and API (dates and dimensions), the Ashmolean’s history page, the Rijksmuseum, the US National Park Service (Mount Rushmore), the RFC Editor (RFC 9110, RFC 4291, RFC 7042, RFC 791), the IANA service-name and port registry, Apple Newsroom (iPhone, 2007), Poets.org (“A Visit from St. Nicholas”), the European Union’s country list, the Bank of England’s Bank Rate history and its 5 June 2024 banknote notice, the WHO statement of 5 May 2023, and GOV.UK’s past prime ministers and past chancellors.
- **Wikipedia.** Many official sites refused automated connections or render their content only with JavaScript (see below), so **162 of the 206 records cite Wikipedia articles only**, opened directly for each fact (publication and release dates, broadcast dates, tenure dates, chart and award tables). Where an official page was readable it is cited alongside or instead. Reviewers who want a stricter provenance bar should treat the Wikipedia-only rows as the first candidates for an official-source re-check.
- **Derived answers.** Six answers are simple arithmetic or counting from a cited figure and carry `answerMethod: 'derived'` with the working: the Art Institute canvas areas, the mandolin’s string count, flat-key counts, the number of UK prime ministers in 2022, the days from Elizabeth II’s death to her funeral and the count of 2022 Bank Rate rises.
- **Time-sensitive facts.** Every World News prompt names its year, or its scope does when the year is the answer. The two membership counts that could change (EU member countries after 2020; Commonwealth members after 2022) carry `mayChange: true, asOf: '2026-12-01'`. No prompt uses “current”, “latest”, “most” or record wording; `test/time-sensitive-recheck.test.js` passes. Two facts noticed while researching were deliberately avoided: the source pages show Keir Starmer’s and Rachel Reeves’s terms ending on 20 July 2026, so no question implies who holds those posts now.
- **Estimates** state their unit, rounding and scope, with a min/max that contains the answer. **Orders** have four distinct items on one stated measure, with the direction given in the prompt and no ties.
- **Duplicates.** Before adding a fact, every live trivia row (all topics and formats, dumped through the selectors) plus the So Close, More or Less and Rare Find banks was searched by keyword and compared by `questionHistoryId`. Facts already asked in another format were dropped (see below). Three prompt-wording clashes caught by the tests were reworded (a Roald Dahl publication order, a children’s-book publication order and a painters-by-birth order shared exact wording with existing rows; two internal pairs, the Children’s Laureate and Bond film orders, were also reworded).

## Tests

`test/depth-cells-4.test.js` checks, through the real selectors, that:

- the pack covers exactly the seven finished topics, with only estimate and ordering records;
- all 42 estimate/order cells in those topics deal at least ten in-band questions;
- every record has a unique `depth4-` id and prompt identity, https sources, evidence, scope, a grade inside its band, review dates of 2026-12-01, an `asOf` date when it may change and a derivation when derived; estimates sit strictly inside their range; orders have four distinct items; `questionLevelAudit()` is clean;
- no prompt shares its wording with another question in any bank (twelve shuffled draws per cell and in Mixed Bag always deal the authored answer);
- each record is reachable with its authored answer, grade, unit and source;
- World News records name the year they describe.

Results on 1 December 2026: `node --test test/depth-cells-4.test.js test/time-sensitive-recheck.test.js` 12/12 pass; full `npm test` 1131/1131 pass. No existing test fixture needed changing.

## Left out, and why

- **Already asked elsewhere (dropped or replaced):** the height of Michelangelo’s David (So Close asks it in centimetres), the Angel of the North’s wingspan and Christ the Redeemer’s height as estimates (existing General estimates), Shakespeare’s baptism year, the number of plays in the First Folio, Alice’s chapter count, limerick and haiku line counts, Jane Austen’s six completed novels, violin strings, stave lines, the harp’s 47 strings and Beethoven’s nine symphonies (existing choice or true/false rows), the first SMS year and the Web proposal year (So Close), and the years of A Christmas Carol, the first Christmas card, Silent Night’s first performance and Norway’s first Trafalgar Square tree, the Advent calendar’s 24 doors and the five gold rings (existing Christmas rows that state or ask them).
- **Ambiguous or not cleanly sourced:** Liz Truss’s days in office (49 or 50 depending on counting), Reform UK’s 2024 seat total (not stated on the page read), the year “All I Want for Christmas Is You” first reached UK number one, Coca-Cola’s “Holidays Are Coming” advert (no readable page), the first Academy Awards ceremony (too close to the existing “96th ceremony” estimate), Turing’s 1936/1937 paper date, the World Wide Web’s public-domain release (CERN page 404), the UK mobile number length, Holbein’s birth year (uncertain), Gone with the Wind’s Oscar count (8 plus honorary awards), a clarinet range question (transposing instrument), a brass-pitch order and a Windows XP/iPod order (release and unveiling dates two days apart).
- **Pages that could not be read:** the Booker Prizes site, Poetry Foundation, the Brontë Society, Jane Austen’s House, royal.uk biography pages, Britannica, BAFTA, Oscars.org and Eurovision.tv (all HTTP 403); the British Library (cyber-attack recovery notice only); MoMA (403); the Met (429); the Prado (403); Gateshead Council’s Angel page (403); the British Museum (403); Project Gutenberg (503); the Roald Dahl, Julia Donaldson, Agatha Christie and Paddington sites and the Van Gogh Museum collection pages (content rendered by JavaScript only); and the Children’s Laureate site (no response). Facts that depended only on them were sourced elsewhere or left out.

## Every record

### Books (30)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth4-books-gruffalo-year` | estimate / easy (2) | 1999 year | [1](https://en.wikipedia.org/wiki/The_Gruffalo) |
| `depth4-books-philosophers-stone-year` | estimate / easy (2) | 1997 year | [1](https://en.wikipedia.org/wiki/Harry_Potter_and_the_Philosopher%27s_Stone) |
| `depth4-books-oz-companions` | estimate / easy (2) | 3 companions | [1](https://en.wikipedia.org/wiki/The_Wonderful_Wizard_of_Oz) |
| `depth4-books-quidditch-team` | estimate / easy (2) | 7 players | [1](https://en.wikipedia.org/wiki/Quidditch_(Harry_Potter)) |
| `depth4-books-matilda-year` | estimate / easy (2) | 1988 year | [1](https://en.wikipedia.org/wiki/Matilda_(novel)) [2](https://en.wikipedia.org/wiki/Roald_Dahl_bibliography) |
| `depth4-books-paddington-year` | estimate / medium (4) | 1958 year | [1](https://en.wikipedia.org/wiki/A_Bear_Called_Paddington) |
| `depth4-books-shakespeare-death-year` | estimate / medium (3) | 1616 year | [1](https://en.wikipedia.org/wiki/William_Shakespeare) |
| `depth4-books-holmes-novels` | estimate / medium (3) | 4 novels | [1](https://en.wikipedia.org/wiki/Canon_of_Sherlock_Holmes) |
| `depth4-books-nobel-literature-first` | estimate / medium (4) | 1901 year | [1](https://www.nobelprize.org/prizes/lists/all-nobel-prizes-in-literature/) [2](https://api.nobelprize.org/2.1/nobelPrizes?nobelPrizeCategory=lit&limit=200) |
| `depth4-books-first-childrens-laureate` | estimate / medium (4) | 1999 year | [1](https://en.wikipedia.org/wiki/Waterstones_Children%27s_Laureate) [2](https://www.booktrust.org.uk/what-we-do/childrens-laureate/) |
| `depth4-books-johnson-dictionary-year` | estimate / hard (6) | 1755 year | [1](https://en.wikipedia.org/wiki/A_Dictionary_of_the_English_Language) |
| `depth4-books-canterbury-tales-count` | estimate / hard (6) | 24 stories | [1](https://en.wikipedia.org/wiki/The_Canterbury_Tales) |
| `depth4-books-holmes-short-stories` | estimate / hard (6) | 56 short stories | [1](https://en.wikipedia.org/wiki/Canon_of_Sherlock_Holmes) |
| `depth4-books-booker-first-year` | estimate / hard (5) | 1969 year | [1](https://en.wikipedia.org/wiki/Booker_Prize) |
| `depth4-books-dickens-birth-year` | estimate / hard (5) | 1812 year | [1](https://en.wikipedia.org/wiki/Charles_Dickens) |
| `depth4-books-donaldson-books` | order / easy (2) | The Gruffalo → Room on the Broom → Stick Man → Superworm | [1](https://en.wikipedia.org/wiki/Julia_Donaldson) |
| `depth4-books-caterpillar-fruit` | order / easy (1) | Apples → Pears → Strawberries → Oranges | [1](https://en.wikipedia.org/wiki/The_Very_Hungry_Caterpillar) |
| `depth4-books-oz-meetings` | order / easy (2) | The Scarecrow → The Tin Woodman → The Cowardly Lion → The Wizard | [1](https://en.wikipedia.org/wiki/The_Wonderful_Wizard_of_Oz) |
| `depth4-books-wonka-tour` | order / easy (2) | Augustus Gloop → Violet Beauregarde → Veruca Salt → Mike Teavee | [1](https://en.wikipedia.org/wiki/Charlie_and_the_Chocolate_Factory) |
| `depth4-books-childrens-favourites` | order / easy (2) | A Bear Called Paddington → The Very Hungry Caterpillar → Harry Potter and the Philosopher’s Stone → The Gruffalo | [1](https://en.wikipedia.org/wiki/A_Bear_Called_Paddington) [2](https://en.wikipedia.org/wiki/The_Very_Hungry_Caterpillar) [3](https://en.wikipedia.org/wiki/Harry_Potter_and_the_Philosopher%27s_Stone) [4](https://en.wikipedia.org/wiki/The_Gruffalo) |
| `depth4-books-alice-story` | order / medium (3) | Alice swims in a pool of her own tears → Alice meets a Caterpillar on a mushroom → Alice joins the Hatter’s tea party → Alice plays croquet with the Queen of Hearts | [1](https://en.wikipedia.org/wiki/Alice%27s_Adventures_in_Wonderland) |
| `depth4-books-childrens-laureates` | order / medium (4) | Quentin Blake → Michael Morpurgo → Julia Donaldson → Cressida Cowell | [1](https://en.wikipedia.org/wiki/Waterstones_Children%27s_Laureate) [2](https://www.booktrust.org.uk/what-we-do/childrens-laureate/) |
| `depth4-books-holmes-novels-order` | order / medium (4) | A Study in Scarlet → The Sign of the Four → The Hound of the Baskervilles → The Valley of Fear | [1](https://en.wikipedia.org/wiki/Canon_of_Sherlock_Holmes) |
| `depth4-books-nobel-medium` | order / medium (4) | Rudyard Kipling → George Bernard Shaw → Ernest Hemingway → Bob Dylan | [1](https://www.nobelprize.org/prizes/lists/all-nobel-prizes-in-literature/) [2](https://api.nobelprize.org/2.1/nobelPrizes?nobelPrizeCategory=lit&limit=200) |
| `depth4-books-dahl-early-eighties` | order / medium (4) | The Twits → George’s Marvellous Medicine → The BFG → The Witches | [1](https://en.wikipedia.org/wiki/Roald_Dahl_bibliography) |
| `depth4-books-poets-laureate` | order / hard (5) | William Wordsworth → Alfred, Lord Tennyson → John Betjeman → Carol Ann Duffy | [1](https://en.wikipedia.org/wiki/Poet_Laureate_of_the_United_Kingdom) |
| `depth4-books-hardy-novels` | order / hard (6) | Far from the Madding Crowd → The Return of the Native → Tess of the d’Urbervilles → Jude the Obscure | [1](https://en.wikipedia.org/wiki/Thomas_Hardy) |
| `depth4-books-nobel-english-language` | order / hard (6) | T. S. Eliot → William Golding → Seamus Heaney → Harold Pinter | [1](https://www.nobelprize.org/prizes/lists/all-nobel-prizes-in-literature/) [2](https://api.nobelprize.org/2.1/nobelPrizes?nobelPrizeCategory=lit&limit=200) |
| `depth4-books-nobel-women` | order / hard (6) | Selma Lagerlöf → Toni Morrison → Doris Lessing → Alice Munro | [1](https://www.nobelprize.org/prizes/lists/all-nobel-prizes-in-literature/) [2](https://api.nobelprize.org/2.1/nobelPrizes?nobelPrizeCategory=lit&limit=200) |
| `depth4-books-later-childrens-laureates` | order / hard (5) | Anne Fine → Jacqueline Wilson → Anthony Browne → Chris Riddell | [1](https://en.wikipedia.org/wiki/Waterstones_Children%27s_Laureate) [2](https://www.booktrust.org.uk/what-we-do/childrens-laureate/) |

### Art (30)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth4-art-tate-modern-opened` | estimate / easy (2) | 2000 year | [1](https://en.wikipedia.org/wiki/Tate_Modern) [2](https://www.tate.org.uk/about-us/history-tate) |
| `depth4-art-american-gothic-people` | estimate / easy (1) | 2 people | [1](https://www.artic.edu/artworks/6565/american-gothic) |
| `depth4-art-banksy-shredded-year` | estimate / easy (2) | 2018 year | [1](https://en.wikipedia.org/wiki/Love_Is_in_the_Bin) |
| `depth4-art-angel-north-height` | estimate / easy (2) | 20 metres | [1](https://en.wikipedia.org/wiki/Angel_of_the_North) |
| `depth4-art-rushmore-faces` | estimate / easy (1) | 4 faces | [1](https://www.nps.gov/moru/index.htm) |
| `depth4-art-starry-night-year` | estimate / medium (3) | 1889 year | [1](https://en.wikipedia.org/wiki/The_Starry_Night) |
| `depth4-art-leonardo-death-year` | estimate / medium (4) | 1519 year | [1](https://en.wikipedia.org/wiki/Leonardo_da_Vinci) |
| `depth4-art-turner-prize-first` | estimate / medium (4) | 1984 year | [1](https://www.tate.org.uk/art/turner-prize) |
| `depth4-art-sunflowers-versions` | estimate / medium (4) | 7 versions | [1](https://www.nationalgallery.org.uk/paintings/vincent-van-gogh-sunflowers) |
| `depth4-art-marilyn-diptych-year` | estimate / medium (4) | 1962 year | [1](https://www.tate.org.uk/art/artworks/warhol-marilyn-diptych-t03093) |
| `depth4-art-night-watch-year` | estimate / hard (5) | 1642 year | [1](https://en.wikipedia.org/wiki/The_Night_Watch) [2](https://www.rijksmuseum.nl/en/stories/operation-night-watch) |
| `depth4-art-las-meninas-year` | estimate / hard (5) | 1656 year | [1](https://en.wikipedia.org/wiki/Las_Meninas) |
| `depth4-art-fighting-temeraire-year` | estimate / hard (6) | 1839 year | [1](https://www.nationalgallery.org.uk/paintings/joseph-mallord-william-turner-the-fighting-temeraire) |
| `depth4-art-national-gallery-first-paintings` | estimate / hard (6) | 38 paintings | [1](https://www.nationalgallery.org.uk/about-us/history) |
| `depth4-art-ashmolean-opened` | estimate / hard (6) | 1683 year | [1](https://www.ashmolean.org/history-ashmolean) |
| `depth4-art-artist-births-easy` | order / easy (2) | Leonardo da Vinci → Johannes Vermeer → Vincent van Gogh → Pablo Picasso | [1](https://en.wikipedia.org/wiki/Leonardo_da_Vinci) [2](https://en.wikipedia.org/wiki/Johannes_Vermeer) [3](https://en.wikipedia.org/wiki/Vincent_van_Gogh) [4](https://en.wikipedia.org/wiki/Pablo_Picasso) |
| `depth4-art-famous-works-easy` | order / easy (2) | The Last Supper → The Starry Night → American Gothic → Marilyn Diptych | [1](https://en.wikipedia.org/wiki/The_Last_Supper_(Leonardo)) [2](https://en.wikipedia.org/wiki/The_Starry_Night) [3](https://www.artic.edu/artworks/6565/american-gothic) [4](https://www.tate.org.uk/art/artworks/warhol-marilyn-diptych-t03093) |
| `depth4-art-ages-easy` | order / easy (2) | Lascaux cave paintings → Tutankhamun’s gold mask → Michelangelo’s David → The Angel of the North | [1](https://en.wikipedia.org/wiki/Lascaux) [2](https://en.wikipedia.org/wiki/Mask_of_Tutankhamun) [3](https://en.wikipedia.org/wiki/David_(Michelangelo)) [4](https://en.wikipedia.org/wiki/Angel_of_the_North) |
| `depth4-art-statue-heights` | order / easy (2) | Michelangelo’s David → The Angel of the North → Christ the Redeemer → Statue of Unity | [1](https://en.wikipedia.org/wiki/David_(Michelangelo)) [2](https://en.wikipedia.org/wiki/Angel_of_the_North) [3](https://en.wikipedia.org/wiki/Christ_the_Redeemer_(statue)) [4](https://en.wikipedia.org/wiki/Statue_of_Unity) |
| `depth4-art-galleries-easy` | order / easy (2) | Ashmolean Museum → National Gallery → Tate Britain → Tate Modern | [1](https://www.ashmolean.org/history-ashmolean) [2](https://www.nationalgallery.org.uk/about-us/history) [3](https://www.tate.org.uk/about-us/history-tate) [4](https://en.wikipedia.org/wiki/Tate_Modern) |
| `depth4-art-sculptures-medium` | order / medium (3) | Venus de Milo → Michelangelo’s David → Rodin’s The Thinker (first large bronze) → The Angel of the North | [1](https://en.wikipedia.org/wiki/Venus_de_Milo) [2](https://en.wikipedia.org/wiki/David_(Michelangelo)) [3](https://en.wikipedia.org/wiki/The_Thinker) [4](https://en.wikipedia.org/wiki/Angel_of_the_North) |
| `depth4-art-van-gogh-paintings` | order / medium (4) | The Potato Eaters → Sunflowers (National Gallery version) → The Starry Night → Wheatfield with Crows | [1](https://en.wikipedia.org/wiki/The_Potato_Eaters) [2](https://www.nationalgallery.org.uk/paintings/vincent-van-gogh-sunflowers) [3](https://en.wikipedia.org/wiki/The_Starry_Night) [4](https://en.wikipedia.org/wiki/Wheatfield_with_Crows) |
| `depth4-art-turner-prize-medium` | order / medium (4) | Gilbert & George → Antony Gormley → Damien Hirst → Grayson Perry | [1](https://www.tate.org.uk/art/turner-prize) |
| `depth4-art-british-painters-births` | order / medium (4) | William Hogarth → Thomas Gainsborough → John Constable → L. S. Lowry | [1](https://en.wikipedia.org/wiki/William_Hogarth) [2](https://en.wikipedia.org/wiki/Thomas_Gainsborough) [3](https://en.wikipedia.org/wiki/John_Constable) [4](https://en.wikipedia.org/wiki/L._S._Lowry) |
| `depth4-art-chicago-paintings-dates` | order / medium (4) | Paris Street; Rainy Day → A Sunday on La Grande Jatte → American Gothic → Nighthawks | [1](https://www.artic.edu/artworks/20684/paris-street-rainy-day) [2](https://www.artic.edu/artworks/27992/a-sunday-on-la-grande-jatte-1884) [3](https://www.artic.edu/artworks/6565/american-gothic) [4](https://www.artic.edu/artworks/111628/nighthawks) |
| `depth4-art-turner-prize-hard` | order / hard (6) | Anish Kapoor → Rachel Whiteread → Steve McQueen → Mark Leckey | [1](https://www.tate.org.uk/art/turner-prize) |
| `depth4-art-national-gallery-paintings` | order / hard (5) | The Arnolfini Portrait → The Ambassadors → The Fighting Temeraire → Sunflowers | [1](https://www.nationalgallery.org.uk/paintings/jan-van-eyck-the-arnolfini-portrait) [2](https://www.nationalgallery.org.uk/paintings/hans-holbein-the-younger-the-ambassadors) [3](https://www.nationalgallery.org.uk/paintings/joseph-mallord-william-turner-the-fighting-temeraire) [4](https://www.nationalgallery.org.uk/paintings/vincent-van-gogh-sunflowers) |
| `depth4-art-old-masters-births` | order / hard (6) | Albrecht Dürer → Peter Paul Rubens → Diego Velázquez → Johannes Vermeer | [1](https://en.wikipedia.org/wiki/Albrecht_D%C3%BCrer) [2](https://en.wikipedia.org/wiki/Peter_Paul_Rubens) [3](https://en.wikipedia.org/wiki/Diego_Vel%C3%A1zquez) [4](https://en.wikipedia.org/wiki/Johannes_Vermeer) |
| `depth4-art-chicago-paintings-area` | order / hard (6) — derived | American Gothic → Nighthawks → Paris Street; Rainy Day → A Sunday on La Grande Jatte | [1](https://www.artic.edu/artworks/6565/american-gothic) [2](https://www.artic.edu/artworks/111628/nighthawks) [3](https://www.artic.edu/artworks/20684/paris-street-rainy-day) [4](https://www.artic.edu/artworks/27992/a-sunday-on-la-grande-jatte-1884) |
| `depth4-art-london-national-collections` | order / hard (6) | National Gallery → Victoria and Albert Museum → National Portrait Gallery → Tate Britain | [1](https://www.nationalgallery.org.uk/about-us/history) [2](https://en.wikipedia.org/wiki/Victoria_and_Albert_Museum) [3](https://en.wikipedia.org/wiki/National_Portrait_Gallery,_London) [4](https://en.wikipedia.org/wiki/Tate_Britain) |

### Technology (30)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth4-tech-youtube-founded` | estimate / easy (2) | 2005 year | [1](https://en.wikipedia.org/wiki/YouTube) |
| `depth4-tech-facebook-launched` | estimate / easy (2) | 2004 year | [1](https://en.wikipedia.org/wiki/Facebook) |
| `depth4-tech-apple-watch-year` | estimate / easy (2) | 2015 year | [1](https://en.wikipedia.org/wiki/Apple_Watch) |
| `depth4-tech-google-founded` | estimate / easy (2) | 1998 year | [1](https://en.wikipedia.org/wiki/Google) |
| `depth4-tech-wikipedia-launched` | estimate / easy (2) | 2001 year | [1](https://en.wikipedia.org/wiki/Wikipedia) |
| `depth4-tech-http-not-found` | estimate / medium (3) | 404 code | [1](https://www.rfc-editor.org/rfc/rfc9110.txt) |
| `depth4-tech-http-default-port` | estimate / medium (4) | 80 port | [1](https://www.rfc-editor.org/rfc/rfc9110.txt) [2](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.csv) |
| `depth4-tech-ipod-songs` | estimate / medium (3) | 1000 songs | [1](https://en.wikipedia.org/wiki/IPod) |
| `depth4-tech-bbc-micro-year` | estimate / medium (4) | 1981 year | [1](https://en.wikipedia.org/wiki/BBC_Micro) |
| `depth4-tech-python-year` | estimate / medium (4) | 1991 year | [1](https://en.wikipedia.org/wiki/Python_(programming_language)) |
| `depth4-tech-ipv6-bits` | estimate / hard (5) | 128 bits | [1](https://www.rfc-editor.org/rfc/rfc4291.txt) |
| `depth4-tech-https-default-port` | estimate / hard (5) | 443 port | [1](https://www.rfc-editor.org/rfc/rfc9110.txt) [2](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.csv) |
| `depth4-tech-dns-port` | estimate / hard (6) | 53 port | [1](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.csv) |
| `depth4-tech-fortran-year` | estimate / hard (6) | 1957 year | [1](https://en.wikipedia.org/wiki/Fortran) |
| `depth4-tech-http-status-classes` | estimate / hard (5) | 5 classes | [1](https://www.rfc-editor.org/rfc/rfc9110.txt) |
| `depth4-tech-websites-easy` | order / easy (2) | Google → Facebook → YouTube → Twitter | [1](https://en.wikipedia.org/wiki/Google) [2](https://en.wikipedia.org/wiki/Facebook) [3](https://en.wikipedia.org/wiki/YouTube) [4](https://en.wikipedia.org/wiki/Twitter) |
| `depth4-tech-apple-gadgets-easy` | order / easy (2) | iPod → iPhone → iPad → Apple Watch | [1](https://en.wikipedia.org/wiki/IPod) [2](https://www.apple.com/newsroom/2007/01/09Apple-Reinvents-the-Phone-with-iPhone/) [3](https://en.wikipedia.org/wiki/IPad) [4](https://en.wikipedia.org/wiki/Apple_Watch) |
| `depth4-tech-windows-easy` | order / easy (2) | Windows 95 → Windows XP → Windows 7 → Windows 11 | [1](https://en.wikipedia.org/wiki/Windows_95) [2](https://en.wikipedia.org/wiki/Windows_XP) [3](https://en.wikipedia.org/wiki/Windows_7) [4](https://en.wikipedia.org/wiki/Windows_11) |
| `depth4-tech-iphones-easy` | order / easy (2) | iPhone 3G → iPhone 4 → iPhone X → iPhone 15 | [1](https://en.wikipedia.org/wiki/List_of_iPhone_models) [2](https://en.wikipedia.org/wiki/IPhone_15) |
| `depth4-tech-qwerty-row` | order / easy (1) | Q → E → T → U | [1](https://en.wikipedia.org/wiki/QWERTY) |
| `depth4-tech-http-status-order` | order / medium (4) | OK → Moved Permanently → Not Found → Internal Server Error | [1](https://www.rfc-editor.org/rfc/rfc9110.txt) |
| `depth4-tech-apple-computers` | order / medium (3) | Apple I → Macintosh → iMac → MacBook Air | [1](https://en.wikipedia.org/wiki/Apple_I) [2](https://en.wikipedia.org/wiki/Macintosh) [3](https://en.wikipedia.org/wiki/IMac) [4](https://en.wikipedia.org/wiki/MacBook_Air) |
| `depth4-tech-british-computers` | order / medium (4) | BBC Micro → ZX Spectrum → Amstrad CPC → Raspberry Pi | [1](https://en.wikipedia.org/wiki/BBC_Micro) [2](https://en.wikipedia.org/wiki/ZX_Spectrum) [3](https://en.wikipedia.org/wiki/Amstrad_CPC) [4](https://en.wikipedia.org/wiki/Raspberry_Pi) |
| `depth4-tech-google-products` | order / medium (4) | Google Search → Gmail → Google Maps → Google Chrome | [1](https://en.wikipedia.org/wiki/Google) [2](https://en.wikipedia.org/wiki/Gmail) [3](https://en.wikipedia.org/wiki/Google_Maps) [4](https://en.wikipedia.org/wiki/Google_Chrome) |
| `depth4-tech-bit-lengths` | order / medium (4) | One byte → An IPv4 address → An EUI-48 (MAC) address → An IPv6 address | [1](https://www.rfc-editor.org/rfc/rfc791.txt) [2](https://www.rfc-editor.org/rfc/rfc7042.txt) [3](https://www.rfc-editor.org/rfc/rfc4291.txt) |
| `depth4-tech-programming-languages` | order / hard (5) | Fortran → C → Python → Java | [1](https://en.wikipedia.org/wiki/Fortran) [2](https://en.wikipedia.org/wiki/C_(programming_language)) [3](https://en.wikipedia.org/wiki/Python_(programming_language)) [4](https://en.wikipedia.org/wiki/Java_(programming_language)) |
| `depth4-tech-wifi-standards` | order / hard (6) | 802.11b → 802.11g → 802.11n → 802.11ac | [1](https://en.wikipedia.org/wiki/IEEE_802.11) |
| `depth4-tech-mail-ports` | order / hard (6) | FTP → SMTP → POP3 → IMAP | [1](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.csv) |
| `depth4-tech-computing-milestones` | order / hard (5) | First FORTRAN compiler delivered → Metcalfe’s Ethernet memo at Xerox PARC → BBC Micro goes on sale → Python first released | [1](https://en.wikipedia.org/wiki/Fortran) [2](https://en.wikipedia.org/wiki/Ethernet) [3](https://en.wikipedia.org/wiki/BBC_Micro) [4](https://en.wikipedia.org/wiki/Python_(programming_language)) |
| `depth4-tech-http-client-errors` | order / hard (6) | Bad Request → Unauthorized → Forbidden → Not Found | [1](https://www.rfc-editor.org/rfc/rfc9110.txt) |

### Music (25)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth4-music-uk-eurovision-1997` | estimate / medium (4) | 1997 year | [1](https://en.wikipedia.org/wiki/Love_Shine_a_Light) [2](https://en.wikipedia.org/wiki/United_Kingdom_in_the_Eurovision_Song_Contest) |
| `depth4-music-live-aid-year` | estimate / medium (4) | 1985 year | [1](https://en.wikipedia.org/wiki/Live_Aid) |
| `depth4-music-first-uk-singles-chart` | estimate / medium (4) | 1952 year | [1](https://en.wikipedia.org/wiki/UK_singles_chart) |
| `depth4-music-semibreve-crotchets` | estimate / medium (3) | 4 crotchets | [1](https://en.wikipedia.org/wiki/Whole_note) |
| `depth4-music-d-major-sharps` | estimate / medium (4) | 2 sharps | [1](https://en.wikipedia.org/wiki/D_major) |
| `depth4-music-mozart-birth-year` | estimate / hard (5) | 1756 year | [1](https://en.wikipedia.org/wiki/Wolfgang_Amadeus_Mozart) |
| `depth4-music-beethoven-death-year` | estimate / hard (6) | 1827 year | [1](https://en.wikipedia.org/wiki/Ludwig_van_Beethoven) |
| `depth4-music-proms-first-year` | estimate / hard (6) | 1895 year | [1](https://en.wikipedia.org/wiki/The_Proms) |
| `depth4-music-brandenburg-count` | estimate / hard (6) | 6 concertos | [1](https://en.wikipedia.org/wiki/Brandenburg_Concertos) |
| `depth4-music-chopin-birth-year` | estimate / hard (6) | 1810 year | [1](https://en.wikipedia.org/wiki/Fr%C3%A9d%C3%A9ric_Chopin) |
| `depth4-music-string-counts` | order / easy (2) — derived | Ukulele → Guitar → Mandolin → Twelve-string guitar | [1](https://en.wikipedia.org/wiki/Ukulele) [2](https://en.wikipedia.org/wiki/Guitar) [3](https://en.wikipedia.org/wiki/Mandolin) [4](https://en.wikipedia.org/wiki/Twelve-string_guitar) |
| `depth4-music-note-values` | order / easy (2) | Semibreve → Minim → Crotchet → Quaver | [1](https://en.wikipedia.org/wiki/Note_value) [2](https://en.wikipedia.org/wiki/Whole_note) |
| `depth4-music-recorder-family` | order / easy (2) | Sopranino → Descant → Treble → Tenor | [1](https://en.wikipedia.org/wiki/Recorder_(musical_instrument)) |
| `depth4-music-ed-sheeran-albums` | order / easy (2) | + (Plus) → × (Multiply) → ÷ (Divide) → = (Equals) | [1](https://en.wikipedia.org/wiki/Ed_Sheeran) |
| `depth4-music-taylor-swift-albums` | order / easy (2) | Fearless → Red → Folklore → Midnights | [1](https://en.wikipedia.org/wiki/Taylor_Swift) [2](https://en.wikipedia.org/wiki/Taylor_Swift_albums_discography) |
| `depth4-music-dynamics` | order / medium (3) | Pianissimo → Mezzo piano → Mezzo forte → Fortissimo | [1](https://en.wikipedia.org/wiki/Dynamics_(music)) |
| `depth4-music-tempo-markings` | order / medium (4) | Largo → Andante → Allegro → Presto | [1](https://en.wikipedia.org/wiki/Tempo) |
| `depth4-music-uk-eurovision-winners` | order / medium (4) | Sandie Shaw → Brotherhood of Man → Bucks Fizz → Katrina and the Waves | [1](https://en.wikipedia.org/wiki/United_Kingdom_in_the_Eurovision_Song_Contest) |
| `depth4-music-mercury-medium` | order / medium (4) | Primal Scream → Pulp → Arctic Monkeys → alt-J | [1](https://en.wikipedia.org/wiki/Mercury_Prize) |
| `depth4-music-milestones` | order / medium (4) | First Proms season → First UK singles chart → First Glastonbury Festival → Live Aid | [1](https://en.wikipedia.org/wiki/The_Proms) [2](https://en.wikipedia.org/wiki/UK_singles_chart) [3](https://en.wikipedia.org/wiki/Glastonbury_Festival) [4](https://en.wikipedia.org/wiki/Live_Aid) |
| `depth4-music-romantic-composers` | order / hard (5) | Frédéric Chopin → Pyotr Ilyich Tchaikovsky → Edward Elgar → Gustav Holst | [1](https://en.wikipedia.org/wiki/Fr%C3%A9d%C3%A9ric_Chopin) [2](https://en.wikipedia.org/wiki/Pyotr_Ilyich_Tchaikovsky) [3](https://en.wikipedia.org/wiki/Edward_Elgar) [4](https://en.wikipedia.org/wiki/Gustav_Holst) |
| `depth4-music-flat-keys` | order / hard (6) — derived | F major → B♭ major → E♭ major → A♭ major | [1](https://en.wikipedia.org/wiki/Key_signature) |
| `depth4-music-mercury-hard` | order / hard (6) | Portishead → Gomez → Badly Drawn Boy → Dizzee Rascal | [1](https://en.wikipedia.org/wiki/Mercury_Prize) |
| `depth4-music-woodwind-range` | order / hard (6) | Piccolo → Flute → Oboe → Bassoon | [1](https://en.wikipedia.org/wiki/Piccolo) [2](https://en.wikipedia.org/wiki/Western_flute) [3](https://en.wikipedia.org/wiki/Oboe) [4](https://en.wikipedia.org/wiki/Bassoon) |
| `depth4-music-periods` | order / hard (5) | Medieval → Renaissance → Baroque → Romantic | [1](https://en.wikipedia.org/wiki/Classical_music) |

### Entertainment (30)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth4-ent-shrek-year` | estimate / easy (2) | 2001 year | [1](https://en.wikipedia.org/wiki/Shrek_(film)) |
| `depth4-ent-back-to-the-future-films` | estimate / easy (1) | 3 films | [1](https://en.wikipedia.org/wiki/Back_to_the_Future_(franchise)) |
| `depth4-ent-friends-seasons` | estimate / easy (2) | 10 seasons | [1](https://en.wikipedia.org/wiki/Friends) |
| `depth4-ent-eastenders-year` | estimate / easy (2) | 1985 year | [1](https://en.wikipedia.org/wiki/EastEnders) |
| `depth4-ent-et-year` | estimate / easy (2) | 1982 year | [1](https://en.wikipedia.org/wiki/E.T._the_Extra-Terrestrial) |
| `depth4-ent-coronation-street-year` | estimate / medium (3) | 1960 year | [1](https://en.wikipedia.org/wiki/Coronation_Street) |
| `depth4-ent-bake-off-year` | estimate / medium (3) | 2010 year | [1](https://en.wikipedia.org/wiki/The_Great_British_Bake_Off) |
| `depth4-ent-strictly-year` | estimate / medium (3) | 2004 year | [1](https://en.wikipedia.org/wiki/Strictly_Come_Dancing) |
| `depth4-ent-jaws-year` | estimate / medium (4) | 1975 year | [1](https://en.wikipedia.org/wiki/Jaws_(film)) |
| `depth4-ent-parasite-oscars` | estimate / medium (4) | 4 Oscars | [1](https://en.wikipedia.org/wiki/Parasite_(2019_film)) [2](https://en.wikipedia.org/wiki/List_of_Academy_Award-winning_films) |
| `depth4-ent-bbc-tv-service-year` | estimate / hard (5) | 1936 year | [1](https://en.wikipedia.org/wiki/BBC_Television) |
| `depth4-ent-channel-4-year` | estimate / hard (5) | 1982 year | [1](https://en.wikipedia.org/wiki/Channel_4) |
| `depth4-ent-itv-year` | estimate / hard (6) | 1955 year | [1](https://en.wikipedia.org/wiki/ITV_(TV_network)) |
| `depth4-ent-ben-hur-oscars` | estimate / hard (5) | 11 Oscars | [1](https://en.wikipedia.org/wiki/List_of_Academy_Award-winning_films) |
| `depth4-ent-bbc-two-year` | estimate / hard (5) | 1964 year | [1](https://en.wikipedia.org/wiki/BBC_Two) |
| `depth4-ent-soaps-easy` | order / easy (2) | Coronation Street → Emmerdale → EastEnders → Hollyoaks | [1](https://en.wikipedia.org/wiki/Coronation_Street) [2](https://en.wikipedia.org/wiki/Emmerdale) [3](https://en.wikipedia.org/wiki/EastEnders) [4](https://en.wikipedia.org/wiki/Hollyoaks) |
| `depth4-ent-films-easy` | order / easy (2) | Jaws → E.T. the Extra-Terrestrial → Back to the Future → Shrek | [1](https://en.wikipedia.org/wiki/Jaws_(film)) [2](https://en.wikipedia.org/wiki/E.T._the_Extra-Terrestrial) [3](https://en.wikipedia.org/wiki/Back_to_the_Future) [4](https://en.wikipedia.org/wiki/Shrek_(film)) |
| `depth4-ent-kids-tv-easy` | order / easy (2) | Blue Peter → Postman Pat → Teletubbies → Bluey | [1](https://en.wikipedia.org/wiki/Blue_Peter) [2](https://en.wikipedia.org/wiki/Postman_Pat) [3](https://en.wikipedia.org/wiki/Teletubbies) [4](https://en.wikipedia.org/wiki/Bluey_(2018_TV_series)) |
| `depth4-ent-wallace-gromit` | order / easy (2) | A Grand Day Out → The Wrong Trousers → A Close Shave → The Curse of the Were-Rabbit | [1](https://en.wikipedia.org/wiki/Wallace_%26_Gromit) |
| `depth4-ent-doctors-easy` | order / easy (2) | William Hartnell → Tom Baker → David Tennant → Jodie Whittaker | [1](https://en.wikipedia.org/wiki/The_Doctor_(Doctor_Who)) |
| `depth4-ent-talent-shows` | order / medium (3) | Pop Idol → The X Factor → Britain’s Got Talent → The Voice UK | [1](https://en.wikipedia.org/wiki/Pop_Idol) [2](https://en.wikipedia.org/wiki/The_X_Factor_(British_TV_series)) [3](https://en.wikipedia.org/wiki/Britain%27s_Got_Talent) [4](https://en.wikipedia.org/wiki/The_Voice_UK) |
| `depth4-ent-doctors-medium` | order / medium (4) | Jon Pertwee → Peter Davison → Christopher Eccleston → Matt Smith | [1](https://en.wikipedia.org/wiki/The_Doctor_(Doctor_Who)) |
| `depth4-ent-uk-channels` | order / medium (4) | BBC Television Service → ITV → BBC Two → Channel 4 | [1](https://en.wikipedia.org/wiki/BBC_Television) [2](https://en.wikipedia.org/wiki/ITV_(TV_network)) [3](https://en.wikipedia.org/wiki/BBC_Two) [4](https://en.wikipedia.org/wiki/Channel_4) |
| `depth4-ent-bond-films-medium` | order / medium (4) | Dr. No → Goldfinger → GoldenEye → Skyfall | [1](https://en.wikipedia.org/wiki/List_of_James_Bond_films) |
| `depth4-ent-bake-off-strictly-era` | order / medium (3) | Strictly Come Dancing → Britain’s Got Talent → The Great British Bake Off → The Voice UK | [1](https://en.wikipedia.org/wiki/Strictly_Come_Dancing) [2](https://en.wikipedia.org/wiki/Britain%27s_Got_Talent) [3](https://en.wikipedia.org/wiki/The_Great_British_Bake_Off) [4](https://en.wikipedia.org/wiki/The_Voice_UK) |
| `depth4-ent-bond-films-hard` | order / hard (6) | Thunderball → Moonraker → Licence to Kill → Spectre | [1](https://en.wikipedia.org/wiki/List_of_James_Bond_films) |
| `depth4-ent-oscar-wins-hard` | order / hard (6) | Parasite → The Silence of the Lambs → West Side Story (1961) → Ben-Hur (1959) | [1](https://en.wikipedia.org/wiki/List_of_Academy_Award-winning_films) |
| `depth4-ent-long-running-bbc` | order / hard (6) | The Sky at Night → Blue Peter → Doctor Who → Top of the Pops | [1](https://en.wikipedia.org/wiki/The_Sky_at_Night) [2](https://en.wikipedia.org/wiki/Blue_Peter) [3](https://en.wikipedia.org/wiki/The_Doctor_(Doctor_Who)) [4](https://en.wikipedia.org/wiki/Top_of_the_Pops) |
| `depth4-ent-doctors-hard` | order / hard (6) | Patrick Troughton → Colin Baker → Paul McGann → Peter Capaldi | [1](https://en.wikipedia.org/wiki/The_Doctor_(Doctor_Who)) |
| `depth4-ent-hitchcock` | order / hard (5) | The 39 Steps → Rebecca → Rear Window → Psycho | [1](https://en.wikipedia.org/wiki/Alfred_Hitchcock_filmography) |

### World News (30)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth4-news-elizabeth-reign-years` | estimate / easy (2) | 70 years | [1](https://en.wikipedia.org/wiki/Death_and_state_funeral_of_Elizabeth_II) |
| `depth4-news-brexit-year` | estimate / easy (2) | 2020 year | [1](https://en.wikipedia.org/wiki/Brexit) |
| `depth4-news-webb-launch-year` | estimate / easy (2) | 2021 year | [1](https://en.wikipedia.org/wiki/James_Webb_Space_Telescope) |
| `depth4-news-pms-in-2022` | estimate / easy (2) — derived | 3 prime ministers | [1](https://www.gov.uk/government/history/past-prime-ministers) [2](https://en.wikipedia.org/wiki/Liz_Truss) [3](https://en.wikipedia.org/wiki/Rishi_Sunak) |
| `depth4-news-eight-billion-year` | estimate / easy (2) | 2022 year | [1](https://en.wikipedia.org/wiki/Day_of_Eight_Billion) |
| `depth4-news-queen-age-2022` | estimate / medium (3) | 96 years old | [1](https://en.wikipedia.org/wiki/Death_and_state_funeral_of_Elizabeth_II) |
| `depth4-news-eu-members-after-brexit` | estimate / medium (3) — may change, as of 2026-12-01 | 27 countries | [1](https://european-union.europa.eu/principles-countries-history/eu-countries_en) |
| `depth4-news-elizabeth-line-year` | estimate / medium (3) | 2022 year | [1](https://en.wikipedia.org/wiki/Elizabeth_line) |
| `depth4-news-tokyo-team-gb-medals` | estimate / medium (4) | 64 medals | [1](https://en.wikipedia.org/wiki/Great_Britain_at_the_2020_Summer_Olympics) |
| `depth4-news-queen-funeral-gap` | estimate / medium (4) — derived | 11 days | [1](https://en.wikipedia.org/wiki/Death_and_state_funeral_of_Elizabeth_II) |
| `depth4-news-tokyo-team-gb-golds` | estimate / hard (5) | 22 gold medals | [1](https://en.wikipedia.org/wiki/Great_Britain_at_the_2020_Summer_Olympics) |
| `depth4-news-commonwealth-members` | estimate / hard (5) — may change, as of 2026-12-01 | 56 countries | [1](https://en.wikipedia.org/wiki/Member_states_of_the_Commonwealth_of_Nations) |
| `depth4-news-bank-rate-rises-2022` | estimate / hard (6) — derived | 8 rises | [1](https://www.bankofengland.co.uk/boeapps/database/Bank-Rate.asp) |
| `depth4-news-perseverance-year` | estimate / hard (5) | 2021 year | [1](https://en.wikipedia.org/wiki/Perseverance_(rover)) |
| `depth4-news-first-uk-covid-vaccine-date` | estimate / hard (6) | 8 December | [1](https://en.wikipedia.org/wiki/COVID-19_vaccination_in_the_United_Kingdom) |
| `depth4-news-uk-2020-2023` | order / easy (2) | UK leaves the European Union → WHO calls COVID-19 a pandemic → Elizabeth line opens in London → Coronation of Charles III | [1](https://en.wikipedia.org/wiki/Brexit) [2](https://en.wikipedia.org/wiki/COVID-19_pandemic) [3](https://en.wikipedia.org/wiki/Elizabeth_line) [4](https://en.wikipedia.org/wiki/Coronation_of_Charles_III_and_Camilla) |
| `depth4-news-space-2021-2026` | order / easy (2) | Perseverance lands on Mars → James Webb Space Telescope launches → Artemis I launches → Artemis II launches with a crew | [1](https://en.wikipedia.org/wiki/Perseverance_(rover)) [2](https://en.wikipedia.org/wiki/James_Webb_Space_Telescope) [3](https://en.wikipedia.org/wiki/Artemis_I) [4](https://en.wikipedia.org/wiki/Artemis_II) |
| `depth4-news-sport-2021-2026` | order / easy (2) | Tokyo Olympics open → Qatar World Cup final → Paris Olympics open → World Cup final in New Jersey | [1](https://en.wikipedia.org/wiki/2020_Summer_Olympics) [2](https://en.wikipedia.org/wiki/2022_FIFA_World_Cup_final) [3](https://en.wikipedia.org/wiki/2024_Summer_Olympics) [4](https://en.wikipedia.org/wiki/2026_FIFA_World_Cup_final) |
| `depth4-news-leaders-2021-2025` | order / easy (2) | Joe Biden becomes US president → Rishi Sunak becomes UK prime minister → Keir Starmer becomes UK prime minister → Donald Trump begins his second term | [1](https://en.wikipedia.org/wiki/Inauguration_of_Joe_Biden) [2](https://en.wikipedia.org/wiki/Rishi_Sunak) [3](https://en.wikipedia.org/wiki/Keir_Starmer) [4](https://en.wikipedia.org/wiki/Second_inauguration_of_Donald_Trump) |
| `depth4-news-eurovision-2021-2024` | order / easy (2) | Italy → Ukraine → Sweden → Switzerland | [1](https://en.wikipedia.org/wiki/Eurovision_Song_Contest_2021) [2](https://en.wikipedia.org/wiki/Eurovision_Song_Contest_2022) [3](https://en.wikipedia.org/wiki/Eurovision_Song_Contest_2023) [4](https://en.wikipedia.org/wiki/Eurovision_Song_Contest_2024) |
| `depth4-news-2022-events` | order / medium (3) | Russia launches its full-scale invasion of Ukraine → Elizabeth line opens in London → Queen Elizabeth II dies → World population reaches eight billion | [1](https://en.wikipedia.org/wiki/Russian_invasion_of_Ukraine) [2](https://en.wikipedia.org/wiki/Elizabeth_line) [3](https://en.wikipedia.org/wiki/Death_and_state_funeral_of_Elizabeth_II) [4](https://en.wikipedia.org/wiki/Day_of_Eight_Billion) |
| `depth4-news-pandemic-2020-2023` | order / medium (4) | WHO calls COVID-19 a pandemic → UK gives its first vaccination outside a trial → England lifts most legal restrictions → WHO ends the global health emergency | [1](https://en.wikipedia.org/wiki/COVID-19_pandemic) [2](https://en.wikipedia.org/wiki/COVID-19_vaccination_in_the_United_Kingdom) [3](https://en.wikipedia.org/wiki/COVID-19_pandemic_in_England) [4](https://www.who.int/news/item/05-05-2023-statement-on-the-fifteenth-meeting-of-the-international-health-regulations-(2005)-emergency-committee-regarding-the-coronavirus-disease-(covid-19)-pandemic) |
| `depth4-news-chancellors-2020-2024` | order / medium (4) | Rishi Sunak → Kwasi Kwarteng → Jeremy Hunt → Rachel Reeves | [1](https://www.gov.uk/government/history/past-chancellors) [2](https://en.wikipedia.org/wiki/Kwasi_Kwarteng) [3](https://en.wikipedia.org/wiki/Jeremy_Hunt) [4](https://en.wikipedia.org/wiki/Rachel_Reeves) |
| `depth4-news-elections-2024` | order / medium (4) | Taiwan presidential election → Indian general election → UK general election → US presidential election | [1](https://en.wikipedia.org/wiki/2024_Taiwanese_presidential_election) [2](https://en.wikipedia.org/wiki/2024_Indian_general_election) [3](https://en.wikipedia.org/wiki/2024_United_Kingdom_general_election) [4](https://en.wikipedia.org/wiki/2024_United_States_presidential_election) |
| `depth4-news-royal-2021-2024` | order / medium (3) | Prince Philip dies → Platinum Jubilee weekend → Coronation of Charles III → Banknotes showing King Charles III enter circulation | [1](https://en.wikipedia.org/wiki/Death_and_funeral_of_Prince_Philip,_Duke_of_Edinburgh) [2](https://en.wikipedia.org/wiki/Platinum_Jubilee_of_Elizabeth_II) [3](https://en.wikipedia.org/wiki/Coronation_of_Charles_III_and_Camilla) [4](https://www.bankofengland.co.uk/news/2024/june/king-charles-iii-banknotes-enter-circulation) |
| `depth4-news-2025-events` | order / hard (6) | Donald Trump’s second inauguration → Pope Francis dies → Leo XIV is elected pope → Austria wins Eurovision | [1](https://en.wikipedia.org/wiki/Second_inauguration_of_Donald_Trump) [2](https://en.wikipedia.org/wiki/Death_and_funeral_of_Pope_Francis) [3](https://en.wikipedia.org/wiki/2025_papal_conclave) [4](https://en.wikipedia.org/wiki/Eurovision_Song_Contest_2025) |
| `depth4-news-2026-events` | order / hard (6) | Bulgaria adopts the euro → Milan–Cortina Winter Olympics open → Artemis II launches → Men’s World Cup final | [1](https://en.wikipedia.org/wiki/Bulgaria_and_the_euro) [2](https://en.wikipedia.org/wiki/2026_Winter_Olympics) [3](https://en.wikipedia.org/wiki/Artemis_II) [4](https://en.wikipedia.org/wiki/2026_FIFA_World_Cup_final) |
| `depth4-news-2023-events` | order / hard (6) | JUICE launches towards Jupiter → Coronation of Charles III → Chandrayaan-3 lands near the Moon’s south pole → COP28 climate summit opens in Dubai | [1](https://en.wikipedia.org/wiki/Jupiter_Icy_Moons_Explorer) [2](https://en.wikipedia.org/wiki/Coronation_of_Charles_III_and_Camilla) [3](https://en.wikipedia.org/wiki/Chandrayaan-3) [4](https://en.wikipedia.org/wiki/2023_United_Nations_Climate_Change_Conference) |
| `depth4-news-2021-events` | order / hard (5) | Joe Biden is inaugurated → Perseverance lands on Mars → Men’s Euro 2020 final at Wembley → COP26 climate summit opens in Glasgow | [1](https://en.wikipedia.org/wiki/Inauguration_of_Joe_Biden) [2](https://en.wikipedia.org/wiki/Perseverance_(rover)) [3](https://en.wikipedia.org/wiki/UEFA_Euro_2020_final) [4](https://en.wikipedia.org/wiki/2021_United_Nations_Climate_Change_Conference) |
| `depth4-news-european-leaders` | order / hard (5) | Emmanuel Macron → Olaf Scholz → Giorgia Meloni → Friedrich Merz | [1](https://en.wikipedia.org/wiki/Emmanuel_Macron) [2](https://en.wikipedia.org/wiki/Olaf_Scholz) [3](https://en.wikipedia.org/wiki/Giorgia_Meloni) [4](https://en.wikipedia.org/wiki/Friedrich_Merz) |

### Christmas (31)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth4-xmas-elf-year` | estimate / easy (2) | 2003 year | [1](https://en.wikipedia.org/wiki/Elf_(film)) |
| `depth4-xmas-snowflake-sides` | estimate / easy (1) | 6 sides | [1](https://en.wikipedia.org/wiki/Snowflake) |
| `depth4-xmas-band-aid-year` | estimate / easy (2) | 1984 year | [1](https://en.wikipedia.org/wiki/Do_They_Know_It%27s_Christmas%3F) |
| `depth4-xmas-polar-express-year` | estimate / easy (2) | 2004 year | [1](https://en.wikipedia.org/wiki/The_Polar_Express_(film)) |
| `depth4-xmas-all-i-want-year` | estimate / easy (2) | 1994 year | [1](https://en.wikipedia.org/wiki/All_I_Want_for_Christmas_Is_You) |
| `depth4-xmas-fairytale-year` | estimate / medium (4) | 1987 year | [1](https://en.wikipedia.org/wiki/Fairytale_of_New_York) |
| `depth4-xmas-scrooged-year` | estimate / medium (4) | 1988 year | [1](https://en.wikipedia.org/wiki/Scrooged) |
| `depth4-xmas-slade-year` | estimate / medium (4) | 1973 year | [1](https://en.wikipedia.org/wiki/Merry_Xmas_Everybody) |
| `depth4-xmas-miracle-34th-year` | estimate / medium (4) | 1947 year | [1](https://en.wikipedia.org/wiki/Miracle_on_34th_Street) |
| `depth4-xmas-muppet-carol-year` | estimate / medium (3) | 1992 year | [1](https://en.wikipedia.org/wiki/The_Muppet_Christmas_Carol) |
| `depth4-xmas-white-christmas-year` | estimate / hard (5) | 1942 year | [1](https://en.wikipedia.org/wiki/White_Christmas_(song)) |
| `depth4-xmas-little-town-year` | estimate / hard (6) | 1868 year | [1](https://en.wikipedia.org/wiki/O_Little_Town_of_Bethlehem) |
| `depth4-xmas-all-i-want-1994-peak` | estimate / hard (5) | 2 chart position | [1](https://en.wikipedia.org/wiki/All_I_Want_for_Christmas_Is_You) |
| `depth4-xmas-rudolph-created` | estimate / hard (6) | 1939 year | [1](https://en.wikipedia.org/wiki/Rudolph_the_Red-Nosed_Reindeer) |
| `depth4-xmas-hark-herald-year` | estimate / hard (6) | 1739 year | [1](https://en.wikipedia.org/wiki/Hark!_The_Herald_Angels_Sing) |
| `depth4-xmas-animated-films` | order / easy (2) | The Snowman → The Nightmare Before Christmas → The Polar Express → Klaus | [1](https://en.wikipedia.org/wiki/The_Snowman_(film)) [2](https://en.wikipedia.org/wiki/The_Nightmare_Before_Christmas) [3](https://en.wikipedia.org/wiki/The_Polar_Express_(film)) [4](https://en.wikipedia.org/wiki/Klaus_(film)) |
| `depth4-xmas-films-easy` | order / easy (2) | Miracle on 34th Street → Jingle All the Way → Love Actually → Arthur Christmas | [1](https://en.wikipedia.org/wiki/Miracle_on_34th_Street) [2](https://en.wikipedia.org/wiki/Jingle_All_the_Way) [3](https://en.wikipedia.org/wiki/Love_Actually) [4](https://en.wikipedia.org/wiki/Arthur_Christmas) |
| `depth4-xmas-songs-easy` | order / easy (2) | White Christmas → Rockin’ Around the Christmas Tree → Fairytale of New York → All I Want for Christmas Is You | [1](https://en.wikipedia.org/wiki/White_Christmas_(song)) [2](https://en.wikipedia.org/wiki/Rockin%27_Around_the_Christmas_Tree) [3](https://en.wikipedia.org/wiki/Fairytale_of_New_York) [4](https://en.wikipedia.org/wiki/All_I_Want_for_Christmas_Is_You) |
| `depth4-xmas-luke-nativity` | order / easy (2) | The angel Gabriel visits Mary → Mary and Joseph travel to Bethlehem → Jesus is born in Bethlehem → Shepherds visit the baby | [1](https://en.wikipedia.org/wiki/Nativity_of_Jesus) |
| `depth4-xmas-reindeer-poem` | order / easy (2) | Dasher → Prancer → Comet → Donder | [1](https://poets.org/poem/visit-st-nicholas) |
| `depth4-xmas-saints-days` | order / medium (4) | St Nicholas’s Day → St Lucy’s Day → St Stephen’s Day → Holy Innocents’ Day | [1](https://en.wikipedia.org/wiki/Saint_Nicholas_Day) [2](https://en.wikipedia.org/wiki/Saint_Lucy%27s_Day) [3](https://en.wikipedia.org/wiki/St._Stephen%27s_Day) [4](https://en.wikipedia.org/wiki/Massacre_of_the_Innocents) |
| `depth4-xmas-traditions` | order / medium (4) | First commercial Christmas card → First royal Christmas broadcast → Norway’s first Trafalgar Square tree → First televised royal Christmas message | [1](https://en.wikipedia.org/wiki/Christmas_card) [2](https://en.wikipedia.org/wiki/Royal_Christmas_Message) [3](https://en.wikipedia.org/wiki/Trafalgar_Square_Christmas_tree) |
| `depth4-xmas-john-lewis-medium` | order / medium (4) | The Long Wait → The Bear and the Hare → Monty the Penguin → Buster the Boxer | [1](https://en.wikipedia.org/wiki/John_Lewis_Christmas_advert) |
| `depth4-xmas-songs-medium` | order / medium (4) | Rudolph the Red-Nosed Reindeer (Gene Autry) → Merry Xmas Everybody → Last Christmas → Mistletoe and Wine | [1](https://en.wikipedia.org/wiki/Rudolph_the_Red-Nosed_Reindeer_(song)) [2](https://en.wikipedia.org/wiki/Merry_Xmas_Everybody) [3](https://en.wikipedia.org/wiki/Last_Christmas) [4](https://en.wikipedia.org/wiki/Mistletoe_and_Wine) |
| `depth4-xmas-raymond-briggs` | order / medium (4) | Father Christmas → Father Christmas Goes on Holiday → The Snowman → The Bear | [1](https://en.wikipedia.org/wiki/Raymond_Briggs) |
| `depth4-xmas-films-medium` | order / medium (3) | Scrooged → How the Grinch Stole Christmas (live action) → Nativity! → The Christmas Chronicles | [1](https://en.wikipedia.org/wiki/Scrooged) [2](https://en.wikipedia.org/wiki/How_the_Grinch_Stole_Christmas_(2000_film)) [3](https://en.wikipedia.org/wiki/Nativity!) [4](https://en.wikipedia.org/wiki/The_Christmas_Chronicles) |
| `depth4-xmas-carols-by-date` | order / hard (6) | Hark! The Herald Angels Sing → Silent Night → O Little Town of Bethlehem → White Christmas | [1](https://en.wikipedia.org/wiki/Hark!_The_Herald_Angels_Sing) [2](https://en.wikipedia.org/wiki/Silent_Night) [3](https://en.wikipedia.org/wiki/O_Little_Town_of_Bethlehem) [4](https://en.wikipedia.org/wiki/White_Christmas_(song)) |
| `depth4-xmas-john-lewis-hard` | order / hard (6) | The Journey → The Man on the Moon → Moz the Monster → Excitable Edgar | [1](https://en.wikipedia.org/wiki/John_Lewis_Christmas_advert) |
| `depth4-xmas-carol-adaptations` | order / hard (5) | Scrooge with Alastair Sim → Scrooge with Albert Finney → Scrooged → The Muppet Christmas Carol | [1](https://en.wikipedia.org/wiki/Scrooge_(1951_film)) [2](https://en.wikipedia.org/wiki/Scrooge_(1970_film)) [3](https://en.wikipedia.org/wiki/Scrooged) [4](https://en.wikipedia.org/wiki/The_Muppet_Christmas_Carol) |
| `depth4-xmas-matthew-nativity` | order / hard (5) | An angel speaks to Joseph → The wise men visit Herod in Jerusalem → The wise men worship the child in Bethlehem → The family flees to Egypt | [1](https://en.wikipedia.org/wiki/Nativity_of_Jesus) |
| `depth4-xmas-christmas-firsts` | order / hard (6) | Silent Night is first performed → First commercial Christmas card → Rudolph the Red-Nosed Reindeer is created → Bing Crosby’s White Christmas comes out | [1](https://en.wikipedia.org/wiki/Silent_Night) [2](https://en.wikipedia.org/wiki/Christmas_card) [3](https://en.wikipedia.org/wiki/Rudolph_the_Red-Nosed_Reindeer) [4](https://en.wikipedia.org/wiki/White_Christmas_(song)) |


## Provenance labels (integration review, 1 December 2026)

162 of the 206 records cite only Wikipedia, because many official sites refused automated connections during this batch. Wikipedia is a fair secondary source but not independent verification. Those records are therefore labelled `status: 'sourced'`, with no `verifiedOn` date and a `sourceNote` asking for a re-check against an official source. They remain playable.

The 44 records that also cite an official page stay `verified`. The Wikipedia-only rows are the first to re-check in the next content review.
