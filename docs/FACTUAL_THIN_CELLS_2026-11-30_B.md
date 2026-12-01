# Factual thin cells, batch B — 30 November 2026

## Scope and result

This batch fills the thin estimate and ordering cells that `node scripts/content-inventory.mjs` reported (1–3 questions per category × format × band) for **books, technology, art, games, animals, space, language and maths**. It adds **126 records** in `verified-thin-b-2026-11-30.js` (export `reviewedThinCellsB`), wired into `questions.js` beside `reviewedSupplyNovember30`. It touches no other category, scoring engine, content-date label or existing record.

124 records close the 40 cells listed as thin. Two more (`thin-b-games-uno-winning-target`, `thin-b-maths-mixed-length-order`) lift the only other cells in these categories below five (games estimate medium and maths order medium, which held four each) so that every estimate and order cell for the eight categories now has at least five questions in each band.

Bands follow the shared selector: easy = grades 1–2, medium = 3–4, hard = 5–6. Every record carries its source URL or URLs, a short evidence note, its factual scope, `verifiedOn`/`reviewedOn` 2026-11-30 and an authored grade. Original calculations and simple counts derived from a source (for example 7 pairs of legs → 14) are marked `status: 'derived'` with the working in `derivation`. Facts that can change (EU languages, India's Eighth Schedule, WCA inspection rule) carry `mayChange: true, asOf: '2026-11-30'` or name their year in the prompt. The whole-bank `factsCheckedOn` date is unchanged.

Where a page blocked direct fetching (Britannica, the Apple Newsroom, the X/Twitter blog, MoMA, Gateshead Council, the Greater London Authority answer, ITU's X.200 record, the IUCN categories PDF, the Folger catalogue and India's Home Ministry PDF), the fact was checked against that page's indexed text from a search engine, and the record's scope or evidence says so. No fact rests on memory alone.

## Counts (real selectors, Christmas excluded, standard difficulty)

| Category | Estimate easy | Estimate medium | Estimate hard | Order easy | Order medium | Order hard |
| --- | --- | --- | --- | --- | --- | --- |
| Books | 2 → 5 | 2 → 5 | 1 → 5 | 2 → 5 | 2 → 5 | 2 → 5 |
| Technology | 2 → 5 | 2 → 5 | 1 → 5 | 2 → 5 | 2 → 5 | 1 → 5 |
| Art | 2 → 5 | 3 → 5 | 1 → 5 | 2 → 5 | 3 → 5 | 1 → 5 |
| Games | 10 | 4 → 5 | 3 → 5 | 14 | 2 → 5 | 1 → 5 |
| Animals | 10 | 2 → 5 | 1 → 5 | 2 → 5 | 2 → 5 | 1 → 5 |
| Space | 10 | 2 → 5 | 2 → 5 | 2 → 5 | 2 → 5 | 2 → 5 |
| Language | 2 → 5 | 3 → 5 | 1 → 5 | 3 → 5 | 2 → 5 | 2 → 5 |
| Maths | 3 → 5 | 6 | 2 → 5 | 5 | 4 → 5 | 1 → 5 |

After this batch, `factual.thinTriviaCombinations` lists none of these eight categories' estimate or order cells.

## Tests

`test/thin-cells-b.test.js` checks, through `makeQuestions`, that every estimate and order cell in the eight categories deals at least five questions in each band; that every record has a unique `thin-b-` id and unique prompt identity, https sources, evidence, scope, a grade inside its band, a derivation when derived and an `asOf` date when it may change; that estimate answers sit strictly inside their wheel range; that each ordering answer has four distinct items; and that each record is reachable with its authored answer, grade, unit and source and is dealt first once the rest of its cell has been seen.

## Duplicate check

Before adding each fact, the existing banks (`questions.js`, the trivia, verified, extra, board, So Close, More/Less and Rare Find modules) were searched. These planned facts were dropped because an existing question already uses them: First Folio play count (36), Don Quixote Part One year, IPv6 address bits, the FORTRAN-to-Java programming-language order, adult dog teeth (42), Mars's year (687 days), the Angel of the North's wingspan, a braille cell's dot count, the number of Greek letters, the number of UN official languages, 17 squared, primes below a limit, sunlight's travel time to Earth, octopus/squid limb counts and the common frog's life stages.

## Left out (could not be verified well enough)

- **The Very Hungry Caterpillar's weekday foods:** no publisher or Carle page gave the full Monday–Friday sequence, and one quoted review contradicts it.
- **Julia Donaldson publication order:** the author's site lists the books without years.
- **Michelangelo's David in a height order:** the Galleria dell'Accademia page returned errors throughout the session.
- **AA/AAA/C/D battery sizes:** Energizer datasheets found did not give all four diameters.
- **Shark lengths:** NOAA pages for the whale shark and basking shark were not found and the mako page gives no size.
- **Crocodilian four-chambered heart:** only Britannica's indexed text and a zoo blog that no longer loads; no fetched authoritative page.
- **IUCN count of threatened bear species:** the only source is a 2007 press release, too old for a current-status question.
- **Language-accession order of EU official languages and an alphabet-size order (Italian, Russian):** the web-search allowance for the session ran out before primary sources were checked.
- **FIDE fifty- and seventy-five-move rules:** the FIDE handbook returned 503 errors.

## Records

| ID | Category / format / band (grade) | Answer | Source(s) |
| --- | --- | --- | --- |
| `thin-b-books-golden-ticket-count` | books / estimate / easy (1) | 5 tickets | <https://www.roalddahl.com/stories/charlie-and-the-chocolate-factory> |
| `thin-b-books-hogwarts-house-count` | books / estimate / easy (1) | 4 houses | <https://www.harrypotter.com/features/everything-a-first-year-should-know-about-hogwarts> |
| `thin-b-books-pevensie-children-count` | books / estimate / easy (2) | 4 children | <https://www.cslewis.com/strange-help-from-father-christmas/> |
| `thin-b-books-hobbit-dwarf-company` | books / estimate / medium (3) | 13 dwarves | <https://www.encyclopedia.com/arts/culture-magazines/hobbit> |
| `thin-b-books-lion-witch-wardrobe-year` | books / estimate / medium (4) | 1950 year | <https://www.cslewis.com/jack-in-retrospect-monthly-october/> |
| `thin-b-books-charlie-chocolate-factory-year` | books / estimate / medium (4) | 1964 year | <https://www.roalddahlmuseum.org/archive/roald-dahls-published-works/> |
| `thin-b-books-shakespeare-sonnet-count` | books / estimate / hard (5) | 154 sonnets | <https://www.folger.edu/explore/shakespeares-works/shakespeares-sonnets/> |
| `thin-b-books-shakespeare-sonnets-first-printed` | books / estimate / hard (6) | 1609 year | <https://www.folger.edu/explore/shakespeares-works/shakespeares-sonnets/> |
| `thin-b-books-robinson-crusoe-year` | books / estimate / hard (5) | 1719 year | <https://www.britannica.com/topic/Robinson-Crusoe-novel> |
| `thin-b-books-pickwick-papers-start` | books / estimate / hard (6) | 1836 year | <https://www.dickensfellowship.org/index.php/read/life-of-dickens/fiction-writer> |
| `thin-b-books-gruffalo-encounter-order` | books / order / easy (1) | Fox → Owl → Snake → Gruffalo | <https://www.gruffalo.com/books/gruffalo-books/> |
| `thin-b-books-later-harry-potter-order` | books / order / easy (2) | Harry Potter and the Prisoner of Azkaban → Harry Potter and the Order of the Phoenix → Harry Potter and the Half-Blood Prince → Harry Potter and the Deathly Hallows | <https://www.jkrowling.com/about/><br><https://www.jkrowling.com/library-category/j-k-rowlings-harry-potter/> |
| `thin-b-books-lion-witch-story-order` | books / order / easy (2) | Lucy meets Mr Tumnus → Edmund meets the White Witch → The Witch kills Aslan on the Stone Table → The four children are crowned at Cair Paravel | <https://www.encyclopedia.com/arts/educational-magazines/lion-witch-and-wardrobe> |
| `thin-b-books-hobbit-story-order` | books / order / medium (3) | Three trolls are turned to stone → Bilbo finds a ring and meets Gollum → Giant spiders seize the dwarves in Mirkwood → Bard shoots Smaug | <https://www.encyclopedia.com/arts/culture-magazines/hobbit> |
| `thin-b-books-dahl-publication-order` | books / order / medium (4) | James and the Giant Peach → Fantastic Mr Fox → Charlie and the Great Glass Elevator → Danny the Champion of the World | <https://www.roalddahlmuseum.org/archive/roald-dahls-published-works/> |
| `thin-b-books-classic-childrens-order` | books / order / medium (4) | Alice’s Adventures in Wonderland → The Tale of Peter Rabbit → The Wind in the Willows → Winnie-the-Pooh | <https://www.imagesonline.bl.uk/asset/155239/><br><https://www.vam.ac.uk/articles/peter-rabbit-the-tale-of-the-tale><br><https://www.britannica.com/topic/The-Wind-in-the-Willows><br><https://collections.vam.ac.uk/item/O1433397/winnie-the-pooh-book-milne-alan-alexander/> |
| `thin-b-books-austen-publication-order` | books / order / hard (5) | Sense and Sensibility → Pride and Prejudice → Mansfield Park → Emma | <https://jasna.org/austen/works/> |
| `thin-b-books-christie-publication-order` | books / order / hard (5) | The Mysterious Affair at Styles → The Murder of Roger Ackroyd → Murder on the Orient Express → And Then There Were None | <https://www.agathachristie.com/news/2020/channel-5-picks-top-10-christie-novels> |
| `thin-b-books-dickens-serial-order` | books / order / hard (6) | Oliver Twist → Nicholas Nickleby → Bleak House → Great Expectations | <https://www.dickensfellowship.org/index.php/read/life-of-dickens/fiction-writer> |
| `thin-b-tech-binary-digit-count` | technology / estimate / easy (1) | 2 digits | <https://docs.python.org/3/reference/lexical_analysis.html><br><https://openstax.org/books/contemporary-mathematics/pages/4-3-converting-with-base-systems> |
| `thin-b-tech-screen-light-primaries` | technology / estimate / easy (1) | 3 colours | <https://www.w3.org/TR/css-color-4/> |
| `thin-b-tech-ipad-launch-year` | technology / estimate / easy (2) | 2010 year | <https://www.apple.com/newsroom/2010/01/27Apple-Launches-iPad/> |
| `thin-b-tech-original-tweet-limit` | technology / estimate / medium (3) | 140 characters | <https://blog.x.com/en_us/topics/product/2017/Giving-you-more-characters-to-express-yourself> |
| `thin-b-tech-raspberry-pi-sale-year` | technology / estimate / medium (4) | 2012 year | <https://www.raspberrypi.com/news/happy-birthday-to-us/> |
| `thin-b-tech-osi-layer-count` | technology / estimate / medium (4) | 7 layers | <https://www.itu.int/rec/T-REC-X.200/en> |
| `thin-b-tech-ipv4-address-bits` | technology / estimate / hard (5) | 32 bits | <https://www.rfc-editor.org/rfc/rfc791> |
| `thin-b-tech-ascii-code-count` | technology / estimate / hard (5) (derived) | 128 codes | <https://www.rfc-editor.org/rfc/rfc20> |
| `thin-b-tech-arpanet-first-message-year` | technology / estimate / hard (5) | 1969 year | <https://computerhistory.org/press-releases/museum-celebrates-arpanet-anniversary/> |
| `thin-b-tech-kibibyte-bytes` | technology / estimate / hard (5) | 1024 bytes | <https://physics.nist.gov/cuu/Units/binary.html> |
| `thin-b-tech-communication-milestones` | technology / order / easy (2) | Gutenberg Bible printed with movable type → Bell’s telephone patent → Baird’s first television demonstration → Berners-Lee’s Web proposal at CERN | <https://www.loc.gov/exhibits/bibles/the-gutenberg-bible.html><br><https://www.loc.gov/everyday-mysteries/technology/item/who-is-credited-with-inventing-the-telephone/><br><https://collection.sciencemuseumgroup.org.uk/people/ap28272/baird-john-logie><br><https://home.cern/science/computing/the-birth-of-the-web/short-history-web/> |
| `thin-b-tech-keypad-rows` | technology / order / easy (2) | 2 → 4 → 8 → 0 | <https://www.itu.int/ITU-T/recommendations/rec.aspx?rec=5344> |
| `thin-b-tech-transport-milestones` | technology / order / easy (2) | Stephenson’s Rocket wins the Rainhill Trials → Benz patents his motor car → The Wright brothers’ first powered flight → Concorde’s first flight | <https://collection.sciencemuseumgroup.org.uk/objects/co26704/rocket-locomotive><br><https://group.mercedes-benz.com/company/tradition/company-history/1885-1886.html><br><https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000><br><https://aerospacebristol.org/concorde50> |
| `thin-b-tech-number-base-digits` | technology / order / medium (3) | Binary → Octal → Decimal → Hexadecimal | <https://docs.python.org/3/reference/lexical_analysis.html><br><https://openstax.org/books/contemporary-mathematics/pages/4-3-converting-with-base-systems> |
| `thin-b-tech-online-service-launches` | technology / order / medium (3) | Amazon.com → Wikipedia → Gmail → Instagram | <https://press.aboutamazon.com/2000/7/amazon-com-celebrates-fifth-anniversary-timeline-illustrates-milestones-and-little-known-facts-about-leading-online-retailers-first-five-years><br><https://wikimediafoundation.org/news/2021/01/14/wikipedia-celebrates-20-years/><br><https://blog.google/products/gmail/hitting-send-on-the-next-15-years-of-gmail/><br><https://about.instagram.com/blog/announcements/instagram-launches> |
| `thin-b-tech-time-unit-order` | technology / order / medium (3) | Nanosecond → Microsecond → Millisecond → Second | <https://www.bipm.org/en/measurement-units/si-prefixes> |
| `thin-b-tech-early-computer-order` | technology / order / hard (6) | Colossus → ENIAC → Manchester Baby → LEO I | <https://www.tnmoc.org/colossus><br><https://www.engineering.upenn.edu/about/history-heritage/eniac/><br><https://www.manchester.ac.uk/about/news/how-a-70-year-old-baby-changed-the-face-of-modern-computing/><br><https://www.sciencemuseum.org.uk/objects-and-stories/meet-leo-worlds-first-business-computer> |
| `thin-b-tech-byte-unit-order` | technology / order / hard (6) (derived) | Kibibyte → Megabyte → Mebibyte → Gigabyte | <https://physics.nist.gov/cuu/Units/binary.html><br><https://www.bipm.org/en/measurement-units/si-prefixes> |
| `thin-b-tech-ascii-code-order` | technology / order / hard (6) (derived) | Space → Digit 0 → Capital A → Lowercase a | <https://www.rfc-editor.org/rfc/rfc20> |
| `thin-b-tech-osi-lower-layers` | technology / order / hard (5) | Physical → Data link → Network → Transport | <https://www.itu.int/rec/T-REC-X.200/en> |
| `thin-b-art-painters-primary-count` | art / estimate / easy (1) | 3 primary colours | <https://www.tate.org.uk/art/art-terms/c/complementary-colours> |
| `thin-b-art-trafalgar-lions` | art / estimate / easy (2) | 4 lions | <https://www.london.gov.uk/who-we-are/city-halls-buildings-and-squares/trafalgar-square><br><https://www.london.gov.uk/who-we-are/what-london-assembly-does/questions-mayor/find-an-answer/commission-diversity-public-realm-5-2> |
| `thin-b-art-last-supper-figures` | art / estimate / easy (2) (derived) | 13 figures | <https://cenacolovinciano.org/en/museum/history/> |
| `thin-b-art-campbell-soup-canvas-count` | art / estimate / medium (4) | 32 canvases | <https://www.moma.org/collection/works/79809> |
| `thin-b-art-angel-north-installed` | art / estimate / medium (4) | 1998 year | <https://www.gateshead.gov.uk/article/5303/The-history-of-the-Angel-of-the-North> |
| `thin-b-art-sistine-ceiling-unveiled` | art / estimate / hard (5) | 1512 year | <https://www.museivaticani.va/content/museivaticani/en/collezioni/musei/cappella-sistina/volta.html> |
| `thin-b-art-royal-academy-founded` | art / estimate / hard (6) | 1768 year | <https://www.royalacademy.org.uk/page/a-brief-history-of-the-ra> |
| `thin-b-art-mona-lisa-theft-year` | art / estimate / hard (5) | 1911 year | <https://www.louvre.fr/en/explore/the-palace/from-the-mona-lisa-to-the-wedding-feast-at-cana> |
| `thin-b-art-scream-oslo-version-year` | art / estimate / hard (5) | 1893 year | <https://www.nasjonalmuseet.no/en/collection/object/NG.M.00939> |
| `thin-b-art-pencil-hardness` | art / order / easy (2) | 4H → HB → 2B → 6B | <https://www.derwentart.com/en-au/c/about/innovation/faqs><br><https://www.staedtler.com/intl/en/products/pencils-and-accessories/graphite-pencils/> |
| `thin-b-art-painting-age-order` | art / order / easy (2) | Mona Lisa → The Hay Wain → Guernica → A Bigger Splash | <https://collections.louvre.fr/en/ark:/53355/cl010062370><br><https://www.nationalgallery.org.uk/paintings/john-constable-the-hay-wain><br><https://www.museepicassoparis.fr/en/picasso-biography/timeline/><br><https://www.tate.org.uk/art/artworks/hockney-a-bigger-splash-t03254> |
| `thin-b-art-artist-birth-spread` | art / order / easy (2) | Michelangelo → J. M. W. Turner → Pablo Picasso → Andy Warhol | <https://www.nationalgallery.org.uk/artists/michelangelo><br><https://www.tate.org.uk/art/artists/joseph-mallord-william-turner-558><br><https://www.tate.org.uk/art/artists/pablo-picasso-1767><br><https://www.tate.org.uk/art/artists/andy-warhol-2121> |
| `thin-b-art-movement-emergence` | art / order / medium (3) | Romanticism → Impressionism → Cubism → Pop art | <https://www.tate.org.uk/art/art-terms/r/romanticism><br><https://www.tate.org.uk/art/art-terms/i/impressionism><br><https://www.tate.org.uk/art/art-terms/c/cubism><br><https://www.tate.org.uk/art/art-terms/p/pop-art> |
| `thin-b-art-picasso-career-order` | art / order / medium (4) | Blue Period begins → Rose Period begins → Les Demoiselles d’Avignon is painted → Guernica is painted | <https://www.museepicassoparis.fr/en/picasso-biography/timeline/> |
| `thin-b-art-renaissance-births` | art / order / hard (5) | Donatello → Leonardo da Vinci → Michelangelo → Raphael | <https://www.nationalgallery.org.uk/artists/donatello><br><https://www.nationalgallery.org.uk/artists/leonardo-da-vinci><br><https://www.nationalgallery.org.uk/artists/michelangelo><br><https://www.nationalgallery.org.uk/artists/raphael> |
| `thin-b-art-museum-founding` | art / order / hard (5) | British Museum → Louvre → National Gallery, London → Museum of Modern Art, New York | <https://www.britishmuseum.org/about-us/british-museum-story/history><br><https://presse.louvre.fr/le-musee-du-louvre-en-bref-1063000220316/?lang=en><br><https://www.nationalgallery.org.uk/about-us/our-history><br><https://www.moma.org/about/mission-statement/history> |
| `thin-b-art-impressionist-births` | art / order / hard (6) | Camille Pissarro → Edgar Degas → Paul Cézanne → Pierre-Auguste Renoir | <https://www.nationalgallery.org.uk/artists/camille-pissarro><br><https://www.nationalgallery.org.uk/artists/hilaire-germain-edgar-degas><br><https://www.nationalgallery.org.uk/artists/paul-cezanne><br><https://www.nationalgallery.org.uk/artists/pierre-auguste-renoir> |
| `thin-b-art-tate-gallery-openings` | art / order / hard (5) | Tate Britain → Tate Liverpool → Tate St Ives → Tate Modern | <https://www.tate.org.uk/about-us/history-tate> |
| `thin-b-games-wca-inspection-seconds` | games / estimate / hard (5) | 15 seconds | <https://github.com/thewca/wca-regulations/blob/415be0875246ba1c946a4d65eaa595f8d14e1a84/wca-regulations.md> |
| `thin-b-games-clue-card-count` | games / estimate / hard (5) (derived) | 21 cards | <https://www.hasbro.com/common/documents/dad2885d1c4311ddbd0b0800200c9a66/2C1CA1135056900B108B82E94889DBA7.pdf> |
| `thin-b-games-uno-winning-target` | games / estimate / medium (4) | 500 points | <https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf> |
| `thin-b-games-clue-turn-order` | games / order / medium (3) | Roll the dice → Move into a room → Make a Suggestion → Opponents try to prove it false | <https://www.hasbro.com/common/documents/dad2885d1c4311ddbd0b0800200c9a66/2C1CA1135056900B108B82E94889DBA7.pdf> |
| `thin-b-games-uno-scoring-order` | games / order / medium (4) | A 3 → A 9 → A Skip → A Wild Draw Four | <https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf> |
| `thin-b-games-nintendo-early-systems` | games / order / medium (4) | Game & Watch → Game Boy → Nintendo 64 → Nintendo GameCube | <https://www.nintendo.com/en-gb/Corporate/Nintendo-History/Nintendo-History-625945.html> |
| `thin-b-games-uno-draw-penalties` | games / order / hard (5) | Hit by a Draw Two → Hit by a Wild Draw Four → Wrongly challenging a legal Wild Draw Four → Hit by two stacked Wild Draw Fours in Progressive UNO | <https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf> |
| `thin-b-games-clue-setup-order` | games / order / hard (5) | Place each weapon in a different room → Put the empty Case File on the stairs → Slip one suspect, room and weapon card into the Case File → Deal out the remaining cards | <https://www.hasbro.com/common/documents/dad2885d1c4311ddbd0b0800200c9a66/2C1CA1135056900B108B82E94889DBA7.pdf> |
| `thin-b-games-nintendo-later-systems` | games / order / hard (6) | Nintendo DS → Wii → Nintendo 3DS → Wii U | <https://www.nintendo.com/en-gb/Corporate/Nintendo-History/Nintendo-History-625945.html> |
| `thin-b-games-uno-deck-makeup` | games / order / hard (5) (derived) | Wild Draw Four cards → Skip cards → Red number cards → All number cards | <https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf> |
| `thin-b-animals-spider-eye-count` | animals / estimate / medium (3) | 8 eyes | <https://australian.museum/learn/animals/spiders/how-spiders-see-the-world/> |
| `thin-b-animals-woodlouse-legs` | animals / estimate / medium (4) (derived) | 14 legs | <https://www.nhm.ac.uk/discover/how-to-make-pitfall-trap-to-catch-insects.html> |
| `thin-b-animals-kitten-baby-teeth` | animals / estimate / medium (4) | 26 teeth | <https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/other-veterinary-advice/how-to-check-your-cat-s-teeth> |
| `thin-b-animals-adult-cat-teeth` | animals / estimate / hard (5) | 30 teeth | <https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/other-veterinary-advice/how-to-check-your-cat-s-teeth> |
| `thin-b-animals-emperor-penguin-height` | animals / estimate / hard (5) | 115 cm | <https://www.bas.ac.uk/wp-content/uploads/2015/05/Public-information-leaflet_PENGUINS_2017.pdf> |
| `thin-b-animals-mute-swan-weight` | animals / estimate / hard (6) (derived) | 9 kg | <https://www.bto.org/understanding-birds/birdfacts/mute-swan> |
| `thin-b-animals-uk-native-deer` | animals / estimate / hard (5) | 2 species | <https://bds.org.uk/information-advice/about-deer/deer-species/identify/> |
| `thin-b-animals-garden-bird-weights` | animals / order / easy (2) | Wren → Robin → Blackbird → Mute swan | <https://www.bto.org/understanding-birds/birdfacts/wren><br><https://www.bto.org/understanding-birds/birdfacts/robin><br><https://www.bto.org/understanding-birds/birdfacts/blackbird><br><https://www.bto.org/understanding-birds/birdfacts/mute-swan> |
| `thin-b-animals-sea-mammal-lengths` | animals / order / easy (2) | Harbour porpoise → Bottlenose dolphin → Killer whale → Blue whale | <https://www.fisheries.noaa.gov/species/harbor-porpoise><br><https://www.fisheries.noaa.gov/species/common-bottlenose-dolphin><br><https://www.fisheries.noaa.gov/species/killer-whale><br><https://www.fisheries.noaa.gov/species/blue-whale> |
| `thin-b-animals-penguin-weights` | animals / order / easy (2) | Little penguin → Gentoo penguin → King penguin → Emperor penguin | <https://www.bas.ac.uk/wp-content/uploads/2015/05/Public-information-leaflet_PENGUINS_2017.pdf> |
| `thin-b-animals-medium-bird-weights` | animals / order / medium (4) | Starling → Magpie → Woodpigeon → Buzzard | <https://www.bto.org/understanding-birds/birdfacts/starling><br><https://www.bto.org/understanding-birds/birdfacts/magpie><br><https://www.bto.org/understanding-birds/birdfacts/woodpigeon><br><https://www.bto.org/understanding-birds/birdfacts/buzzard> |
| `thin-b-animals-taxonomy-ranks` | animals / order / medium (4) | Phylum → Class → Order → Family | <https://www.nhm.ac.uk/discover/what-is-taxonomy.html> |
| `thin-b-animals-uk-deer-heights` | animals / order / medium (4) | Muntjac → Roe deer → Fallow deer → Red deer | <https://bds.org.uk/information-advice/about-deer/deer-species/muntjac-deer/><br><https://bds.org.uk/information-advice/about-deer/deer-species/roe-deer/><br><https://bds.org.uk/information-advice/about-deer/deer-species/fallow-deer/><br><https://bds.org.uk/information-advice/about-deer/deer-species/red-deer/> |
| `thin-b-animals-iucn-categories` | animals / order / hard (5) | Least Concern → Near Threatened → Vulnerable → Endangered | <https://portals.iucn.org/library/sites/library/files/documents/RL-2001-001-2nd.pdf> |
| `thin-b-animals-small-bird-weights` | animals / order / hard (6) | Goldcrest → Blue tit → Chaffinch → House sparrow | <https://www.bto.org/understanding-birds/birdfacts/goldcrest><br><https://www.bto.org/understanding-birds/birdfacts/blue-tit><br><https://www.bto.org/understanding-birds/birdfacts/chaffinch><br><https://www.bto.org/understanding-birds/birdfacts/house-sparrow> |
| `thin-b-animals-seal-weights` | animals / order / hard (5) | Harbour seal → Hawaiian monk seal → Steller sea lion → Northern elephant seal | <https://www.fisheries.noaa.gov/species/harbor-seal><br><https://www.fisheries.noaa.gov/species/hawaiian-monk-seal><br><https://www.fisheries.noaa.gov/species/steller-sea-lion><br><https://www.fisheries.noaa.gov/species/northern-elephant-seal> |
| `thin-b-animals-large-whale-lengths` | animals / order / hard (6) | Minke whale → Grey whale → Humpback whale → Fin whale | <https://www.fisheries.noaa.gov/species/minke-whale><br><https://www.fisheries.noaa.gov/species/gray-whale><br><https://www.fisheries.noaa.gov/species/humpback-whale><br><https://www.fisheries.noaa.gov/species/fin-whale> |
| `thin-b-space-ringed-planets` | space / estimate / medium (3) | 4 planets | <https://coolcosmos.ipac.caltech.edu/ask/195-How-many-planets-in-the-solar-system-have-rings> |
| `thin-b-space-iss-first-crew-year` | space / estimate / medium (4) | 2000 year | <https://www.nasa.gov/image-article/looking-back-international-space-station-start-of-expedition-1> |
| `thin-b-space-earth-sun-distance` | space / estimate / medium (4) (derived) | 150 million km | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html> |
| `thin-b-space-light-speed-thousand-km` | space / estimate / hard (6) (derived) | 300 thousand km/s | <https://physics.nist.gov/cgi-bin/cuu/Value?c> |
| `thin-b-space-moon-distance-thousand-km` | space / estimate / hard (5) (derived) | 384 thousand km | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html> |
| `thin-b-space-saturn-orbit-years` | space / estimate / hard (5) (derived) | 29 years | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `thin-b-space-body-diameters` | space / order / easy (1) | The Moon → Earth → Jupiter → The Sun | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/><br><https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html> |
| `thin-b-space-moon-phase-order` | space / order / easy (2) | Waxing crescent → First quarter → Full Moon → Third quarter | <https://science.nasa.gov/moon/moon-phases/> |
| `thin-b-space-distance-from-earth` | space / order / easy (2) | The Moon → The Sun → Neptune → Proxima Centauri | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html><br><https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html><br><https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html><br><https://science.nasa.gov/missions/hubble/hubbles-new-shot-of-proxima-centauri-our-nearest-neighbor/> |
| `thin-b-space-planet-temperatures` | space / order / medium (3) | Neptune → Mars → Earth → Venus | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `thin-b-space-surface-gravity` | space / order / medium (4) | Mars → Earth → Neptune → Jupiter | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `thin-b-space-atmosphere-layers` | space / order / medium (4) | Troposphere → Stratosphere → Mesosphere → Thermosphere | <https://www.noaa.gov/jetstream/atmosphere/layers-of-atmosphere> |
| `thin-b-space-day-lengths` | space / order / hard (5) | Jupiter → Earth → Mars → Venus | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `thin-b-space-saturn-moon-sizes` | space / order / hard (6) | Mimas → Enceladus → Rhea → Titan | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html> |
| `thin-b-space-mission-launches` | space / order / hard (5) | Voyager 1 → New Horizons → Juno → Parker Solar Probe | <https://science.nasa.gov/mission/voyager/voyager-1/><br><https://science.nasa.gov/mission/new-horizons/><br><https://www.nasa.gov/history/10-years-ago-juno-launched-to-observe-jupiter/><br><https://science.nasa.gov/mission/parker-solar-probe/> |
| `thin-b-language-nato-word-count` | language / estimate / easy (1) (derived) | 26 code words | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `thin-b-language-limerick-lines` | language / estimate / easy (2) | 5 lines | <https://poets.org/glossary> |
| `thin-b-language-haiku-lines` | language / estimate / easy (2) | 3 lines | <https://poets.org/glossary> |
| `thin-b-language-sonnet-lines` | language / estimate / medium (3) | 14 lines | <https://poets.org/glossary> |
| `thin-b-language-welsh-double-letters` | language / estimate / medium (4) | 8 double letters | <https://www.carmarthenshire.gov.wales/media/pk0nhrbv/cymraeg-cyflym.pdf> |
| `thin-b-language-welsh-alphabet-letters` | language / estimate / hard (5) | 29 letters | <https://www.carmarthenshire.gov.wales/media/pk0nhrbv/cymraeg-cyflym.pdf> |
| `thin-b-language-eu-official-languages` | language / estimate / hard (6) | 24 languages | <https://european-union.europa.eu/principles-countries-history/languages_en> |
| `thin-b-language-india-eighth-schedule` | language / estimate / hard (6) | 22 languages | <https://www.mha.gov.in/MHA1/Par2017/pdfs/par2025-pdfs/LS11022025/118.pdf> |
| `thin-b-language-oed-first-edition-complete` | language / estimate / hard (6) | 1928 year | <https://oed.hertford.ox.ac.uk/oed-editions/oed1/> |
| `thin-b-language-nato-word-order` | language / order / easy (1) | Golf → Mike → Romeo → Yankee | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `thin-b-language-greek-letter-order-easy` | language / order / easy (2) | Alpha → Gamma → Pi → Omega | <https://unicode.org/Public/18.0.0/charts/PDF/U0370.pdf> |
| `thin-b-language-morse-dash-count` | language / order / medium (3) | T → M → O → J | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `thin-b-language-morse-dot-count` | language / order / medium (4) | E → I → S → H | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `thin-b-language-verse-form-lines` | language / order / medium (4) (derived) | Couplet → Quatrain → Sonnet → Villanelle | <https://poets.org/glossary> |
| `thin-b-language-greek-letter-order-hard` | language / order / hard (5) | Zeta → Theta → Xi → Phi | <https://unicode.org/Public/18.0.0/charts/PDF/U0370.pdf> |
| `thin-b-language-dictionary-order` | language / order / hard (6) | Cawdrey’s Table Alphabeticall → Johnson’s Dictionary of the English Language → Webster’s American Dictionary of the English Language → First part of the Oxford English Dictionary | <https://collections.folger.edu/detail/Cawdry-Robert-A-table-alphabeticall/804c8f32-26b3-4e92-a17a-2ed9a432fb1e><br><https://samueljohnsonbirthplace.org.uk/dr-samuel-johnson/><br><https://www.merriam-webster.com/about-us/americas-first-dictionary><br><https://oed.hertford.ox.ac.uk/oed-editions/oed1/> |
| `thin-b-language-hawaiian-alphabet-order` | language / order / hard (6) | O → H (hē) → P (pī) → ʻOkina | <https://westoahu.hawaii.edu/library/2020/02/04/o-pepeluali-ka-mahina-olelo-hawaii/> |
| `thin-b-maths-nine-times-seven` | maths / estimate / easy (1) (derived) | 63 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `thin-b-maths-minutes-two-and-half-hours` | maths / estimate / easy (2) (derived) | 150 minutes | <https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-5-units-outside-si> |
| `thin-b-maths-lcm-twelve-eighteen` | maths / estimate / hard (5) (derived) | 36 | <https://openstax.org/books/contemporary-mathematics/pages/3-1-prime-and-composite-numbers> |
| `thin-b-maths-hexagon-diagonals` | maths / estimate / hard (5) (derived) | 9 diagonals | <https://openstax.org/books/contemporary-mathematics/pages/10-4-polygons-perimeter-and-circumference> |
| `thin-b-maths-three-to-the-fifth` | maths / estimate / hard (5) (derived) | 243 | <https://openstax.org/books/contemporary-mathematics/pages/3-8-exponents> |
| `thin-b-maths-mixed-length-order` | maths / order / medium (4) (derived) | 450 mm → 0.5 m → 62 cm → 1 m | <https://www.bipm.org/en/measurement-units/si-prefixes> |
| `thin-b-maths-third-decimal-order` | maths / order / hard (5) (derived) | 0.3 → 1/3 → 0.35 → 3/8 | <https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers> |
| `thin-b-maths-near-pi-order` | maths / order / hard (6) (derived) | 3.14 → π → 22/7 → √10 | <https://openstax.org/books/contemporary-mathematics/pages/3-5-irrational-numbers> |
| `thin-b-maths-power-value-order` | maths / order / hard (5) (derived) | 2⁹ → 5⁴ → 3⁶ → 10³ | <https://openstax.org/books/contemporary-mathematics/pages/3-8-exponents> |
| `thin-b-maths-percent-fraction-order` | maths / order / hard (5) (derived) | 2/5 → 0.45 → 47% → 1/2 | <https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers> |
