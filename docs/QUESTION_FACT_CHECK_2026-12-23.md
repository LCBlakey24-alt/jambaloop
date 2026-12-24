# Question fact-check, 23 December 2026

**What this is:** a review of the whole library. Every factual question the games could ask was read, with its answer, its wrong options and its source. The reading started on 23 December and finished on 24 December 2026.

**Why:** the owner was told that many of the references were false. They were. This is what was found and what changed.

**Who read it:** AI helpers, in two separate readings, with checks by the assistant that led the work. No person has read the whole library, and a mistake can still have got through. The dates on the pages are the dates the pages were opened.

## What was wrong with the references

Of the 8,605 questions, comparisons and lists read:

| Finding | Rows |
|---|---:|
| Had no link recorded at all | 2,592 |
| Rested on a Wikipedia article only, which anyone can edit | 1,171 |
| Linked to a page that does not contain the answer | at least 451 |
| Linked to a page on a site that refuses automatic visits, so the link could not be proved | 565 |
| Linked to a page that has gone | 14 |

The packs named the page each question was written from. Nobody had gone back to see whether the page said so. In many cases it was a general page about the subject.

## The rule now

**A question is asked only if its answer was found on a page or in an official data file, or can be worked out.** A link reaches a player only from `confirmed-sources-2026-12-23.json`, and only for the wording that was checked.

1. **First reading.** Each question was read for a wrong answer, a second right answer, a hint that gives it away, words that will date and anything unclear. The recorded page was opened and searched for the answer.
2. **Finding a page.** Where the page did not prove the answer, another was looked for: official bodies, museums, universities, dictionaries, encyclopedias, broadcasters and newspapers. Wikis, quiz sites, forums, fan pages, personal blogs and content farms were not accepted. About 45 questions rest on lighter magazines such as Mental Floss and Collider, where the answer is stated plainly; a better page for those is welcome.
3. **Second reading.** A different reader, who had not chosen the page, had to say yes: somebody who opens this page will see, in its own words, that the answer is right.
4. **No page, no question.** What could not be proved was rested. Nothing was deleted, and the full list is in [QUESTIONS_RETIRED_2026-12-23.md](QUESTIONS_RETIRED_2026-12-23.md).

**A last look.** On 24 December, 40 questions were drawn at random from the finished list and their pages opened once more. All 40 showed the answer.

## Where it stands

| Bank | Asked now | With a confirmed page to open |
|---|---:|---:|
| Quiz questions | 8,012 | 7,305 |
| So Close and Way Off measurements | 101 | 93 |
| More or Less comparisons | 404 | 353 |
| Rare Find lists | 200 | 171 |

4,918 different pages are used. A question without a link is one of three kinds:

- the answer can be worked out: a sum, a spelling, the order of the months (519 rows);
- it takes several pages together, such as an order whose four dates sit on four pages (260 questions; the pages are listed under `several` in the same file);
- both figures were compared with the official body's own published data file, because its page shows no figures or refuses automatic visits (16 More or Less comparisons: Netflix's viewing report, the US Census Bureau's city estimates and the World Bank's data service).

Eleven More or Less comparisons were rested because neither route worked: eight on US baby names, two on paintings in the Met and one on goals at the men's EUROs.

The sites used most: merriam-webster.com (609), science.nasa.gov (250), d23.com (232), formula1.com (180), ebsco.com (173), museumofplay.org (121), nba.com (115), history.com (112), nhl.com (112), tate.org.uk (111), gov.uk (109), education.nationalgeographic.org (101), marvel.com (101), animals.sandiegozoo.org (100).

## What changed

**249 questions were corrected** (`question-corrections-2026-12-23.js`) and **54 were taken out** as wrong, unclear or repeated. A further 64 were rested because no page proved them.

| Why it was corrected | Questions |
|---|---:|
| The wording was clumsy or misleading | 92 |
| Not clear what was being asked | 68 |
| Wrong: the answer, a date or a fact in the question | 33 |
| A second answer was also right | 27 |
| The question gave its answer away | 20 |
| True once, or true only for a while | 9 |

148 groups of questions that ask the same fact in different words are now tied together (`same-fact-prompts-2026-12-23.js`), so one game does not ask both.

### Every question that was plainly wrong

| It used to say | It now says |
|---|---|
| Order these four painters from different centuries by year of birth, earliest first. **Leonardo da Vinci → Johannes Vermeer → Vincent van Gogh → Pablo Picasso** | Order these four painters by year of birth, earliest first. **Leonardo da Vinci → Johannes Vermeer → Vincent van Gogh → Pablo Picasso** |
| How tall is Leonardo da Vinci’s Mona Lisa painting, to the nearest centimetre? **77 cm** | How tall is the wooden panel the Mona Lisa is painted on, to the nearest centimetre? **79** |
| Put these royal Christmas Broadcast milestones in order, earliest first. **First broadcast, on the radio → Elizabeth II’s first broadcast → First broadcast shown on television → First broadcast recorded in advance** | Put these royal Christmas broadcast milestones in order, earliest first. **First broadcast, on the radio → Elizabeth II’s first broadcast → First broadcast shown on television → First television broadcast in colour** |
| The BBC’s first radio station began broadcasting in 1922 from a transmitter on the roof of which London store? **Selfridges** | The BBC’s first London station, 2LO, once had its transmitter on the roof of which Oxford Street store? **Selfridges** |
| Which sport was the first programme of BBC Two’s full colour service in 1967? **Wimbledon tennis** | BBC Two showed Britain’s first regular colour TV broadcast on 1 July 1967. Which event was it? **Wimbledon tennis** |
| Who was the first British monarch to broadcast on the radio, in 1932? **George V** | Which British monarch gave the first royal Christmas Broadcast, on the radio in 1932? **George V** |
| Which new university began broadcasting with the BBC in January 1970? **The Open University** | Which new university began broadcasting its courses with the BBC in January 1971? **The Open University** |
| How many coaches sit in the spinning chairs on The Voice UK? **4 coaches** | How many big spinning red chairs are there for the coaches on The Voice UK? **4** |
| Order these 2026 Formula 1 season numbers, smallest first. **Sprint weekends → Teams → Drivers → Grand Prix weekends** | Order these 2026 Formula 1 season numbers, smallest first. **Cars in each team → Sprint weekends → Teams → Drivers** |
| Which puzzle game was introduced in Japan alongside the original Game Boy? **Tetris** | Which puzzle game came in the box with the original Game Boy in Europe and North America? **Tetris** |
| Which London company first published Cluedo in 1949? **Waddington’s** | Which Leeds company first published Cluedo in 1949? **Waddingtons** |
| According to Royal Museums Greenwich, who was the first woman to discover a comet? **Caroline Herschel** | Which astronomer, sister of the discoverer of Uranus, became the first woman paid a salary for astronomy? **Caroline Herschel** |
| Africa is the only continent that lies in all four hemispheres. **True** | Africa is the only continent crossed by both the Equator and the Prime Meridian. **True** |
| Approximately how many kilometres long is the Panama Canal? **77 kilometres** | Approximately how many kilometres long is the Panama Canal? **80** |
| Approximately how many kilometres long is the Suez Canal? **192 kilometres** | Approximately how many kilometres long is the Suez Canal? **193** |
| George C. Marshall became the only general ever to receive which award? **The Nobel Peace Prize** | Which award did General George C. Marshall receive in 1953? **The Nobel Peace Prize** |
| Why was SOS chosen as the international distress signal in 1910? **Its Morse code is easy to send** | Why was SOS chosen as the international distress signal in 1906? **Its Morse code is easy to send** |
| Which 1202 book by Fibonacci introduced Hindu-Arabic numerals to Europe? **Liber abaci** | Which 1202 book by Fibonacci helped to popularise Hindu-Arabic numerals in Europe? **Liber abaci** |
| Mary Somerville’s discussion of a planet disturbing Uranus led which astronomer to investigate? **John Couch Adams** | Which Cambridge astronomer worked out in the 1840s, from the wobbles of Uranus, where an unseen planet should be? **John Couch Adams** |
| Order these MVPs from four different decades by their first award, earliest first. **Larry Bird → Allen Iverson → LeBron James → Stephen Curry** | Order these MVPs by the season of their first award, earliest first. **Larry Bird → Allen Iverson → LeBron James → Stephen Curry** |
| The 2008 Bitcoin white paper set a limit of how many bitcoins in total? **21 million** | What is the most bitcoins that can ever be created? **21 million** |
| Order these Super Bowl host cities by the year they staged the game, earliest first. **Detroit → Indianapolis → Minneapolis → Las Vegas** | Order these cities by the year of their most recent Super Bowl, earliest first. **Detroit → Indianapolis → Minneapolis → Las Vegas** |
| Order these Stanley Cup wins from the early 1990s by year, earliest first. **Pittsburgh Penguins → New York Rangers → New Jersey Devils → Colorado Avalanche** | Order these teams by their first Stanley Cup of the 1990s, earliest first. **Pittsburgh Penguins → New York Rangers → New Jersey Devils → Colorado Avalanche** |
| The marathon runners at the first modern Games were all given a medal. **False** | At the first modern Games in 1896, event winners were awarded gold medals. **False** |
| According to NASA, Mars’s moons Phobos and Deimos are named after what? **Horses that pulled the war god’s chariot** | In Greek myth, who were Phobos and Deimos, after whom Mars’s moons are named? **Sons of the war god** |
| What cushioned Mars Pathfinder’s landing, the first time this method was used? **Giant airbags** | What cushioned Mars Pathfinder’s landing on Mars in 1997? **Giant airbags** |
| About how many days pass between one full Moon and the next? **29 days** | To the nearest whole day, how many days pass between one full Moon and the next? **30** |
| Order these darts numbers, smallest first. **Score for the bull → Highest double finish → Highest three-dart score → Starting score in a 501 leg** | Order these darts numbers, smallest first. **Score for the bull → Highest three-dart checkout → Highest three-dart score → Starting score in a 501 leg** |
| DEC’s PDP-8 of 1964 is called the first commercially successful what? **Minicomputer** | DEC’s PDP-8 of 1965 is called the first commercially successful what? **Minicomputer** |
| In which 1984 novel did William Gibson introduce the word “cyberspace”? **Neuromancer** | Which 1984 William Gibson novel made the word “cyberspace” famous? **Neuromancer** |
| Which company’s black and yellow stores rented films until streaming helped finish them off? **Blockbuster** | Which company’s blue and yellow stores rented out films until streaming helped finish them off? **Blockbuster** |
| Which metal is the main one in the rechargeable batteries of phones and electric cars? **Lithium** | Which light metal’s ions carry the charge inside a phone battery? **Lithium** |
| Put these optical disc formats in order of the stated or typical single-layer capacity, lowest first. **CD → DVD → Blu-ray → Ultra HD Blu-ray (66 GB)** | Put these discs in order of how much a single-layer one holds, least first. **CD → DVD → HD DVD → Blu-ray** |

## New questions

- **187 adapted from the Open Trivia Database** (`open-trivia-2026-12-23.js`). Its licence, CC BY-SA 4.0, allows copying and changing, with credit and under the same licence. They were reworded, given new wrong options and a level, and checked in the same two readings, because the database names no sources. The credit is on the licences page. The Trivia API was looked at and not used: its licence rules out commercial use.
- **147 of our own** (`fresh-questions-2026-12-23.js`), written for topics left thin by resting others, and checked the same way.

## What this does not prove

- A page can be wrong too. Two pages were not compared for each answer.
- Britannica, UNESCO, the Library of Congress, the Royal Family's site, the World Bank's pages and some other good sources refuse automatic visits. Their pages were not used, even where they are surely right.
- Pages move. A link that worked on 24 December can fail later. `scripts/` has no automatic link check, on purpose: it would visit thousands of sites on every test run.
- Prompt games, After Hours, Brain Ladder's puzzles and a room's own quizzes hold no facts to check.

## Tests that guard it

`test/question-corrections-2026-12-23.test.js` fails if an old wording comes back, if a link belongs to no question, or if a wiki or quiz site gets onto the list. `test/question-ladder-2026-12-23.test.js` fails if a rested question is asked.
